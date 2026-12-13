const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {DatabaseSync}=require("node:sqlite");
const worker=fs.readFileSync(path.join(__dirname,"../worker.js"),"utf8");
const migrations=path.join(__dirname,"../migrations");
const owner="4dd84000-00f1-4d05-a820-000000000001",staff="4dd84000-00f1-4d05-a820-000000000002",outsider="4dd84000-00f1-4d05-a820-000000000003";
const at=Date.parse("2026-12-03T01:00:00Z"),email="owner@example.test",dirname=path.join(__dirname,"..");
async function fixture(opts={}){
 const db=new DatabaseSync(":memory:");
 db.exec("CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT,passhash TEXT,salt TEXT,created_at INTEGER);CREATE TABLE sessions(tokenhash TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER,created_at INTEGER);CREATE TABLE messages(id TEXT,user_id TEXT,created_at INTEGER);CREATE TABLE imai_work_tasks(id TEXT,user_id TEXT,provider TEXT,role TEXT,state TEXT,created_at INTEGER,updated_at INTEGER,prompt TEXT,result TEXT);CREATE TABLE imai_deep_links(user_id TEXT,kind TEXT,scope TEXT,ciphertext TEXT,updated_at INTEGER);CREATE TABLE imai_work_repositories(user_id TEXT,full_name TEXT,ciphertext TEXT,updated_at INTEGER);CREATE TABLE imai_work_connections(user_id TEXT,provider TEXT,ciphertext TEXT,updated_at INTEGER);");
 for(const f of ["20261128-daily-model-usage.sql","20261202-model-usage-receipts.sql","20261203-admin-roles.sql","20261203-admin-routing-controls.sql","20261203-admin-tool-overrides.sql","20261203-admin-visit-metrics.sql"])db.exec(fs.readFileSync(path.join(migrations,f),"utf8"));
 const assets=worker.replace("__ADMIN_HTML__",JSON.stringify(fs.readFileSync(path.join(dirname,"admin/index.html"),"utf8"))).replace("__ADMIN_CSS__",JSON.stringify(fs.readFileSync(path.join(dirname,"admin/style.css"),"utf8"))).replace("__ADMIN_JS__",JSON.stringify(fs.readFileSync(path.join(dirname,"admin/app.js"),"utf8")));
 const route=opts.built?(await import(require("node:url").pathToFileURL(opts.built).href)).default:
  new Function(assets.replace("__LOCAL_MODEL_ASSETS__","{}").replace("const HTML=__HTML__;","const HTML='chat';").replace("const CSS=__CSS__;","const CSS='';").replace("const CLIENT=__CLIENT__;","const CLIENT='';").replace("export default {","return {"))();
 const DB={prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args)??null,all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>({meta:db.prepare(sql).run(...args)})}}}},batch:async stmts=>{db.exec("BEGIN");try{const out=[];for(const stmt of stmts)out.push(await stmt.run());db.exec("COMMIT");return out;}catch(e){db.exec("ROLLBACK");throw e}}};
 const env={DB,AIGZT_ADMIN_OWNER_ID:owner};
 for(const [id,mail] of [[owner,email],[staff,"staff@example.test"],[outsider,"ordinary@example.test"]])
  db.prepare("INSERT INTO users VALUES(?,?, 'never-send-hash','never-send-salt', ?)").run(id,mail,at-1000);
 db.prepare("INSERT INTO aigzt_admin_roles VALUES(?,?,?)").run(staff,"analyst",at);
 for(const [i,id] of [owner,staff,outsider].entries()){
  const token=String(i+1).repeat(64),hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
  db.prepare("INSERT INTO sessions VALUES(?,?,?,?)").run(Buffer.from(hash).toString("hex"),id,Date.now()+1000000,at);
 }
 db.prepare("INSERT INTO imai_deep_links VALUES(?,'worker','private scope','sealed secret',?)").run(outsider,at);
 db.prepare("INSERT INTO imai_work_repositories VALUES(?,'private owner/repo','sealed private repo key',?)").run(outsider,at);
 const put=db.prepare("INSERT INTO model_usage_receipts VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
 put.run("known",owner,"bj:2026-12-03","auto","free","auto","groq","model","short",'["chat"]',at,1,10,4,14,null);
 put.run("paid",staff,"bj:2026-12-03","personal","x","model","x","model","short",'["chat"," vision"]',at,1,2,3,5,.00005);
 db.prepare("INSERT INTO imai_work_tasks VALUES('id',?,'manus','executeA','running',?,?, 'private prompt','private repository')").run(outsider,at,at);
 function call(url,n,extra={},method="GET",body=null,origin="https://aigzt.example"){
  return route.fetch(new Request("https://aigzt.example"+url,{method,headers:n?{origin,"content-type":"application/json",cookie:"aigzt_session="+String(n).repeat(64)}:{},...(body?{body:JSON.stringify(body)}:{})}),{...env,...extra},{});
 }
 return {call,db,env,route};
}
test("admin API is denied without a session, owner configuration or correct server role; analysts cannot list users",async()=>{
 const {call}=await fixture();
 for(const [n,status,env] of [[null,401,{}],[3,403,{}],[1,503,{AIGZT_ADMIN_OWNER_ID:""}]])assert.equal((await call("/api/admin/overview",n,env)).status,status);
 assert.equal((await call("/api/admin/overview",2)).status,200);
 assert.equal((await call("/api/admin/users",2)).status,403);
 assert.equal((await call("/api/admin/overview",1,{},"POST")).status,405);
});
test("admin overview uses existing D1 receipt aggregates, Beijing date ranges and null for unmeasured visitors",async()=>{
 const {call}=await fixture(),r=await call("/api/admin/overview?range=custom&first=2026-12-03&last=2026-12-03",1);
 assert.equal(r.status,200);assert.equal(r.headers.get("cache-control"),"no-store");const j=await r.json();
 assert.equal(j.timezone,"Asia/Shanghai");assert.equal(j.usage.selected.calls,2);assert.equal(j.usage.selected.tokens,19);
 assert.equal(j.usage.selected.costUnknown,1);assert.equal(j.usage.selected.costUsd,.00005);assert.equal(j.visits.total,null);assert.equal(j.users.online,null);
 assert.equal(j.tasks.total,1);assert.doesNotMatch(JSON.stringify(j),/private prompt|private repository|owner@example/);
 assert.equal((await call("/api/admin/overview?range=custom&first=2026-02-30&last=2026-03-02",1)).status,400);
});
test("owner listing is paginated, searches literals and never returns passwords or session tokens",async()=>{
 const {call}=await fixture();
 const found=await call("/api/admin/users?q=ordinary&limit=1",1);
 assert.equal(found.status,200);const j=await found.json();assert.equal(j.total,1);assert.equal(j.items[0].email,"ordinary@example.test");
 assert.doesNotMatch(JSON.stringify(j),/never-send|tokenhash|ciphertext/);
 assert.equal((await (await call("/api/admin/users?q=%25",1)).json()).total,0);
});

