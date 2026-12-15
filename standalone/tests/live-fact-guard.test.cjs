const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8");
const slice=(a,b)=>w.slice(w.indexOf(a),w.indexOf(b,w.indexOf(a)));
const compile=()=>Function(slice("function liveFactKind(","function chatProviderHistory(")+";return {liveFactKind,liveFactGuidance}")();
test("actual event examples and dynamic facts do not turn into invented schedules or sources",()=>{
 const {liveFactKind:kind,liveFactGuidance:guidance}=compile();
 for(const q of ["2027东南亚动漫展","柬埔寨动漫展","2027年金边的CACE是哪天？","周六金边有哪些好玩的活动","下周金边漫展门票多少钱","金边这周末演唱会嘉宾和住宿","2027 Southeast Asia anime expo","今早新闻","最新泰国总理是谁","现在 iPhone 多少钱","柬埔寨漫展官网是什么"]){
  const k=kind(q);assert.ok(k,q);const a=guidance(k);assert.doesNotMatch(a,/https?:|\bUSD\b|25 美元|65 美元|2027|CACE/);assert.match(a,/推荐|优先|可先|建议|suggest|start with/i);
 }
 assert.equal(kind("官网和票价呢",true),"event");
});
test("static, creative, source analysis, and ordinary work stay on the chosen model",()=>{
 const {liveFactKind:kind}=compile();
 for(const q of ["今天几号","什么是动漫展","动漫展一般有哪些区域","我想策划2027年动漫展，写招商方案","写个2027东南亚动漫展的虚构故事","把‘2027东南亚动漫展’翻译成英文","用 Python 查询今年新闻数据并排序","科技新闻是什么","美元价格怎样计算","解释股价","2027年1月1日是星期几","帮我画一张动漫展海报","总结下面的公告：金边漫展定于明天","how to organize an anime convention in 2027","write a fictional anime expo story"]){assert.equal(kind(q),null,q);}
});
test("the guard bypasses all three model dispatches, with no model success or usage credit",()=>{
 const c=slice("async function chat(req,","/* User-authorized Gemini TTS");
 assert.match(c,/\["auto","free","personal"\]\.includes\(resourceMode\)/);
 assert.match(c,/!body\.attachments\?\.length.*!body\.outputImages.*!body\.imageOnly/);
 const start=c.indexOf("if(liveGuidance){\n   result=");
 assert.ok(start>0&&start<c.indexOf('result=nativePlan?await autoFreeAttachmentReply'));
 assert.match(c,/primarySucceeded:!liveGuidance&&\(provider==="free"\|\|primarySucceeded\)/);
 assert.match(c,/if\(!liveGuidance&&!customHfImage&&!handoff/);
 assert.match(c,/!liveGuidance\?await requireSiteGemini/);
});
test("the site Gemini text exception receives an authoritative clock without changing media payloads",()=>{
 const c=slice("async function callExternal("," if(zeroOnly)");
 assert.match(c,/siteGeminiTurn&&!inputParts\.length/);
 assert.match(c,/body\.systemInstruction=\{parts:\[\{text:currentTimeContext\(\)\}\]\}/);
});

test("past editions and earlier public records remain ordinary history questions",()=>{
 const {liveFactKind:kind}=compile();
 const now=new Date("2026-12-15T08:00:00Z");
 for(const q of ["柬埔寨往届有哪些动漫展？","2024金边漫展有哪些","去年的动漫展是谁主办的","柬埔寨以前办过哪些漫展","2026年10月金边漫展","回顾2019年新闻","Which anime conventions did Cambodia host in 2024?","Past anime conventions in Cambodia"])assert.equal(kind(q,false,now),null,q);
 for(const q of ["2024和2027年柬埔寨动漫展","往届办过，那么明年排期和票价呢","去年办过的动漫展现在有官网吗","2026年12月31日柬埔寨漫展"])assert.equal(kind(q,false,now),"event",q);
});
