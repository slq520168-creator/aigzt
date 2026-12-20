const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync(require.resolve("../client.js"),"utf8");
const w=fs.readFileSync(require.resolve("../worker.js"),"utf8");
function block(s,a,b){const start=s.indexOf(a),end=s.indexOf(b,start+1);assert.ok(start>=0&&end>start,a);return s.slice(start,end)}
function setup(api,S={user:{id:"owner"}}){
 return new Function("S","api",block(c,"function freeTextReplyExpected(","function explicitCodeDeliverable(")+";return {freeReceiptQuery,recoverChatReceipt}")(S,api)
}
const payload={mode:"general",chatMode:"free",requestId:"original-id"};
test("only free text/code without a confirmed outcome uses the free receipt lookup",()=>{
 const {freeReceiptQuery:q}=setup();
 for(const mode of ["general","code"])for(const code of ["REQUEST_PENDING","REQUEST_UNCERTAIN"])assert.ok(q({...payload,mode},{code}));
 for(const wrong of [{chatMode:"auto"},{chatMode:"personal"},{mode:"image"},{outputImages:true},{requestId:""}])assert.equal(q({...payload,...wrong},{code:"REQUEST_PENDING"}),false);
 assert.equal(q(payload,{code:"SAVED_RETRYABLE"}),false);
});
test("one manual read recovers the saved reply without reposting or assuming an empty reply succeeded",async()=>{
 const result={chatId:"existing",reply:"已有的回复"};
 for(const reply of [result.reply,"  "]){
  const calls=[],{recoverChatReceipt:recover}=setup(async(...args)=>{calls.push(args);return {state:"complete",result:{...result,reply}}});
  const request=recover(payload,"owner",Date.now()+7000,null,1);
  if(reply.trim())assert.deepEqual(await request,result);else await assert.rejects(request,{code:"REQUEST_UNCERTAIN"});
  assert.equal(calls.length,1);assert.equal(calls[0][0],"/api/chat/receipt/original-id");assert.equal(calls[0][1],undefined);
 }
});
test("pending and unknown remain read-only; only an explicit retryable receipt enables resending",async()=>{
 for(const [state,code,savedTurn] of [["pending","REQUEST_PENDING"],["missing","REQUEST_UNCERTAIN"],["unavailable","REQUEST_UNCERTAIN"],["uncertain","REQUEST_UNCERTAIN"],["retryable","REQUEST_RETRYABLE"],["retryable","SAVED_RETRYABLE",{chatId:"c",userMessageId:"m"}]]){
  let calls=0;const {recoverChatReceipt:recover}=setup(async()=>{calls++;return {state,savedTurn}});
  await assert.rejects(recover(payload,"owner",Date.now()+7000,null,1),{code});assert.equal(calls,1);
 }
});
test("manual click queries before draft changes and checks mode and chat again before showing a saved reply",()=>{
 const retry=block(c,'  const retry=messageTool("refresh-cw",automaticTurn','  const transient=');
 const query=block(retry,"if(freeReceiptQuery(submittedPayload,e))","   if(chatRatePause(e))");
 assert.match(query,/recoverChatReceipt\(submittedPayload,mediaOwner,Date\.now\(\)\+7000,null,1\)/);
 assert.match(query,/selectedChatMode==="free"&&S\.chatId===chatAtClick/);
 assert.ok(query.indexOf("if(!stillHere())return;")<query.indexOf("S.chatId=result.chatId"));
 assert.doesNotMatch(query,/sendMessage\(|setComposerDraft\(|confirm\(/);
 const send=block(c,' if(selectedChatMode==="free"&&freeModeChoosing',' const prompt=$("prompt")');
 assert.ok(send.indexOf("openModels();return")<send.indexOf("自由模式暂无可用线路"));
});
test("manually refreshing OpenRouter uses the existing lease and exact shared or personal key only",()=>{
 const source=block(w," async function entry(provider,key,kind,selectedModel)"," const routes=freeSources(env);");
 assert.match(source,/sharesSitePool:true/);
 assert.match(source,/quotaKeyScope\(kind==="personal"\?user\.id:null,await sha\(key\)\)/);
 assert.match(source,/verifyOpenRouter&&provider==="openrouter"\?await openRouterQuota\(env,scope,key,true\)/);
});
