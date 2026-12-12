const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8");
const imageStart=w.indexOf("async function imageV4Status("),imageEnd=w.indexOf("async function imageJobStatus(",imageStart);
const budget=w.slice(w.indexOf("function imageStageBudget("),w.indexOf("\n",w.indexOf("function imageStageBudget(")));
const statusCode="const AUTO_IMAGE_SPACES={},IMAGE_HD_STAGE_MS=120000;"+budget+w.slice(w.indexOf("function imageStages("),w.indexOf("function imageSpaceNextAfterQuota("))+w.slice(imageStart,imageEnd);
test("Legacy quick generation keeps its 50 second budget separately from HD routes",()=>{
 assert.ok(w.includes('IM_IMAGE_STAGES_QUICK=Object.freeze(["zimage","vexa","krea","glm"])'));
 assert.ok(w.includes('async function submitZImageFast('));
 assert.ok(statusCode.includes('now-(ref.stageAt||now)>=imageStageBudget(ref)'));
 assert.ok(statusCode.includes("imageV4Move(env,{...job,checked_at:now},ref,"));
 assert.ok(!statusCode.includes("140000"));
 assert.ok(!statusCode.includes("160000"));
 assert.ok(!statusCode.includes("155000"));
 assert.ok(w.includes("ref.v===9?215000:30*60000"));
});
test("At 49.999 seconds source is still pending; at 50.000 it atomically moves to the next source",async()=>{
 let now=50999,claims=0,advanced=0;
 const run=async()=>{claims++;return {meta:{changes:1}}};
 const mock=new Function("Date","dbRun","imagePending","imageV4Move","failKreaJob","response","IM_IMAGE_STAGES_QUICK","IM_IMAGE_STAGES_FAST","IM_IMAGE_STAGES",
 statusCode+"return imageV4Status;")(
 {now:()=>now},run,()=>({pending:true}),async(_env,_job,ref,stage)=>{advanced++;return {moved:true,stage}},
 async()=>{},x=>x,["zimage","vexa","krea","glm"],["krea","vexa","rio","glm"],["krea","rio","vexa","glm"]);
 const job={id:"j",user_id:"u",status:"pending",created_at:1000,checked_at:50400,external_id:"{}"};
 const ref={v:9,stage:0,stageAt:1000,p:"hello",phase:"event",id:"confirmed"};
 const before=await mock({}, {id:"u"},job,ref);
 assert.equal(before.pending,true);assert.equal(advanced,0);
 now=51000;
 const after=await mock({}, {id:"u"},job,ref);
 assert.equal(after.moved,true);assert.equal(after.stage,1);assert.equal(advanced,1);assert.equal(claims,1);
});
test("Final seconds shorten polling interval but do not continuously query the database",()=>{
 const start=w.indexOf("function imagePending(job){"),end=w.indexOf("function imageRioFindTask(",start);
 const pending=new Function("Date","response",budget+w.slice(start,end)+"return imagePending")(
  {now:()=>50000},x=>x);
 const row={created_at:1000,external_id:JSON.stringify({v:9,stage:0,stageAt:1000})};
 const result=pending(row);
 assert.equal(result.waitSeconds,1);
 assert.ok(c.includes('delay=Math.max(1000,Math.min(45000,Number(r.waitSeconds||12)*1000));'));
 assert.ok(c.includes('now-Number(bubble.dataset.lastImagePoll||0)<900'));
});
test("Unknown source submission waits for its deadline rather than duplicating GPU jobs",()=>{
 assert.ok(statusCode.includes('error?.uncertain&&ref.phase==="new"'));
 assert.ok(statusCode.includes('phase:"unknown"'));
 assert.ok(statusCode.includes('if(ref.phase==="unknown")return imageV4Pending(env,job,ref)'));
 assert.ok(statusCode.includes("status='recovering',checked_at=?"));
 assert.ok(w.includes("AND status='recovering' AND checked_at=? AND external_id=?"));
});
test("Edit routes keep all references and only move to an independent pool on account quota",()=>{
 const api=new Function(w.slice(w.indexOf("const AUTO_EDIT_STAGES="),w.indexOf("function imageStageRemaining("))+
 'const AUTO_IMAGE_SPACES={"qwen-edit":{},"qwen-edit-lightning":{}};return {imageStages,imageSpaceNextAfterQuota}')();
 for(const refs of [["a"],["a","b"]]){
  const ref={v:14,stage:0,refs,editOrder:"lightning-first",editFallback:true,agnesBackup:true};
  const stages=api.imageStages(ref);
  assert.deepEqual(stages,refs.length===1?["qwen-edit-lightning","qwen-edit","agnes-image"]:["qwen-edit","agnes-image"]);
  assert.equal(stages[api.imageSpaceNextAfterQuota(ref,stages[0])],"agnes-image");
  assert.ok(!api.imageStages({...ref,agnesBackup:false}).includes("agnes-image"));
 }
});
