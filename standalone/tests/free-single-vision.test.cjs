const {test}=require("node:test");
const assert=require("node:assert/strict");
const s=require("node:fs").readFileSync(require("node:path").join(__dirname,"../worker.js"),"utf8");
const {freeSingleVisionCard,streamFreeSingleVision}=new Function(s.slice(s.indexOf("const freeSingleVisionInstruction"),s.indexOf("// Rendering may reframe"))+";return {freeSingleVisionCard,streamFreeSingleVision}")();
const fence="```", first=["**图片一**","","「图片内容」雨中女子伸手接雨。","",fence+"image-prompt","画面左侧手臂向前伸，掌心朝上；右臂垂在身侧，取景到腰胯。",fence].join("\n");
const extras=["","","**图片二**","","「图片内容」肩颈特写。","",fence+"image-prompt","错误的第二个构图。",fence].join("\n");
test("quoted observation label keeps the original posture and only one prompt",()=>{
 const out=freeSingleVisionCard(first+extras);
 assert.equal(out.end,first.length);
 assert.equal(out.text,["图片内容：雨中女子伸手接雨。","",fence+"image-prompt","画面左侧手臂向前伸，掌心朝上；右臂垂在身侧，取景到腰胯。",fence].join("\n"));
});
test("stream forwards the first card live and never shows phantom shots, even with split delimiters",()=>{
 for(const raw of [first+extras,(first+extras).replaceAll("\n","\r\n")]) for(const size of [1,2,3,17,raw.length]){
  let visible="";
  const send=streamFreeSingleVision(token=>visible+=token);
  for(let i=0;i<raw.length;i+=size)send(raw.slice(i,i+size));
  assert.equal(visible.trimEnd(),raw.slice(0,freeSingleVisionCard(raw).end));
 }
});
test("ordinary answers, refusals and unfinished first cards are not erased",()=>{
 for(const raw of ["一位女子在雨中。","抱歉，无法识别。",first.slice(0,-3)]){
  assert.equal(freeSingleVisionCard(raw),null);
  let visible="";
  const send=streamFreeSingleVision(token=>visible+=token);
  for(const token of raw)send(token);
  assert.equal(visible,raw);
 }
});
test("only the default free-mode single-image path selects the scoped formatting",()=>{
 assert.match(s,/freeSingleRecognition=resourceMode==="free"&&recognitionImages===1&&!continuation&&!body.creativeMode/);
 assert.match(s,/freeSingleRecognition\?freeSingleVisionInstruction:visionSubjectInstruction\(\)/);
});
