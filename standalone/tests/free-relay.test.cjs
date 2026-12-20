const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync(__dirname+'/../worker.js','utf8'),c=fs.readFileSync(__dirname+'/../client.js','utf8');
function setup(calls){
 return new Function('verifiedSiteZaiModels','adminRoutingAllowed','requireSiteGemini','readSiteGeminiState','SITE_GEMINI_MODEL','callExternal','siteZaiKey','chatOutputBudget',w.slice(w.indexOf('function recoverableFreeRoute'),w.indexOf('async function requireSiteZai'))+';return dedicatedBackup')(
 async()=>[{id:'text'},{id:'vision',inputImages:true}],async()=>true,async()=>'google',async()=>null,'gemini',
 async(p,m,k,messages,a,b,d,e,f,g,parts)=>{calls.push({p,m,k,messages,parts});return {content:m==='text'?'':'完整回复'}},()=>'zai',()=>512);
}
const imgs=[1,2].map(n=>({type:'image_url',image_url:{url:String(n)}})),msgs=[{role:'user',body:'颜色'}];
test('free Gemini region/limit/timeout uses verified vision preserving images',async()=>{
 for(const code of ['GEMINI_PRECONDITION','MODEL_COOLDOWN','RATE_LIMIT','UPSTREAM_EMPTY','UPSTREAM_NETWORK']){
 const calls=[];const result=await setup(calls)(null,{}, {provider:'site-gemini',chatMode:'free'},msgs,imgs,'standard',()=>30000,null,{code});
 assert.equal(result.content,'完整回复');assert.deepEqual(calls,[{p:'site-zai',m:'vision',k:'zai',messages:msgs,parts:imgs}]);
 }
});
test('no implicit Google, paid route, PDF or history replay',async()=>{
 const calls=[],run=setup(calls),b={provider:'site-zai',model:'vision',chatMode:'free'},err={code:'RATE_LIMIT'};
 for(const body of [b,{...b,chatId:'old',geminiFreeConsent:'18plus-media-v2'},{...b,chatMode:'personal'}])await assert.rejects(run(null,{},body,msgs,imgs,'standard',()=>30000,null,err));
 await assert.rejects(run(null,{},b,msgs,[{type:'file'}],'standard',()=>30000,null,err));
 assert.equal(calls.length,0);
 await run(null,{},{...b,geminiFreeConsent:'18plus-media-v2',geminiFreeBackupConsent:true},msgs,imgs,'standard',()=>30000,null,err,'本轮');
 assert.deepEqual(calls[0].messages,[{role:'user',body:'本轮'}]);
});
test('terminal status contains no upstream diagnostic or retry prompt',()=>{
 const code=c.slice(c.indexOf('  const exhausted=submittedMode'),c.indexOf('  const routerBilling=',c.indexOf('  const exhausted=submittedMode')));
 for(const mode of ['free','auto']){
 const status={};new Function('requestChatMode','automaticTurn','status','const e={code:"FREE_FALLBACK_FAILED",savedTurn:{userMessageId:"id"}},submittedMode="text",workTurn=false,isImageMessage=false,videoTurn=false,chatRetryState=()=>null,bubble={append(){}},flashError=()=>{};'+code)(mode,mode==='auto',status);
 assert.equal(status.textContent,'原消息已保留。');
 }
});
