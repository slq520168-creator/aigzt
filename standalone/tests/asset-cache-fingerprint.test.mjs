import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {appendFile,cp,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';

test('new CSS or script bytes cannot reuse a warmed immutable browser URL',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aigzt-asset-fingerprint-')), input=join(dir,'standalone');
 try{
  await cp(fileURLToPath(new URL('../',import.meta.url)),input,{recursive:true});
  const build=async file=>{
   const dest=join(dir,file);
   execFileSync(process.execPath,[join(input,'build.mjs'),dest]);
   return (await import(pathToFileURL(dest))).default;
  };
  const origin='https://aigzt.youxuansi.online';
  const read=(w,path,headers)=>w.fetch(new Request(origin+path,{headers}),{},null);
  const before=await build('before.mjs');
  const html1=await (await read(before,'/')).text();
  const path1=html1.match(/\/app\.js\?v=[^"]+/)[0];
  const old=await read(before,path1);assert.match(old.headers.get('cache-control'),/immutable/);
  await appendFile(join(input,'client.js'),'\n/* cache identity test */\n');
  const after=await build('after.mjs');
  const html2=await (await read(after,'/')).text(),path2=html2.match(/\/app\.js\?v=[^"]+/)[0];
  assert.notEqual(path1,path2);
  assert.match(html2, new RegExp('/style\\.css\\?v='+path2.split('=')[1]));
  const oldUrl=await read(after,path1,{'if-none-match':old.headers.get('etag')});
  assert.equal(oldUrl.status,200);assert.match(oldUrl.headers.get('cache-control'),/no-store/);
  const current=await read(after,path2,{'if-none-match':old.headers.get('etag')});
  assert.equal(current.status,200);assert.match(await current.text(),/cache identity test/);
 }finally{await rm(dir,{recursive:true,force:true})}
});
