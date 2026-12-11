const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const source=readFileSync(require('node:path').join(__dirname,'../client.js'),'utf8');
function setup(handle,savedProviders={}){
 const root=el('section','','');let req;
 function el(tag,cls,text){return {tag,cls,text,children:[],hidden:false,dataset:{},value:'',isConnected:true,
  get childElementCount(){return this.children.length},
  get elements(){return []},
  append(...xs){for(const x of xs){x.parentElement=this;this.children.push(x)}},
  replaceChildren(){this.children=[]},
  setAttribute(k,v){this[k]=v},addEventListener(){},scrollIntoView(){},focus(){},querySelector(){return null},reportValidity(){return !!this.value}}}
 const begin=source.indexOf('function closeCustomModelEditor()');
 const end=source.indexOf('\nfunction ',source.indexOf('\n}\n',source.indexOf('function openCustomModelEditor('))+3);
 const body=source.slice(begin,end);
 const api=async(path,payload)=>{req={path,payload};if(handle)return handle(payload);return {models:['@cf/meta/llama-3.1-8b-instruct']}};
 const x=new Function('$','node','S','api','connectionsFlight','humanError',body+';return {renderCustomModelEditor,openCustomModelEditor}')(()=>root,el,{user:{id:'user'},savedProviders},api,null,e=>e.message);
 function all(n){return [n,...n.children.flatMap(all)]}
 const get=(tag,label)=>all(root).find(e=>e.tag===tag&&e.text===label);
 return {root,...x,get,req:()=>req};
}
test('personal hall opens Workers AI on the existing form, with official link',()=>{
 const f=setup();f.renderCustomModelEditor('free');assert.equal(f.root.hidden,true);
 f.renderCustomModelEditor('personal');f.openCustomModelEditor(null,false,true);
 assert.match(f.get('a','去 Cloudflare 获取密钥').href,/^https:\/\/dash\.cloudflare\.com\//);
 assert.ok(f.get('label','账号 ID'));
 assert.equal(f.get('label','API 地址'),undefined);
 assert.equal(f.get('label','API 协议'),undefined);
});
test('model lookup uses the entered account and personal token without asking for a URL',async()=>{
 const f=setup();f.renderCustomModelEditor('personal');f.openCustomModelEditor(null,false,true);
 f.get('button','获取模型').onclick();assert.equal(f.req(),undefined);
 f.get('label','账号 ID').children[0].value='0123456789abcdef0123456789abcdef';
 f.get('label','API Key').children[0].value='fixture-token';f.get('button','获取模型').onclick();await Promise.resolve();
 assert.deepEqual(f.req(),{path:'/api/connections/custom',payload:{owner:'user',provider:undefined,revision:undefined,name:'Cloudflare Workers AI',baseUrl:'https://api.cloudflare.com/client/v4/accounts/0123456789abcdef0123456789abcdef/ai/v1',protocol:'openai',apiKey:'fixture-token',model:'',action:'models',confirmTest:false}});
});
test('manual providers stay available from the original add button',()=>{
 const f=setup();f.renderCustomModelEditor('personal');f.get('button','+ 添加模型').onclick();
 assert.ok(f.get('label','API 地址'));assert.ok(f.get('label','API 协议'));assert.equal(f.get('button','Cloudflare Workers AI'),undefined);
});
test('Workers AI is a provider card in the existing Add Model dialog, not a duplicate at the bottom',()=>{
 const html=readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
 assert.match(html,/<dialog id="keyDialog"[\s\S]*?<\/form>\s*<section id="keyFixedProviderEditor"[^>]*hidden/);
 const picker=source.slice(source.indexOf('function renderProviderPicker()'),source.indexOf('function connected(p)'));
 assert.match(picker,/kind==="third"&&keyPanelScope==="personal"[\s\S]*?"Cloudflare Workers AI"[\s\S]*?openFixedProviderPanel/);
 const f=setup();f.renderCustomModelEditor('personal');assert.equal(f.get('button','Cloudflare Workers AI'),undefined);
});
test('You.com has a fixed provider preset and both providers preserve their official MCP endpoints',()=>{
 const f=setup();f.renderCustomModelEditor('personal');f.openCustomModelEditor(null,false,'you');
 assert.match(f.get('a','去 You.com 获取密钥').href,/^https:\/\/you\.com\/platform/);
 assert.equal(f.get('label','API 地址'),undefined);
 assert.equal(f.get('label','账号 ID'),undefined);
 assert.equal(f.get('a','MCP 链接').href,'https://api.you.com/mcp');
 f.openCustomModelEditor(null,false,true);
 assert.equal(f.get('a','MCP 链接').href,'https://mcp.cloudflare.com/mcp');
});
test('You.com model discovery sends only the personal key to its fixed API route',async()=>{
 const f=setup();f.renderCustomModelEditor('personal');f.openCustomModelEditor(null,false,'you');
 f.get('label','API Key').children[0].value='fixture-token';f.get('button','获取模型').onclick();await Promise.resolve();
 assert.equal(f.req().payload.baseUrl,'https://api.you.com/v1');
 assert.equal(f.req().payload.protocol,'openai');assert.equal(f.req().payload.action,'models');
});
test('fixed providers use a real dropdown instead of asking people to type IDs',()=>{
 const f=setup();f.renderCustomModelEditor('personal');f.openCustomModelEditor(null,false,true);
 assert.ok(f.get('label','选择模型'));
 assert.equal(f.get('label','模型 ID'),undefined);
 assert.ok(f.get('label','用途'));
});
test('Native Cloudflare image adapter sends one allowed request and validates actual image bytes',async()=>{
 const worker=readFileSync(require('node:path').join(__dirname,'../worker.js'),'utf8');
 const a=worker.indexOf('const CF_PERSONAL_FLUX='),b=worker.indexOf('async function listCustomModels',a);
 let captured;
 const result=new Function('fetch','customModelEndpoint','customModelError','verifiedTokenUsage','externalModelFailure',worker.slice(a,b)+';return {callCloudflarePersonalImage,exposeCustomModel}')(
  async(url,init)=>{captured={url,init};return Response.json({success:true,result:{image:'/9j/4AAQSkZJRg=='}})},x=>x,(m,s)=>Object.assign(new Error(m),{status:s}),()=>null,()=>new Error('upstream'));
 const row={protocol:'openai',base_url:'https://api.cloudflare.com/client/v4/accounts/0123456789abcdef0123456789abcdef/ai/v1',model_id:'@cf/black-forest-labs/flux-1-schnell'};
 const data=await result.callCloudflarePersonalImage(row,'fixture-token','red square',200);
 assert.equal(captured.url,row.base_url.replace(/\/v1$/,'/run/')+row.model_id);
 assert.equal(captured.init.redirect,'manual');
 assert.equal(captured.init.headers.authorization,'Bearer fixture-token');
 assert.deepEqual(JSON.parse(captured.init.body),{prompt:'red square',steps:4});
 assert.deepEqual(data.images,['data:image/jpeg;base64,/9j/4AAQSkZJRg==']);
 assert.equal(result.exposeCustomModel(row).outputImages,true);
 await assert.rejects(result.callCloudflarePersonalImage({...row,model_id:'other'},'fixture','test',200));
});
test('fixed provider offers an independent save credential action',()=>{
 const f=setup();f.renderCustomModelEditor('personal');f.openCustomModelEditor(null,false,'you');
 assert.ok(f.get('button','保存密钥'));
 const f2=setup();f2.renderCustomModelEditor('personal');f2.get('button','+ 添加模型').onclick();
 assert.equal(f2.get('button','保存密钥'),undefined);
});
test('draft storage encrypts, confines by user and provider, and never returns the key',async()=>{
 const worker=readFileSync(require('node:path').join(__dirname,'../worker.js'),'utf8');
 const source=worker.slice(worker.indexOf('function fixedProviderDraftId('),worker.indexOf('async function customModelAction('));
 const writes=[];let protectedArgs;
 const handle=new Function('ensureCustomModelSchema','dbGet','dbRun','customModelEndpoint','protectKey','requireIndependentModelKey','customModelError',source+';return fixedProviderDraftAction')(
  async()=>{},async(db,sql,uid,id)=>{assert.equal(uid,'owner');assert.equal(id,'draft-fixed-you');return writes.length&&{base_url:'https://api.you.com/v1'}},
  async(db,sql,...args)=>{writes.push({sql,args})},x=>x,async(...args)=>{protectedArgs=args;return {iv:'sealed-iv',ciphertext:'encrypted'}},(env,key)=>key,Error);
 const env={DB:{}},u={id:'owner'};
 const data=await handle(env,u,{action:'draft-save',fixedProvider:'you',baseUrl:'https://api.you.com/v1',apiKey:'\u200bBearer fixture-token\u200b'});
 assert.equal(data.saved,true);
 assert.equal(protectedArgs[2],'draft-fixed-you');assert.equal(protectedArgs[3],'fixture-token');
 assert.ok(writes[0].args.includes('encrypted'));assert.ok(!writes[0].args.includes('fixture-token'));
 assert.deepEqual(await handle(env,u,{action:'draft-load',fixedProvider:'you'}),data);
 assert.equal(Object.keys(data).join(','),'ok,saved,baseUrl');
 await assert.rejects(handle(env,u,{action:'draft-save',fixedProvider:'you',baseUrl:'https://api.openai.com/v1',apiKey:'fixture-token'}));
});
test('old Worker compatibility can send the request and redirects never receive a credential',async()=>{
 const worker=readFileSync(require('node:path').join(__dirname,'../worker.js'),'utf8');
 const a=worker.indexOf('const CF_PERSONAL_FLUX='),b=worker.indexOf('async function listCustomModels',a);
 let attempts=0;
 const run=new Function('fetch','customModelEndpoint','customModelError','verifiedTokenUsage','externalModelFailure',worker.slice(a,b)+';return callCloudflarePersonalImage')(
  async(url,init)=>{attempts++;if(init.redirect==='error')throw new TypeError('unsupported redirect mode');assert.equal(init.redirect,'manual');assert.match(url,/^https:\/\/api\.cloudflare\.com\//);return new Response(null,{status:307,headers:{location:'https://example.invalid/'}})},
  x=>x,(m,status,code)=>Object.assign(new Error(m),{status,code}),()=>null,()=>new Error('status'));
 const row={protocol:'openai',base_url:'https://api.cloudflare.com/client/v4/accounts/0123456789abcdef0123456789abcdef/ai/v1',model_id:'@cf/black-forest-labs/flux-1-schnell'};
 await assert.rejects(run(row,'fixture-token','red square',200),e=>e.code==='UPSTREAM_REDIRECT');
 assert.equal(attempts,1);
});
test('provider card status distinguishes verified models from a saved key',()=>{
 const a=source.indexOf('function fixedPersonalProviderStatus('),b=source.indexOf('function renderProviderPicker()',a);
 assert.ok(a>=0&&b>a);
 const state={user:{id:'owner'},fixedProviderDrafts:{owner:'owner',cloudflare:true},savedProviders:{}};
 const status=new Function('S',source.slice(a,b)+';return fixedPersonalProviderStatus')(state);
 assert.equal(status('cloudflare'),'密钥已存 · 待验证');
 state.savedProviders.x={custom:true,verified:true,baseUrl:'https://api.cloudflare.com/client/v4/accounts/123/ai/v1'};
 assert.equal(status('cloudflare'),'已连接');assert.equal(status('you'),'');
});
test('test-and-save persists a new key first, then reuses the saved key even if inference fails',async()=>{
 const calls=[];
 const f=setup(payload=>{calls.push(payload);if(payload.action==='draft-save')return {saved:true,baseUrl:'https://api.you.com/v1'};if(payload.action==='save')throw Error('HTTP 400');return {models:['fixture-model']}});
 f.renderCustomModelEditor('personal');f.openCustomModelEditor(null,false,'you');
 f.get('label','API Key').children[0].value='fixture-token';
 f.get('button','获取模型').onclick();await new Promise(setImmediate);
 const picker=f.get('label','选择模型').children[0];picker.value='fixture-model';picker.onchange();
 f.get('form',undefined).onsubmit({preventDefault(){}});await new Promise(setImmediate);
 assert.deepEqual(calls.map(x=>x.action),['models','draft-save','save']);
 assert.equal(calls[1].apiKey,'fixture-token');assert.equal(calls[2].apiKey,'');
 assert.equal(f.get('label','API Key').children[0].placeholder,'已保存，留空使用');
});
test('Cloudflare HTTP 400 preserves the documented numeric error without exposing raw upstream text',()=>{
 const worker=readFileSync(require('node:path').join(__dirname,'../worker.js'),'utf8');
 const a=worker.indexOf('function classifyModelFailure('),b=worker.indexOf('async function externalModelFailure(',a);
 const classify=new Function(worker.slice(a,b)+';return classifyModelFailure')();
 const failure=classify(400,{errors:[{code:5007,message:'private upstream detail'}]},'cloudflare-workers-ai');
 assert.equal(failure.code,'MODEL_UNAVAILABLE');assert.match(failure.message,/5007/);
 assert.doesNotMatch(failure.message,/private upstream detail/);
});
test('Workers AI receives one system message and alternating turns without dropping saved user content',async()=>{
 const worker=readFileSync(require('node:path').join(__dirname,'../worker.js'),'utf8');
 const a=worker.indexOf('function cloudflareTextHistory('),b=worker.indexOf('function fixedProviderDraftId(',a);
 let captured;
 const invoke=new Function('chatProviderHistory','customUpstream','truncate','CHAT_REPLY_CHARS','validModelIdentifier','verifiedTokenUsage',worker.slice(a,b)+';return callCustomModel')(
  x=>x,async(row,key,body)=>{captured=body;return {choices:[{message:{content:'OK'},finish_reason:'stop'}]}},x=>x,10000,()=>true,()=>null);
 const rows=[{role:'system',content:'clock'},{role:'system',content:'directive'},{role:'user',content:'first unsatisfied turn'},{role:'user',content:'current text'}];
 const result=await invoke({base_url:'https://api.cloudflare.com/client/v4/accounts/'+'1'.repeat(32)+'/ai/v1',protocol:'openai',model_id:'@cf/openai/gpt-oss-20b'},'fixture',rows,128,1000);
 assert.deepEqual(captured.messages,[{role:'system',content:'clock\n\ndirective'},{role:'user',content:'first unsatisfied turn\n\ncurrent text'}]);
 assert.equal(result.content,'OK');assert.equal(captured.max_tokens,128);
 await invoke({base_url:'https://api.you.com/v1',protocol:'openai',model_id:'fixture'},'fixture',rows,128,1000);
 assert.deepEqual(captured.messages,rows);
});
test('8007 preserves the actual classified reason and does not invent a quota error',()=>{
 const worker=readFileSync(require('node:path').join(__dirname,'../worker.js'),'utf8');
 const a=worker.indexOf('function classifyModelFailure('),b=worker.indexOf('async function externalModelFailure(',a);
 const classify=new Function(worker.slice(a,b)+';return classifyModelFailure')();
 assert.match(classify(400,{errors:[{code:8007,message:'Conversation roles must alternate'}]},'cloudflare-workers-ai').message,/角色格式/);
 assert.match(classify(400,{errors:[{code:8007,message:'This model does not support request queuing'}]},'cloudflare-workers-ai').message,/实时调用/);
 assert.match(classify(400,{errors:[{code:8007,message:'unknown secret detail'}]},'cloudflare-workers-ai').message,/未提供可安全展示/);
 assert.doesNotMatch(classify(400,{errors:[{code:8007,message:'unknown secret detail'}]},'cloudflare-workers-ai').message,/secret|额度/);
});
test('an existing verified Cloudflare image connection can discover text models using the same account without typing its secret again',async()=>{
 const id='custom-'+'a'.repeat(28),base='https://api.cloudflare.com/client/v4/accounts/'+'1'.repeat(32)+'/ai/v1';
 const f=setup(undefined,{[id]:{provider:id,model:'@cf/black-forest-labs/flux-1-schnell',outputImages:true,custom:true,verified:true,baseUrl:base}});
 f.renderCustomModelEditor('personal');f.openCustomModelEditor(null,false,true);
 assert.equal(f.get('label','账号 ID').children[0].value,'1'.repeat(32));
 f.get('button','获取模型').onclick();await Promise.resolve();
 assert.equal(f.req().payload.credentialProvider,id);
 assert.equal(f.req().payload.baseUrl,base);
 assert.equal(f.req().payload.apiKey,'');
 assert.equal(f.req().payload.capability,undefined);
});
test('fixed verified account can route different text IDs without changing its original binding; other custom models remain pinned',()=>{
 const worker=readFileSync(require('node:path').join(__dirname,'../worker.js'),'utf8');
 const a=worker.indexOf('function fixedConnectionModel('),b=worker.indexOf('const exposeCustomModel=',a);
 const accepts=new Function('validModelIdentifier','isAudioOnlyModel','fixedProviderDraftKind',worker.slice(a,b)+';return fixedConnectionModel')(m=>typeof m==='string'&&m.length>0,m=>m.includes('whisper'),base=>base.includes('cloudflare.com')?'cloudflare':base==='https://api.you.com/v1'?'you':'');
 const row={model_id:'@cf/black-forest-labs/flux-1-schnell',protocol:'openai',base_url:'https://api.cloudflare.com/client/v4/accounts/'+'1'.repeat(32)+'/ai/v1'};
 assert.equal(accepts(row,'@cf/openai/gpt-oss-20b'),true);
 assert.equal(accepts(row,'@cf/meta/llama-3.1-8b-instruct'),true);
 assert.equal(accepts(row,'@cf/meta/llama-batch'),false);
 assert.equal(accepts(row,'@cf/openai/whisper'),false);
 assert.equal(accepts(row,'openai/gpt-4'),false);
 assert.equal(accepts({...row,base_url:'https://api.openai.com/v1'},'gpt-4'),false);
 assert.equal(accepts(null,'@cf/openai/gpt-oss-20b'),false);
 assert.equal(row.model_id,'@cf/black-forest-labs/flux-1-schnell');
});
test('You.com pasted bearer value is normalized for model discovery without inference',async()=>{
 const worker=readFileSync(require('node:path').join(__dirname,'../worker.js'),'utf8');
 const source=worker.slice(worker.indexOf('function fixedProviderDraftId('),worker.indexOf('/* GigaChat authorization keys'));
 let calls=0;
 const custom=new Function('parseJSON','customModelEndpoint','requireIndependentModelKey','customUpstream','sha','validModelIdentifier','customModelError',source+';return customModelAction')(
  async r=>r,x=>x,(_env,key)=>key,async(_row,key,body)=>{calls++;assert.equal(key,'fixture-token');assert.equal(body,undefined);return {data:[{id:'router/test'}]}},async x=>x,()=>true,Error);
 const you={owner:'owner',baseUrl:'https://api.you.com/v1',protocol:'openai',action:'models'};
 const env={},user={id:'owner'};
 assert.deepEqual(await custom({...you,apiKey:'\u200bBearer fixture-token\u200b'},env,user),{ok:true,models:['router/test']});
 await assert.rejects(custom({...you,apiKey:'Bearer fixture token'},env,user),/格式无效/);
 await assert.rejects(custom({...you,apiKey:'https://api.you.com/mcp'},env,user),/格式无效/);
 await assert.rejects(custom({...you,apiKey:'Bearer fixture-token\r\nX-test: value'},env,user),/格式无效/);
 await assert.rejects(custom({...you,baseUrl:'https://api.openai.com/v1',apiKey:'Bearer fixture-token'},env,user),/格式无效/);
 assert.equal(calls,1);
});
