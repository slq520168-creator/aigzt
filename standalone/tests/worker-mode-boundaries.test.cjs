const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {spawnSync}=require("node:child_process"),{DatabaseSync}=require("node:sqlite"),{randomUUID,createHash}=require("node:crypto");
function fixture(t,network){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"aigzt-worker-boundaries-")),out=path.join(dir,"worker.mjs");
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const build=spawnSync(process.execPath,["standalone/build.mjs",out],{encoding:"utf8"});assert.equal(build.status,0,build.stderr);
 // All outgoing requests go through this fail-closed local fixture. None can use production quota.
 const runtime=new Function("fetch",fs.readFileSync(out,"utf8").replace("export default {","const worker={")+";return {worker,protectKey};")(network);
 const sql=new DatabaseSync(":memory:");t.after(()=>sql.close());
 sql.exec(`
 CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT);
 CREATE TABLE sessions(tokenhash TEXT,user_id TEXT,expires_at INTEGER);
 CREATE TABLE user_api_keys(user_id TEXT,provider TEXT,iv TEXT,ciphertext TEXT,model_id TEXT,consent INTEGER,updated_at INTEGER,verified INTEGER,PRIMARY KEY(user_id,provider));
 CREATE TABLE chats(id TEXT PRIMARY KEY,user_id TEXT,title TEXT,provider TEXT,model TEXT,created_at INTEGER,updated_at INTEGER,project_id TEXT,pinned_at INTEGER NOT NULL DEFAULT 0,archived_at INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE messages(id TEXT PRIMARY KEY,chat_id TEXT,user_id TEXT,role TEXT,body TEXT,model TEXT,created_at INTEGER,usage_json TEXT);
 CREATE TABLE user_preferences(user_id TEXT,memory_enabled INTEGER);
 INSERT INTO user_preferences VALUES('alice',0),('bob',0);
 CREATE TABLE model_directives(user_id TEXT,provider TEXT,model_id TEXT,instruction TEXT);
 `);
 for(const name of ["20261128-daily-model-usage.sql","20261202-model-usage-receipts.sql","20261128-workbench-stability.sql","20261231-chat-mode-history.sql"])sql.exec(fs.readFileSync("standalone/migrations/"+name,"utf8"));
 const DB={prepare(statement){const q=sql.prepare(statement),bound=args=>({async first(){return q.get(...args)??null},async all(){return {results:q.all(...args)}},async run(){if(/^\s*SELECT\s/i.test(statement))return {results:q.all(...args)};return {meta:{changes:Number(q.run(...args).changes)}}}});return {...bound([]),bind(...args){return bound(args)}}},
  async batch(items){sql.exec("BEGIN");try{const out=[];for(const item of items)out.push(await item.run());sql.exec("COMMIT");return out}catch(error){sql.exec("ROLLBACK");throw error}}};
 const tokens={alice:"a".repeat(64),bob:"b".repeat(64)};
 for(const [id,token] of Object.entries(tokens)){
  sql.prepare("INSERT INTO users VALUES(?,?)").run(id,id+"@example.invalid");
  sql.prepare("INSERT INTO sessions VALUES(?,?,?)").run(createHash("sha256").update(token).digest("hex"),id,Date.now()+60000);
 }
 const objects=new Map(),limits=[];
 const env={DB,GROQ_FREE_KEY:"fixture-only-site-groq",OPENROUTER_FREE_KEY:"fixture-only-site-openrouter",KEY_ENCRYPTION_SECRET:Buffer.alloc(32,12).toString("base64"),
  RATE:{async limit({key}){limits.push(key);return {success:true}}},
  MEDIA:{async head(key){return objects.get(key)},async get(key){return objects.get(key)}}};
 const authorize=async(provider,model,key,owner="alice")=>{
  const {iv,ciphertext}=await runtime.protectKey(env,owner,provider,key);
  sql.prepare("INSERT OR REPLACE INTO user_api_keys VALUES(?,?,?,?,?,1,?,1)").run(owner,provider,iv,ciphertext,model,Date.now());
 };
 const origin="https://fixture.example.invalid";
 const hit=(route,body,{as="alice",headers={},raw=false}={})=>runtime.worker.fetch(new Request(origin+route,{method:body===undefined?"GET":"POST",headers:{origin,"content-type":"application/json","cf-connecting-ip":"192.0.2.10",...tokens[as]&&{cookie:"aigzt_session="+tokens[as]},...headers},body:body===undefined?undefined:raw?body:JSON.stringify(body)}),env);
 const req=async(...args)=>{const r=await hit(...args);return {status:r.status,body:await r.json()}};
 return {sql,env,objects,limits,authorize,hit,req};
}
test("Worker gates shared chat, work, connectors and iPhone-format voice without live quota",async t=>{
 const calls=[];
 const f=fixture(t,async(url,o)=>{
  calls.push(url);
  assert.equal(url,"https://api.groq.com/openai/v1/audio/transcriptions");
  assert.equal(o.headers.authorization,"Bearer "+f.env.GROQ_FREE_KEY);
  assert.equal(o.body.get("file").type,"audio/mp4");
  assert.equal(o.body.get("file").size,96);
  return Response.json({text:"Fixture transcript"});
 });
 const post=(mode,provider,model,extra={})=>({chatMode:mode,provider,model,message:"Regression test",requestId:randomUUID(),...extra});
 for(const input of [post("personal","free","free:auto"),post("free","free","free:auto"),post("auto","openai","gpt-4.1-mini"),post("personal","openrouter","example/vision:free"),post("personal","openrouter","example/vision:free",{deepWork:{handoff:"openrouter-free"}})]){
  const r=await f.req("/api/chat",input);assert.ok([400,403].includes(r.status),r.body.error);assert.ok(["MODEL_RESOURCE_ISOLATION","MODE_MODEL_MISMATCH"].includes(r.body.code));
 }
 await f.authorize("openai","gpt-4.1-mini",f.env.GROQ_FREE_KEY);
 const alias=await f.req("/api/chat",post("personal","openai","gpt-4.1-mini"));assert.equal(alias.body.code,"MODEL_RESOURCE_ISOLATION",alias.body.error);
 assert.equal((await f.req("/api/chat/connectors",undefined,{as:"guest"})).status,401);
 assert.equal((await f.req("/api/chat/connectors")).status,200);
 const connector=randomUUID(),privateToken="fixture connector ciphertext";
 f.sql.prepare("INSERT INTO imai_deep_links VALUES(?,?,?,?,?,?,?)").run("alice",connector,"supabase","fixture","iv",privateToken,1);
 const mine=await f.req("/api/chat/connectors"),theirs=await f.req("/api/chat/connectors",undefined,{as:"bob"});
 assert.deepEqual(mine.body.links.map(x=>x.id),[connector]);assert.deepEqual(theirs.body.links,[]);assert.ok(!JSON.stringify(mine).includes(privateToken));
 const audio=mode=>f.req("/api/voice/transcribe",new Uint8Array(96),{raw:true,headers:{"content-type":"audio/mp4","x-voice-provider":"groq","x-chat-mode":mode}});
 for(const mode of ["personal","free","work"])assert.equal((await audio(mode)).status,403);
 assert.deepEqual(calls,[]);
 const valid=await audio("auto");assert.equal(valid.status,200,valid.body.error);assert.equal(valid.body.text,"Fixture transcript");
 assert.deepEqual(f.sql.prepare("SELECT mode,provider,succeeded,features FROM model_usage_receipts").all().map(r=>({...r})),[{mode:"auto",provider:"free",succeeded:1,features:'["voice-asr"]'}]);
 assert.equal(calls.length,1);
 f.env.RATE.limit=async ({key})=>{f.limits.push(key);return {success:false}};
 for(const endpoint of ["/api/chat","/api/chat/stream"]){
  const got=await f.req(endpoint,post("auto","free","free:auto"));assert.equal(got.status,429);assert.equal(got.body.code,"SITE_RATE_LIMIT");assert.equal(got.body.retrySource,"site");assert.equal(got.body.providerRetryAt,undefined);
 }
 assert.deepEqual(f.limits.slice(-2),Array(2).fill("192.0.2.10:/api/chat/stream"));assert.equal(calls.length,1);
});
function upload(f,name,type,bytes,owner="alice"){
 const id=randomUUID(),raw=Uint8Array.from(bytes);
 f.objects.set(owner+"/"+id,{size:raw.length,httpMetadata:{contentType:type},customMetadata:{name},arrayBuffer:async()=>raw.buffer,text:async()=>new TextDecoder().decode(raw),body:new Blob([raw]).stream()});
 return id;
}
const prompt=(mode,provider,model,extra={})=>({chatMode:mode,provider,model,message:"比较这些资料",requestId:randomUUID(),...extra});
function reply(model,content,finish_reason="stop"){
 return Response.json({model,choices:[{message:{content},finish_reason}],usage:{prompt_tokens:10,completion_tokens:6,total_tokens:16}});
}
test("private 429 stays distinct from site rate and cooldown; original uploads reach only authorized vision",async t=>{
 const seen=[],gate="fixture-free-owner-groq",key="fixture-paid-owner-openai";
 // Two complete, distinct one-pixel fixture PNGs.
 const originals=["iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==","iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9sLnxAQAAAAASUVORK5CYII="].map(v=>Buffer.from(v,"base64"));
 const f=fixture(t,async(url,o)=>{
  const b=JSON.parse(o.body);seen.push([url,o.headers.authorization,b]);
  if(url==="https://api.groq.com/openai/v1/chat/completions"){
   assert.equal(o.headers.authorization,"Bearer "+gate);
   return Response.json({error:{code:"rate_limit_exceeded",message:"Fixture limits"}},{status:429,headers:{"retry-after":"20"}});
  }
  assert.equal(url,"https://api.openai.com/v1/responses");assert.equal(o.headers.authorization,"Bearer "+key);
  const parts=b.input.at(-1).content;
  assert.match(parts[0].text,/资料独立证据/);
  assert.deepEqual(parts.filter(x=>x.type==="input_image").map(x=>Buffer.from(x.image_url.split(",")[1],"base64")),originals);
  return Response.json({status:"completed",model:b.model,output_text:"已收到文件与两张原图",usage:{input_tokens:10,output_tokens:6,total_tokens:16}});
 });
 await f.authorize("groq","openai/gpt-oss-20b",gate);
 await f.authorize("openai","gpt-4.1-mini",key);
 const free=prompt("free","groq","openai/gpt-oss-20b");
 const limited=await f.req("/api/chat",free);assert.equal(limited.status,429,limited.body.error);assert.equal(limited.body.code,"RATE_LIMIT");assert.equal(limited.body.retryState,"SAVED_RETRYABLE");assert.ok(limited.body.providerRetryAt>Date.now());assert.equal(limited.body.retrySource,"provider");
 const held=await f.req("/api/chat",free);assert.equal(held.body.code,"MODEL_COOLDOWN",held.body.error);assert.equal(held.body.retrySource,"internal");assert.ok(held.body.cooldownUntil>Date.now());assert.equal(seen.length,1);
 const attachments=[...originals.map((v,i)=>upload(f,i+".png","image/png",v)),upload(f,"材料.txt","text/plain",Buffer.from("资料独立证据"))];
 const one=await f.req("/api/chat",prompt("personal","openai","gpt-4.1-mini",{attachments}));assert.equal(one.status,200,one.body.error);
 assert.equal(one.body.reply,"已收到文件与两张原图");
 const denied=await f.req("/api/chat",prompt("personal","openai","gpt-3.5-turbo",{attachments}));assert.notEqual(denied.status,200);
 assert.equal(seen.length,2);assert.ok(seen.every(([,auth])=>![f.env.GROQ_FREE_KEY,f.env.OPENROUTER_FREE_KEY].some(k=>auth==="Bearer "+k)));
 assert.deepEqual(f.sql.prepare("SELECT mode,provider,succeeded,features FROM model_usage_receipts ORDER BY rowid").all().map(x=>[x.mode,x.provider,x.succeeded,x.features]),[["free","groq",0,'["chat"]'],["personal","openai",1,'["vision","file-analysis"]']]);
});
test("personal work executes a scoped repo read, resumes its stored checkpoint, and replays without tool IO",async t=>{
 const model="deepseek-v4-flash",repo=randomUUID(),head="1".repeat(40),blob="2".repeat(40),key="fixture-private-deepseek",contents="README fixture proof\n";
 const gh=[],turns=[];
 const tool={id:"call_read",type:"function",function:{name:"repo_read",arguments:JSON.stringify({path:"README.md",start:1,end:2})}};
 const f=fixture(t,async(url,o={})=>{
  const u=new URL(url);
  if(u.hostname==="api.github.com"){
   gh.push(u.pathname+u.search);assert.equal(o.method||"GET","GET");assert.ok(u.pathname.startsWith("/repos/fixture/workbench/"));
   if(u.pathname.endsWith("/branches/main"))return Response.json({commit:{sha:head}});
   if(u.pathname.endsWith("/git/trees/"+head))return Response.json({sha:head,truncated:false,tree:[{path:"README.md",type:"blob",mode:"100644",sha:blob,size:contents.length}]});
   if(u.pathname.endsWith("/contents/README.md")||u.pathname.endsWith("/git/blobs/"+blob))return Response.json({type:"file",path:"README.md",sha:blob,encoding:"base64",size:contents.length,content:Buffer.from(contents).toString("base64")});
   assert.fail(u.href);
  }
  if(u.hostname==="api.deepseek.com"&&u.pathname.endsWith("/user/balance"))return Response.json({is_available:true,balance_infos:[]});
  assert.equal(u.hostname,"api.deepseek.com");assert.ok(u.pathname.endsWith("/chat/completions"),u.href);
  assert.equal(o.headers.authorization,"Bearer "+key);
  const body=JSON.parse(o.body);turns.push(body);const n=turns.length;
  if(n===1||n===3){assert.ok(body.tools.some(t=>t.function.name==="repo_read"));if(n===3)assert.match(body.messages[0].content,/续写检查点/);return Response.json({model,choices:[{message:{content:"",tool_calls:[tool]},finish_reason:"tool_calls"}]});}
  assert.match(body.messages.findLast(x=>x.role==="tool").content,/README fixture proof/);
  return reply(model,n===2?"证据已找到，尚需续接。":"已完成读取验证。",n===2?"length":"stop");
 });
 await f.authorize("deepseek",model,key);
 assert.equal((await f.req("/api/work/repos")).status,200);
 f.sql.prepare("INSERT INTO imai_work_repositories VALUES(?,?,?,?,?,?,?,?,?)").run("alice",repo,"fixture/workbench","https://github.com/fixture/workbench","main",0,"","",1);
 const first=prompt("personal","deepseek",model,{message:"检查 README.md",repositoryId:repo,repositoryConsent:true,deepWork:{consent:true,links:[]}});
 const partial=await f.req("/api/chat",first);assert.equal(partial.status,200,partial.body.error);assert.equal(partial.body.incomplete,true,JSON.stringify(partial.body));
 assert.equal(f.sql.prepare("SELECT history_mode FROM chats WHERE id=?").get(partial.body.chatId).history_mode,"personal");const a=partial.body.assistantMessageId;assert.ok(a);assert.deepEqual(f.sql.prepare("SELECT user_id,chat_id,message_id FROM imai_deep_checkpoints WHERE message_id=?").all(a).map(x=>({...x})),[{user_id:"alice",chat_id:partial.body.chatId,message_id:a}],JSON.stringify({gh,reply:partial.body.reply}));
 assert.equal(gh.filter(p=>p.includes("/contents/")||p.includes("/git/blobs/")).length,1,JSON.stringify(gh));
 const before=gh.length;
 const resumed=prompt("personal","deepseek",model,{message:"继续原任务",chatId:partial.body.chatId,continueFrom:a,repositoryId:repo,repositoryConsent:true,deepWork:{consent:true,links:[]}});
 const done=await f.req("/api/chat",resumed);assert.equal(done.status,200,done.body.error);assert.equal(done.body.assistantMessageId,a);assert.match(done.body.reply,/已完成读取验证/);assert.notEqual(done.body.incomplete,true);
 assert.equal((await f.req("/api/chat",resumed)).body.replayed,true);assert.equal(turns.length,4);assert.equal(gh.length,before);
 assert.equal(f.sql.prepare("SELECT COUNT(*) n FROM imai_deep_checkpoints WHERE message_id=?").get(a).n,0);
});

