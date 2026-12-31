import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('offline shell excludes API, post requests, and cross-origin content',async()=>{
 const m=await import('../local-models/offline-policy.mjs').catch(()=>null);
 assert.ok(m,'missing static-only offline policy');
 const o='https://aigzt.youxuansi.online';
 assert.equal(m.isOfflineShellAsset(new Request(o+'/api/chats'),o),false);
 assert.equal(m.isOfflineShellAsset(new Request(o+'/',{method:'POST'}),o),false);
 assert.equal(m.isOfflineShellAsset(new Request('https://example.com/app.js'),o),false);
 assert.equal(m.isOfflineShellAsset(new Request(o+'/app.js?v=123'),o),true);
 assert.equal(m.isOfflineShellAsset(new Request(o+'/local-models/v4/worker.mjs?tool=chat'),o),true);
 assert.equal(m.isOfflineShellAsset(new Request(o+'/local-models/v4/manifest.json'),o),true);
});
test('offline cache is registered only after explicit local-mode activation',()=>{
 const c=fs.readFileSync(new URL('../client.js',import.meta.url),'utf8');
 assert.match(c,/function enableLocalMode\(\)[\s\S]*?prepareLocalOfflineShell\(/);
 assert.ok(!c.split('document.addEventListener("DOMContentLoaded"').at(-1).includes('navigator.serviceWorker.register'));
});

test('built classic service worker installs public shell and restarts offline even with misleading online indicator',async()=>{
 const {mkdtemp,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{spawnSync}=await import('node:child_process'),{runInNewContext}=await import('node:vm');
 const dir=await mkdtemp(join(tmpdir(),'aigzt-shell-')),out=join(dir,'worker.mjs'),origin='https://fixture.invalid';
 try{
  const result=spawnSync(process.execPath,['standalone/build.mjs',out],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);
  const {default:worker}=await import(out);
  const source=await (await worker.fetch(new Request(origin+'/local-offline-sw.js'),{})).text();
  assert.ok(!/^import\s/m.test(source),'classic worker must not have module imports');
  const callbacks={},storage=new Map(),urlOf=r=>new URL(typeof r==='string'?r:r.url,origin).href;
  class RelativeRequest extends Request{constructor(url,opts){super(new URL(url,origin),opts)}}
  const caches={async open(name){if(!storage.has(name))storage.set(name,new Map());const rows=storage.get(name);return {async match(r){return rows.get(urlOf(r))?.clone()},async put(r,b){rows.set(urlOf(r),b.clone())}}},async keys(){return [...storage.keys()]},async delete(k){return storage.delete(k)}};
  let network='online',calls=0,skipped=false,claimed=false;
  const self={location:{origin},navigator:{onLine:true},clients:{async claim(){claimed=true}},async skipWaiting(){skipped=true},addEventListener(type,cb){callbacks[type]=cb}};
  const fetch=async request=>{calls++;if(network==='offline')throw Error('offline');if(network==='503')return new Response('unavailable',{status:503});return worker.fetch(new Request(urlOf(request)),{})};
  runInNewContext(source,{self,caches,fetch,Request:RelativeRequest,Response,Headers,URL,AbortController,setTimeout,clearTimeout,encodeURIComponent});
  const lifecycle=async type=>{let pending;callbacks[type]({waitUntil:p=>pending=p});assert.ok(pending);await pending};
  await lifecycle('install');assert.equal(skipped,true);await lifecycle('activate');assert.equal(claimed,true);
  const nav=path=>({method:'GET',mode:'navigate',url:origin+path});
  async function read(request){let task;callbacks.fetch({request,respondWith:p=>task=p});return task?task:undefined}
  network='offline';const cached=await read(nav('/?home-screen=1'));assert.equal(cached.status,200);const html=await cached.text();
  assert.match(html,/<html data-aigzt-offline="1"/);assert.match(html,/<script src="\/app\.js\?v=/);assert.ok(cached.headers.get('content-security-policy')?.includes("script-src"));
  const js=html.match(/src="(\/app\.js\?v=[^"]+)"/)[1],css=html.match(/href="(\/style\.css\?v=[^"]+)"/)[1];
  const before=calls;assert.equal((await read({method:'GET',url:origin+js})).status,200);assert.equal((await read({method:'GET',url:origin+css})).status,200);assert.equal((await read({method:'GET',url:origin+'/local-models/v4/gguf-worker.mjs?rev=resume3&profile=apple-mobile'})).status,200);assert.equal(calls,before);
  assert.equal(await read({method:'GET',url:origin+'/api/me'}),undefined);assert.equal(await read({method:'POST',url:origin+'/api/chat'}),undefined);
  network='503';assert.match(await (await read(nav('/index.html'))).text(),/data-aigzt-offline="1"/);
  network='online';assert.doesNotMatch(await (await read(nav('/'))).text(),/data-aigzt-offline="1"/);
 }finally{await rm(dir,{recursive:true,force:true})}
});

test('cached navigation boots local mode before cloud login and logout clears offline account pointer',()=>{
 const c=fs.readFileSync(new URL('../client.js',import.meta.url),'utf8');
 const tail=c.split('document.addEventListener("DOMContentLoaded"').at(-1);
 assert.match(tail,/localOfflineLaunch=navigator\.onLine===false\|\|document\.documentElement\.dataset\.aigztOffline==="1";[\s\S]*?if\(localOfflineLaunch\)\{enableLocalMode\(\);return\}[\s\S]*?await fetchMe\(/);
 assert.match(c,/localProfileKey\(\)\{return String\(S\.user\?\.id\|\|\(\(localOfflineLaunch\|\|navigator\.onLine===false\)/);
 assert.match(c,/await api\("\/api\/logout",\{\}\);writeModelPref\("aigzt:local-offline-profile",null\)/);
 assert.match(c,/serviceWorker\.register\("\/local-offline-sw\.js",\{type:"classic"/);
});