test("only the configured owner can grant or revoke analyst access, with one audit record per change",async()=>{
 const {call,db}=await fixture(),route="/api/admin/roles",payload={userId:outsider,role:"analyst"};
 assert.equal((await call(route,2,{},"POST",payload)).status,403);
 assert.equal((await call(route,1,{},"POST",{userId:owner,role:null})).status,409);
 assert.equal((await call(route,1,{},"POST",payload,"https://unrelated.example")).status,403);
 for(let i=0;i<2;i++)assert.equal((await call(route,1,{},"POST",payload)).status,200);
 assert.equal((await call("/api/admin/overview",3)).status,200);
 assert.equal((await call("/api/admin/users",3)).status,403);
 assert.equal((await call(route,1,{},"POST",{...payload,role:null})).status,200);
 assert.equal((await call("/api/admin/overview",3)).status,403);
 assert.deepEqual(db.prepare("SELECT actor_user_id,target_user_id,action FROM aigzt_admin_audit ORDER BY rowid").all().map(x=>[x.actor_user_id,x.target_user_id,x.action]),[[owner,outsider,"grant_analyst"],[owner,outsider,"revoke_analyst"]]);
});

test("admin HTML and its assets are session-gated, non-cacheable and hidden from public chat",async()=>{
 const {call}=await fixture();
 assert.equal((await call("/admin",null)).status,401);
 assert.equal((await call("/admin/app.js",3)).status,403);
 const shell=await call("/admin",1);assert.equal(shell.status,200);
 assert.match(shell.headers.get("content-security-policy"),/frame-ancestors 'none'/);assert.equal(shell.headers.get("cache-control"),"no-store");
 assert.match(await shell.text(),/<script src="\/admin\/app.js" defer>/);
 assert.equal((await call("/admin/style.css",2)).status,200);
 assert.match(fs.readFileSync(path.join(dirname,"index.html"),"utf8"),/id="settingsAdmin" hidden>[\s\S]*?<a href="\/admin"/);
});

