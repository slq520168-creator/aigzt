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
