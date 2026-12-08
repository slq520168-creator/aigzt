const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8"),h=fs.readFileSync("standalone/index.html","utf8");
const src=w.slice(w.indexOf("function quotaNumber("),w.indexOf("function groqModelCapacity("));
const helper=new Function(src+";return {quotaHeaderSnapshot,quotaNumber,quotaResetAt,openRouterQuotaData,modelUsageMode,quotaKeyScope,utcUsageDay,dailyRequestPool}")();
test("Groq request and token windows are not confused; absent header is not zero",()=>{const at=1700000000000,headers={get:k=>({"x-ratelimit-limit-requests":"1000","x-ratelimit-remaining-requests":"998","x-ratelimit-reset-requests":"1h2m","x-ratelimit-limit-tokens":"8000","x-ratelimit-remaining-tokens":"0","x-ratelimit-reset-tokens":"7.66s"}[k]??null)};const s=helper.quotaHeaderSnapshot("groq",headers,at);assert.equal(s.fields[0].label,"每日请求");assert.equal(s.fields[0].limit-s.fields[0].remaining,2);assert.equal(s.fields[1].remaining,0);assert.equal(s.fields[1].resetAt,at+7660);assert.equal(helper.quotaHeaderSnapshot("groq",{get:()=>null},at),null);assert.equal(helper.quotaHeaderSnapshot("unknown",headers,at),null)});
test("OpenRouter only shows returned counters and never infers free quota from tier",()=>{const at=1700000000000;assert.equal(helper.openRouterQuotaData({is_free_tier:true},at).fields.length,0);const s=helper.openRouterQuotaData({free_model_daily_requests:{limit:50,remaining:20,used:30},usage_daily:0},at);assert.equal(s.fields[0].remaining,20);assert.equal(s.dailyCredit,0);assert.equal(helper.openRouterQuotaData({free_model_daily_requests:{limit:50,remaining:20,used:29}},at).fields.length,0)});
test("all modes, actual provider and ownership are distinct",()=>{assert.equal(helper.modelUsageMode("free","free:auto"),"auto");assert.equal(helper.modelUsageMode("free","free:or/test:free"),"shared");assert.equal(helper.modelUsageMode("groq","x"),"personal");assert.notEqual(helper.quotaKeyScope("a","hash"),helper.quotaKeyScope("b","hash"));assert.notEqual(helper.quotaKeyScope(null,"hash"),helper.quotaKeyScope("a","hash"));assert.match(w,/WHERE user_id=\? AND day BETWEEN \? AND \?/);assert.match(w,/dailyTracked/);assert.match(w,/recordModelUsage\(env,user,provider,model,replyLevel,started,received/);});
test("existing settings section displays all modes and shared vs personal quotas",()=>{assert.match(h,/id="settingsUsageResults"/);assert.match(c,/平台使用量/);assert.match(c,/个人 API 使用量/);assert.match(c,/未提供/);assert.match(c,/api\("\/api\/usage\/overview\?range="\+encodeURIComponent\(flight.range\),undefined,15000\)/);assert.match(w,/async function modelUsageOverview\(env,user,range="today"\)\{\s*requireUser\(user\)/);assert.match(w,/if\(path==="\/api\/usage\/overview"&&req.method==="GET"\)return response\(await modelUsageOverview\(env,user/);assert.doesNotThrow(()=>new Function(c));assert.doesNotThrow(()=>new Function(w.replace("export default {","return {")))});

test("usage receipts preserve the actual route, failure and unknown tokens",async()=>{
 const writes=[];
 const record=new Function("dbRun",src+";return recordModelUsage")((db,sql,...args)=>{writes.push(args);return Promise.resolve({success:true})});
 const at=1700000000000,user={id:"user-1"};
 assert.equal(await record({DB:{}},user,"free","free:auto","long",at,{actualModel:"groq/model",usage:{input:15,output:25,total:40}},"groq","auto",["vision"],"evt1"),true);
 assert.deepEqual(writes[0],["user-1:evt1","user-1","bj:2023-11-15","auto","free","free:auto","groq","groq/model","long",'["vision"]',at,1,15,25,40,null]);
 await record({DB:{}},user,"gemini","m","short",at,null,"gemini");
 assert.deepEqual(writes[1].slice(11),[0,null,null,null,null]);
 await record({DB:{}},user,"deepseek","personal-model","standard",at,{actualModel:"model"},"deepseek","work",["work"]);
 assert.equal(writes[2][3],"work");
});

test("daily request pools count provider once, reject stale and non-daily metrics, keep unknown separate",()=>{const now=1700000000000;const q=(provider,kind,model,label,limit,remaining,resetAt=now+60000)=>({provider,kind,selectedModel:model,snapshots:[{model:provider==="openrouter"?"account":model,at:now-1000,fields:[{label,limit,remaining,resetAt}]}]});const or=q("openrouter","shared","openrouter/free","免费模型每日请求",50,6),groq=q("groq","shared","openai/gpt-oss-20b","每日请求",1000,800);const result=helper.dailyRequestPool([or,or,groq,{provider:"vexa",kind:"shared",snapshots:[]},q("openai","shared","x","请求速率窗口",10000,9000),q("openrouter","personal","x","免费模型每日请求",50,40)],"shared",now);assert.deepEqual([result.total,result.used,result.remaining,result.known,result.unknown],[1050,244,806,2,2]);assert.equal(helper.dailyRequestPool([q("groq","shared","x","每日请求",1000,800,now)],"shared",now).total,null);assert.equal(helper.dailyRequestPool([{...or,snapshots:[{...or.snapshots[0],stale:true}]}],"shared",now).remaining,null);});
test("usage overview renders all four modes and keeps the explanation directly visible",()=>{assert.match(c,/\["自动模式","auto"/);assert.match(c,/\["自由模式","free"/);assert.match(c,/\["个人模式","personal"/);assert.match(c,/\["工作模式","work"/);assert.match(h,/id="settingsUsageExplain"[^>]*>说明<\/button><button[^>]*id="settingsUsageRefresh"/);assert.match(h,/id="settingsUsageExplanation"[^>]*><div id="settingsUsageDetails"/);assert.doesNotMatch(h,/id="settingsUsageExplanation"[^>]*hidden/);});

test("partial pools preserve unknown values and withhold overall usage",()=>{const now=1700000000000;const o={provider:"openrouter",kind:"shared",selectedModel:"openrouter/free",snapshots:[{model:"account",at:now-1000,fields:[{label:"免费模型每日请求",limit:50,remaining:6,resetAt:now+1000}]}]},g={provider:"groq",kind:"shared",selectedModel:"openai/gpt-oss-20b",snapshots:[]};const p=helper.dailyRequestPool([o,g,{provider:"vexa",kind:"shared",snapshots:[]}],"shared",now);assert.equal(p.total,50);assert.equal(p.remaining,6);assert.equal(p.unknown,2);assert.equal(helper.dailyRequestPool([{...o,kind:"personal",sharesSitePool:true}],"personal",now).total,null);const display=new Function(c.slice(c.indexOf("function usagePercent("),c.indexOf("function usageModeBar("))+";return usagePercent")();assert.equal(display(p).reference,false);assert.equal(display(p).percent,null);assert.equal(display({...p,unknown:0}).percent,88);});

test("continuation aggregates reported usage without double counting the daily table",()=>{
 const a=new Function(src+";return {messageUsageAccounting,mergeMeasuredUsage}")();
 const first=a.messageUsageAccounting(null,{input:10,output:20,total:30},true,null,0,false);
 const next=a.messageUsageAccounting(JSON.stringify(first),{input:5,output:6,total:11},true,null,0,false);
 assert.equal(next.total,41);assert.equal(next.untracked,null);assert.equal(next.dailyTracked,true);
 const missed=a.messageUsageAccounting(next,{input:2,output:3,total:5},false,{input:2,output:3,total:5},1,false);
 assert.equal(missed.total,46);assert.equal(missed.untracked.total,5);assert.equal(missed.untrackedRequests,1);
 const later=a.messageUsageAccounting(missed,{input:1,output:1,total:2},true,null,0,false);
 assert.equal(later.total,48);assert.equal(later.untracked.total,5);
 assert.equal(a.messageUsageAccounting(first,null,true,null,0,false).total,30);
 assert.equal(a.mergeMeasuredUsage({input:1,output:2,total:3},null).partial,true);
});
test("legacy UTC and Beijing date buckets remain disjoint",()=>{
 const a=new Function(src+";return {usageWindow,utcUsageDay}")();const win=a.usageWindow(Date.parse("2026-12-01T16:01:00Z"),"today");
 assert.equal(win.first,"bj:2026-12-02");assert.equal(win.last,"bj:2026-12-02");
 assert.equal(a.utcUsageDay(win.start),"2026-12-01");
 assert.match(w,/bind\(user.id,utcUsageDay\(win.start\),utcUsageDay\(win.end-1\)\)/);
});
test("display bounds and verified provider quotas",()=>{
 const display=new Function(c.slice(c.indexOf("function usagePercent("),c.indexOf("function usageModeBar("))+";return usagePercent")();
 assert.equal(display({known:1,unknown:0,total:100,used:150}).percent,100);
 assert.equal(display({known:1,unknown:0,total:100,used:-1}).percent,0);
 assert.equal(display({known:1,unknown:0,total:0,used:0}).percent,null);
 assert.equal(display({known:1,unknown:0,total:100,used:NaN}).percent,null);
 const a=new Function(src+";return verifiedDailyQuota")(),now=1700000000000;
 const q={provider:"groq",selectedModel:"x",snapshots:[{model:"x",at:now-1,fields:[{label:"每日请求",limit:100,remaining:10,resetAt:now+1}]}]};
 assert.equal(a(q,now).remaining,10);assert.equal(a(q,now+1),null);assert.equal(a({...q,sharesSitePool:true},now),null);
 assert.equal(a({...q,snapshots:[{...q.snapshots[0],at:now-86400000}]},now),null);
 assert.match(c,/quota=q\.dailyQuota/);
});
test("each physical model attempt is accounted and the chat-level counter does not run twice",()=>{
 assert.match(w,/policy\?\.recordAttempt\)await policy\.recordAttempt\(provider,model,attemptStarted,null\)/);
 assert.match(w,/finally\{if\(attemptStarted!==null&&policy\?\.recordAttempt\)/);
 assert.match(w,/if\(recordAttempt\)await recordAttempt\(source.id,source.model,attemptStarted/);
 assert.match(w,/if\(recordAttempt\)await recordAttempt\("deepseek",model,started/);
 assert.match(w,/savedUserMessages:Number\(messageCount\?\.messages\)/);
});
