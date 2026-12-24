const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8'),c=fs.readFileSync('standalone/client.js','utf8'),h=fs.readFileSync('standalone/index.html','utf8');
function helpers(fetch,dbRun,failKreaJob){
 const src=w.slice(w.indexOf('const GREX_IMAGE_DISPLAY='),w.indexOf('async function mediaChat('));
 return new Function('fetch','dbRun','failKreaJob','response','IMAGE_MAX_BYTES','fromB64','detectImage','imageDimensions',src+';return {grexAllowed,grexFetchImage,grexStatus};')(fetch,dbRun,failKreaJob,x=>x,12000000,s=>new Uint8Array(Buffer.from(s,'base64')),b=>b[0]===82?'image/webp':'',()=>({width:512,height:512}));
}
test('English route scoped to owner, no attachments and no paid fallback',()=>{
 const x=helpers();a.equal(x.grexAllowed({AIGZT_ADMIN_OWNER_ID:'owner'},{id:'owner'}),true);a.equal(x.grexAllowed({AIGZT_ADMIN_OWNER_ID:'owner'},{id:'other'}),false);a.equal(x.grexAllowed({},{id:'owner'}),false);
 a.match(w,/if\(grex&&\(b\.chatMode!=="personal"\|\|mode!=="image".*?b\.imageIds\?\.length\|\|b\.imageId\|\|b\.endImageId/);
 a.match(c,/imageProvider==="grex".*?S\.attachments\.length/);
});
test('single real protocol call, accepts truthful 512 result, rejects malformed or multiple',async()=>{
 let calls=[];const raw=Buffer.alloc(2000,82).toString('base64');
 const x=helpers(async(u,o)=>{calls.push([u,o]);return new Response(JSON.stringify({data:[{b64_json:raw}],provider:'a0'}))});
 const r=await x.grexFetchImage({p:'red apple'});a.equal(r.mime,'image/webp');a.equal(r.bytes.length,2000);a.equal(calls.length,1);a.equal(calls[0][0],'https://www.grexlabs.in/api/v1/images/generations');a.equal(calls[0][1].redirect,'manual');a.deepEqual(JSON.parse(calls[0][1].body),{prompt:'red apple',model:'quality',n:1,size:'1536x1536',response_format:'b64_json'});a.ok(!calls[0][1].headers.Authorization);
 const wide=await x.grexFetchImage({p:'wide product photo',s:'landscape169'});a.equal(wide.mime,'image/webp');a.equal(JSON.parse(calls[1][1].body).size,'1536x864');
 for(const bad of [{data:[]},{data:[{b64_json:raw},{b64_json:raw}]},{data:[{b64_json:'AA=='}]}])await a.rejects(()=>helpers(async()=>new Response(JSON.stringify(bad))).grexFetchImage({p:'red apple'}));
});
test('concurrent status claims cannot submit duplicate generation',async()=>{
 let called=0;const x=helpers(()=>{called++;throw Error('unexpected fetch')},async()=>({meta:{changes:0}}),async()=>{throw Error('unexpected failure')});
 const env={AIGZT_ADMIN_OWNER_ID:'owner'},user={id:'owner'},job={id:'x',status:'pending',created_at:Date.now(),checked_at:0};
 a.equal((await x.grexStatus(env,user,job,{p:'test'})).pending,true);
 a.equal((await x.grexStatus(env,user,{...job,status:'recovering',checked_at:Date.now()},{p:'test'})).pending,true);a.equal(called,0);
 a.match(w,/charged_day='image-grex-free'"/);a.doesNotMatch(w,/charged_day='image-grex-free' AND NOT EXISTS/);a.match(w,/job\.charged_day!==GREX_IMAGE_KIND/);a.match(w,/if\(ref\.v===19\)return grexStatus/);a.match(c,/selectedImageProvider="grex"/);a.match(h,/id="grexImage"/);
});
