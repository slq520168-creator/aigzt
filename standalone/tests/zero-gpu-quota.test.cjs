const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const worker=readFileSync(require.resolve('../worker.js'),'utf8');
const client=readFileSync(require.resolve('../client.js'),'utf8');
function harness(bindings,upstream){
 const block=worker.match(/\/\* BEGIN PERSONAL ZERO GPU QUOTA \*\/([\s\S]*?)\/\* END PERSONAL ZERO GPU QUOTA \*\//)?.[1];
 assert.ok(block,'personal ZeroGPU quota handler exists');
 const owner={id:'owner'};
 return new Function('fetch','requireUser','ensureCustomModelSchema','hfPersonalImage','revealKey','validatePersonalHfImageToken','checkPersonalHfImageIdentity','requirePersonalHfCredential','personalGradioKind',
  block+';return personalZeroGpuQuota;')(
  upstream,u=>{if(u!==owner)throw Error('unauthorized')},async()=>{},
  r=>r.protocol==='hf-space',async(_e,id,_p,_iv,key)=>{assert.equal(id,'owner');return key},
  key=>new Headers({Authorization:'Bearer '+key}),async key=>({id:key.split(':')[0],name:key.split(':')[0]}),(_e,k)=>k,row=>row.protocol.startsWith('hf-gradio-')?row.protocol.slice(10):''
 ).bind(null,{DB:{prepare(sql){
  assert.match(sql,/WHERE user_id=\? AND protocol IN \('hf-space','hf-gradio-image','hf-gradio-edit','hf-gradio-video'\)/);
  return {bind(id){assert.equal(id,'owner');return {all:async()=>({results:bindings})}}};
 }}},owner);
}
const row=(provider,ciphertext)=>({provider,ciphertext,updated_at:1,protocol:'hf-space'});
test('reads the official quota once per verified HF identity and retains independent accounts',async()=>{
 let n=0;
 const load=harness([row('p1','Alice:a'),{...row('p2',JSON.stringify({key:'Alice:b',args:['$prompt']})),protocol:'hf-gradio-edit'},row('p3','Bob:c')],async(url,options)=>{
  assert.equal(url,'https://huggingface.co/api/spaces/zero-gpu/quota');
  assert.equal(options.redirect,'manual');
  assert.equal(options.method,undefined);
  n++;
  const alice=options.headers.get('Authorization').includes('Alice');
  return Response.json({base:alice?300:1200,current:alice?222:0,resetsAt:'2099-10-01T08:00:00Z',overquotaUsed:alice?0:4});
 });
 const first=await load('');
 assert.equal(first.accounts.length,2);
 assert.deepEqual(first.accounts[0].providers,['p1','p2']);
 assert.equal(first.accounts[0].quota.remaining,222);
 assert.equal(first.accounts[0].quota.used,78);
 assert.equal(first.accounts[0].quota.percent,74);
 assert.equal(first.accounts[1].quota.remaining,0);
 assert.equal(first.accounts[1].quota.overquotaUsed,4);
 assert.ok(!JSON.stringify(first).includes('Alice:a'));
 await load('');assert.equal(n,2);
});
test('permission failure and invalid response never read as zero',async()=>{
 const a=await harness([row('p','Alice:a')],async()=>new Response('',{status:403}))('');
 assert.equal(a.accounts[0].status,'permission');
 assert.equal(a.accounts[0].quota,null);
 const b=await harness([row('p','Alice:a')],async()=>Response.json({base:300,current:null}))('');
 assert.equal(b.accounts[0].status,'unavailable');
 assert.equal(b.accounts[0].quota,null);
});
test('catalog, usage and successful personal creation share the quota view',()=>{
 assert.match(worker,/path==="\/api\/usage\/zero-gpu"&&req.method==="GET"/);
 assert.match(client,/const .*settingsZeroGpu/);
 assert.match(client,/personalHfImage.*result\.images\?\.length.*loadZeroGpuQuota/);
});
test('official numeric values display without hard-coded allowance or clearing nullable fields',()=>{
 const helper=client.match(/function gpuQuotaSeconds\([\s\S]*?\n}/)?.[0];
 assert.ok(helper);
 const format=new Function(helper+';return gpuQuotaSeconds;')();
 assert.equal(format(222),'3分42秒');
 assert.equal(format(300),'5分0秒');
 assert.equal(format(null),'未提供');
 assert.equal(format(0),'0秒');
});
test('usage keeps the real account balance forms and removes duplicate external tool descriptions',()=>{
 const html=readFileSync(require.resolve('../index.html'),'utf8');
 const usage=html.slice(html.indexOf('id="settingsUsage"'),html.indexOf('id="settingsOpenFiles"'));
 assert.match(usage,/id="settingsZeroGpu"/);
 assert.match(usage,/class="provider-mark you-credit-brand"[\s\S]*id="youCreditForm"/);
 assert.doesNotMatch(usage,/官方任务能力|网页与客户端积分|workbuddy\.cn|you\.com\/docs/);
});
test('website uses only its configured edit credential and never invents a quota',async()=>{
 const helper=worker.match(/async function websiteZeroGpuQuota\([\s\S]*?\n}/)?.[0];
 assert.ok(helper,'website has a separate read-only quota handler');
 const reads=[];
 const read=new Function('sha','readZeroGpuAccount',helper+';return websiteZeroGpuQuota;')(
  async k=>'hash-'+k,async(...args)=>{reads.push(args);return {status:'auth',quota:null}}
 );
 const empty=await read({},false);assert.equal(empty.status,'unconfigured');assert.ok(!reads.length);
 const denied=await read({HF_IMAGE_EDIT_TOKEN:'site-only'},true);
 assert.equal(denied.status,'auth');assert.equal(denied.quota,null);
 assert.deepEqual(reads,[['site-zero-gpu:hash-site-only',['site-only'],true]]);
 assert.ok(!JSON.stringify(denied).includes('site-only'));
});
test('both pools reuse the existing usage bar classes and unknown quota has no percentage',()=>{
 const source=client.match(/function zeroGpuProgress\([\s\S]*?\n}/)?.[0];
 assert.ok(source);
 const make=(_tag,className)=>({className,style:{},attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v},append(el){this.children.push(el)}});
 const draw=new Function('node',source+';return zeroGpuProgress;')(make);
 for(const [value,width] of [[61,'61%'],[0,'0%']]){
  const track=draw(value);assert.equal(track.className,'usage-progress');assert.equal(track.children[0].className,'usage-progress-fill');assert.equal(track.children[0].style.width,width);
 }
 const unknown=draw(null);assert.equal(unknown.className,'usage-progress unknown');assert.equal(unknown.children.length,0);
 assert.match(client,/showZeroGpuQuota\(website,state\.site\)/);
 assert.match(client,/showZeroGpuQuota\(group,account\)/);
});

