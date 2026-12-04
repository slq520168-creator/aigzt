const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{webcrypto}=require('node:crypto');
const source=fs.readFileSync('standalone/worker.js','utf8');
const client=fs.readFileSync('standalone/client.js','utf8');
const html=fs.readFileSync('standalone/index.html','utf8');
test('custom model editor is inline at the end of the catalog',()=>{
 assert.match(html,/id="modelList"[\s\S]+id="moreModels"[\s\S]+id="customModelEditor"/);
 assert.match(client,/customModelEditor[\s\S]+\+ 添加模型/);
});
function helpers(fetch){
 const slice=source.slice(source.indexOf('const CUSTOM_MODEL_ORIGINS='),source.indexOf('/* GigaChat authorization keys'));
 return new Function('fetch','crypto','verifiedTokenUsage',slice+';return {customModelEndpoint,customUpstream,customModelId}')(fetch,webcrypto,p=>p.usage&&{total:p.usage.total_tokens});
}
test('normalizes official APIs and refuses arbitrary destinations and redirects',async()=>{
 const h=helpers(async (url,init)=>{
  assert.equal(url,'https://api.you.com/v1/models');
  assert.equal(init.redirect,'error');
  assert.equal(init.headers.authorization,'Bearer test-only-key');
  return Response.json({data:[{id:'test/text'}]});
 });
 for(const url of ['https://api.you.com','https://api.you.com/v1/','https://api.you.com/v1/chat/completions'])assert.equal(h.customModelEndpoint(url,'openai'),'https://api.you.com/v1');
 for(const url of ['http://api.you.com','https://api.you.com@127.0.0.1','https://api.you.com.example.com','https://api.you.com/v1?key=test','https://api.you.com:444','https://api.you.com/other'])assert.throws(()=>h.customModelEndpoint(url,'openai'));
 assert.deepEqual((await h.customUpstream({base_url:'https://api.you.com/v1',protocol:'openai'},'test-only-key')).data,[{id:'test/text'}]);
});
test('custom model identity is separate from built-in routes',()=>{
 const h=helpers();assert.equal(h.customModelId('openrouter'),false);
 assert.equal(h.customModelId('custom-f9de3869b6814e20ad6f8ece5218'),true);
});