test("mode-specific history lists, archives, search and writes are isolated; old records are preserved",async t=>{
 const calls=[];const f=fixture(t,async(url)=>{calls.push(url);throw Error("Unexpected provider network")});
 const add=f.sql.prepare("INSERT INTO chats(id,user_id,title,provider,model,created_at,updated_at,history_mode) VALUES(?,?,?,?,?,?,?,?)");
 const ids={};for(const mode of ["auto","free","personal","legacy"]){ids[mode]=randomUUID();add.run(ids[mode],"alice","Fixture "+mode,"free","free:auto",1,2,mode)}
 add.run(randomUUID(),"bob","Fixture other user","free","free:auto",1,2,"auto");
 for(const mode of ["auto","free","personal","legacy"]){
  const list=await f.req("/api/chats?mode="+mode);assert.equal(list.status,200,list.body.error);assert.deepEqual(list.body.chats.map(c=>c.id),[ids[mode]]);
  const search=await f.req("/api/chats/search?mode="+mode+"&q=Fixture");assert.equal(search.status,200,search.body.error);assert.deepEqual(search.body.chats.map(c=>c.id),[ids[mode]]);
  if(mode!=="legacy"){const recent=await f.req("/api/chats/recent",{mode});assert.equal(recent.status,200,recent.body.error);assert.deepEqual(recent.body.chats.map(c=>c.id),[ids[mode]])}
 }
 for(const mode of ["free","personal","legacy"]){
  const r=await f.req("/api/chat",prompt("auto","free","free:auto",{chatId:ids[mode]}));assert.equal(r.status,409,r.body.error);assert.equal(r.body.code,"CHAT_MODE_MISMATCH");
 }
 const image=await f.req("/api/chat/media",{chatMode:"auto",chatId:ids.personal,mode:"image",prompt:"fixture",requestId:randomUUID()});
 assert.equal(image.status,409,image.body.error);assert.equal(image.body.code,"CHAT_MODE_MISMATCH");
 assert.deepEqual(calls,[]);
 assert.equal(f.sql.prepare("SELECT COUNT(*) AS n FROM chats").get().n,5);
 assert.equal(f.sql.prepare("SELECT COUNT(*) AS n FROM messages").get().n,0);
 for(let i=0;i<21;i++)add.run(randomUUID(),"alice","Auto "+i,"free","free:auto",10+i,10+i,"auto");
 const recent=await f.req("/api/chats/recent",{mode:"auto"});assert.equal(recent.status,200,recent.body.error);
 assert.equal(recent.body.chats.length,20);
 assert.equal(f.sql.prepare("SELECT COUNT(*) n FROM chats WHERE user_id='alice' AND history_mode<>'auto' AND archived_at>0").get().n,0);
 assert.equal(f.sql.prepare("SELECT COUNT(*) n FROM chats WHERE user_id='alice' AND history_mode='auto' AND archived_at>0").get().n,2);
});