test("task management metadata omits private content and the analyst cannot access list or execute any operation",async()=>{
 const {call}=await fixture();
 assert.equal((await call("/api/admin/tasks",2)).status,403);
 assert.equal((await call("/api/admin/tasks",1,{},"POST",{taskId:"id",operation:"execute"})).status,405);
 const raw=await (await call("/api/admin/tasks?state=running",1)).text();
 assert.doesNotMatch(raw,/private prompt|private repository/);const j=JSON.parse(raw);assert.equal(j.total,1);assert.equal(j.items[0].provider,"manus");
});
test("model usage analysis reports request totals once and keeps feature coverage separate",async()=>{
 const {call}=await fixture(),r=await call("/api/admin/usage?range=custom&first=2026-12-03&last=2026-12-03",2);
 assert.equal(r.status,200);const j=await r.json();
 assert.equal(j.totals.calls,2);assert.equal(j.groups.length,2);
 assert.equal(j.features.find(x=>x.kind==="chat").calls,2);
 assert.doesNotMatch(JSON.stringify(j),/owner@example|private prompt/);
});

test("traffic export returns valid Excel and CSV attachments only to authorized users",async()=>{
 const {call}=await fixture(),base="/api/admin/usage/export?range=custom&first=2026-12-03&last=2026-12-03";
 assert.equal((await call(base+"&format=csv",3)).status,403);
 const csv=await call(base+"&format=csv",2);assert.match(csv.headers.get("content-disposition"),/\.csv/);assert.equal(csv.headers.get("cache-control"),"no-store");
 assert.match(await csv.text(),/auto.*free.*auto.*1/);
 const xlsx=await call(base+"&format=xlsx",2);assert.match(xlsx.headers.get("content-type"),/spreadsheetml/);const b=Buffer.from(await xlsx.arrayBuffer());
 assert.equal(b.readUInt32LE(0),0x04034b50);assert.ok(b.includes(Buffer.from("xl/worksheets/sheet1.xml")));assert.ok(b.includes(Buffer.from("Token")));
});

test("connection registry reports only enrolled records and never returns scopes, repo names or credentials",async()=>{
 const {call}=await fixture();
 assert.equal((await call("/api/admin/connectors",2)).status,403);
 const r=await call("/api/admin/connectors",1);assert.equal(r.status,200);
 const raw=await r.text();assert.doesNotMatch(raw,/private scope|private owner|sealed secret|ciphertext/);
 const rows=JSON.parse(raw).items;
 assert.equal(rows.find(x=>x.kind==="worker").configured,1);
 assert.equal(rows.find(x=>x.kind==="worker").liveStatus,null);
 assert.equal(rows.find(x=>x.kind==="github").configured,1);
});

test("owner-gated suspension revokes existing sessions, rejects the owner target, and records real state",async()=>{
 const {call,db}=await fixture(),cfg={AIGZT_ADMIN_ACCOUNT_CONTROLS:"1"},payload={userId:outsider,disabled:true};
 const endpoint="/api/admin/users/state";
 assert.equal((await call(endpoint,2,cfg,"POST",payload)).status,403);
 assert.equal((await call(endpoint,1,cfg,"POST",{userId:owner,disabled:true})).status,409);
 for(let i=0;i<2;i++)assert.equal((await call(endpoint,1,cfg,"POST",payload)).status,200);
 assert.equal(db.prepare("SELECT COUNT(*) n FROM sessions WHERE user_id=?").get(outsider).n,0);
 assert.equal((await (await call("/api/me",3,cfg)).json()).user,null);
 assert.equal((await (await call("/api/admin/users?q=ordinary",1,cfg)).json()).items[0].status,"disabled");
 assert.equal((await call(endpoint,1,cfg,"POST",{...payload,disabled:false})).status,200);
 assert.equal((await (await call("/api/admin/users?q=ordinary",1,cfg)).json()).items[0].status,"enabled");
 assert.deepEqual(db.prepare("SELECT action FROM aigzt_admin_audit ORDER BY rowid").all().map(x=>x.action),["disable_user","enable_user"]);
});

