const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8");
function part(a,b){const i=w.indexOf(a),j=w.indexOf(b,i+1);assert.ok(i>=0&&j>i);return w.slice(i,j)}
const stages=part("const IM_IMAGE_STAGES=Object.freeze","function imageStageRemaining(");
test("new jobs use the original order; old receipts retain their persisted stage numbering",()=>{
 const run=new Function(stages+";return imageStages")();
 assert.deepEqual(run({v:11}),["zimage","rio","glm","krea","vexa"]);
 assert.deepEqual(run({v:11,autoModelExpansion:true}),["zimage","flux-schnell","rio","glm","krea","vexa"]);
 assert.deepEqual(run({v:14}),["qwen-edit"]);
 assert.deepEqual(run({v:11,autoModelExpansion:2}),["zimage","klein-4b","flux-schnell","rio","glm","krea","vexa"]);
 assert.doesNotMatch(w,/autoImage\?\{autoModelExpansion/);
});
test("retired Klein cannot submit any new generation, even for a pre-existing job",async()=>{
 const call=part("async function submitAutomaticSpaceImage(","function rejectRetiredImageEdit(");
 let invoked=false;
 const send=new Function("fetch","imageQualityShape",stages+call+";return submitAutomaticSpaceImage")(async()=>{invoked=true;return Response.json({event_id:"fixture"});},()=>[1024,1024]);
 await assert.rejects(send({},{},{p:"original",seed:1,v:11,s:"square"},"klein-4b"),{code:"IMAGE_ROUTE_RETIRED"});
 assert.equal(invoked,false);
 assert.match(w,/ref\.phase==="new"\)\{\s*if\(retiredAutoImageStage\(stage\)\)return imageV4Move\(env,job,ref,ref\.stage\+1\);/);
});
test("when upstream confirms the shared anonymous quota, new stages skip to the existing distinct provider",()=>{
 const fn=new Function(stages+";return imageSpaceNextAfterQuota")();
 const r={v:11,autoModelExpansion:2,stage:1};
 assert.equal(fn(r,"klein-4b"),6);
 assert.equal(fn({...r,stage:2},"flux-schnell"),6);
 assert.equal(fn({v:11,autoModelExpansion:true,stage:1},"flux-schnell"),5);
 assert.equal(fn({v:14,stage:0},"qwen-edit"),1);
});
