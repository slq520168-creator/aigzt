const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8'),c=fs.readFileSync('standalone/client.js','utf8');
const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const model="aion-labs/aion-2.0";
test('only a free text selection can reach the authenticated site Aion handler',()=>{
 const err=(m,status)=>Object.assign(Error(m),{status}); 
 const guard=Function('SITE_AION','workError',part(w,'function checkChatResourceMode','function validDirectiveMode')+';return checkChatResourceMode')({id:model},err);
 assert.equal(guard({chatMode:'free',model},'site-aion'),'free');
 for(const invalid of [{chatMode:'auto'},{chatMode:'personal'},{apiKey:'test'},{deepWork:{}},{allowPaid:true},{model:'aion-labs/aion-3.5'}])assert.throws(()=>guard({chatMode:'free',model,...invalid},'site-aion'),{code:'MODEL_RESOURCE_ISOLATION'});
 for(const invalid of [{imageOnly:true},{outputImages:true},{attachments:[{}]},{videoEvidence:{}}])assert.throws(()=>guard({chatMode:'free',model,...invalid},'site-aion'),{code:'ATTACHMENT_UNSUPPORTED'});
 assert.match(w,/requireUser\(user\);\s+const body=parsedBody/);
 assert.match(w,/else if\(siteAion\)\{\s+const routes=[^\n]+;\s+const firstResponseMs=[^\n]+;\s+try\{\s+if\(primaryUnavailable\)throw primaryUnavailable;\s+if\(!aionCredential\)throw [^\n]+;\s+result=await \(dedicatedPlainText\(body\)\?callDedicatedFreeText:callExternal\)\("site-aion",model,aionCredential/);
 assert.doesNotMatch(part(w,'function freeSources','async function readSiteGeminiState'),/AION_API_KEY|site-aion/);
});
test('availability remains bound to the verified Cloudflare secret; no probe for unknown keys',async()=>{
 const run=Function('EXTERNAL_EVALUATION','evaluationRecord',part(w,'const SITE_AION=','function siteZaiModel')+';return siteAionKey')([{id:'aion'}],async(_env,_config,key)=>key==='confirmed'?{model,verified:true,chatStatus:200}:null);
 assert.equal(await run({AION_API_KEY:'confirmed'}),'confirmed');
 assert.equal(await run({AION_API_KEY:'other'}),null);
 assert.equal(await run({}),null);
});
test('picker categorizes the route only as free',()=>{
 const scope=Function('modelRoute',part(c,'function dedicatedFreeChoice','function personalFreeChoice')+part(c,'function modelCatalogScope','function modelMatches')+';return modelCatalogScope')(m=>m.provider);
 assert.equal(scope({provider:'site-aion',id:model}),'free');
 assert.equal(scope({provider:'site-aion',id:'aion-labs/aion-3.5'}),'personal');
});