test("suspended account cannot obtain a new session with a valid password; enabling does not resurrect revoked sessions",async()=>{
 const {call,db}=await fixture(),cfg={AIGZT_ADMIN_ACCOUNT_CONTROLS:"1"},password="test-passphrase-47",salt="f1".repeat(16);
 const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
 const bits=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:Buffer.from(salt,"hex"),iterations:100000},k,256);
 db.prepare("UPDATE users SET salt=?,passhash=? WHERE id=?").run(salt,Buffer.from(bits).toString("hex"),outsider);
 await call("/api/admin/users/state",1,cfg,"POST",{userId:outsider,disabled:true});
 const login={email:"ordinary@example.test",password};
 const rejected=await call("/api/login",1,cfg,"POST",login);assert.equal(rejected.status,403);assert.equal(rejected.headers.get("set-cookie"),null);
 await call("/api/admin/users/state",1,cfg,"POST",{userId:outsider,disabled:false});
 assert.equal((await (await call("/api/me",3,cfg)).json()).user,null);
 const accepted=await call("/api/login",1,cfg,"POST",login);assert.equal(accepted.status,200);assert.match(accepted.headers.get("set-cookie"),/HttpOnly; Secure; SameSite=Lax/);
});


test("routing controls are owner-only and revision-scoped; an exact model can be disabled without changing other models",async()=>{
 const {call,db}=await fixture(),cfg={AIGZT_ADMIN_ROUTE_CONTROLS:"1"},url="/api/admin/routing";
 const payload={kind:"model",provider:"groq",model:"*",enabled:false,revision:0};
 assert.equal((await call(url,2,cfg,"POST",payload)).status,403);
 assert.equal((await call(url,1,cfg,"POST",{...payload,provider:"invalid-host"})).status,400);
 assert.equal((await call(url,1,cfg,"POST",payload)).status,200);
 const denied=await call("/api/chat",1,cfg,"POST",{provider:"groq",model:"openai/gpt-oss-20b",chatMode:"personal",message:"hello"});
 assert.equal(denied.status,409);assert.equal((await denied.json()).code,"ROUTE_DISABLED");
 assert.equal((await call(url,1,cfg,"POST",{...payload,enabled:true})).status,409);
 assert.equal((await call(url,1,cfg,"POST",{...payload,enabled:true,revision:1})).status,200);
 const route=(await (await call(url,1,cfg)).json()).items.find(x=>x.key==="groq:*");
 assert.equal(route.enabled,true);assert.equal(route.revision,2);
 const audit=db.prepare("SELECT enabled,actor_user_id FROM aigzt_admin_route_audit ORDER BY id").all();
 assert.deepEqual(audit.map(x=>[x.enabled,x.actor_user_id]),[[0,owner],[1,owner]]);
});

test("built catalog manages real tools under the same owner gate and never publishes disabled data",async()=>{
 const os=require("node:os"),{execFileSync}=require("node:child_process");
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"aigzt-built-catalog-")),bundle=path.join(dir,"worker.mjs");
 try{
  execFileSync(process.execPath,[path.join(dirname,"build.mjs"),bundle],{stdio:"pipe"});
  const {call}=await fixture({built:bundle}),cfg={AIGZT_ADMIN_TOOL_CONTROLS:"1"};
  assert.equal((await call("/api/admin/free-tools",2,cfg)).status,403);
  const list=await (await call("/api/admin/free-tools",1,cfg)).json();
  const tool=list.items.find(x=>x.kind==="external"&&x.enabled);assert.ok(tool.url.startsWith("https://"));
  assert.ok(list.items.some(x=>x.key==="model:tool:ocr"));
  const created=await call("/api/admin/free-tools",1,cfg,"POST",{action:"create",url:"https://example.com/aigzt-directory",patch:{name:"目录测试记录",category:"综合",access:"trial"},rank:2});
  assert.equal(created.status,200);const sample=(await created.json()).item;
  assert.equal((await call("/api/admin/free-tools",1,cfg,"POST",{action:"unpublish",key:sample.key,revision:sample.revision})).status,200);
  assert.equal((await call("/api/admin/free-tools",1,cfg,"POST",{action:"unpublish",key:tool.key,revision:tool.revision})).status,200);
  const visible=await (await call("/api/free-tools/overrides",null,cfg)).json();
  assert.ok(visible.hiddenKeys.includes(tool.key));assert.ok(!visible.hiddenKeys.includes(sample.key));
  assert.doesNotMatch(JSON.stringify(visible),/aigzt-directory|目录测试记录/);
 }finally{fs.rmSync(dir,{force:true,recursive:true});}
});

