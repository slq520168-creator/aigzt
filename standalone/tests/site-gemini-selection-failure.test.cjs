const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const client=fs.readFileSync(__dirname+"/../client.js","utf8"),worker=fs.readFileSync(__dirname+"/../worker.js","utf8");
const block=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
test("confirmed site Gemini precondition blocks only that model and account, not invalid arguments or personal Gemini",()=>{
 const state={user:{id:"a"}},clock={now:()=>1000};
 assert.ok(client.includes("function noteSiteGeminiPrecondition("));
 const source=block(client,"const unavailableChatModels=","let modelHistoryOwner")+block(client,"function unavailableChatModel(","let catalogRefreshAt");
 const {noteSiteGeminiPrecondition,unavailableChatModel}=new Function("S","Date","const humanError=e=>e.message;"+source+";return {noteSiteGeminiPrecondition,unavailableChatModel}")(state,clock);
 const model="gemini-3.5-flash-lite",err={code:"GEMINI_PRECONDITION",message:"Gemini 拒绝了免费线路"};
 assert.equal(noteSiteGeminiPrecondition("gemini",model,err),false);
 assert.equal(noteSiteGeminiPrecondition("site-gemini",model,{code:"GEMINI_INVALID_REQUEST"}),false);
 assert.equal(noteSiteGeminiPrecondition("site-gemini",model,err),true);
 assert.equal(unavailableChatModel("site-gemini",model)?.message,err.message);
 assert.equal(unavailableChatModel("gemini",model),null);
 state.user.id="b";assert.equal(unavailableChatModel("site-gemini",model),null);
 state.user.id="a";clock.now=()=>1000+15*60000;assert.equal(unavailableChatModel("site-gemini",model),null);
});
test("a known Gemini block stops before send; failed turn only offers an explicit model switch",()=>{
 const send=block(client,"async function sendMessage(","const unavailableChatModels=");
 const blockAt=send.indexOf("const blocked=unavailableChatModel(requestProvider,requestModel);");
 assert.ok(blockAt>=0&&blockAt<send.indexOf('appendMessage("user",displayBody)'));
 const handle=block(send,"if(geminiPrecondition){","const retry=messageTool");
 assert.match(handle,/openModels\(false,"free"\)/);
 assert.match(handle,/S\.attachments=attached\.slice\(\)/);
 assert.doesNotMatch(handle,/sendMessage\(|api\(/);
 assert.match(client,/geminiBlocked\?"Gemini 3\.5 Flash-Lite 暂不可用"/);
});
test("only recognized Gemini preconditions yield specific safe notices; raw provider content never leaks",()=>{
 const classify=new Function(block(worker,"function classifyModelFailure","async function externalModelFailure")+";return classifyModelFailure")();
 const f=(message,provider="site-gemini")=>classify(400,{error:{status:"FAILED_PRECONDITION",message}},provider);
 assert.match(f("User location is not supported for the API use. private-data").message,/地区/);
 assert.match(f("The Gemini API free tier is not available for this project. private-data").message,/Google 项目/);
 assert.equal(f("other private-data").code,"GEMINI_PRECONDITION");
 assert.doesNotMatch(JSON.stringify([f("other private-data"),f("User location is not supported for the API use. private-data")]),/private-data/);
 assert.equal(f("User location is not supported for the API use.","gemini").code,"UPSTREAM_ERROR");
});
