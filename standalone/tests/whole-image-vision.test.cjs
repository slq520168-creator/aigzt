const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),z=require("node:zlib"),crypto=require("node:crypto");
const js=fs.readFileSync("standalone/client.js","utf8"),worker=fs.readFileSync("standalone/worker.js","utf8");
function png(width,height,seed){
 const chunk=(type,data)=>{
  const h=Buffer.alloc(8);h.writeUInt32BE(data.length);h.write(type,4);
  const bytes=Buffer.concat([h.subarray(4),data]),crc=Buffer.alloc(4);crc.writeUInt32BE(z.crc32(bytes));
  return Buffer.concat([h,data,crc]);
 };
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(width);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=2;
 const raw=Buffer.alloc(height*(width*3+1));let state=seed;
 for(let y=0;y<height;y++)for(let j=1;j<=width*3;j++){state^=state<<13;state^=state>>>17;state^=state<<5;raw[y*(width*3+1)+j]=state&255;}
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",z.deflateSync(raw)),chunk("IEND",Buffer.alloc(0))]);
}
test("auto upload forwards a large valid original PNG unchanged rather than opening a canvas",async()=>{
 const original=png(1000,400,124),other=png(12,9,151);
 assert.ok(original.length>900000&&original.length<8000000);
 const originalFile=new File([original],"original.png",{type:"image/png"}),files=[];
 const helper=new Function("fetch","document",js.slice(js.indexOf("function attachmentImageEncoding("),js.indexOf("async function repairSavedImageAttachments("))+"\nreturn uploadChatAttachment")(
  async(_url,req)=>{files.push(req.body.get("file"));return {ok:true,json:async()=>({ok:true})}},
  {createElement:()=>{throw Error("original image must not use canvas")}});
 await helper(originalFile);await helper(new File([other],"other.png",{type:"image/jpeg"}));
 assert.equal(files[0].size,original.length);assert.deepEqual(Buffer.from(await files[0].arrayBuffer()),original);
 assert.equal(files[1].type,"image/png");assert.deepEqual(Buffer.from(await files[1].arrayBuffer()),other);
 assert.doesNotMatch(js,/autoVision\?900000/);
});
test("the existing native transport retains all ordered complete originals for auto, free and personal paths",async()=>{
 const images=[png(32,40,98),png(20,12,61),png(42,17,65)];
 const source=worker.slice(worker.indexOf("function deepVisionModel("),worker.indexOf("const visionRoutePerformance="));
 const models=[{id:"nvidia/nemotron-3.5-super-vl:free",free:true,zeroText:true,zeroImage:true,outputText:true,inputImages:true}];
 const {planNativeChatAttachments:plan,attachNativeChatParts:attach}=new Function("ATTACHMENT_UPLOAD_MAX","listModels","toB64",source+"\nreturn {planNativeChatAttachments,attachNativeChatParts}")(
  24000000,async()=>({models}),x=>Buffer.from(x).toString("base64"));
 const files=images.map((img,i)=>({key:String(i),type:"image/png",size:img.length}));
 const env={OPENROUTER_FREE_KEY:"test-only-key",MEDIA:{get:async key=>{const img=images[Number(key)];return {size:img.length,arrayBuffer:async()=>Uint8Array.from(img).buffer}}}};
 for(const [provider,model] of [["free","free:auto"],["openrouter","nvidia/nemotron-3.5-super-vl:free"],["openai","gpt-4.1-mini"],["deepseek","deepseek-flash"]]){
  const result=await plan(env,provider,model,files);const part=attach([{role:"user",content:"Compare the images"}],result.parts)[0].content;
  assert.equal(part.length,4);assert.equal(part[0].text,"Compare the images");
  for(const [i,item] of part.slice(1).entries())assert.equal(crypto.createHash("sha256").update(Buffer.from(item.image_url.url.split(",")[1],"base64")).digest("hex"),crypto.createHash("sha256").update(images[i]).digest("hex"));
 }
 await assert.rejects(plan(env,"openai","gpt-3.5-turbo",files),{code:"ATTACHMENT_UNSUPPORTED"});
 await assert.rejects(plan(env,"openrouter","openrouter/free",files),{code:"ATTACHMENT_UNSUPPORTED"});
 const prior=env.MEDIA.get;env.MEDIA.get=async k=>k==="1"?null:prior(k);
 await assert.rejects(plan(env,"openai","gpt-4.1-mini",files),/附件不存在/);
});
test("automatic Groq vision accepts an original larger than the retired site cap with no router available",async()=>{
 const original=png(1024,1100,97);
 assert.ok(original.length>2800000&&original.length<12000000);
 const source=worker.slice(worker.indexOf("function deepVisionModel("),worker.indexOf("const visionRoutePerformance="));
 const plan=new Function("ATTACHMENT_UPLOAD_MAX","listModels","toB64",source+";return planNativeChatAttachments")(24000000,async()=>({models:[]}),x=>Buffer.from(x).toString("base64"));
 const env={GROQ_FREE_KEY:"fixture-groq-key",MEDIA:{get:async()=>({size:original.length,arrayBuffer:async()=>Uint8Array.from(original).buffer})}};
 const result=await plan(env,"free","free:auto",[{key:"original",type:"image/png",size:original.length}]);
 assert.equal(result.groqCandidate,true);
 assert.deepEqual(Buffer.from(result.parts[0].image_url.url.split(",")[1],"base64"),original);
});
