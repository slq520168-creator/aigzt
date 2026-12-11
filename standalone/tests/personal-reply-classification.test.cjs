const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8');
const cut=(a,b)=>w.slice(w.indexOf(a),w.indexOf(b,w.indexOf(a)));
const model={base_url:'https://api.cloudflare.com/client/v4/accounts/fixture/ai/v1',protocol:'openai',model_id:'@cf/openai/gpt-oss-120b'};
function custom(payload){
 return new Function('chatProviderHistory','customUpstream','truncate','CHAT_REPLY_CHARS','validModelIdentifier','verifiedTokenUsage','customModelError',cut('function cloudflareTextHistory(','function fixedProviderDraftId(')+';return callCustomModel')(
  x=>x,async()=>payload,(s,n)=>s.slice(0,n),10000,()=>true,()=>null,(message,status,code)=>Object.assign(Error(message),{status,code}));
}
const messages=[{role:'user',content:'中国明星辛芷蕾图片网站'}];
test('personal custom chat preserves explicit provider refusal and distinguishes empty response',async()=>{
 const call=payload=>custom(payload)(model,'fixture',messages,128,1000,true);
 assert.equal((await call({choices:[{message:{content:'公开照片来源可查询正规媒体。'},finish_reason:'stop'}]})).content,'公开照片来源可查询正规媒体。');
 assert.equal((await call({choices:[{message:{refusal:'provider refusal'},finish_reason:'stop'}]})).content,'provider refusal');
 const filtered=await call({choices:[{message:{content:null},finish_reason:'content_filter'}]});
 assert.match(filtered.content,/内容安全规则/);assert.equal(filtered.incomplete,false);
 await assert.rejects(call({choices:[{message:{content:''},finish_reason:'stop'}]}),{code:'UPSTREAM_EMPTY'});
 await assert.rejects(custom({choices:[{finish_reason:'content_filter'}]})(model,'fixture',messages,128,1000),{code:'UPSTREAM_EMPTY'});
});
test('personal non-streaming reply preserves refusal while other routes keep original behavior',async()=>{
 const src=cut('async function callExternal(','// Storage uploads retain bounded protection');
 let payload={choices:[{message:{refusal:'explicit refusal'},finish_reason:'stop'}]};
 const call=new Function('requireModelId','HOSTS','providerModelIsFree','chatProviderHistory','fetch','replyMedia','verifiedTokenUsage','truncate','replyWasLimited','CHAT_REPLY_CHARS','measuredUsageBilling','confirmedWebSearch',src+';return callExternal')(
 ()=>{}, {openrouter:{host:'example.invalid',path:'/chat'}},()=>true,x=>x,
 async()=>Response.json(payload),
 text=>({content:text,images:[],add(){}}),()=>null,(s,n)=>s.slice(0,n),()=>false,10000,()=>null,()=>false);
 const args=['openrouter','fixture','fixture-key-12345',messages,true,15000,128,null,false,false,[],1000,false];
 assert.equal((await call(...args,{personalChat:true})).content,'explicit refusal');
 await assert.rejects(call(...args,{personalChat:false}),{code:'UPSTREAM_EMPTY'});
 payload={error:{message:'private upstream detail'}};
 await assert.rejects(call(...args,{personalChat:true}),e=>e.code==='UPSTREAM_ERROR'&&!e.message.includes('private upstream detail'));
});
test('public information instruction is scoped to ordinary personal chat and preserves safety and source honesty',()=>{
 assert.match(w,/if\(resourceMode==="personal"&&mode==="general"&&!deepCtx&&!body\.outputImages&&!body\.imageOnly&&!continuation\)messages\.unshift/);
 assert.match(w,/缺少实时证据不等同于内容安全限制/);
 assert.match(w,/确有适用安全限制时，遵守限制/);
 assert.match(w,/不编造链接/);
 assert.match(w,/personalChat:resourceMode==="personal"/);
});

test('personal custom HTTP 200 error envelope is not an empty successful reply',async()=>{
 const fn=new Function('customModelEndpoint','personalModelFetch','customModelError',cut('async function customUpstream(','// Workers AI chat templates')+';return customUpstream')(
  x=>x,async()=>Response.json({error:{message:'private upstream detail'}}),(message,status,code)=>Object.assign(Error(message),{status,code}));
 await assert.rejects(fn(model,'fixture',{model:model.model_id}),e=>e.code==='UPSTREAM_ERROR'&&!e.message.includes('private upstream detail'));
});
