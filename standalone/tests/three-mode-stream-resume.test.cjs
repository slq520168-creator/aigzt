const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8");
function load(src,start,end,args={}){return new Function(...Object.keys(args),src.slice(src.indexOf("async function "+start+"("),src.indexOf(end,src.indexOf("function "+start+"(")))+";return "+start)(...Object.values(args))}
const read=load(w,"readChatCompletionStream","async function callExternal",{
 CHAT_REPLY_CHARS:5000,verifiedTokenUsage:()=>null,measuredUsageBilling:()=>null,confirmedWebSearch:()=>false,
 replyWasLimited:x=>x==="length"||x==="max_tokens",
});
test("native streaming endpoints that return final JSON do not lose answer or completion status",async()=>{
 for(const [provider,body,answer,limited] of [
  ["openai",{status:"completed",output:[{type:"message",content:[{type:"output_text",text:"原图可见"}]}]},"原图可见",false],
  ["claude",{stop_reason:"max_tokens",content:[{type:"thinking",thinking:"hidden"},{type:"text",text:"两张图"}]},"两张图",true],
  ["gemini",{candidates:[{finishReason:"STOP",content:{parts:[{text:"hidden",thought:true},{text:"真实回复"}]}}]},"真实回复",false],
  ["groq",{choices:[{finish_reason:"stop",message:{content:"原样回复"}}]},"原样回复",false]
 ]){
  const parts=[],r=await read(Response.json(body),"original",x=>parts.push(x),provider);
  assert.equal(r.content,answer);assert.equal(parts.join(""),answer);assert.equal(r.incomplete,limited);
 }
});
test("dedicated free mode streams a distinct fallback without resending the selected model",async()=>{
 const attempts=[], seen=[], forward=x=>seen.push(x);
 const fn=load(w,"dedicatedBackup","async function requireSiteZai",{
  recoverableFreeRoute:()=>true,verifiedSiteZaiModels:async()=>[{id:"first",inputImages:true},{id:"second",inputImages:true}],
  callExternal:async(...args)=>(attempts.push(args),args[7]("答案"),{content:"答案"}),siteZaiKey:()=>"site",
 });
 const parts=[{type:"image_url",image_url:{url:"data:image/png;base64,original"}}];
 const r=await fn({}, {},{provider:"site-zai",model:"first",chatMode:"free"},[],parts,"standard",()=>10000,()=>{},{upstreamStatus:429},null,0,forward);
 assert.equal(r.content,"答案");
 assert.deepEqual(attempts.map(a=>a[1]),["second"]);
 assert.equal(attempts[0][8],false);assert.deepEqual(seen,["答案"]);assert.equal(attempts[0][10],parts);
});
test("chat completion goes directly to the real result instead of replaying an animation",()=>{
 assert.doesNotMatch(c,/animateCompletedReply/);
 assert.match(c,/appendMessage\("assistant",result.reply/);
});
test("uploads at most two originals at once; preserves selection order and allows a failed item",async()=>{
 const uploadOrdered=load(c,"uploadInSelectionOrder","async function uploadSelected"),pending=new Map(),sent=[],shown=[],errors=[];
 const job=uploadOrdered(["first","second","third"],2,()=>true,x=>{sent.push(x);return new Promise((resolve,reject)=>pending.set(x,{resolve,reject}))},x=>shown.push(x),e=>errors.push(e.message));
 assert.deepEqual(sent,["first","second"]);
 pending.get("second").resolve("second");await Promise.resolve();
 assert.deepEqual(sent,["first","second","third"]);assert.deepEqual(shown,[]);
 pending.get("first").reject(Error("upload failed"));pending.get("third").resolve("third");
 await job;assert.deepEqual(shown,["second","third"]);assert.deepEqual(errors,["upload failed"]);
});
test("dedicated fallback that already emitted a reply is never switched again",async()=>{
 const calls=[],deltas=[];
 const fn=load(w,"dedicatedBackup","async function requireSiteZai",{
  recoverableFreeRoute:()=>true,verifiedSiteZaiModels:async()=>[{id:"first"},{id:"second"},{id:"third"}],
  callExternal:async(...args)=>{calls.push(args[1]);args[7]("已收到");throw Error("connection lost")},siteZaiKey:()=>"site",
 });
 await assert.rejects(fn({}, {},{provider:"site-zai",model:"first",chatMode:"free"},[],[],"standard",()=>10000,()=>{},{upstreamStatus:429},null,0,x=>deltas.push(x)),/connection lost/);
 assert.deepEqual(calls,["second"]);assert.deepEqual(deltas,["已收到"]);
});
