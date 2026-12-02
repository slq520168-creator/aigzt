const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8");
const h=new Function(w.slice(w.indexOf("const CHAT_REPLY_CHARS="),w.indexOf("const SHARED_FREE_PREFIX="))+";return {groqRequestPlan,groqMessageCost,groqReasoning,chatOutputBudget}")();
test("continuation prioritizes new output without exceeding actual Groq request guard",()=>{
 const turns=[{role:"system",content:"当前规则".repeat(100)},{role:"user",content:"完整说明所有流程"},{role:"assistant",content:"此前已经完成的详细说明".repeat(250)},{role:"user",content:"请继续原任务，原任务为完整说明所有流程，所选回复结尾："+"已经完成的段落".repeat(55)}];
 const max=h.chatOutputBudget("groq","openai/gpt-oss-120b","long");
 for(const budget of [7800,4800,32000]){
  const original=h.groqRequestPlan(turns,max,budget),next=h.groqRequestPlan(turns,max,budget,true);
  assert.ok(next.maxTokens>=original.maxTokens);
  assert.equal(next.messages.at(-1).content,turns.at(-1).content);
  assert.ok(160+next.messages.reduce((n,m)=>n+h.groqMessageCost(m),0)+next.maxTokens<=budget);
 }
 assert.ok(h.groqRequestPlan(turns,max,7800,true).maxTokens>h.groqRequestPlan(turns,max,7800).maxTokens);
});
test("only GPT-OSS continuation reasoning is reduced; ordinary three levels unchanged",()=>{
 for(const model of ["openai/gpt-oss-20b","openai/gpt-oss-120b"]){
  assert.equal(h.groqReasoning(model,"long").reasoning_effort,"medium");
  assert.equal(h.groqReasoning(model,"long",true).reasoning_effort,"low");
  assert.deepEqual(["short","standard","long"].map(l=>h.chatOutputBudget("groq",model,l)),[600,4096,65536]);
 }
 assert.deepEqual(h.groqReasoning("qwen/qwen3.8-27b","long",true),h.groqReasoning("qwen/qwen3.8-27b","long"));
});
test("continuation request and retry use continuation budget only on existing text route",()=>{
 assert.match(w,/continuation:!!continuation&&!deepCtx/);
 assert.match(w,/groqRequestPlan\(history,maxTokens,groqBudget,policy\?\.continuation===true\)/);
 assert.ok(w.includes("不要只补一小段"));
});
