const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const client=fs.readFileSync("standalone/client.js","utf8"),worker=fs.readFileSync("standalone/worker.js","utf8");
test("explicit drawing in free mode and user retry use site media without switching chat mode",()=>{
 assert.match(client,/selectedChatMode==="free"&&S.composerMode==="image"/);
 assert.match(client,/const originatingMode=retryContext\?\.originatingMode\|\|selectedChatMode/);
 assert.match(client,/if\(replyDraw\?selectedChatMode!==originatingMode:submittedPayload\?\.chatMode/);
 assert.match(client,/payload:retryPayload,replyDraw,originatingMode/);
 assert.match(client,/const requestChatMode=replyDraw\?"auto":/);
});
test("site Gemini does not invent a 429 retry duration, respects real Retry-After, and billing remains protected",async()=>{
 const start=worker.indexOf("function freeRetrySeconds("),end=worker.indexOf("function modelLimitDetails(",start);
 const fstart=worker.indexOf("async function freeRouteFailure("),fend=worker.indexOf("async function freeRouteRecover(",fstart);
 const fn=new Function("dbRun", "Date",worker.slice(start,end)+worker.slice(fstart,fend)+"return freeRouteFailure")(async()=>{}, {now:()=>1000});
 const empty={get:()=>null};
 assert.equal((await fn({}, "site-gemini",429,null,empty)).cool_until,1000);
 assert.equal((await fn({}, "site-gemini",429,null,{get:()=>"17"})).cool_until,18000);
 assert.equal((await fn({}, "site-gemini",429,null,{get:()=>"3600"})).cool_until,3601000);
 assert.equal((await fn({}, "site-gemini",402,null,empty)).cool_until,901000);
 assert.match(worker,/n==="retry-after"&&error.retrySeconds\?String\(error.retrySeconds\):null/);
});
