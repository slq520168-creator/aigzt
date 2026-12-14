const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const worker=fs.readFileSync(require.resolve("../worker.js"),"utf8");
const client=fs.readFileSync(require.resolve("../client.js"),"utf8");
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j)};
const normalize=new Function(cut(worker,"function normalizeVisionRecognition","function attachmentImageEncoding")+";return normalizeVisionRecognition")();
const front=new Function(cut(client,"function imagePromptLabel","function isDirectVideoRequest")+";return {normalizePromptSections,imageDrawingPayload}")();
const fence=String.fromCharCode(96).repeat(3);
const packet=s=>fence+"image-prompt\n"+s+"\n"+fence;
const observation="竖屏快手截图：右侧有点赞和评论按钮，窗前人物双手托圆盘。";
const drawing="竖屏 9:16，窗边女性双手托白色圆盘，圆盘上有金黄可颂，真实摄影。";
test("mixed upstream and old saved cards keep observation out of the exact draw-button payload",()=>{
 const body=observation+"\nimage-prompt："+drawing;
 const raw=packet(body), result=normalize(raw,1,true);
 assert.ok(result.includes("图片内容：")); assert.equal(result.split(fence)[1],"image-prompt\n"+drawing+"\n");
 const displayed=front.normalizePromptSections(raw.split("\n"),true).join("\n");
 assert.ok(displayed.indexOf(observation)<displayed.indexOf(fence)); assert.equal(displayed.split(fence)[1],"image-prompt\n"+drawing+"\n");
 assert.equal(front.imageDrawingPayload(body),"正向提示词："+drawing);
});
test("an existing description and clean fenced prompt remain separate; descriptions do not fill empty tagged cards",()=>{
 const fixed=normalize("图片内容：窗边女性双手托盘。\n\n"+packet(drawing),1,true);
 assert.equal(fixed.split(fence)[1],"image-prompt\n"+drawing+"\n");
 const empty=observation+"\nimage-prompt：";assert.equal(normalize(packet(empty),1,true),null);
 assert.equal(front.imageDrawingPayload(empty),"");
});
test("multi-image output never crosses the fence boundary",()=>{
 const second="横屏，木桌上的白色杯子，窗光。";
 const input=packet(observation+"\nimage-prompt："+drawing)+"\n\n"+packet("一张桌子局部。\n作图提示词："+second);
 const result=normalize(input,2,true);
 assert.equal(result.split(fence)[1],"image-prompt\n"+drawing+"\n");
 assert.equal(result.split(fence)[3],"image-prompt\n"+second+"\n");
});
test("a new image heading inside the same fence never becomes part of image one's draw payload",()=>{
 const tail="图二 图片内容：\n近景，右手不在画面内。\n另一段未标明用途的近景文字。";
 const raw=packet(drawing+"\n"+tail);
 const normalized=normalize("图片内容：图一 图片内容：\n"+observation+"\n\n"+raw,1,true);
 assert.equal(normalized.split(fence)[1],"image-prompt\n"+drawing+"\n");
 assert.doesNotMatch(normalized,/另一段/);
 const display=front.normalizePromptSections(raw.split("\n"),true).join("\n");
 assert.equal(display.split(fence)[1],"image-prompt\n"+drawing+"\n");
 assert.equal(display.split("image-prompt").length-1,1);
 assert.match(display,/图二[\s\S]*未标明用途/);
 assert.equal(front.imageDrawingPayload(drawing+"\n"+tail),"正向提示词："+drawing);
 assert.equal(normalize(raw,2,true),null);
});
test("two explicitly labelled prompts confined to their own image sections stay actionable",()=>{
 const second="特写，白色咖啡杯，暖光。";
 const raw=packet(drawing+"\n图二 图片内容：\n一只杯子。\nimage-prompt："+second);
 const display=front.normalizePromptSections(raw.split("\n"),true).join("\n");
 assert.equal(display.split(fence)[1],"image-prompt\n"+drawing+"\n");
 assert.equal(display.split(fence)[3],"image-prompt\n"+second+"\n");
});
test("the final recorded answer does not lose onsite observations streamed before the prompt",()=>{
 const retain=new Function(cut(worker,"function normalizeVisionRecognition","function attachmentImageEncoding")+";return retainVisionObservation")();
 const original="图片内容：窗边人物托着盘子。状态栏显示 20:08。\n\n"+packet(drawing);
 assert.equal(retain(original,1),original,'visible source cannot be replaced with the shorter normalization');
 const mixed=packet(observation+"\nimage-prompt："+drawing+"\n图二 图片内容：\n近景中的双手看不见。");
 const stored=retain(mixed,1);
 assert.match(stored,/近景中的双手看不见/);
 const rendered=front.normalizePromptSections(stored.split("\n"),true).join("\n");
 assert.match(rendered,/近景中的双手看不见/);
 assert.equal(rendered.split(fence)[1],"image-prompt\n"+drawing+"\n");
});
test("a description following an un-fenced prompt survives and never enters the draw payload",()=>{
 const raw="作图提示词："+drawing+"\n图片内容：右侧空白，手在取景框外。";
 const rendered=front.normalizePromptSections(raw.split("\n"),true).join("\n");
 assert.equal(rendered.split(fence)[1],"image-prompt\n"+drawing+"\n");
 assert.match(rendered.slice(rendered.lastIndexOf(fence)+3),/右侧空白/);
 const descriptionOnly=front.normalizePromptSections(packet("图片内容：镜面反光。").split("\n"),true).join("\n");
 assert.match(descriptionOnly,/镜面反光/);assert.doesNotMatch(descriptionOnly,/image-prompt/);
});
