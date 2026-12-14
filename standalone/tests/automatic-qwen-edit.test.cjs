const test=require("node:test"),a=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8");
const c=fs.readFileSync("standalone/client.js","utf8");
const cut=(start,end)=>w.slice(w.indexOf(start),w.indexOf(end,w.indexOf(start)+1));
test("Qwen multi-reference upload uses the ordered gallery and only the platform free key",async()=>{
 const calls=[],key="test-compatible-key!",origin="https://qwen-qwen-image-edit-2511.hf.space";
 const f=new Function("retiredAutoImageStage","fetch","attachmentObjectKey","leaseAttachmentObject","nativeAttachmentImage",cut("const AUTO_QWEN_EDIT_MODEL=","// 5.287 and 5.288")+cut("function validGradioEditPath(","function rejectRetiredImageEdit(")+";return submitAutomaticSpaceImage");
 const submit=f(()=>false,async(url,req)=>{
  calls.push(url);
  if(url==="https://huggingface.co/api/whoami-v2"){a.equal(req.headers.authorization,"Bearer "+key);return Response.json({isPro:false})}
  a.equal(req.headers["X-HF-Authorization"],"Bearer "+key);
  if(url.endsWith("/upload")){
   a.deepEqual(await Promise.all(req.body.getAll("files").map(x=>x.text())),["reference A","reference B"]);
   return Response.json(["/tmp/gradio/path-a/reference-1.png","/tmp/gradio/path-b/reference-2.png"]);
  }
  a.equal(url,origin+"/gradio_api/queue/join");
  const {data,fn_index}=JSON.parse(req.body);a.equal(fn_index,0);a.equal(data[1],"只改第二张的背景");a.equal(data[8],false);
  a.deepEqual(data[0].map(v=>v.image.path),["/tmp/gradio/path-a/reference-1.png","/tmp/gradio/path-b/reference-2.png"]);
  return Response.json({event_id:"valid-job-id"});
 },(_,id)=>id,async()=>{},()=>true);
 const env={HF_IMAGE_EDIT_TOKEN:key,HF_TOKEN:"do not use",MEDIA:{get:async id=>({httpMetadata:{contentType:"image/png"},arrayBuffer:async()=>new TextEncoder().encode(id)})}};
 a.equal(await submit(env,{id:"owner"},{v:14,hfFreeAccount:true,refs:["reference A","reference B"],p:"只改第二张的背景",seed:42,queueSession:"test"},"qwen-edit"),"valid-job-id");
 a.equal(calls.length,3);
});
test("new edit work starts with Qwen, never invokes an unverified fallback, and waits for its documented GPU window",()=>{
 const init=w.split("\n").find(s=>s.includes("const mediaRef=edit?"));a.match(init,/qwenEditProtocolV2:true/);a.doesNotMatch(init,/agnes|lightning/i);
 a.match(w,/QWEN_EDIT_STAGE_MS=240000/);a.match(w,/ref\.phase==="unknown"\|\|ref\.phase==="event"&&ref\.v===14/);a.match(c,/\?270000:100000/);
});