test("owner route lookup resolves exact revisions outside the current page and distinguishes wildcard blocking",async()=>{
 const {call,db}=await fixture(),cfg={AIGZT_ADMIN_ROUTE_CONTROLS:"1"},routing="/api/admin/routing";
 const add=db.prepare("INSERT INTO aigzt_admin_route_controls(kind,key,enabled,revision,changed_by,updated_at) VALUES('model',?,?,1,?,?)");
 for(let i=0;i<301;i++)add.run("groq:a"+String(i).padStart(3,"0"),0,owner,at);
 add.run("groq:*",0,owner,at);
 add.run("groq:z901",1,owner,at);
 const b=await (await call(routing+"?page=1",1,cfg)).json();
 assert.equal(b.more,true);assert.equal(b.page,1);assert.ok(!b.items.some(x=>x.key==="groq:z901"));
 const look=routing+"?provider=groq&model=z901";
 assert.equal((await call(look,2,cfg)).status,403);
 const {selected}=await (await call(look,1,cfg)).json();
 assert.deepEqual(selected,{key:"groq:z901",enabled:true,effectiveEnabled:false,blockedBy:"groq:*",revision:1,updated_at:at});
 const {selected:unset}=await (await call(routing+"?provider=groq&model=unset",1,cfg)).json();
 assert.equal(unset.revision,0);assert.equal(unset.effectiveEnabled,false);
 const {selected:wildcard}=await (await call(routing+"?provider=groq&model=*",1,cfg)).json();
 assert.equal(wildcard.revision,1);assert.equal(wildcard.blockedBy,null);assert.equal(wildcard.effectiveEnabled,false);
 for(const suffix of ["?provider=wrong&model=*", "?provider=groq", "?page=0", "?page=1.5"])assert.equal((await call(routing+suffix,1,cfg)).status,400);
});

test("owner can see existing routing and tool audit without exposing private tool payloads or granting analyst access",async()=>{
 const {call,db}=await fixture(),cfg={AIGZT_ADMIN_TOOL_CONTROLS:"1",AIGZT_ADMIN_ROUTE_CONTROLS:"1"},audit="/api/admin/audit";
 db.prepare("INSERT INTO aigzt_admin_route_controls(kind,key,enabled,revision,changed_by,updated_at) VALUES('model','groq:*',0,1,?,?)").run(owner,at);
 db.prepare("INSERT INTO aigzt_admin_tool_audit(tool_key,revision,actor_id,action,new_enabled,new_patch_json,created_at) VALUES('site:https://example.com/',1,?,'create',1,?,?)").run(owner,'{"name":"private metadata for admin mutation"}',at);
 for(const scope of ["routing","tools"]){
  assert.equal((await call(audit+"?scope="+scope,2,cfg)).status,403);
  const r=await call(audit+"?scope="+scope,1,cfg),s=await r.text();
  assert.equal(r.status,200);assert.equal(JSON.parse(s).items.length,1);assert.doesNotMatch(s,/private metadata|patch_json/);
 }
 const route=(await (await call(audit+"?scope=routing",1,cfg)).json()).items[0];
 assert.equal(route.target,"groq:*");assert.equal(route.action,"disable");
 const tool=(await (await call(audit+"?scope=tools",1,cfg)).json()).items[0];
 assert.equal(tool.target,"site:https://example.com/");assert.equal(tool.action,"create");
 assert.equal((await call(audit+"?scope=bogus",1,cfg)).status,400);
 assert.equal((await call(audit+"?scope=tools",1)).status,503);
});
test("owner sees the recent successful login even without a retained session; expired and other-account logins do not bleed",async()=>{
 const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"aigzt-admin-last-login-"));
 try{
  const built=path.join(dir,"worker.mjs");
  require("node:child_process").execFileSync(process.execPath,[path.join(dirname,"build.mjs"),built]);
  const {call,db}=await fixture({built}),now=Date.now(),cfg={AIGZT_ADMIN_LOGIN_HISTORY:"1"};
  const insert=db.prepare("INSERT INTO aigzt_admin_login_history(user_id,at,ip,country,region,device) VALUES(?,?,?,?,?,?)");
  for(const [id,t] of [[outsider,now-1600],[outsider,now-800],[outsider,now-31*86400000],[outsider,now+86400000],[staff,now-400]])insert.run(id,t,"192.0.2.5","ZZ","fixture","desktop");
  db.prepare("DELETE FROM sessions WHERE user_id=?").run(outsider);
  const endpoint="/api/admin/users?q=ordinary&limit=1";
  assert.equal((await call(endpoint,2,cfg)).status,403);
  const v=await call(endpoint,1,cfg);assert.equal(v.status,200);const j=await v.json();assert.equal(j.total,1);assert.equal(j.items[0].lastLoginAt,now-800);assert.equal(j.items[0].retainedSessionAt,null);
  assert.doesNotMatch(JSON.stringify(j),/192\.0\.2\.5|fixture/);
  const disabled=await (await call(endpoint,1)).json();assert.equal(disabled.items[0].lastLoginAt,null);
 }finally{fs.rmSync(dir,{force:true,recursive:true});}
});

