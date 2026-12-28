const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const client=fs.readFileSync(__dirname+"/../client.js","utf8"),worker=fs.readFileSync(__dirname+"/../worker.js","utf8");
const block=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
test("only a timed Google 402 pauses the site Gemini model for the current account",()=>{
 const state={user:{id:"a"}},clock={now:()=>1000};
 assert.ok(client.includes("function noteSiteGeminiPrecondition("));
 const source=block(client,"const unavailableChatModels=","let modelHistoryOwner")+block(client,"function unavailableChatModel(","let catalogRefreshAt");
 const {noteSiteGeminiPrecondition,unavailableChatModel}=new Function("S","Date","const humanError=e=>e.message;"+source+";return {noteSiteGeminiPrecondition,unavailableChatModel}")(state,clock);
 const model="gemini-3.5-flash-lite",err={code:"GEMINI_PRECONDITION",message:"Gemini 拒绝了免费线路"};
 assert.equal(noteSiteGeminiPrecondition("gemini",model,err),false);
 assert.equal(noteSiteGeminiPrecondition("site-gemini",model,{code:"GEMINI_INVALID_REQUEST"}),false);
 assert.equal(noteSiteGeminiPrecondition("site-gemini",model,err),false);
 assert.equal(unavailableChatModel("site-gemini",model),null);
 assert.equal(noteSiteGeminiPrecondition("site-gemini",model,{code:"QUOTA",upstreamStatus:402,cooldownUntil:2000}),true);
 assert.match(unavailableChatModel("site-gemini",model)?.message,/402/);
 assert.equal(unavailableChatModel("gemini",model),null);
 state.user.id="b";assert.equal(unavailableChatModel("site-gemini",model),null);
 state.user.id="a";clock.now=()=>2000;assert.equal(unavailableChatModel("site-gemini",model),null);
});
test("an actual billing pause stops before send; other failures use explicit same-mode retry",()=>{
 const send=block(client,"async function sendMessage(","const unavailableChatModels=");
 const blockAt=send.indexOf("const blocked=unavailableChatModel(requestProvider,requestModel);");
 assert.ok(blockAt>=0&&blockAt<send.indexOf('appendMessage("user",displayBody)'));
 const handle=block(send,'const retry=messageTool','const transient=');
 assert.match(handle,/retryModelMatches\(submittedPayload,selectedChatMode,S.provider,S.model\)/);
 assert.match(handle,/retryAttachments=attached\.slice\(\)/);
 assert.match(handle,/requestId:chatRetryState\(e\)==="REQUEST_RETRYABLE"\?undefined:requestId/);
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
test("402 is scoped to the real Gemini site route, not the model currently displayed or personal Gemini",()=>{
 const state={user:{id:"a"}};
 const source=block(client,"const unavailableChatModels=","let modelHistoryOwner")+block(client,"function unavailableChatModel(","let catalogRefreshAt");
 const h=new Function("S","Date","const humanError=e=>e.message;"+source+";return {noteSiteGeminiPrecondition,unavailableChatModel}")(state,{now:()=>1000});
 const error={code:"QUOTA",upstreamStatus:402,cooldownUntil:2000,message:"provider error"};
 assert.equal(h.noteSiteGeminiPrecondition("openrouter","any",error),false);
 assert.equal(h.noteSiteGeminiPrecondition("gemini","gemini-3.5-flash-lite",error),false);
 assert.equal(h.noteSiteGeminiPrecondition("site-gemini","gemini-3.5-flash-lite",error),true);
 assert.equal(h.unavailableChatModel("site-gemini","gemini-3.5-flash-lite").code,"GEMINI_BILLING_BLOCK");
});
test("explicit retry cannot silently use the previous failed provider after switching models",()=>{
 const guard=new Function(block(client,"function retryModelMatches","function chatRetryState")+";return retryModelMatches")();
 const prior={chatMode:"free",provider:"openrouter",model:"openrouter/free",mode:"general"};
 assert.equal(guard(prior,"free","site-gemini","gemini-3.5-flash-lite"),false);
 assert.equal(guard(prior,"free","openrouter","openrouter/free"),true);
 assert.equal(guard(prior,"personal","openrouter","openrouter/free"),false);
 assert.match(client,/status.title=providerLabel\(requestProvider\)\+" · "\+requestModel\+" · "\+humanError\(e\)/);
});
test("Gemini cooldown reads exactly its own route and prevents submission before attachment or conversation writes",async()=>{
 let q;
 const body=block(worker,"async function readSiteGeminiState","async function freeRouteStates");
 const h=new Function("dbGet","workError",body+";return {readSiteGeminiState,assertSiteGeminiReady}")((db,sql,key)=>{q={sql,key};return Promise.resolve({last_status:402,cool_until:2000})},(msg,status)=>Object.assign(Error(msg),{status}));
 const row=await h.readSiteGeminiState({DB:{}});assert.match(q.sql,/WHERE provider=\? LIMIT 1/);assert.equal(q.key,"site-gemini");
 assert.throws(()=>h.assertSiteGeminiReady(row,1000),{code:"MODEL_COOLDOWN",upstreamStatus:402});
 assert.doesNotThrow(()=>h.assertSiteGeminiReady(row,2001));
 const chat=block(worker,"async function chat(req","const attachments=");
 assert.ok(chat.includes("assertSiteGeminiReady(siteGeminiState)"));
});
test("OpenRouter reports provider limit classification without claiming a measured zero balance or day quota",()=>{
 const classify=new Function(block(worker,"function classifyModelFailure","async function externalModelFailure")+";return classifyModelFailure")();
 const daily=classify(429,{error:{metadata:{limit_source:"openrouter_free_tier_daily"}}},"openrouter");
 assert.equal(daily.code,"SHARED_QUOTA");assert.match(daily.message,/429.*尚未核实/);assert.doesNotMatch(daily.message,/已耗尽/);
 const credit=classify(402,{error:{metadata:{limit_source:"openrouter_credits"}}},"openrouter");
 assert.equal(credit.code,"BILLING");assert.match(credit.message,/402.*尚未核实/);
 const quota=classify(402,{error:{code:"insufficient_quota"}},"site-gemini");
 assert.equal(quota.code,"QUOTA");assert.match(quota.message,/尚未核实/);
});
test("quota counters expire after the existing thirty minute refresh window instead of looking like real-time balance",()=>{
 const source=block(worker,"function verifiedDailyQuota","function dailyRequestPool");
 const quota=new Function(source+";return verifiedDailyQuota")(),now=1700000000000;
 const q={provider:"openrouter",selectedModel:"x",snapshots:[{model:"account",at:now-30*60000,fields:[{label:"免费模型每日请求",limit:50,remaining:0,resetAt:now+3600000}]}]};
 assert.equal(quota(q,now),null);
 assert.match(client,/API Key 消费限额剩余（非账户余额）/);
});
test("OpenRouter daily refusal displays exact same-key evidence, including a nonzero contradictory snapshot, without guessing",()=>{
 const describe=new Function("QUOTA_REFRESH_MS",block(worker,"function describeOpenRouterDailyEvidence","function queueUsageQuota")+";return describeOpenRouterDailyEvidence")(1800000);
 const now=1700000000000,error={upstreamStatus:429,limitKind:"openrouter_free_tier_daily",message:"unknown"};
 const snapshot={at:now,fields:[{label:"免费模型每日请求",limit:50,remaining:38,resetAt:now+1000}]};
 assert.equal(describe(error,snapshot,now),true);assert.match(error.message,/38\/50.*实际原因未确认/);
 assert.equal(describe(error,{...snapshot,at:now-1800000},now),false);
 assert.equal(describe({...error,limitKind:"upstream_provider_shared_pool"},snapshot,now),false);
});
test("the existing quota refresh coalesces official key reads and does not resubmit inference",async()=>{
 const src=block(worker,"async function openRouterQuota(","function describeOpenRouterDailyEvidence");
 let requests=0,claims=0,writes=0;
 const quota=new Function("quotaRefreshes","QUOTA_REFRESH_MS","claimUsageMaintenance","fetch","openRouterQuotaData","saveQuotaSnapshot","dbGet",src+";return openRouterQuota")(new Map(),1800000,async()=>{claims++;return true},async(url,init)=>{requests++;assert.equal(url,"https://openrouter.ai/api/v1/key");assert.equal(init.headers.authorization,"Bearer test-key");return Response.json({data:{free_model_daily_requests:{limit:50,remaining:38}}})},d=>({at:Date.now(),fields:[{label:"免费模型每日请求",...d.free_model_daily_requests,resetAt:Date.now()+10000}]}),async()=>{writes++},async()=>null);
 const [first,second]=await Promise.all([quota({},"personal:u:hash","test-key",true),quota({},"personal:u:hash","test-key",true)]);
 assert.equal(first.fields[0].remaining,38);assert.equal(second.fields[0].remaining,38);
 await quota({},"personal:u:hash","test-key",true);assert.deepEqual([requests,claims,writes],[1,1,1]);
});
