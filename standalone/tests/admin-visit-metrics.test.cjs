const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {DatabaseSync}=require("node:sqlite");
const {test}=require("node:test");
const root=path.resolve(__dirname,"..");
const source=fs.readFileSync(path.join(root,"admin/visit-metrics.js"),"utf8");
const migration=fs.readFileSync(path.join(root,"migrations/20261203-admin-visit-metrics.sql"),"utf8");
const day=86400000,t0=Date.UTC(2026,11,3,4),uid="bd3e0f25-d413-4d50-868c-bc7750081111";

function fixture(){
 const sql=new DatabaseSync(":memory:");
 sql.exec("PRAGMA foreign_keys=ON; CREATE TABLE users(id TEXT PRIMARY KEY);"+migration);
 sql.prepare("INSERT INTO users VALUES(?)").run(uid);
 const db={prepare(statement){return {bind(...args){
  const stmt=sql.prepare(statement);
  return {run:()=>({meta:stmt.run(...args)}),first:()=>stmt.get(...args)??null,all:()=>({results:stmt.all(...args)})};
 }}},async batch(stmts){
  sql.exec("BEGIN");try{
   const out=[];for(const stmt of stmts){
    // D1 returns rows for SELECT statements and changes for writes.
    try{out.push(stmt.all())}catch(e){throw e;}
   }
   sql.exec("COMMIT");return out;
  }catch(e){sql.exec("ROLLBACK");throw e;}
 }};
 const response=(payload,status=200)=>Response.json(payload,{status}),fail=(error,status)=>response({error},status);
 const access=async(_env,user,ownerOnly)=>user?.id==="owner"?{role:"owner"}:{role:null,status:user?403:401,error:"denied"};
 const names=["adminNavigationEligible","adminTrafficContext","adminRecordNavigation","adminWriteNavigation","adminVisitSummary","adminTrustedLoginIP","adminRecordLoginHistory","adminLoginHistory","adminPurgeVisitMetrics"];
 const api=new Function("dbGet","dbRun","sha","adminAccess","fail","response",source+"\nreturn {"+names.join(",")+"};")(
  (db,q,...p)=>db.prepare(q).bind(...p).first(),async(db,q,...p)=>db.prepare(q).bind(...p).run(),
  async x=>crypto.createHash("sha256").update(x).digest("hex"),access,fail,response
 );
 return {api,sql,env:{DB:db,AIGZT_ADMIN_VISIT_METRICS:"1",AIGZT_ADMIN_LOGIN_HISTORY:"1"}};
}
function nav({url="https://aigzt.example/",headers={},cf,method="GET"}={}){
 const req=new Request(url,{method,headers:{accept:"text/html,application/xhtml+xml","sec-fetch-mode":"navigate","sec-fetch-dest":"document",...headers}});
 if(cf)Object.defineProperty(req,"cf",{value:cf});return req;
}
const ok=()=>new Response("<html>test</html>",{headers:{"content-type":"text/html; charset=UTF-8","cache-control":"public"}});
const context=()=>({wait:[],waitUntil(p){this.wait.push(p)}});
test("capture only document navigation, not prefetch, API, app assets, iframe, opt-out or errors",()=>{
 const {api}=fixture();
 assert.equal(api.adminNavigationEligible(nav(),ok()),true);
 for(const req of [nav({method:"HEAD"}),nav({url:"https://aigzt.example/api/me"}),nav({url:"https://aigzt.example/?embed=im"}),nav({headers:{"sec-purpose":"prefetch;prerender"}}),nav({headers:{"sec-fetch-dest":"iframe"}}),nav({headers:{"sec-fetch-mode":"cors"}}),nav({headers:{accept:"application/json"}}),nav({headers:{"sec-gpc":"1"}}),nav({headers:{dnt:"1"}})])assert.equal(api.adminNavigationEligible(req,ok()),false);
 assert.equal(api.adminNavigationEligible(nav(),new Response("error",{status:503,headers:{"content-type":"text/html"}})),false);
});
test("records genuine page loads with a secure cookie, never storing the identifier, raw IP, referrer path/query or UA",async()=>{
 const {api,env,sql}=fixture(),ctx=context(),cf={country:"KH",region:"Phnom Penh",colo:"PNH"},headers={referer:"https://example.org/secret?token=abcdef","user-agent":"Mozilla iPhone Mobile secretUA","cf-connecting-ip":"192.0.2.4"};
 const r=api.adminRecordNavigation(nav({headers,cf}),env,ctx,ok()),cookie=r.headers.get("set-cookie");
 assert.match(cookie,/^aigzt_visitor_v1=[a-f0-9]{32}; Path=\/; HttpOnly; Secure; SameSite=Lax;/);
 assert.equal(r.headers.get("cache-control"),"private, no-store");
 const old=cookie.split(";")[0],id=old.split("=")[1];
 const r2=api.adminRecordNavigation(nav({headers:{...headers,cookie:old},cf}),env,ctx,ok());
 assert.equal(r2.headers.get("set-cookie"),null);
 await Promise.all(ctx.wait);
 const rows=sql.prepare("SELECT * FROM aigzt_admin_visits").all();
 assert.equal(rows.length,2);
 assert.equal(rows[0].visitor_hash,crypto.createHash("sha256").update(id).digest("hex"));
 assert.equal(rows[1].visitor_hash,rows[0].visitor_hash);
 assert.deepEqual([rows[0].source,rows[0].country,rows[0].region,rows[0].device],["example.org","KH","Phnom Penh","mobile"]);
 assert.doesNotMatch(JSON.stringify(rows),/secret|192\.0\.2/);
});
test("edge geography is never taken from headers and bot types are not inferred as human without evidence",()=>{
 const {api}=fixture();
 assert.deepEqual(api.adminTrafficContext(nav({headers:{"cf-ipcountry":"US","user-agent":"curl/8"}})),
  {country:null,region:null,device:"unknown",traffic:"suspected_bot",source:"direct"});
 assert.equal(api.adminTrafficContext(nav({cf:{botManagement:{verifiedBot:true,score:99}}})).traffic,"verified_bot");
 assert.equal(api.adminTrafficContext(nav({cf:{botManagement:{verifiedBot:false,score:1}}})).traffic,"suspected_bot");
 assert.equal(api.adminTrafficContext(nav({cf:{botManagement:{verifiedBot:false,score:40}}})).traffic,"likely_human");
 assert.equal(api.adminTrafficContext(nav({headers:{"user-agent":"Mozilla Windows NT"}})).traffic,"unknown");
});
test("5-minute activity is distinct observed browser IDs, not sessions or historic pageviews; old ranges are incomplete",async()=>{
 const {api,env}=fixture();
 const write=(hash,at,traffic="unknown")=>api.adminWriteNavigation(env,hash,{source:"direct",country:"KH",region:"Phnom Penh",device:"desktop",traffic},at);
 await write("old",t0-40*day);
 await write("a",t0-10*60000);
 await write("a",t0-60000);
 await write("b",t0-30000,"likely_human");
 await write("",t0-1000,"verified_bot");
 await write("",t0-500,"suspected_bot");
 const all=await api.adminVisitSummary(env,{start:null,end:null},t0);
 assert.equal(all.visits.total,5);assert.equal(all.visits.unique,2);assert.equal(all.online,2);
 assert.equal(all.visits.coveragePartial,true);assert.equal(all.onlineWindowMinutes,5);
 assert.deepEqual(all.visits.regions.map(v=>({...v})),[{value:"KH: Phnom Penh",count:5}]);
 assert.equal((await api.adminVisitSummary(env,{start:t0-50*day,end:t0-35*day},t0)).visits.total,null);
 assert.equal((await api.adminVisitSummary({...env,AIGZT_ADMIN_VISIT_METRICS:"0"},{},t0)).online,null);
});
test("raw login IP is accepted only from checked Cloudflare ingress; only owner sees bounded records and purge removes history",async()=>{
 const {api,env,sql}=fixture(),ctx=context();
 assert.equal(api.adminTrustedLoginIP(nav({headers:{"cf-connecting-ip":"192.0.2.4"}})),null);
 assert.equal(api.adminTrustedLoginIP(nav({headers:{"cf-connecting-ip":"999.0.2.4"},cf:{colo:"PNH"}})),null);
 assert.equal(api.adminTrustedLoginIP(nav({headers:{"cf-connecting-ip":"2001:db8::1"},cf:{colo:"PNH"}})),"2001:db8::1");
 api.adminRecordLoginHistory(nav({headers:{"cf-connecting-ip":"192.0.2.4"},cf:{colo:"PNH",country:"KH"}}),env,ctx,uid);
 await Promise.all(ctx.wait);
 sql.prepare("INSERT INTO aigzt_admin_login_history(user_id,at,ip,device) VALUES(?,?,?,?)").run(uid,Date.now()-31*day,"192.0.2.8","unknown");
 const p=new URLSearchParams({userId:uid});
 assert.equal((await api.adminLoginHistory(env,{id:"analyst"},p)).status,403);
 const r=await api.adminLoginHistory(env,{id:"owner"},p),data=await r.json();
 assert.equal(r.status,200);assert.equal(data.items.length,1);assert.equal(data.items[0].ip,"192.0.2.4");
 await api.adminPurgeVisitMetrics(env);
 assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM aigzt_admin_login_history").get().n,1);
});
test("verified bot visits never get browser IDs and retention cleanup continues after disabling collection",async()=>{
 const {api,env,sql}=fixture(),ctx=context();
 const bot=nav({cf:{botManagement:{verifiedBot:true,score:1}}});
 assert.equal(api.adminRecordNavigation(bot,env,ctx,ok()).headers.get("set-cookie"),null);
 await Promise.all(ctx.wait);
 const rows=sql.prepare("SELECT visitor_hash,traffic FROM aigzt_admin_visits").all();
 assert.deepEqual(rows.map(x=>({...x})),[{visitor_hash:"",traffic:"verified_bot"}]);
 const disabled={...env,AIGZT_ADMIN_VISIT_METRICS:"0",AIGZT_ADMIN_LOGIN_HISTORY:"0"};
 const off=context();
 assert.equal(api.adminRecordNavigation(nav(),disabled,off,ok()).headers.get("set-cookie"),null);
 assert.equal(off.wait.length,0);
 await api.adminPurgeVisitMetrics(disabled,Date.now()+31*day);
 assert.equal(sql.prepare("SELECT COUNT(*) n FROM aigzt_admin_visits").get().n,0);
});
