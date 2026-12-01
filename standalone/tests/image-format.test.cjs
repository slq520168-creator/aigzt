const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8"),w=read("worker.js"),c=read("client.js");
test("actual image bytes override stale MIME metadata",()=>{
 for(const source of [w,c]){
  const a=source.indexOf("function attachmentImageEncoding("),b=source.indexOf("function attachmentImageName(",a),end=source.indexOf("\n}",b)+2;
  const api=new Function(source.slice(a,end)+";return {attachmentImageEncoding,attachmentImageName,nativeAttachmentImage}")();
  const raw=s=>Uint8Array.from(s,x=>x.charCodeAt(0));
  for(const [bytes,type] of [[Uint8Array.from([255,216,255,224,0,0,0,0,0,0,0,0]),"image/jpeg"],[Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,0]),"image/png"],[raw("RIFF0000WEBP"),"image/webp"],[raw("GIF89a000000"),"image/gif"],[raw("0000ftypavif0000"),"image/avif"],[raw("0000ftypheic0000"),"image/heic"],[raw("<html>notimg"),""]])assert.equal(api.attachmentImageEncoding(bytes),type);
  assert.equal(api.attachmentImageName("original.jpg","image/webp"),"original.webp");
  assert.equal(api.nativeAttachmentImage("image/heic"),false);
 }
 assert.match(w,/actualType=attachmentImageEncoding\(bytes\)/);
 assert.match(w,/"data:"\+actualType\+";base64,"/);
 assert.match(c,/await normalizeImageAttachment\(file\)/);
 assert.match(c,/repairSavedImageAttachments\(attached,mediaOwner\)/);
 assert.doesNotThrow(()=>new Function(c));assert.doesNotThrow(()=>new Function(w.replace("export default {","return {")));
});
