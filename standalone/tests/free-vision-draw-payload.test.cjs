const {test}=require("node:test");
const assert=require("node:assert/strict");
const s=require("node:fs").readFileSync(require("node:path").join(__dirname,"../client.js"),"utf8");
const names=["imagePromptLabel","promptSectionBoundary","looksLikeImagePrompt","imagePromptPayload","unwrapVisionSubject","splitNumberedVisionFence","splitVisionPromptFence","freeVisionReplyParts","freeVisionDrawText","imageDrawingPayload","replyDrawPrompt","drawFromReply"];
const snippets=names.map(k=>{const i=s.indexOf("function "+k+"("),j=s.indexOf("\n}",i);assert.ok(i>=0&&j>i,k);return s.slice(i,j+2)});
const harness=new Function("selectedChatMode","messageDraft","S","chatOpenLoading",snippets.join("\n")+"\nfunction messageQuestion(row){return row.question||''}return {freeVisionReplyParts,freeVisionDrawText,imageDrawingPayload,replyDrawPrompt,drawFromReply}");
const f="\x60\x60\x60",sample=["图片内容：18岁成年女性，识图正文。","",f+"markdown","成年女性，165cm，50kg。右手轻触下巴，左手交叉于胸前，浅灰背景，手机快手APP界面元素（时间11:46，4G信号，点赞数等）。真实摄影，环境柔光。",f].join("\n");
const row=(question="")=>({classList:{contains:()=>true},dataset:{},querySelector:()=>null,question,isConnected:true});
const h=harness("free");
const clean="正向提示词：成年女性，右手轻触下巴，左手交叉于胸前，浅灰背景。真实摄影，环境柔光。";
test("the fallback action never forwards an entire legacy vision reply",()=>{
 assert.equal(h.replyDrawPrompt(row(),sample),clean);
 assert.equal(h.replyDrawPrompt(row(),sample.replace(f+"markdown",f+"image-prompt")),clean);
});
test("the prompt-card click uses the same sanitized standalone prompt",()=>{
 const parts=h.freeVisionReplyParts(sample);
 const handler=s.split('generate.addEventListener("click",event=>{')[1].split("});")[0];
 const sent=[],flow=harness("free",(...args)=>sent.push(args),{},false),r=row(),target={dataset:{freeVision:"1"},closest:sel=>sel===".message"?r:{querySelector:()=>({textContent:parts.prompt})}};
 new Function("event","freeVisionDrawText","messageQuestion","imageDrawingPayload","drawFromReply",handler)({currentTarget:target},flow.freeVisionDrawText,x=>x.question,flow.imageDrawingPayload,flow.drawFromReply);
 assert.deepEqual(sent,[[clean,true,"image"]]);
});
test("leave intentional UI recreation to the model",()=>assert.match(h.replyDrawPrompt(row("复刻手机快手APP界面"),sample),/快手APP/));
test("observation only, unfinished fence or ambiguous multiple cards do not get a fallback draw action",()=>{
 for(const value of ["图片内容：仅识图。",sample.slice(0,-3),sample+"\n\n"+sample])assert.equal(h.replyDrawPrompt(row(),value),"");
});
test("ordinary chat and other modes preserve their existing action",()=>{
 assert.equal(h.replyDrawPrompt(row(),"普通聊天"),"普通聊天");
 assert.equal(harness("personal").replyDrawPrompt(row(),sample),sample);
});

test("automatic vision uses only the Chinese drawing prompt and does not send an incomplete or ambiguous reply",()=>{
 const auto=harness("auto");
 assert.equal(auto.replyDrawPrompt(row(),sample),clean);
 assert.equal(auto.replyDrawPrompt(row(),sample.slice(0,-3)),"");
 assert.equal(auto.replyDrawPrompt(row(),sample+"\n\n"+sample),"");
 assert.equal(auto.replyDrawPrompt(row(),"普通聊天"),"普通聊天");
});
