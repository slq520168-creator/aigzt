const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8");
const helper=w.slice(w.indexOf("const KREA_SHAPES="),w.indexOf("const KREA_STYLES="))+w.slice(w.indexOf("function imageShape("),w.indexOf("function imageStyledPrompt("));
const f=new Function(helper+";return {imageQualityShape,imageQualityResult,imageDimensions,imageStageBudget};")();
function png(x,y){const b=new Uint8Array(24),d=new DataView(b.buffer);d.setUint32(12,0x49484452);d.setUint32(16,x);d.setUint32(20,y);return b}
test("new jobs request exact HD shapes and validate native dimensions",()=>{for(const s of ["square","portrait","portrait916","landscape","landscape169"]){const [x,y]=f.imageQualityShape(s,"zimage",11);assert.equal(f.imageQualityResult(png(x,y),"image/png",{s,v:11}).quality,"hd")}assert.throws(()=>f.imageQualityResult(png(512,512),"image/png",{s:"square",v:11}));assert.throws(()=>f.imageQualityResult(png(1536,1536),"image/png",{s:"portrait916",v:11}));});
test("compatible output never claims HD and old jobs retain stage budget",()=>{assert.equal(f.imageQualityResult(png(1024,1024),"image/png",{s:"square",v:11}).quality,"standard");assert.equal(f.imageStageBudget({v:10}),50000);assert.equal(f.imageStageBudget({v:11}),120000);});
test("JPEG and WebP dimensions and v11 dispatch",()=>{assert.deepEqual(f.imageDimensions(Uint8Array.from([255,216,255,192,0,11,8,6,0,4,0,1,1,17,0,255,217]),"image/jpeg"),{width:1024,height:1536});const b=new Uint8Array(30),d=new DataView(b.buffer);d.setUint32(12,0x56503858);d.setUint32(16,10,true);b.set([255,3,0,255,5,0],24);assert.deepEqual(f.imageDimensions(b,"image/webp"),{width:1024,height:1536});assert.match(w,/\[4,5,6,9,10,11,14\]\.includes\(ref\.v\)/);});test("Krea wide and tall jobs request native sizes accepted by the delivery path",()=>{
 for(const [s,legacy] of [["portrait916",[576,1024]],["landscape169",[1024,576]]]){
  assert.deepEqual(f.imageQualityShape(s,"krea",10),legacy);
  const [width,height]=f.imageQualityShape(s,"krea",11);
  assert.equal(width*height,768*1344);
  assert.equal(f.imageQualityResult(png(width,height),"image/png",{s,v:11}).quality,"standard");
 }
});
