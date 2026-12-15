const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8");
const turn=w.slice(w.indexOf("async function chat(req,"),w.indexOf("/* User-authorized Gemini TTS."));
test("current and historical questions use the selected provider and return its answer",()=>{
 for(const banned of ["liveFactKind","liveFactGuidance","建议先看主管机构","可以优先关注当地同人展","站内建议"])assert.equal(w.includes(banned),false,banned);
 assert.match(turn,/result=nativePlan\?await autoFreeAttachmentReply/);
 assert.match(turn,/result=await callExternal\("site-aion"/);
 assert.match(turn,/const connected=await keyForProvider\(env,user,provider,body.apiKey\)/);
 assert.match(turn,/reply:continuation\|\|remote.length\?storedReply:result.content/);
});
test("the site Gemini text exception receives the date without altering media requests",()=>{
 assert.match(w,/if\(siteGeminiTurn&&!inputParts.length\)body.systemInstruction=\{parts:\[\{text:currentTimeContext\(\)\}\]\}/);
});
