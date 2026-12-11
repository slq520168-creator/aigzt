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
test('Cloudflare capacity, paid-plan and quota errors remain distinct',()=>{
 const classify=new Function(snippet('function classifyModelFailure','async function externalModelFailure')+';return classifyModelFailure')();
 const classifyCode=(status,code)=>classify(status,{errors:[{code}]},'cloudflare-workers-ai');
 assert.equal(classifyCode(403,5035).code,'MODEL_PAID_PLAN');
 assert.equal(classifyCode(429,3040).code,'CAPACITY');
 assert.equal(classifyCode(429,3036).limitKind,'cloudflare_daily_neurons');
});
