const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync(__dirname+'/../worker.js','utf8'),c=fs.readFileSync(__dirname+'/../client.js','utf8');
const part=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j)};
test('OpenRouter Llama Guard is not a chat model in either layer; ordinary and image routes are unchanged',()=>{
 for(const [src,end] of [[w,'function isAudioOnlyModel('],[c,'function isFreeModel(']]){
  const m=new Function(part(src,'function groqModerationModel(',end)+';return groqModerationModel')();
  assert.equal(m('openrouter','meta-llama/llama-guard-4-12b'),true);
  assert.equal(m('openrouter','meta-llama/llama-guard-4-12b:free'),true);
  assert.equal(m('openrouter','meta-llama/llama-3.3-70b-instruct'),false);
  assert.equal(m('groq','openai/gpt-oss-safeguard-20b'),true);
  assert.equal(m('openrouter','black-forest-labs/flux-2-dev'),false);
 }
});
test('automatic visual failover reaches a fourth capable zero-price route with the exact original attachment',async()=>{
 const routes=Array.from({length:4},(_,i)=>({provider:'openrouter',model:'vendor/'+i+':free',key:'vision:'+i}));
 const parts=[{type:'image_url',image_url:{url:'fixture-original'}}],messages=[{role:'user',content:'原始问题'}];
 const attempted=[];
 const h=new Function('visionRoutePerformance','freeRouteStates','visionAttemptRoutes','chatOutputBudget','callExternal','freeRouteFailure','freeRouteRecover',
  part(w,'async function autoFreeAttachmentReply(','function legacyQueryPrompt')+';return autoFreeAttachmentReply')(
  new Map(),async()=>new Map(),()=>routes,()=>1000,async(p,m,k,input,allowed,t,b,stream,oi,io,attachments)=>{
   assert.strictEqual(attachments,parts);assert.strictEqual(input,messages);attempted.push(m);
   if(attempted.length<4)throw Object.assign(Error('failed'),{code:'UPSTREAM_EMPTY'});
   return {content:'answer'};
  },async()=>{},async()=>{});
 const out=await h({}, {parts,visionOnly:true,candidates:routes.map(x=>x.model)},messages,'standard',null,()=>45000);
 assert.equal(out.content,'answer');assert.deepEqual(attempted,routes.map(x=>x.model));
});
test('vision failover leaves time for another route after an ambiguous quota error and consecutive timeouts',async()=>{
 const routes=Array.from({length:4},(_,i)=>({provider:'openrouter',model:'vendor/'+i+':free',key:'vision:'+i}));
 const parts=[{type:'image_url',image_url:{url:'data:image/webp;base64,AA=='}}];
 const messages=[{role:'user',body:'前一条消息'},{role:'assistant',body:'前一条回复'},{role:'user',body:'请分析原图'}];
 const attempts=[],output=[];
 let timeLeft=22500;
 const run=new Function('visionRoutePerformance','freeRouteStates','visionAttemptRoutes','chatOutputBudget','callExternal','freeRouteFailure','freeRouteRecover',
  part(w,'async function autoFreeAttachmentReply(','function legacyQueryPrompt')+';return autoFreeAttachmentReply')(
  new Map(),async()=>new Map(),()=>routes,()=>512,async(_p,model,_k,history,_allow,_timeout,_tokens,_delta,_images,_only,attachments,deadline)=>{
   assert.strictEqual(history,messages);assert.strictEqual(attachments,parts);
   attempts.push(model);
   if(attempts.length===1)throw Object.assign(Error('quota scope unknown'),{code:'QUOTA',upstreamStatus:429});
   if(attempts.length<4){timeLeft-=deadline;throw Object.assign(Error('timeout'),{code:'UPSTREAM_NETWORK'});}
   assert.ok(deadline>=4500);
   return {content:'识图完成'};
  },async()=>{},async()=>{});
 const result=await run({}, {parts,visionOnly:true},messages,'standard',text=>output.push(text),()=>timeLeft);
 assert.equal(result.content,'识图完成');assert.deepEqual(output,['识图完成']);
 assert.deepEqual(attempts,routes.map(x=>x.model));
});
test('a repeatedly failing sole named vision route runs after the generic free router',()=>{
 const order=new Function(part(w,'function visionAttemptRoutes(','async function autoFreeAttachmentReply(')+';return visionAttemptRoutes')();
 const now=Date.now(),model='vendor/unhealthy:free';
 const plan={visionOnly:true,candidates:[model,'openrouter/free'],parts:[{type:'image_url'}]};
 const state=new Map([['vision:'+model,{cool_until:now-1,failures:3}]]);
 assert.deepEqual(order(plan,state,now,()=>0).map(route=>route.model),['openrouter/free',model]);
});
test('an empty vision stream loses priority for the next request without placing a shared hold',async()=>{
 const calls=[],pool=new Map(),routes=['vendor/first:free','vendor/second:free'];
 const run=new Function('freeRouteStates','callExternal','chatOutputBudget','freeRouteRecover','freeRouteFailure',
  part(w,'const visionRoutePerformance=','function legacyQueryPrompt')+';return autoFreeAttachmentReply')(
  async()=>pool,async(_provider,model)=>{
   calls.push(model);
   if(model===routes[0])throw Object.assign(Error('empty successful HTTP stream'),{code:'UPSTREAM_EMPTY'});
   return {content:'complete'};
  },()=>512,async()=>{},async()=>assert.fail('an empty response is not a shared hold'));
 const plan={visionOnly:true,candidates:routes,parts:[{type:'image_url'}]},messages=[{role:'user',body:'识图'}];
 assert.equal((await run({},plan,messages,'standard',null,()=>45000)).content,'complete');
 assert.equal((await run({},plan,messages,'standard',null,()=>45000)).content,'complete');
 assert.deepEqual(calls,[routes[0],routes[1],routes[1]]);
});
function textRoute(routes,fetch,buildGroq){
 const source=part(w,'const SITE_AUTO_TEXT=','/* Reuse the site');
 return new Function('chatProviderHistory','freeRouteStates','freeSources','automaticFreeSources','chatOutputBudget','groqRequestPlan','groqTotalBudget','groqReasoning','fetch','freeRouteFailure','freeRouteRecover','verifiedTokenUsage','measuredUsageBilling','confirmedWebSearch','truncate','CHAT_REPLY_CHARS','replyWasLimited','readChatCompletionStream',source+
 ';return (env,m)=>freeText(env,m,"general","free:auto",40000,false,"standard",true,true,true,null,null,null,null,null,SITE_AUTO_TEXT)')(
 m=>m,async()=>new Map(),()=>routes,async()=>routes,()=>1200,buildGroq,()=>7000,()=>({}),fetch,async()=>{},async()=>{},()=>null,()=>null,()=>false,x=>x,100000,()=>false,async()=>({content:'ok'}));
}
test('automatic text does not end after six definite model refusals while a seventh authorized route is available',async()=>{
 const routes=Array.from({length:7},(_,i)=>({id:'fixture'+i,key:'authorized',model:'m'+i,ms:1000,endpoint:'fixture'+i}));
 let called=0;
 const h=textRoute(routes,async()=>++called<7?new Response(null,{status:503}):Response.json({choices:[{message:{content:'ok'}}]}));
 assert.equal((await h({},[{role:'user',content:'question'}])).content,'ok');assert.equal(called,7);
});
test('automatic Groq sends the original history untouched and leaves provider rejection to the fallback chain',async()=>{
 const messages=[{role:'user',content:'prior'},{role:'assistant',content:'prior reply'.repeat(2000)},{role:'user',content:'original question'}];
 const h=textRoute([{id:'groq',key:'authorized',model:'openai/gpt-oss-20b',ms:1000,endpoint:'fixture'}],
  async(_,init)=>{const p=JSON.parse(init.body);assert.deepEqual(p.messages,messages);assert.ok(!("max_completion_tokens" in p)&&!("max_tokens" in p));return new Response('mock stream')},
  ()=>{throw Error('model history must not go through the local truncating planner');});
 assert.equal((await h({},messages)).content,'ok');
});
test('all automatic attachment failures produce one terminal notice without upstream details',async()=>{
 const routes=['first','second'].map(model=>({provider:'openrouter',model,key:model}));
 const parts=[{type:'image_url',image_url:{url:'fixture'}}],failure=Object.assign(Error('internal provider detail'),{code:'UPSTREAM_EMPTY'});
 let sent=0;const output=[];
 const h=new Function('visionRoutePerformance','freeRouteStates','visionAttemptRoutes','chatOutputBudget','callExternal','freeRouteFailure','freeRouteRecover',
  part(w,'async function autoFreeAttachmentReply(','function legacyQueryPrompt')+';return autoFreeAttachmentReply')(
  new Map(),async()=>new Map(),()=>routes,()=>512,async()=>{sent++;throw failure},async()=>{},async()=>{});
 await assert.rejects(h({}, {parts,visionOnly:true,candidates:['first','second']},[],'standard',x=>output.push(x),()=>45000),e=>{
  assert.equal(e.message,'这次没收到回复，原消息和附件已保留。');
  assert.equal(e.code,'FREE_FALLBACK_FAILED');assert.equal(e.cause,failure);return true;
 });
 assert.equal(sent,2);assert.deepEqual(output,[]);
});
