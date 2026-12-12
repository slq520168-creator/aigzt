const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const js=fs.readFileSync("standalone/worker.js","utf8"),part=js.slice(js.indexOf("function currentTimeContext("),js.indexOf("function deepVisionModel("));
const f=new Function("truncate","historicalMediaText",part+"return {currentTimeContext,chatProviderHistory}")((v,n)=>v.slice(0,n),v=>v);
test("server date uses Beijing time and handles date/year rollover",()=>{for(const [input,want] of [["2026-12-01T16:00:00Z","2026-12-02 00:00:00"],["2026-12-31T16:00:00Z","2027-01-01 00:00:00"],["2026-12-02T06:00:00Z","2026-12-02 14:00:00"]])assert.ok(f.currentTimeContext(new Date(input)).includes(want));assert.doesNotMatch(f.currentTimeContext(),/未核实|训练截止|不得/)});
test("provider history receives clock context without losing user message",()=>{const history=f.chatProviderHistory([{role:"user",body:"今天新闻"}]);assert.equal(history[0].role,"system");assert.match(history[0].content,/北京时间 UTC\+8/);assert.deepEqual(history[1],{role:"user",content:"今天新闻"});});
test("only duplicate system messages are removed; user and assistant history stays intact",()=>{
 const context="用户保存的上下文"+ "字".repeat(3500);
 const current="请交付完整代码："+ "a".repeat(10000);
 const messages=[{role:"system",body:"用户自定义要求"},{role:"system",body:" 用户自定义要求 "},{role:"system",body:context},{role:"user",body:"重复问题"},{role:"assistant",body:"原回复"},{role:"user",body:"重复问题"},{role:"user",body:current}];
 assert.deepEqual(f.chatProviderHistory(messages).slice(1),[messages[0],...messages.slice(2)].map(m=>({role:m.role,content:m.body})));
});
