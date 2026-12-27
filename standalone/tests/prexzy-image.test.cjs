const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8'),c=fs.readFileSync('standalone/client.js','utf8'),h=fs.readFileSync('standalone/index.html','utf8');
const extract=(start,end)=>w.slice(w.indexOf(start),w.indexOf(end,w.indexOf(start)));
function helpers(fetch,downloadImage,imageDimensions,dbRun,failKreaJob){
 return new Function('fetch','downloadImage','imageDimensions','dbRun','failKreaJob','response',extract('const PREXZY_IMAGE_DISPLAY=','async function mediaChat(')+';return {prexzyAllowed,prexzyBody,prexzyResultUrl,prexzyFetchImage,prexzyStatus};')(fetch,downloadImage,imageDimensions,dbRun,failKreaJob,x=>x);
}
const url='https://prexzyapis.com/assets/generated/genimage/genimage-d430da7e-ed91-4906-9816-cc7821f3b0b8.png';
test('personal owner authorization preserved and explicit free Prexzy text image requires no credential or attachments',()=>{
 const x=helpers();a.equal(x.prexzyAllowed({AIGZT_ADMIN_OWNER_ID:'owner'},{id:'owner'}),true);a.equal(x.prexzyAllowed({AIGZT_ADMIN_OWNER_ID:'owner'},{id:'other'}),false);a.equal(x.prexzyAllowed({},{id:'owner'}),false);a.equal(x.prexzyAllowed({},{id:'member'},'free'),true);a.equal(x.prexzyAllowed({},null,'free'),false);
 a.deepEqual(x.prexzyBody({p:'商品',s:'portrait'}),{prompt:'商品',width:768,height:1024});
 a.match(w,/if\(prexzy&&\(!\["personal","free"\]\.includes\(b\.chatMode\)\|\|mode!=="image".*?b\.imageIds\?\.length\|\|b\.imageId\|\|b\.endImageId/);
 a.match(c,/imageProvider==="prexzy".*?S\.attachments\.length/);
});
test('reject arbitrary download destinations or redirect, no public arbitrary URL fetch',()=>{
 const x=helpers();a.equal(x.prexzyResultUrl(url),url);
 for(const bad of [url.replace('https:','http:'),url.replace('prexzyapis.com','evil.example'),url.replace('prexzyapis.com','prexzyapis.com.evil.example'),url.replace('prexzyapis.com','prexzyapis.com:123'),url+'?a=1',url.replace('/assets/generated/genimage/','/private/')])a.throws(()=>x.prexzyResultUrl(bad));
});
test('real provider protocol: JSON POST, pinned download route and exact image dimensions',async()=>{
 const calls=[],bytes=new Uint8Array(1024),x=helpers(async(u,o)=>{calls.push([u,o]);return calls.length===1?new Response(JSON.stringify({status:true,statusCode:200,service:'GenImage',prompt:'商品',image_url:url})):new Response(bytes)},async()=>({a:bytes,mime:'image/png'}),()=>({width:1024,height:1024}));
 const result=await x.prexzyFetchImage({p:'商品',s:'square'});a.equal(result.bytes,bytes);a.equal(calls.length,2);a.equal(calls[0][0],'https://prexzyapis.com/ai/genimage');a.equal(calls[0][1].method,'POST');a.equal(calls[0][1].redirect,'manual');a.deepEqual(JSON.parse(calls[0][1].body),{prompt:'商品',width:1024,height:1024});a.ok(!calls[0][1].headers.Authorization);a.equal(calls[1][0],url);a.equal(calls[1][1].redirect,'manual');
 const bad=helpers(async()=>new Response(JSON.stringify({status:true,statusCode:200,service:'GenImage',prompt:'wrong',image_url:url})));await a.rejects(()=>bad.prexzyFetchImage({p:'商品',s:'square'}));
});
test('duplicate poll or unavailable claim cannot submit another provider generation',async()=>{
 let called=0;const x=helpers(()=>{called++;throw Error('unexpected fetch')},null,null,async()=>({meta:{changes:0}}),async()=>{throw Error('unexpected failure')});
 const env={AIGZT_ADMIN_OWNER_ID:'owner'},user={id:'owner'},job={id:'x',status:'pending',created_at:Date.now(),checked_at:0};
 a.equal((await x.prexzyStatus(env,user,job,{p:'test'})).pending,true);
 a.equal((await x.prexzyStatus(env,user,{...job,status:'recovering',checked_at:Date.now()},{p:'test'})).pending,true);
 a.equal(called,0);
});
test('separate job protocol, original routes unchanged, no automatic relay',()=>{
 a.match(w,/if\(ref\.v===18\)return prexzyStatus/);a.match(w,/charged_day='image-prexzy-free'"/);a.doesNotMatch(w,/charged_day='image-prexzy-free' AND NOT EXISTS/);
 a.match(w,/job\.charged_day!==PREXZY_IMAGE_KIND/);a.match(w,/ref\.v===18&&ref\.phase==="delivered"&&prexzyAllowed/);
 for(const id of ['prexzyImage','anomanImage','lightcanvasImage','cloudinaryImage'])a.match(h,new RegExp('id="'+id+'"'));
 a.match(c,/selectedImageProvider="prexzy"/);a.match(c,/prexzy\?140000:pollTimeout/);
});