test("date table is bounded, grouped by Beijing day and preserves measured zero and unknown costs",async()=>{
 const {call,db}=await fixture();
 const args="range=custom&first=2026-12-02&last=2026-12-04&daily=1";
 const put=db.prepare("INSERT INTO model_usage_receipts VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
 put.run("midnight",owner,"bj:2026-12-04","auto","free","auto","groq","model","short",'["chat"]',Date.parse("2026-12-03T16:00:00Z"),1,2,3,5,0);
 assert.equal((await call("/api/admin/overview?"+args,3)).status,403);
 assert.equal((await call("/api/admin/overview?range=all&daily=1",1)).status,400);
 const res=await call("/api/admin/overview?"+args,2);
 assert.equal(res.status,200);const j=await res.json();
 assert.deepEqual(j.daily.map(x=>[x.date,x.calls,x.tokens,x.costUsd,x.costUnknown]),[
  ["2026-12-04",1,5,0,0],["2026-12-03",2,19,.00005,1],["2026-12-02",0,null,null,0]
 ]);
 assert.equal(j.users.registeredToday,undefined);
 const script=await (await call("/admin/app.js",1)).text();
 assert.doesNotMatch(script,/今日|昨天|昨日|本周|本月/);
 assert.match(script,/\["日期","调用"/);
});

test("only the configured owner with the requested email gets the PWA entry without a new session",async()=>{
 const {call,db}=await fixture();
 assert.equal((await (await call("/api/me",1)).json()).user.adminEntry,false);
 db.prepare("UPDATE users SET email=? WHERE id=?").run("slq520168@gmail.com",owner);
 const me=await call("/api/me",1);
 assert.equal(me.headers.get("set-cookie"),null);
 assert.equal((await me.json()).user.adminEntry,true);
 assert.equal((await (await call("/api/me",2)).json()).user.adminEntry,false);
 assert.equal((await (await call("/api/me",1,{AIGZT_ADMIN_OWNER_ID:staff})).json()).user.adminEntry,false);
 assert.equal((await (await call("/api/me",null)).json()).user,null);
});

test("admin modules are real full page routes and retain per-module authorization",async()=>{
 const {call}=await fixture();
 for(const page of ["overview","users","tasks","connectors","usage","audit"]){
  const res=await call("/admin/"+page,1);
  assert.equal(res.status,200);
  assert.match(await res.text(),/<main>/);
 }
 assert.equal((await call("/admin/users",2)).status,403);
 assert.equal((await call("/admin/usage",2)).status,200);
 assert.equal((await call("/admin/usage",null)).status,401);
 assert.equal((await call("/admin/nonexistent",1)).status,404);
 assert.equal((await call("/admin/routing",1)).status,404);
 assert.equal((await call("/admin/routing",1,{AIGZT_ADMIN_ROUTE_CONTROLS:"1"})).status,200);
});
