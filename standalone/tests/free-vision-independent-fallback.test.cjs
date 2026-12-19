const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs');
const w=fs.readFileSync(require.resolve('../worker.js'),'utf8'),c=fs.readFileSync(require.resolve('../client.js'),'utf8');
test('only an explicit free-mode choice enables Gemini fallback and it receives no chat history',async()=>{
 const sent=[];
 const start=w.indexOf('async function dedicatedBackupRoutes('),end=w.indexOf('async function requireSiteZai(',start);
 const names={recoverableFreeRoute:()=>true,verifiedSiteZaiModels:async()=>[{id:'glm-4.6v-flash',inputImages:true}],requireSiteGemini:async()=> 'site-free-google',adminRoutingAllowed:async()=>true,readSiteGeminiState:async()=>null,SITE_GEMINI_MODEL:'gemini-3.5-flash-lite',callExternal:async(...args)=>{sent.push(args);return {content:'红色'}}};
 const run=new Function(...Object.keys(names),w.slice(start,end)+';return dedicatedBackup')(...Object.values(names));
 const base={provider:'site-zai',model:'glm-4.6v-flash',chatMode:'free',geminiFreeConsent:'18plus-media-v2'}, history=[{role:'user',body:'private past'},{role:'user',body:'current'}],parts=[{type:'image_url',image_url:{url:'data:image/png;base64,YQ=='}}], first=Object.assign(Error('429'),{code:'RATE_LIMIT'});
 const attempt=body=>run({}, {},body,history,parts,'standard',()=>35000,null,first,'current',1);
 await assert.rejects(attempt(base),{code:'FREE_FALLBACK_FAILED'});
 await assert.rejects(attempt({...base,geminiFreeBackupConsent:true,chatId:'existing'}),{code:'FREE_FALLBACK_FAILED'});
 assert.equal(sent.length,0);
 assert.equal((await attempt({...base,geminiFreeBackupConsent:true})).content,'红色');
 assert.deepEqual(sent[0].slice(0,4),['gemini','gemini-3.5-flash-lite','site-free-google',[{role:'user',body:'current'}]]);
 assert.equal(sent[0][10],parts);
 assert.match(c,/:free-backup/);
});
test('Aion attempts Gemini only with existing explicit consent, and preserves confirmed daily quota if no backup answers',async()=>{
 const sent=[];
 const start=w.indexOf('async function dedicatedBackupRoutes('),end=w.indexOf('async function requireSiteZai(',start);
 const names={recoverableFreeRoute:()=>true,verifiedSiteZaiModels:async()=>[],requireSiteGemini:async()=> 'site-free-google',adminRoutingAllowed:async()=>true,readSiteGeminiState:async()=>null,SITE_GEMINI_MODEL:'gemini-3.5-flash-lite',dedicatedPlainText:()=>true,callExternal:async(...args)=>{sent.push(args);return {content:'OK'}}};
 const run=new Function(...Object.keys(names),w.slice(start,end)+';return dedicatedBackup')(...Object.values(names));
 const status=Object.assign(Error('Aion 今日 Token 额度已达上限'),{code:'QUOTA',limitKind:'aion_daily_tokens'});
 const base={provider:'site-aion',chatMode:'free',geminiFreeConsent:'18plus-media-v2'};
 const attempt=body=>run({}, {}, body, [{role:'user',body:'private past'}], [],'standard',()=>35000,null,status,'current');
 await assert.rejects(attempt(base),err=>err===status);
 await assert.rejects(attempt({...base,geminiFreeBackupConsent:true,chatId:'existing'}),err=>err===status);
 assert.equal(sent.length,0);
 assert.equal((await attempt({...base,geminiFreeBackupConsent:true})).content,'OK');
 assert.deepEqual(sent[0].slice(0,4),['gemini','gemini-3.5-flash-lite','site-free-google',[{role:'user',body:'current'}]]);
 const classify=new Function(w.slice(w.indexOf('function classifyModelFailure('),w.indexOf('async function externalModelFailure('))+';return classifyModelFailure')();
 const providerBody={error:{message:'Daily token limit exceeded.'}};
 assert.equal(classify(429,providerBody,'site-aion').limitKind,'aion_daily_tokens');
 assert.equal(classify(429,providerBody,'site-zai').code,'LIMIT_UNKNOWN');
 assert.equal(classify(429,{},'site-aion').code,'LIMIT_UNKNOWN');
});
test('an explicit new opt-in backs up later free text without relaying previous messages, attachments or project context',async()=>{
 const sent=[];
 const start=w.indexOf('async function dedicatedBackupRoutes('),end=w.indexOf('async function requireSiteZai(',start);
 let googleEnabled=true, googleCooldown=0;
 const names={
  recoverableFreeRoute:()=>true,verifiedSiteZaiModels:async()=>[],siteAionKey:async()=>null,
  requireSiteGemini:async()=> 'site-free-google',adminRoutingAllowed:async(_env,_scope,id)=>googleEnabled||!id.startsWith('site-gemini:'),
  readSiteGeminiState:async()=>({cool_until:googleCooldown}),SITE_AION:{id:'aion-labs/aion-2.0'},
  SITE_GEMINI_MODEL:'gemini-3.5-flash-lite',dedicatedPlainText:()=>true,
  callExternal:async(...args)=>{sent.push(args);return {content:'继续正常'}}
 };
 const run=new Function(...Object.keys(names),w.slice(start,end)+';return dedicatedBackup')(...Object.values(names));
 const err=Object.assign(Error('timeout'),{code:'UPSTREAM_NETWORK'});
 const base={provider:'site-aion',chatMode:'free',chatId:'existing',message:'  第二条  ',geminiFreeConsent:'18plus-media-v2',geminiFreeBackupConsent:'current-text-v1'};
 const img={type:'image_url',image_url:{url:'data:image/png;base64,YQ=='}};
 const attempt=(patch={},parts=[])=>run({}, {},{...base,...patch},[{role:'user',body:'previous history'}],parts,'standard',()=>35000,null,err,'including hidden context');
 for(const patch of [
  {geminiFreeBackupConsent:true},{geminiFreeBackupConsent:undefined},{geminiFreeConsent:undefined},
  {chatMode:'auto'},{chatMode:'personal'},{projectId:'project'},{continueFrom:'assistant-message'},
  {attachments:['previous-image']},{videoEvidence:{}},{outputImages:true},{imageOnly:true},
  {message:' '},{chatId:undefined},{provider:'site-gemini'},
 ])await assert.rejects(attempt(patch));
 await assert.rejects(attempt({},[img]));
 googleEnabled=false;await assert.rejects(attempt());
 googleEnabled=true;googleCooldown=Date.now()+60000;await assert.rejects(attempt());
 assert.equal(sent.length,0);
 googleCooldown=0;
 for(const provider of ['site-aion','site-zai'])assert.equal((await attempt({provider})).content,'继续正常');
 assert.equal(sent.length,2);
 for(const args of sent){
  assert.deepEqual(args.slice(0,4),['gemini','gemini-3.5-flash-lite','site-free-google',[{role:'user',body:'第二条'}]]);
  assert.deepEqual(args[10],[]);
 }
 assert.match(c,/sessionStorage\.setItem\(textKey,freeBox\.checked/);
 assert.match(c,/geminiFreeBackupConsent=firstTurn\?true:"current-text-v1"/);
 assert.match(c,/\{geminiFreeBackupConsent\}:\{\}/);
});