test('a failed personal generation refreshes its own quota and leaves the website quota alone',()=>{
 assert.match(client,/personalHfImage&&submittedPayload\?\.hfReplyDraw[\s\S]{0,390}HF_IMAGE_RUN[\s\S]{0,270}loadZeroGpuQuota\(requestProvider\)/);
 assert.match(worker,/if\(customModelId\(refresh\)\)return response\(await personalZeroGpuQuota\(env,user,refresh\)\)/);
 assert.match(client,/if\(Object\.hasOwn\(data,"site"\)\)state\.site=data\.site/);
 assert.match(client,/account\.stale\?"上次记录 · ":"查询时间 · "/);
});

test('reproduces the 89-second discrepancy and refreshes the used account immediately',async()=>{
 const reads=[];
 const remaining={Alice:222,Bob:265};
 const load=harness([row('p1','Alice:a'),row('p2','Bob:b')],async(_url,options)=>{
  assert.equal(options.cache,'no-store');
  const id=options.headers.get('Authorization').match(/(Alice|Bob)/)[0];
  reads.push(id);
  return Response.json({base:300,current:remaining[id]});
 });
 const first=await load('');
 assert.equal(first.accounts[0].quota.remaining,222);
 remaining.Alice=133;
 assert.equal((await load('')).accounts[0].quota.remaining,222);
 const fresh=await load('p1');
 assert.equal(fresh.accounts[0].quota.remaining,133);
 assert.equal(fresh.accounts[0].quota.used,167);
 assert.equal(fresh.accounts[1].quota.remaining,265);
 assert.deepEqual(reads,['Alice','Bob','Alice']);
 remaining.Bob=176;
 const reopened=await load('personal');
 assert.equal(reopened.accounts[1].quota.remaining,176);
 assert.deepEqual(reads,['Alice','Bob','Alice','Alice','Bob']);
});

test('refresh does not reuse an older in-flight response from before the deduction',async()=>{
 let started,release,n=0;
 const waiting=new Promise(resolve=>{started=resolve});
 const old=new Promise(resolve=>{release=resolve});
 const load=harness([row('p1','Alice:a')],async()=>{
  if(++n===1){started();await old;return Response.json({base:300,current:222})}
  return Response.json({base:300,current:133});
 });
 const previous=load('');
 await waiting;
 const a=load('p1'),b=load('p1');
 release();
 assert.equal((await previous).accounts[0].quota.remaining,222);
 assert.equal((await a).accounts[0].quota.remaining,133);
 assert.equal((await b).accounts[0].quota.remaining,133);
 assert.equal(n,2);
});

test('both legacy and newer Hugging Face media bindings show the same account quota',()=>{
 const helper=client.match(/function usesPersonalZeroGpu\(row\)\{[^\n]*\}/)?.[0];
 assert.ok(helper);
 const canDraw=new Function(helper+';return usesPersonalZeroGpu;')();
 assert.equal(canDraw({personalHfImage:true}),true);
 for(const kind of ['image','edit','video'])assert.equal(canDraw({mediaKind:kind,protocol:'hf-gradio-'+kind}),true);
 assert.equal(canDraw({mediaKind:'image',protocol:'openai'}),false);
 assert.match(client,/settingsUsage.*addEventListener\("toggle".*loadZeroGpuQuota\("personal"\)/);
});

test('automatic edit refresh never reads personal bindings and anonymous draw has no invented quota',async()=>{
 const route=worker.slice(worker.indexOf('if(path==="/api/usage/zero-gpu"'),worker.indexOf('if(path==="/api/usage/overview"'));
 const env={},user={id:'owner'},site={status:'auth',quota:null};
 const run=new Function('path','req','url','env','user','customModelId','requireUser','response','websiteZeroGpuQuota','personalZeroGpuQuota',
  'return (async()=>{'+route+'})()');
 assert.deepEqual(await run('/api/usage/zero-gpu',{method:'GET'},new URL('https://site.test/api/usage/zero-gpu?refresh=site'),
  env,user,()=>false,u=>assert.equal(u,user),v=>v,(e,refresh)=>{assert.equal(e,env);assert.equal(refresh,true);return site},
  ()=>assert.fail('website refresh touched personal bindings')), {ok:true,site});
 assert.match(client,/site\?"网站图生图"/);
 assert.match(client,/网站文生图.*匿名额度未公开/);
 assert.match(client,/if\(Object\.hasOwn\(data,"accounts"\)\)\{state\.accounts=data\.accounts/);
});
