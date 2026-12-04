const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8");
const source=c.slice(c.indexOf("function attachmentImageEncoding("),c.indexOf("async function repairSavedImageAttachments("));
const jpeg=Buffer.from("ffd8ffe000104a46494600010100000100010000","hex");
const implementations=(fields={})=>new Function(...Object.keys(fields),source+"return {normalizeImageAttachment,uploadChatAttachment};")(...Object.values(fields));
test("HEIC normalization decodes the entire frame in both browser decoder paths and revokes its object URL",async()=>{
 const file=new File([Buffer.from("00000018667479706865696300000000686569636d696631","hex")],"reference.heic",{type:"application/octet-stream"});
 for(const fallback of [false,true]){
  let toBlob=0,cleanup=0,draws=0;
  const canvas={getContext:()=>({fillRect(){},drawImage(_source,...area){draws++;assert.deepEqual(area,[0,0,4032,3024])}}),
   toBlob(cb,mime){toBlob++;assert.equal(mime,"image/jpeg");assert.equal(canvas.width,4032);assert.equal(canvas.height,3024);cb(new Blob([jpeg],{type:mime}))}};
  const api=implementations({createImageBitmap:async src=>{assert.equal(src.type,"image/heic");if(fallback)throw Error("No bitmap decoder");return {width:4032,height:3024,close:()=>cleanup++}},
   URL:{createObjectURL:src=>{assert.equal(src.type,"image/heic");return "blob:fixture"},revokeObjectURL:url=>{assert.equal(url,"blob:fixture");cleanup++}},
   Image:class {naturalWidth=4032;naturalHeight=3024;set src(url){assert.equal(url,"blob:fixture");this.onload()}},
   document:{createElement(tag){assert.equal(tag,"canvas");return canvas}}});
  const got=await api.normalizeImageAttachment(file);assert.equal(got.type,"image/jpeg");assert.equal(got.name,"reference.jpg");assert.deepEqual(Buffer.from(await got.arrayBuffer()),jpeg);
  assert.deepEqual([draws,toBlob,cleanup],[1,1,1]);
 }
});
test("JPEG PNG WebP keep their valid content type, entire bytes and names, even above the retired shrink threshold",async()=>{
 const fixtures=[["image/jpeg","jpg",jpeg],["image/png","png",Buffer.from("89504e470d0a1a0a0000000d49484452","hex")],["image/webp","webp",Buffer.from("52494646080000005745425056503820","hex")]];
 const api=implementations({createImageBitmap:()=>assert.fail("must not decode/resize supported originals"),document:{createElement:()=>assert.fail("must not open canvas")}});
 for(const [type,ext,bytes] of fixtures)for(const payload of [bytes,Buffer.concat([bytes,Buffer.alloc(1600000)])]){
  const f=new File([payload],"original."+ext,{type});
  assert.strictEqual(await api.normalizeImageAttachment(f),f);
  const unlabeled=new File([payload],"upload.bin");
  const fixed=await api.normalizeImageAttachment(unlabeled);assert.equal(fixed.type,type);assert.equal(fixed.name,"upload."+ext);assert.deepEqual(Buffer.from(await fixed.arrayBuffer()),payload);
 }
});
test("unrelated text, HTML and PDF attachments are never rewritten",async()=>{
 const api=implementations({createImageBitmap:()=>assert.fail(),document:{createElement:()=>assert.fail()}});
 for(const [name,mime,content] of [["test.txt","text/plain","sample"],["test.html","text/html","<h2>sample</h2>"],["test.pdf","application/pdf","%PDF-1.7"]]){
  const file=new File([content],name,{type:mime});assert.strictEqual(await api.normalizeImageAttachment(file),file);
 }
});
