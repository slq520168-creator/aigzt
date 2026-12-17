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
