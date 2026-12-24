const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{createHash}=require('node:crypto');
const worker=fs.readFileSync('standalone/worker.js','utf8');
function snippet(start,end){return worker.slice(worker.indexOf(start),worker.indexOf(end,worker.indexOf(start)))}
test('fixed provider catalog coalesces identical requests and isolates accounts and credentials',async()=>{
 const request=new Function('sha','customModelError',snippet('const fixedCatalogCache=','async function customModelAction')+';return fixedCatalogRequest')(async s=>createHash('sha256').update(s).digest('hex'),Error);
 let calls=0;const load=async()=>{calls++;return {models:['fixture']}};
 const args=[{id:'alice'},'https://api.you.com/v1','openai','text','key-a',load];
 assert.deepEqual(await Promise.all([request(...args),request(...args)]),[{models:['fixture']},{models:['fixture']}]);
 await request(...args);assert.equal(calls,1);
 await request({...args[0],id:'bob'},...args.slice(1));await request(...args.slice(0,4),'key-b',load);assert.equal(calls,3);
 let failed=0;const bad=()=>{failed++;throw Object.assign(Error('quota'),{retrySeconds:600})};
 await assert.rejects(request(...args.slice(0,4),'key-c',bad));await assert.rejects(request(...args.slice(0,4),'key-c',bad));assert.equal(failed,1);
});
test('statistics snapshots coalesce and cache without writing D1',async()=>{
 const cache=new Function('response','fail',snippet('const adminStatisticsCache=','async function adminOverview')+';return cachedAdminStatistics')((d,s=200)=>Response.json(d,{status:s}),(e,s)=>Response.json({error:e},{status:s}));
 let calls=0;const env={DB:{}},load=async()=>{calls++;return Response.json({ok:true,total:8})};
 const responses=await Promise.all([cache(env,'usage',load),cache(env,'usage',load)]);
 assert.equal((await responses[0].json()).total,8);assert.equal((await responses[1].json()).total,8);await cache(env,'usage',load);assert.equal(calls,1);
 let failures=0;const bad=async()=>{failures++;throw Error('unavailable')};
 assert.equal((await cache(env,'bad',bad)).status,503);assert.equal((await cache(env,'bad',bad)).status,503);assert.equal(failures,1);
});
test('provider throttling prevents a second real fetch during Retry-After',async()=>{
 const fn=new Function('fetch','customModelError',snippet('const personalProviderCooldown=','async function callCloudflarePersonalImage')+';return personalModelFetch');
 let calls=0;const fetch=fn(async()=>{calls++;return new Response('',{status:429,headers:{'retry-after':'120'}})},(message,status,code)=>Object.assign(Error(message),{status,code}));
 const init={headers:{authorization:'Bearer isolated-test'}};
 assert.equal((await fetch('https://api.you.com/v1/models',init)).status,429);
 await assert.rejects(fetch('https://api.you.com/v1/chat/completions',init),{code:'UPSTREAM_COOLDOWN'});assert.equal(calls,1);
 await fetch('https://api.you.com/v1/models',{headers:{authorization:'Bearer different-key'}});assert.equal(calls,2);
});
test('a provider 429 without Retry-After does not impose a local cooldown',async()=>{
 const fn=new Function('fetch','customModelError',snippet('const personalProviderCooldown=','async function callCloudflarePersonalImage')+';return personalModelFetch');
 let calls=0;const fetch=fn(async()=>{calls++;return new Response('',{status:429})},(message,status,code)=>Object.assign(Error(message),{status,code}));
 const init={headers:{authorization:'Bearer isolated-test-no-delay'}};
 assert.equal((await fetch('https://api.you.com/v1/models',init)).status,429);
 assert.equal((await fetch('https://api.you.com/v1/chat/completions',init)).status,429);
 assert.equal(calls,2);
});
test('Cloudflare capacity, paid-plan and quota errors remain distinct',()=>{
 const classify=new Function(snippet('function classifyModelFailure','async function externalModelFailure')+';return classifyModelFailure')();
 const classifyCode=(status,code)=>classify(status,{errors:[{code}]},'cloudflare-workers-ai');
 assert.equal(classifyCode(403,5035).code,'MODEL_PAID_PLAN');
 assert.equal(classifyCode(429,3040).code,'CAPACITY');
 assert.equal(classifyCode(429,3036).limitKind,'cloudflare_daily_neurons');
});
test('Cloudflare paid-only models are excluded from the catalogue and cannot reuse a saved connection',()=>{
 const start=worker.indexOf('const CF_PAID_ONLY_MODELS=');
 const end=worker.indexOf('const exposeCustomModel=',start);
 const helpers=new Function('validModelIdentifier','isAudioOnlyModel','fixedProviderDraftKind',worker.slice(start,end)+';return {CF_PAID_ONLY_MODELS,fixedConnectionModel}')(()=>true,()=>false,()=> 'cloudflare');
 const row={base_url:'https://api.cloudflare.com/client/v4/accounts/fixture/ai/v1',protocol:'openai',model_id:'@cf/zai-org/glm-5.3'};
 assert.equal(helpers.CF_PAID_ONLY_MODELS.size,9);
 for(const model of helpers.CF_PAID_ONLY_MODELS)assert.equal(helpers.fixedConnectionModel(row,model),false);
 for(const model of ['@cf/zai-org/glm-4.7-flash','@cf/black-forest-labs/flux-2-dev','@cf/black-forest-labs/flux-2-klein-4b'])assert.equal(helpers.fixedConnectionModel(row,model),true);
 assert.match(worker,/!CF_PAID_ONLY_MODELS\.has\(id\)/);
 assert.match(worker,/CF_PAID_ONLY_MODELS\.has\(row\.model_id\)/);
 const client=fs.readFileSync('standalone/client.js','utf8');
 assert.match(client,/!cloudflarePaidOnly\(m\.provider,m\.id\)/);
 assert.match(client,/if\(cloudflarePaidOnly\(provider,model\)\|\|groqModerationModel\(provider,model\)\)return false/);
});
test('Cloudflare nested and string error codes preserve actual reason without guessing a balance',()=>{
 const classify=new Function(snippet('function classifyModelFailure','async function externalModelFailure')+';return classifyModelFailure')();
 assert.equal(classify(429,{error:{errors:[{code:'3040'}]}},'cloudflare-workers-ai').code,'CAPACITY');
 assert.equal(classify(429,{error:{code:'3036'}},'cloudflare-workers-ai').limitKind,'cloudflare_daily_neurons');
 assert.equal(classify(429,{},'cloudflare-workers-ai').code,'LIMIT_UNKNOWN');
 assert.match(classify(429,{},'cloudflare-workers-ai').message,/未自动重试/);
});

