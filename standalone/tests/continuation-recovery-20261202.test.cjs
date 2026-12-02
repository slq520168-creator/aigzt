const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8");
test("ordinary continuation remains retryable until original message mutation",()=>{
 const chat=w.slice(w.indexOf("async function chat(req"),w.indexOf("/* User-authorized Gemini TTS"));
 assert.match(chat,/if\(!continuation\|\|deepCtx\)markMutation\(\)/);
 assert.match(chat,/markMutation\(\);\s*const changed=await dbRun\(env.DB,"UPDATE messages SET body=/);
 assert.match(w,/if\(!began\|\|e\?\.safeRetry===true\)/);
});
test("continuation shows local status and checks the existing receipt rather than resubmitting unknown outcomes",()=>{
 const s=c.slice(c.indexOf("async function continueTextReply("),c.indexOf("// Resolve each turn independently"));
 for(const text of ["正在继续生成","正在生成后续内容","正在保存续写","续写结果未确认，点击查询"])assert.ok(s.includes(text));
 assert.match(s,/row\._continuationPending\?await recoverChatReceipt\(payload,owner\):await apiChatStream/);
 assert.match(s,/delete row\._continuationPayload;delete row\._continuationPending/);
 assert.match(c,/payload\.deepWork\|\|largePersonal\|\|payload\.continueFrom/);
 assert.match(s,/button\.removeAttribute\("aria-busy"\)/);
});
test("Groq continuation bounds repeated context while retaining code anchor",()=>{
 assert.match(w,/provider==="groq"\?Math\.max\(600,\(continuationCodeAnchor\?\.length\|\|0\)\+80\):2400/);
 assert.match(w,/provider==="groq"\?originalText\.slice\(0,1800\):originalText/);
});
