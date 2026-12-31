const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync(process.env.GZT_QUALITY_WORKER||"standalone/worker.js","utf8");
const helper=w.slice(w.indexOf("const KREA_SHAPES="),w.indexOf("const KREA_STYLES="))+w.slice(w.indexOf("function imageShape("),w.indexOf("function imageStyledPrompt("));
const f=new Function(helper+";return {imageQualityShape,imageQualityResult};")();
function png(x,y){const b=new Uint8Array(24),d=new DataView(b.buffer);d.setUint32(12,0x49484452);d.setUint32(16,x);d.setUint32(20,y);return b}
test("new native HD jobs use exact 3:4 and 4:3, increase native output pixels by one eighth",()=>{
 for(const [s,target,old] of [["portrait",[1152,1536],[1024,1536]],["landscape",[1536,1152],[1536,1024]]]){
  assert.deepEqual(f.imageQualityShape(s,"zimage",11,true),target);
  assert.deepEqual(f.imageQualityShape(s,"zimage",11),old);
  assert.equal(target[0]*target[1],old[0]*old[1]*1.125);
  assert.equal(f.imageQualityResult(png(...target),"image/png",{s,v:11,nativeUiRatio:1}).quality,"hd");
  assert.equal(f.imageQualityResult(png(...old),"image/png",{s,v:11,nativeUiRatio:1}).quality,"standard");
  assert.equal(f.imageQualityResult(png(...old),"image/png",{s,v:11}).quality,"hd");
 }
});
test("unchanged shapes, fallback requests and compatibility quality",()=>{
 for(const s of ["square","portrait916","landscape169"])assert.deepEqual(f.imageQualityShape(s,"zimage",11,true),f.imageQualityShape(s,"zimage",11));
 for(const s of ["portrait","landscape","square","portrait916","landscape169"]){
  for(const provider of ["krea","rio","glm"]){
   const [x,y]=f.imageQualityShape(s,provider,11,true);
   assert.deepEqual([x,y],f.imageQualityShape(s,provider,11));
   assert.equal(f.imageQualityResult(png(x,y),"image/png",{s,v:11,nativeUiRatio:1}).quality,"standard");
  }
 }
});
test("new job persists marker and upstream sends exact original dimensions",async()=>{
 assert.match(w,/const ref=\{v:11,nativeUiRatio:1,stage:0,phase:"new"/);
 const submission=w.slice(w.indexOf("async function submitZImageFast("),w.indexOf("function validGradioEditPath("));
 let payload;
 const mock=async(_url,options)=>{payload=JSON.parse(options.body);return {ok:true,status:200,json:async()=>({event_id:"fake_event_id"})}};
 const run=new Function("fetch","imageQualityShape","imagePromptWithExclusions","imageQualityPrompt","hfHeaders","ZIMAGE_FAST",submission+";return submitZImageFast;")(mock,f.imageQualityShape,x=>x,x=>x,()=>({}),"https://test.invalid");
 await run({}, {s:"portrait",v:11,nativeUiRatio:1,p:"test",t:"none",seed:17});
 assert.deepEqual(payload.data,["test",1536,1152,9,17,false]);
 await run({}, {s:"landscape",v:11,nativeUiRatio:1,p:"test",t:"none",seed:17});
 assert.deepEqual(payload.data,["test",1152,1536,9,17,false]);
 await run({}, {s:"portrait",v:11,p:"test",t:"none",seed:17});
 assert.deepEqual(payload.data,["test",1536,1024,9,17,false]);
});