test('Cloudflare directory uses bounded 50-item pages, rejects paid or batch IDs and stops on rate limit',async()=>{
 const run=new Function('personalModelFetch','externalModelFailure','customModelError','validModelIdentifier','CF_PAID_ONLY_MODELS',snippet('async function loadCloudflareTextDirectory','const fixedCatalogCache=')+';return loadCloudflareTextDirectory');
 const calls=[],fake=(id)=>({name:id,task:{name:'Text Generation'}});
 const fetcher=async(url)=>{const p=new URL(url).searchParams;calls.push(p.get('page'));assert.equal(p.get('per_page'),'50');const page=Number(p.get('page'));return Response.json({success:true,result:page===1?[fake('@cf/a/one'),fake('@cf/a/paid'),fake('@cf/a/test-batch')]:[fake('@cf/a/two')],result_info:{total_count:51}})};
 const fn=run(fetcher,()=>Error('http'),Error,()=>true,new Set(['@cf/a/paid']));
 assert.deepEqual(await fn('https://api.cloudflare.com/client/v4/accounts/fixture/ai/v1','fixture'),{ok:true,models:['@cf/a/one','@cf/a/two'],partial:false});
 assert.deepEqual(calls,['1','2']);
 let attempts=0;const limited=run(async()=>{attempts++;return new Response('',{status:429})},()=>Error('quota'),Error,()=>true,new Set());
 await assert.rejects(limited('https://api.cloudflare.com/client/v4/accounts/fixture/ai/v1','fixture'),/quota/);assert.equal(attempts,1);
});
test('Cloudflare favorites and image options reuse existing verified credentials without binding',()=>{
 const client=fs.readFileSync('standalone/client.js','utf8'),start=client.indexOf('function allModels(){'),end=client.indexOf('function hasFreeAccess',start);
 const saved={provider:'custom-one',model:'@cf/a/one',baseUrl:'https://api.cloudflare.com/a',verified:true,custom:true};
 const S={savedProviders:{'custom-one':saved},connected:{},freeModels:[],sharedFreeModels:[],remoteModels:[],freeTierModels:[]};
 const tiers={'@cf/a/image':{label:'Image'},'@cf/a/image2':{label:'Image 2'}};
 const favorites=[{model:{provider:'custom-one',id:'@cf/a/favorite',type:'text'}},{model:{provider:'custom-one',id:'@cf/a/paid',type:'text'}},{model:{provider:'missing',id:'@cf/a/old',type:'text'}}];
 const result=new Function('S','CF_IMAGE_TIERS','fixedPersonalCatalogKind','readFavorites','cloudflarePaidOnly','cloudflareCatalogImage','retiredVideoModel','modelRoute','groqModerationModel',client.slice(start,end)+';return allModels()')(S,tiers,s=>s?.verified?'cloudflare':'',()=>favorites,(p,id)=>id==='@cf/a/paid',(p,id)=>Object.hasOwn(tiers,id),()=>false,m=>m.provider,()=>false);
 assert.equal(result.filter(m=>m.provider==='custom-one'&&m.outputImages).length,2);
 assert.equal(result.find(m=>m.id==='@cf/a/favorite').catalogOnly,true);
 assert.ok(!result.some(m=>m.id==='@cf/a/paid'||m.id==='@cf/a/old'));
 assert.match(client,/refreshConnectedModelCatalog\(name,true\)/);
 assert.match(worker,/if\(customCloudImage&&body.cloudImageSize==="max"/);
});

test('Cloudflare 4006 needs explicit quota or capacity evidence',()=>{
 const classify=new Function(snippet('function classifyModelFailure','async function externalModelFailure')+';return classifyModelFailure')();
 const cf=classify(429,{errors:[{code:4006,message:'you have used up your daily free allocation of 10,000 neurons'}]},'cloudflare-workers-ai');
 assert.equal(cf.code,'QUOTA');assert.equal(cf.limitKind,'cloudflare_daily_neurons');assert.match(cf.message,/实际用量及恢复时间以 Cloudflare 为准/);
 assert.equal(classify(429,{error:{code:'4006'}},'cloudflare-workers-ai').code,'LIMIT_UNKNOWN');
 assert.equal(classify(429,{errors:[{code:4006,message:'Capacity temporarily exceeded, please try again.'}]},'cloudflare-workers-ai').code,'CAPACITY');
 assert.equal(classify(429,{error:{errors:[{code:'4006',message:'backend capacity exceeded'}]}},'cloudflare-workers-ai').code,'CAPACITY');
 assert.equal(classify(429,{errors:[{code:4006,message:'rate limit exceeded'}]},'cloudflare-workers-ai').code,'RATE_LIMIT');
 assert.equal(classify(429,{errors:[{code:3040}]},'cloudflare-workers-ai').code,'CAPACITY');
 assert.equal(classify(403,{errors:[{code:5035}]},'cloudflare-workers-ai').code,'MODEL_PAID_PLAN');
 assert.notEqual(classify(429,{error:{code:4006}},'openrouter').code,'QUOTA');
 const client=fs.readFileSync('standalone/client.js','utf8');assert.match(client,/cloudflareQuota\?"Cloudflare 免费额度暂不可用。原消息已保留"/);
});

test('Groq moderation models are not presented as chat models and rate limits are not context failures',()=>{
 const model=new Function(snippet('function groqModerationModel','function isAudioOnlyModel')+';return groqModerationModel')();
 assert.equal(model('groq','openai/gpt-oss-safeguard-20b'),true);assert.equal(model('groq','openai/gpt-oss-20b'),false);
 const classify=new Function(snippet('function classifyModelFailure','async function externalModelFailure')+';return classifyModelFailure')();
 assert.equal(classify(413,{error:{message:'Request too large on tokens per minute (TPM)'}},'groq').code,'RATE_LIMIT');
 assert.equal(classify(413,{error:{message:'maximum context length exceeded'}},'groq').code,'CAPACITY');
 assert.equal(classify(413,{},'groq').code,'UPSTREAM_ERROR');
 assert.match(worker,/if\(classified413\)throw classified413/);
 const client=fs.readFileSync('standalone/client.js','utf8');assert.match(client,/groqModerationModel\(requestProvider,requestModel\)/);assert.match(client,/routerBilling\?"个人模式 · OpenRouter 拒绝本次请求/);
});

test('automatic vision admits currently documented zero-price image models, not just previous successes',()=>{
 const models=[
 {id:'nvidia/nemotron-3.5-super-vl:free',free:true,zeroText:true,zeroImage:true,outputText:true,inputImages:true},
 {id:'google/gemma-4-31b:free',free:true,zeroText:true,zeroImage:true,outputText:true,inputImages:true},
 {id:'test/text:free',free:true,zeroText:true,zeroImage:true,outputText:true,inputImages:false},
 {id:'test/paid-image:free',free:true,zeroText:true,zeroImage:false,outputText:true,inputImages:true},
 {id:'test/paid',free:false,zeroText:false,zeroImage:false,outputText:true,inputImages:true}
 ];
 const fn=new Function(snippet('function freeVisionModelIds','function openAIVisionModel')+';return verifiedAutoVisionIds')();
 assert.deepEqual(fn({models}),['nvidia/nemotron-3.5-super-vl:free','google/gemma-4-31b:free']);
 assert.match(worker,/candidates=hasRouter&&visionOnly\?\[\.\.\.matches,"openrouter\/free"\]/);
});
test('automatic vision uses healthy alternatives after upstream formatting, capacity or availability failures',async()=>{
 const run=new Function('freeRouteStates','callExternal','chatOutputBudget','freeRouteRecover','freeRouteFailure','sha','rememberAutoOpenRouterPool',snippet('const visionRoutePerformance=','function legacyQueryPrompt')+';return autoFreeAttachmentReply');
 const parts=[{type:'image_url',image_url:{url:'data:image/jpeg;base64,fixture'}}],messages=[{role:'user',body:'describe'}];
 const calls=[],now=Date.now(),states=new Map([['vision:bad:free',{cool_until:now-1000,failures:5}],['vision:other-bad:free',{cool_until:now-1000,failures:5}]]);
 const fn=run(async()=>states,async(provider,model,key,msg,_consent,_ms,_tokens,_stream,_images,_only,received,_deadline,zero)=>{
  calls.push({provider,model,key});assert.equal(received,parts);assert.equal(msg,messages);
  if(provider==='groq')throw Object.assign(Error('429'),{code:'RATE_LIMIT',upstreamStatus:429});
  assert.equal(zero,true);
  if(model==='healthy:free')throw Object.assign(Error('upstream format'),{code:'ATTACHMENT_UNSUPPORTED',upstreamStatus:415});
  if(model==='openrouter/free')return {content:'verified response fixture',incomplete:false};
  throw Object.assign(Error('503'),{code:'UPSTREAM_NETWORK',upstreamStatus:503});
 },()=>600,async()=>{},async()=>{},async()=> 'fixture-hash',async()=>false);
 const reply=await fn({GROQ_FREE_KEY:'platform-groq',OPENROUTER_FREE_KEY:'platform-router'},{groqCandidate:true,visionOnly:true,candidates:['bad:free','other-bad:free','healthy:free','openrouter/free'],parts},messages,'standard',null,()=>50000);
 assert.equal(reply.content,'verified response fixture');
 assert.deepEqual(calls.map(x=>x.model),['qwen/qwen3.8-27b','healthy:free','openrouter/free']);
 assert.equal(calls.length,3);
});
