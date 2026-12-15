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

test("外置 image-prompt 标题和带冒号的围栏视作提示词，断在半个词时可以直接接上",()=>{
 for(const [$heading,$lang] of [["**image-prompt:**",""],["image-prompt：","text"],["### image_prompt","txt"],["**作图提示词：**","plaintext"],["", "image-prompt:"],["","prompt-set："]]){
  const before="图片内容：人物站在室内。\n\n"+($heading?$heading+"\n\n":"")+tick+$lang+"\n人物正视镜头，椭";
  const fence=unfinishedContinuationFence(before);
  assert.ok(fence?.imagePrompt,$heading+" "+$lang);
  assert.equal(unfinishedCodeAnchor(before,fence),null);
  const after=mergeTextContinuation(before,"圆脸，背景干净。\n"+tick,fence);
  assert.equal(after,before+"圆脸，背景干净。\n"+tick);
  assert.equal(unfinishedContinuationFence(after),null);
 }
});
test("明确的编程语言始终保留严格代码断点，即使上方是提示词标题",()=>{
 const code="**image-prompt:**\n"+tick+"javascript\nconst current =";
 assert.equal(unfinishedCodeAnchor(code),"const current =");
 assert.throws(()=>mergeCodeContinuation(code,"42;",unfinishedCodeAnchor(code)),/代码断点/);
});
test("续写提示词只带原问题和原回复，不能带入更早的图文或记忆",()=>{
 const c=src.slice(src.indexOf("async function chat(req,"),src.indexOf("/* User-authorized Gemini TTS"));
 assert.match(c,/if\(continuationFence\?\.imagePrompt\)messages=\[original,\{role:"assistant",body:continuation.body\}\]\.filter\(Boolean\)/);
 assert.match(c,/if\(!freshImageTurn&&!continuationFence\?\.imagePrompt&&!siteGemini/);
});
