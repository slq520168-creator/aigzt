const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8");
function part(a,b){const i=w.indexOf(a),j=w.indexOf(b,i+1);assert.ok(i>=0&&j>i);return w.slice(i,j)}
const stages=part("const IM_IMAGE_STAGES=Object.freeze","function imageStageRemaining(");
test("Klein is available only in new automatic text-to-image jobs; existing persisted indices do not move",()=>{
 const run=new Function(stages+";return imageStages")();
 assert.deepEqual(run({v:11}),["zimage","rio","glm","krea","vexa"]);
 assert.deepEqual(run({v:11,autoModelExpansion:true}),["zimage","flux-schnell","rio","glm","krea","vexa"]);
 assert.deepEqual(run({v:14}),["qwen-edit"]);
 assert.deepEqual(run({v:11,autoModelExpansion:2}),["zimage","klein-4b","flux-schnell","rio","glm","krea","vexa"]);
 assert.match(w,/autoImage\?\{autoModelExpansion:2\}/);
});
test("Klein sends the validated official no-credential text-to-image request with raw prompt",async()=>{
 const call=part("async function submitAutomaticSpaceImage(","function rejectRetiredImageEdit("),seen=[];
 const send=new Function("fetch","imageQualityShape",stages+call+";return submitAutomaticSpaceImage")(async(url,o)=>{seen.push([url,o]);return Response.json({event_id:"local_fixture_123"})},()=>[1024,1024]);
 const p="不要截断原始描述".repeat(250);
 assert.equal(await send({HF_TOKEN:"not-sent"},{},{p,seed:843627,v:11,s:"square"},"klein-4b"),"local_fixture_123");
 assert.equal(seen[0][0],"https://black-forest-labs-flux-2-klein-4b.hf.space/gradio_api/call/infer");
 assert.deepEqual(JSON.parse(seen[0][1].body).data,[p,[],"Distilled (4 steps)",843627,false,1024,1024,4,1,false]);
 assert.equal(seen[0][1].headers.authorization,undefined);
});
test("when upstream confirms the shared anonymous quota, new stages skip to the existing distinct provider",()=>{
 const fn=new Function(stages+";return imageSpaceNextAfterQuota")();
 const r={v:11,autoModelExpansion:2,stage:1};
 assert.equal(fn(r,"klein-4b"),6);
 assert.equal(fn({...r,stage:2},"flux-schnell"),6);
 assert.equal(fn({v:11,autoModelExpansion:true,stage:1},"flux-schnell"),5);
 assert.equal(fn({v:14,stage:0},"qwen-edit"),1);
});
