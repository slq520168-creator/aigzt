const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8"),html=fs.readFileSync("standalone/index.html","utf8");
const src=w.slice(w.indexOf("const CHAT_REPLY_CHARS="),w.indexOf("const SHARED_FREE_PREFIX="));
const h=new Function(src+";return {effectiveReplyLevel,chatOutputBudget,groqRequestPlan,groqMessageCost,groqTotalBudget}")();
test("original short standard detailed settings remain distinct for ordinary replies",()=>{
 for(const level of ["short","standard","long"])assert.equal(h.effectiveReplyLevel(level,"general","你好",false),level);
 assert.equal(h.effectiveReplyLevel("invalid","general","你好",false),"standard");
 assert.deepEqual(["short","standard","long"].map(level=>h.chatOutputBudget("groq","openai/gpt-oss-120b",level)),[600,4096,65536]);
 assert.equal(h.chatOutputBudget("openrouter","unknown","long"),4096);
 assert.equal(h.chatOutputBudget("openrouter","known","long",{output:16384}),16384);
});
test("explicit complete code and batches receive long generation without changing stored selection",()=>{
 for(const level of ["short","standard","long"]){
  for(const prompt of ["请写一个部署脚本","生成完整代码","Write a shell script"])assert.equal(h.effectiveReplyLevel(level,"general",prompt,false),"long");
  assert.equal(h.effectiveReplyLevel(level,"general","写20套提示词",true),"long");
 }
 assert.equal(h.effectiveReplyLevel("short","general","解释这段代码",false),"short");
 assert.equal(h.effectiveReplyLevel("standard","code","修改这段代码",false),"long");
});
test("detailed Groq request reserves output under long history, within free TPM",()=>{
 const turns=[{role:"system",content:"当前指令"},{role:"user",content:"此前的问题"},{role:"assistant",content:"旧回复".repeat(3000)},{role:"user",content:"编写完整脚本"}];
 const plan=h.groqRequestPlan(turns,65536,7800);
 assert.equal(plan.messages.at(-1).content,turns.at(-1).content);
 assert.ok(plan.messages.some(m=>m.role==="assistant"));
 assert.ok(plan.maxTokens>=3500);
 assert.ok(160+plan.messages.reduce((n,m)=>n+h.groqMessageCost(m),0)+plan.maxTokens<=7800);
});
test("client and server recognize the same code delivery requests; original UI remains",()=>{
 const workerMatcher=w.slice(w.indexOf("function explicitCodeDeliverable("),w.indexOf("function effectiveReplyLevel(")).trim();
 const clientMatcher=c.slice(c.indexOf("function explicitCodeDeliverable("),c.indexOf("/* Streaming transport; upstream tokens remain unchanged. */")).trim();
 assert.equal(workerMatcher,clientMatcher);
 assert.match(c,/explicitCodeDeliverable\(payload\.message\)/);
 for(const level of ["short","standard","long"])assert.ok(html.includes('data-reply-level="'+level+'"'));
 assert.ok(c.includes("aigzt:reply-level:v1"));
});
