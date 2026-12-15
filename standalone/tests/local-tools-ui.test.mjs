import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
test('catalog reuses the single Local filter next to Recently Used', async()=>{
 const js=await read('client.js');
 const labels=JSON.parse(js.match(/const FREE_TOOL_CATEGORIES=(\[[^\n]+\]);/)[1]);
 assert.equal(labels.filter(x=>x==='本地').length,1);
 assert.equal(labels[labels.indexOf('最近使用')+1],'本地');
 const native=Function(js.match(/const NATIVE_FREE_TOOLS=(\[[\s\S]*?\]);\n\/\/ Favorites/)[1].replace(/^/,'return '))();
 const local=native.filter(t=>t.path?.startsWith('/tools/local/'));
 assert.equal(new Set(local.map(t=>t.path)).size,local.length);
 assert.deepEqual(local.map(t=>t.path).sort(),['chinese-search','image-edit','mandarin','media','ocr','pdf','text-diff','upscale'].map(t=>'/tools/local/'+t));
 assert.match(js,/const hits=category==="本地"\?\[\]:managedExternalTools/);
 for(const t of local){
  assert.equal(t.category,'本地');assert.deepEqual(t.categories,['本地']);assert.ok(t.icon);
 }
});
test('shared tools shell uses the main theme, stable routes, and one preview/actions region', async()=>{
 const [html,worker,build]=await Promise.all(['local-models/public.html','worker.js','build.mjs'].map(read));
 assert.match(html,/<header class="tool-header">[\s\S]*href="\/#tools-local"[\s\S]*<h1>__LOCAL_TITLE__<\/h1>/);
 assert.match(html,/viewport-fit=cover/);
 assert.match(html,/<script>__LOCAL_THEME_BOOT__<\/script>/);
 assert.match(build,/localModelAssets\["public.html"\].*boot\[1\]/s);
 assert.match(worker,/page\?" 'sha256-"/);
 assert.match(worker,/<figure id="source-preview" hidden>/);
 for(const route of ['mandarin','ocr','upscale','chinese-search'])assert.ok(worker.includes('"/tools/local/'+route+'"'));
 for(const id of ['run','cancel','progress','status','results'])assert.equal(html.split('id="'+id+'"').length,2);
});
