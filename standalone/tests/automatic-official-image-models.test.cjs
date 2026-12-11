const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8");
function snippet(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i,[a,b].join(".."));return s.slice(i,j)}
test("only explicitly automatic image jobs get the extra stage; legacy order stays intact",()=>{
 const parts=snippet(w,"const IM_IMAGE_STAGES=Object.freeze","function imageStageRemaining(");
 const stages=new Function(parts+";return imageStages")();
 const original=["zimage","rio","glm","krea","vexa"];
 assert.deepEqual(stages({v:11}),original);
 assert.deepEqual(stages({v:11,autoModelExpansion:true}),["zimage","flux-schnell","rio","glm","krea","vexa"]);
 assert.deepEqual(stages({v:14}),["qwen-edit"]);
 assert.match(w,/submitKrea\(mediaReq,env,user,markMutation,b.chatMode==="auto"\)/);
 assert.match(w,/async function submitKrea\(req,env,user,markMutation=\(\)=>\{\},autoImage=false\)/);
});
test("edit routing only invokes the existing media API for explicitly requested automatic edits",()=>{
 const fn=new Function("imagePromptDiscussion",snippet(c,"function automaticReferenceEdit(","// Resolve each turn")+";return automaticReferenceEdit")(()=>false);
 for(const x of ["把参考图的背景换成绿色","编辑这张图","Please edit this image", "图生图，把背景变白"])assert.equal(fn(x),true,x);
 for(const x of ["这张图有什么？","帮我识别内容","不要编辑参考图","Explain how to edit this image"])assert.equal(fn(x),false,x);
 assert.match(c,/autoMediaMode&&imageAttachments.length>0&&imageAttachments.length===S.attachments.length&&automaticReferenceEdit\(prompt\)/);
 assert.match(w,/if\(edit&&\(b.chatMode!=="auto"/);
});
test("new upstream avoids all user and shared paid credentials; raw descriptions reach provider",async()=>{
 const section=snippet(w,"const IM_IMAGE_STAGES=Object.freeze","function imageStageRemaining(");
 const only=snippet(w,"async function submitAutomaticSpaceImage(","function rejectRetiredImageEdit(");
 const calls=[];
 const fetch=async(url,opt)=>{calls.push([url,opt]);return Response.json({event_id:"verifiedFixtureEvent"})};
 const run=new Function("fetch","imageQualityShape",section+only+";return submitAutomaticSpaceImage")(fetch,()=>[1024,1024]);
 const prompt="完整原文".repeat(480);
 assert.equal(await run({}, {}, {p:prompt,seed:5},"flux-schnell"),"verifiedFixtureEvent");
 assert.match(calls[0][0],/^https:\/\/black-forest-labs-flux-1-schnell.hf.space\/gradio_api\/call\/infer$/);
 assert.deepEqual(JSON.parse(calls[0][1].body).data,[prompt,5,false,1024,1024,4]);
 assert.equal(Object.hasOwn(calls[0][1].headers,"authorization"),false);
 assert.match(w,/imageSpace\?\{\}:hfHeaders\(env\)/);
 assert.match(w,/origin!==imageSpace\.origin/);
});
test("Qwen sends only account-owned original attachments and the full edit request without a token",async()=>{
 const section=snippet(w,"const IM_IMAGE_STAGES=Object.freeze","function imageStageRemaining(");
 const only=snippet(w,"async function submitAutomaticSpaceImage(","function rejectRetiredImageEdit(");
 const calls=[], reads=[],bytes=Uint8Array.from([137,80,78,71,3,4,5]);
 const fetch=async(url,opt)=>{
  calls.push([url,opt]);
  if(url.endsWith("/upload"))return Response.json(["/tmp/gradio/123/reference.png"]);
  return Response.json({event_id:"verifiedFixtureEvent"});
 };
 const run=new Function("fetch","nativeAttachmentImage",section+only+";return submitAutomaticSpaceImage")(fetch,m=>m==="image/png");
 const ids=["11111111-1111-4111-8111-111111111111"],p="把图的背景改成绿色".repeat(260);
 const env={HF_TOKEN:"not-sent",HF_IMAGE_EDIT_TOKEN:"not-sent",MEDIA:{get:async k=>{reads.push(k);return {httpMetadata:{contentType:"image/png"},arrayBuffer:async()=>bytes.buffer}}}};
 await run(env,{id:"owner"},{refs:ids,p,seed:9},"qwen-edit");
 assert.deepEqual(reads,["owner/"+ids[0]]);
 assert.ok(calls.every(([url,opts])=>new URL(url).origin==="https://qwen-qwen-image-edit-2511.hf.space"&&!opts.headers.authorization));
 assert.deepEqual(new Uint8Array(await calls[0][1].body.get("files").arrayBuffer()),bytes);
 assert.equal(JSON.parse(calls[1][1].body).data[1],p);
});
