const assert=require("node:assert/strict");
const {test}=require("node:test");
const fs=require("node:fs");
const s=fs.readFileSync(require("node:path").join(__dirname,"../worker.js"),"utf8");
const retain=new Function(s.slice(s.indexOf("function normalizeVisionRecognition"),s.indexOf("function attachmentImageEncoding"))+";return retainVisionObservation")();
const fence=String.fromCharCode(96).repeat(3);
const card=(n,desc,prompt,lang="")=>"**图片"+n+"**\n\n图片内容："+desc+"\n\n"+fence+lang+"\n"+prompt+"\n"+fence;
const one=card("一","侧身回眸，手被长袖遮住。","侧背朝向镜头，抬肩回眸，长袖自然垂落。");
const raw=one+"\n\n"+card("二","另外的近景。","近景的提示。","image-prompt")+"\n\n"+card("三","多余的第三图。","第三图的提示。");
test("one physical attachment produces only its first complete observation and draw prompt",()=>{
 assert.equal(retain(raw,1),"图片内容：侧身回眸，手被长袖遮住。\n\n"+fence+"image-prompt\n侧背朝向镜头，抬肩回眸，长袖自然垂落。\n"+fence);
});
test("real multi-image responses and text within one fence are not truncated",()=>{
 assert.match(retain(raw,3),/第三图的提示/);
 const long=card("一","侧身回眸。","侧身回眸，背后有卡片。\n图片二\n这是画面中的字。");
 assert.match(retain(long,1),/这是画面中的字/);
});
test("do not discard observations when the first prompt is missing or unfinished",()=>{
 const raw="图片一\n图片内容：人物侧身。\n"+fence+"\n动作描述尚未结束。\n图片二\n近处有手。";
 assert.equal(retain(raw,1),raw);
});
