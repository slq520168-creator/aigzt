import test from 'node:test';
import assert from 'node:assert/strict';
import {desktopDownloadRoute} from '../desktop-download.mjs';
const root='https://aigzt.youxuansi.online', name='IMAI-1.0.0.apk', path='/download/'+name;
const size=74222, sha='d50e294e000024ac0c31350e877032eca368277ab885116a3be335b833d6b97d';
const apk={size,customMetadata:{sha256:sha}};
test('official Android page and attachment are gated on the exact signed binary',async()=>{
 const env={MEDIA:{head:async k=>k.endsWith('/'+name)?apk:null,get:async k=>k.endsWith('/'+name)?{...apk,body:new Uint8Array([0x50,0x4b])}:null}};
 const page=await desktopDownloadRoute(new Request(root+'/download'),env);
 assert.match(await page.text(),new RegExp('href="'+path+'"'));
 const pkg=await desktopDownloadRoute(new Request(root+path,{headers:{Range:'bytes=0-1'}}),env);
 assert.equal(pkg.status,206);
 assert.equal(pkg.headers.get('content-type'),'application/vnd.android.package-archive');
 assert.equal(pkg.headers.get('content-range'),'bytes 0-1/'+size);
 const missing=await desktopDownloadRoute(new Request(root+'/download'),{MEDIA:{head:async()=>null}});
 assert.doesNotMatch(await missing.text(),new RegExp('href="'+path+'"'));
});
