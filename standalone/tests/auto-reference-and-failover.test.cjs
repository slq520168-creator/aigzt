const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),w=fs.readFileSync("standalone/worker.js","utf8");
const fn=new Function(c.slice(c.indexOf("function imagePromptLabel("),c.indexOf("function renderAssistantText("))+c.slice(c.indexOf("function resolveChatTurn("),c.indexOf("async function sendMessage("))+";return resolveChatTurn")();
test("Single and multiple attached images stay in recognition mode",()=>{
 const input={mode:"text",provider:"free",code:false,continueFrom:null,attachments:[{type:"image/jpeg"}]};
 for(const attachments of [input.attachments,[...input.attachments,{type:"image/png"}]]){
  for(const prompt of ["换背景","把头发改成黑色","参考这张图重新生成","分析这张图","对比这些照片"]){
   assert.equal(fn({...input,attachments,prompt}).mode,"text",prompt);
  }
 }
});
test("distinct service pools are attempted before additional OpenRouter models",async()=>{const catalog={sharedFreeModels:[1,2,3].map(i=>({id:"free:or/test/"+i+":free",sharedModel:"test/"+i+":free",shared:true,free:true,type:"text",context:8192})),models:[]};const base=[{id:"groq",key:"g"},{id:"openrouter",key:"o"},{id:"vireonix"},{id:"vexa"}];const f=new Function("freeSources","listModels","catalogOutputCapacity",w.slice(w.indexOf("async function automaticFreeSources("),w.indexOf("async function freeRouteStates("))+";return automaticFreeSources")(()=>base,async()=>catalog,()=>null);for(const level of ["standard","long"]){const result=await f({OPENROUTER_FREE_KEY:"fake-test-key"},"general",level);assert.equal(new Set(result.slice(0,4).map(r=>r.id)).size,4);assert.equal(result.length,9);assert.equal(new Set(result.map(r=>r.routeKey||r.id)).size,9);}});
test("Groq shared vision can succeed without an OpenRouter route",async()=>{const src=w.slice(w.indexOf("const visionRoutePerformance="),w.indexOf("function legacyQueryPrompt("));const calls=[];const f=new Function("freeRouteStates","callExternal","chatOutputBudget","freeRouteRecover","freeRouteFailure","sha",src+";return autoFreeAttachmentReply")(async()=>new Map(),async(...args)=>{calls.push(args);return {content:"seen",actualModel:args[1]}},()=>600,async()=>{},async()=>{},async()=> "test-scope");const parts=[{type:"image_url",image_url:{url:"data:image/png;base64,AA=="}}];const result=await f({GROQ_FREE_KEY:"test-site-key"},{groqCandidate:true,candidates:[],parts},[], "standard",null,()=>20000);assert.equal(result.source,"groq");assert.equal(calls[0][1],"qwen/qwen3.8-27b");assert.equal(calls[0][10],parts);assert.equal(calls[0][12],false);});
test("retry stays attached to the original message and preserves image attachments",()=>{assert.match(c,/retryContext\?\.sentRow\|\|appendMessage/);assert.match(c,/retryContext\?\.loading\|\|appendMessage/);assert.match(c,/textReading&&!retryContext\?positionNewTextReply/);assert.match(c,/S\.attachments=attached\.slice\(\);renderAttachments\(\)/);assert.match(c,/const nativeAnalysis=submittedMode==="text"/);assert.match(w,/blockedProviders\.add\(source\.id\)/);});

test("automatic image analysis falls back to official zero-cost vision router",async()=>{
 const src=w.slice(w.indexOf("const visionRoutePerformance="),w.indexOf("function legacyQueryPrompt("));const calls=[];
 const f=new Function("freeRouteStates","callExternal","chatOutputBudget","freeRouteRecover","freeRouteFailure","sha",src+";return autoFreeAttachmentReply")(async()=>new Map(),async(...args)=>{calls.push(args);if(args[0]==="groq")throw Object.assign(Error("rate limit"),{code:"RATE_LIMIT",status:429});return {content:"image described",actualModel:"test-vision"}},()=>600,async()=>{},async()=>{},async()=> "test-scope");
 const parts=[{type:"image_url",image_url:{url:"data:image/png;base64,AA=="}}];
 const result=await f({GROQ_FREE_KEY:"test-only",OPENROUTER_FREE_KEY:"test-only"},{groqCandidate:true,candidates:["openrouter/free"],parts},[],"standard",null,()=>50000);
 assert.equal(result.source,"openrouter");assert.equal(calls.length,2);assert.equal(calls[1][1],"openrouter/free");assert.equal(calls[1][10],parts);assert.equal(calls[1][12],true);
 assert.match(w,/hasRouter&&visionOnly\?\[\.\.\.matches,"openrouter\/free"\]/);assert.match(w,/body.provider=\{max_price:\{prompt:0,completion:0,request:0,image:0\}/);
});

test("Automatic multi-image recognition forwards both inputs to the vision model",async()=>{
 const src=w.slice(w.indexOf("const visionRoutePerformance="),w.indexOf("function legacyQueryPrompt("));
 const calls=[];
 const reply=new Function("freeRouteStates","callExternal","chatOutputBudget","freeRouteRecover",src+";return autoFreeAttachmentReply")(
  async()=>new Map(),async(...args)=>{calls.push(args);return {content:"Two images compared"}},()=>600,async()=>{}
 );
 const parts=["AA==","AQ=="].map(value=>({type:"image_url",image_url:{url:"data:image/png;base64,"+value}}));
 const result=await reply({OPENROUTER_FREE_KEY:"test-only"},{groqCandidate:true,candidates:["openrouter/free"],parts},[],"standard",null,()=>50000);
 assert.equal(result.source,"openrouter");
 assert.equal(calls.length,1);
 assert.deepEqual(calls[0][10],parts);
});
