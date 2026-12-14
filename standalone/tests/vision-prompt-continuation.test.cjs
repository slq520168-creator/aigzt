const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync("standalone/worker.js","utf8");
const {unfinishedContinuationFence,unfinishedCodeAnchor,mergeTextContinuation,mergeCodeContinuation}=new Function(src.slice(src.indexOf("function unfinishedContinuationFence"),src.indexOf("function groqMessageCost"))+";return {unfinishedContinuationFence,unfinishedCodeAnchor,mergeTextContinuation,mergeCodeContinuation}")();
const tick=String.fromCharCode(96).repeat(3);
const original="图片内容：城市夜景。\n\n"+tick+"image-prompt\n人物手臂向画面左侧伸展，手部";
test("识图正文保留，未闭合的生图提示词按文字接续，不校验代码断点",()=>{
 const fence=unfinishedContinuationFence(original);
 assert.equal(unfinishedCodeAnchor(original,fence),null);
 assert.equal(mergeTextContinuation(original,"伸出画面边缘。\n"+tick,fence),original+"伸出画面边缘。\n"+tick);
});
test("模型重开提示词块或重复结尾时，原作图段不被切成两块",()=>{
 const fence=unfinishedContinuationFence(original);
 const next=tick+"image-prompt\n左侧伸展，手部伸出画面边缘。\n"+tick;
 const merged=mergeTextContinuation(original,next,fence);
 assert.equal(merged,original+"伸出画面边缘。\n"+tick);
 assert.equal(unfinishedContinuationFence(merged),null);
});
test("真正的代码仍要求精确断点，prompt-set 则不要求",()=>{
 const code=tick+"javascript\nconst a = ";
 const a=unfinishedCodeAnchor(code);
 assert.equal(a,"const a = ");
 assert.throws(()=>mergeCodeContinuation(code,"1;",a),/代码断点/);
 assert.equal(unfinishedCodeAnchor(tick+"prompt-set\n横屏城市夜景"),null);
});