test('authenticated routes save encrypted keys, route chat, record usage, and isolate account changes',async ()=>{
 const {DatabaseSync}=require('node:sqlite'),{createHash,randomUUID}=require('node:crypto');
 const schema=new DatabaseSync(':memory:');
 schema.exec(`
 CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT);
 CREATE TABLE sessions(tokenhash TEXT,user_id TEXT,expires_at INTEGER);
 CREATE TABLE user_api_keys(user_id TEXT,provider TEXT,model_id TEXT,consent INTEGER,updated_at INTEGER,verified INTEGER);
 CREATE TABLE chats(id TEXT PRIMARY KEY,user_id TEXT,title TEXT,provider TEXT,model TEXT,created_at INTEGER,updated_at INTEGER,project_id TEXT);
 CREATE TABLE messages(id TEXT PRIMARY KEY,chat_id TEXT,user_id TEXT,role TEXT,body TEXT,model TEXT,created_at INTEGER,usage_json TEXT);
 CREATE TABLE user_preferences(user_id TEXT,memory_enabled INTEGER);
 INSERT INTO user_preferences VALUES('alice',0),('bob',0);
 CREATE TABLE model_directives(user_id TEXT,provider TEXT,model_id TEXT,instruction TEXT);
 `);
 schema.exec(fs.readFileSync('standalone/migrations/20261128-daily-model-usage.sql','utf8'));
 schema.exec(fs.readFileSync('standalone/migrations/20261202-model-usage-receipts.sql','utf8'));
 const d1={prepare(sql){const statement=schema.prepare(sql);
  const methods=args=>({async run(){return {meta:{changes:Number(statement.run(...args).changes)}}},async first(){return statement.get(...args)??null},async all(){return {results:statement.all(...args)}}});
  return {...methods([]),bind(...args){return methods(args)}};
 },async batch(queries){return Promise.all(queries.map(q=>q.run()))}};
 const tokens={alice:'a'.repeat(64),bob:'b'.repeat(64)};
 for(const [id,token] of Object.entries(tokens)){
  schema.prepare('INSERT INTO users VALUES(?,?)').run(id,id+'@example.invalid');
  schema.prepare('INSERT INTO sessions VALUES(?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,Date.now()+60000);
 }
 const secret='unit-test-only-secret',env={DB:d1,KEY_ENCRYPTION_SECRET:Buffer.alloc(32,12).toString('base64')};
 const server=new Function('fetch',source.replace(/^const HTML=__HTML__;/m,'const HTML="";').replace(/^const CSS=__CSS__;/m,'const CSS="";').replace(/^const CLIENT=__CLIENT__;/m,'const CLIENT="";').replace('export default {','return {'));
 let calls=0;
 const worker=server(async (url,init)=>{
  calls++;assert.equal(init.redirect,'error');
  if(init.headers.authorization!=='Bearer '+secret&&init.headers['x-api-key']!==secret)return Response.json({error:{type:'authentication_error'}},{status:401});
  if(url.endsWith('/models'))return Response.json({data:[{id:'agency/chat'},{id:'agency/other'}]});
  const b=JSON.parse(init.body);assert.match(b.model,/^agency\/(?:chat|other)$/);
  const testing=b.messages.at(-1).content==='Reply with just OK.';
  if(url.endsWith('/messages')){
   assert.equal(init.headers['anthropic-version'],'2023-06-01');
   assert.ok(b.messages.every(m=>m.role!=='system'));
   return Response.json({model:b.model,content:[{type:'text',text:testing?'OK':'Anthropic answer'}],usage:{input_tokens:4,output_tokens:3}});
  }
  assert.equal(url,'https://api.you.com/v1/chat/completions');
  return Response.json({model:b.model,choices:[{message:{content:testing?'OK':'Provider answer'}}],usage:{prompt_tokens:4,completion_tokens:3,total_tokens:7}});
 });
 const origin='https://workbench.example.invalid';
 const hit=async (path,body,who='alice')=>{
  const headers={origin,'content-type':'application/json'};
  if(tokens[who])headers.cookie='aigzt_session='+tokens[who];
  const res=await worker.fetch(new Request(origin+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined}),env);
  return {status:res.status,data:await res.json()};
 };
 const route='/api/connections/custom';
 const b={owner:'alice',name:'You.com',baseUrl:'https://api.you.com',protocol:'openai',model:'agency/chat',apiKey:secret};
 assert.equal((await hit(route,{...b,action:'models'},'guest')).status,401);
 assert.deepEqual((await hit(route,{...b,action:'models'})).data.models,['agency/chat','agency/other']);
 assert.equal((await hit(route,{...b,action:'save'})).status,400);
 const saved=await hit(route,{...b,action:'save',confirmTest:true});assert.equal(saved.status,200,saved.data.error);
 const model=saved.data.connection;
 assert.ok(!JSON.stringify(saved).includes(secret));
 assert.equal(model.name,'You.com');assert.equal(model.baseUrl,'https://api.you.com/v1');
 const sealed=schema.prepare('SELECT iv,ciphertext FROM personal_custom_models').get();
 assert.equal(Buffer.from(sealed.iv,'base64').length,12);assert.ok(!JSON.stringify(sealed).includes(secret));
 assert.deepEqual((await hit('/api/connections')).data.connections,[model]);
 assert.deepEqual((await hit('/api/connections',null,'bob')).data.connections,[]);
 assert.equal((await hit(route,{owner:'bob',action:'delete',provider:model.provider,revision:model.updatedAt},'bob')).status,404);
 const payload={chatMode:'personal',provider:model.provider,model:model.model,message:'Hello',requestId:randomUUID()};
 const before=calls;
 const wrongMode=await hit('/api/chat',{...payload,chatMode:'free',requestId:randomUUID()});assert.equal(wrongMode.status,400);assert.equal(wrongMode.data.code,"MODE_MODEL_MISMATCH");
 assert.equal((await hit('/api/chat',payload,'bob')).status,409);
 assert.equal(calls,before);
 const sent=await hit('/api/chat',payload);assert.equal(sent.status,200,sent.data.error);
 assert.equal(sent.data.reply,'Provider answer');assert.equal(sent.data.usage.total,7);
 assert.equal((await hit('/api/chat',payload)).data.replayed,true);assert.equal(calls,before+1);
 const edit={...b,baseUrl:model.baseUrl,provider:model.provider,revision:model.updatedAt,action:'save',confirmTest:true};
 assert.equal((await hit(route,{...edit,apiKey:'invalid-key-123'})).status,400);
 const edited=await hit(route,{...edit,apiKey:'',name:'Renamed',model:'agency/other'});
 assert.equal(edited.status,200,edited.data.error);assert.equal(edited.data.connection.provider,model.provider);
 assert.equal((await hit(route,{...edit,baseUrl:'https://api.anthropic.com',protocol:'anthropic',apiKey:'',revision:edited.data.connection.updatedAt})).status,400);
 const claude=await hit(route,{...b,baseUrl:'https://api.anthropic.com',protocol:'anthropic',action:'save',confirmTest:true});
 assert.equal(claude.status,200,claude.data.error);
 const deleted=await hit(route,{owner:'alice',action:'delete',provider:model.provider,revision:edited.data.connection.updatedAt});
 assert.equal(deleted.status,200,deleted.data.error);
 assert.deepEqual((await hit('/api/connections')).data.connections,[claude.data.connection]);
 const receipts=schema.prepare('SELECT mode,succeeded,total_tokens,features FROM model_usage_receipts WHERE provider=? ORDER BY rowid').all(model.provider);
 assert.deepEqual(receipts.map(x=>[x.mode,x.succeeded,x.total_tokens,x.features]),[
  ['personal',1,7,'["model-test"]'],['personal',1,7,'["chat"]'],['personal',0,null,'["model-test"]'],['personal',1,7,'["model-test"]']
 ]);
 schema.close();
});
