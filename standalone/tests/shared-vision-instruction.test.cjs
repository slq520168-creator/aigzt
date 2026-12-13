const assert=require("node:assert/strict");
const {test}=require("node:test");
const fs=require("node:fs");
const source=fs.readFileSync(require("node:path").join(__dirname,"../worker.js"),"utf8");
function block(a,b,from=0){
 const first=source.indexOf(a,from),last=source.indexOf(b,first);
 assert.ok(first>=0&&last>first);
 return source.slice(first,last);
}
const visionBlock=block("const screenshotGuidance=","// Render only model-provided fields")+block("const imageRecognitionInstruction=",'// Native attachment bytes');
const geminiBlock=block("const explicitText=","try{",source.indexOf("}else if(siteGemini){"));
const run=new Function("provider","model","typed","nativeFiles","attachments","nativePlan","context","deepCtx","body",`
 const messages=[{role:"user",body:"ORIGINAL TURN"}], modelMessage="ORIGINAL TURN";
 const promptBatch=false,levelInstruction="",customInstruction="";const FREE_CREATIVE_PROMPTS={};
 const imagePromptTaskIntent=text=>/图片.*提示词/.test(text);
 const deepVisionModel=model=>model==="deepseek-v4-flash";
 ${visionBlock}
 const originalMessages=[...messages];
 ${geminiBlock}
 return {originalMessages,thisTurn,visionInstruction,recognitionImages};
`);
const image={type:"image/png"},pdf={type:"application/pdf"};
function simulate(provider,model,text,files,context=[],deepCtx=null,body={}){
 const parts=files.filter(f=>f.type.startsWith("image/")||f.type==="application/pdf").map(f=>({type:f.type.startsWith("image/")?"image_url":"file"}));
 return run(provider,model,text,files.filter(f=>f.type.startsWith("image/")||f.type==="application/pdf"),files,{parts},context,deepCtx,body);
}
test("the same default image prompt reaches automatic, free and personal chat; multiple images retain context",()=>{
 for(const [provider,model] of [["free","free:auto"],["openrouter","nvidia/nemotron"],["openai","gpt-5"],["groq","qwen"],["deepseek","deepseek-v4-flash"],["site-gemini","gemini-3.5-flash-lite"]]){
  const {originalMessages,thisTurn,visionInstruction,recognitionImages}=simulate(provider,model,"",[image,image],["按附件顺序"]);
  const prompt=visionInstruction;
  assert.equal(recognitionImages,2);
  assert.equal(originalMessages.length,1);
  assert.ok(originalMessages[0].body.endsWith(prompt));
  assert.match(prompt,/按附件顺序.*一个 image-prompt.*画面主题/,provider);
  assert.match(prompt,/主体.*相对位置.*服装颜色与具体版型、两侧手臂各自的姿态.*取景范围/);
  assert.match(prompt,/截图只描述主画面.*外围图标/);assert.doesNotMatch(prompt,/负面|反向提示词/);
  assert.doesNotMatch(prompt??"",/English Prompt|Negative Prompt|推荐比例/,provider);
  assert.match(originalMessages.at(-1).body,/请描述并识别本轮上传的图片[\s\S]*按附件顺序/,provider);
  if(provider==="site-gemini"){assert.ok(thisTurn.includes(prompt));assert.match(thisTurn,/请描述并识别本轮上传的图片[\s\S]*按附件顺序/);assert.doesNotMatch(thisTurn,/ORIGINAL TURN/);}
 }
});
test("a bare recognition command keeps the description and screenshot rules",()=>{
 const result=simulate("site-gemini","gemini-3.5-flash-lite","识图",[image]);
 assert.match(result.thisTurn,/画面主题.*若界面本身是识别对象/);
 assert.ok(result.thisTurn.startsWith("识图"));
});
test("explicit photo questions, PDF and mixed attachments are not forced into prompt-writing",()=>{
 for(const [typed,files] of [["衣服是什么颜色？",[image]],["",[pdf]],["",[image,pdf]],["",[image,{type:"text/plain"}]],["你好",[]],["什么是图片提示词？",[image]]]){
  const result=simulate("site-gemini","gemini-3.5-flash-lite",typed,files);
  assert.equal(result.originalMessages.length,1);
  assert.doesNotMatch(result.thisTurn,/中文正向提示词/);
  if(typed)assert.ok(result.thisTurn.includes(typed));
 }
});
test("explicit image prompt requests retain the existing Markdown contract",()=>{
 const result=simulate("site-gemini","gemini-3.5-flash-lite","请写图中背景的提示词",[image]);
 assert.match(result.originalMessages[0].body,/image-prompt/);
 assert.ok(result.thisTurn.includes(result.originalMessages[0].body));
 assert.match(result.thisTurn,/默认中文.*一个 image-prompt.*主体/);assert.doesNotMatch(result.thisTurn,/负面|反向提示词/);
 assert.doesNotMatch(result.thisTurn,/English Prompt|Negative Prompt|推荐比例/);
 assert.equal(result.thisTurn.split("image-prompt").length,2);
});
