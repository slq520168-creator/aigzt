const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const worker=fs.readFileSync(__dirname+'/../worker.js','utf8');const src=worker.slice(worker.indexOf('/* Existing personal Work task transport'),worker.indexOf('async function chatAgentTurn('));
const owner='12345678-abcd-1234-abcd-123456789abc',id='87654321-abcd-1234-abcd-123456789abc',ticket=owner+'.'+'a'.repeat(64);
const hash=crypto.createHash('sha256').update(ticket).digest('hex');
function fixture(){
 const spec={role:'review',repo:'slq520168-creator/aigzt',branch:'main',paths:['package.json'],prompt:'检查构建',codespace:'super-duper-lamp-jrrr6jr7rw6v2j6qg'};
 let row={user_id:owner,id,prompt:JSON.stringify(spec),state:'等待云电脑',remote_id:hash,result:null,updated_at:Date.now()},binding={info:JSON.stringify({name:spec.codespace,verifiedAt:0})},reads=[],writes=[];
 const ctx={historyModeExpr:()=>"history_mode",utf:v=>Buffer.from(v),crypto:crypto.webcrypto,JSON,Date,URL,workSchema:async()=>{},sha:async(s)=>crypto.createHash('sha256').update(s).digest('hex'),hex:v=>Buffer.from(v).toString('hex'),workError:(s,c=400)=>Object.assign(Error(s),{status:c}),workSensitive:()=>false,requireUser:u=>{if(!u)throw Error('401')},parseJSON:req=>req.json(),response:(d,status=200)=>({status,d}),fail:(s,status=400)=>({status,d:{ok:false,error:s}}),dbGet:async(_,sql,...args)=>{reads.push({sql,args});if(sql.includes('imai_work_connections'))return binding;if(sql.includes('imai_work_tasks')){if(args[0]!==owner||args[1]!==id)return null;if(args.length===3&&args[2]!==row.remote_id)return null;return {...row}}},dbRun:async(_,sql,...args)=>{writes.push({sql,args});if(sql.includes("SET prompt=?")&&sql.includes("AND prompt=?")){if(row.remote_id!==args[3]||row.state!==args[4]||row.prompt!==args[5])return {meta:{changes:0}};row.prompt=args[0];return {meta:{changes:1}}}if(sql.includes('SET state=?,updated_at=?')){if(row.state!==args[5]||row.remote_id!==args[4])return {meta:{changes:0}};row.state=args[0];row.updated_at=args[1];return {meta:{changes:1}}}if(sql.includes('SET state=?,result=?,prompt=?,updated_at=?')){if(row.state!==args[7]||row.remote_id!==args[6])return {meta:{changes:0}};row.state=args[0];row.result=args[1];row.prompt=args[2];row.updated_at=args[3];return {meta:{changes:1}}}if(sql.includes('SET state=?,result=?,updated_at=?')){if(row.state!==args[6]||row.remote_id!==args[5])return {meta:{changes:0}};row.state=args[0];row.result=args[1];row.updated_at=args[2];return {meta:{changes:1}}}if(sql.includes('SET info=?,updated_at=?'))return {meta:{changes:1}};if(sql.includes('SET remote_id=?')){row.remote_id=args[0];row.updated_at=args[1];return {meta:{changes:1}}}throw Error(sql)},env:{DB:{}},user:{id:owner}};
 vm.runInNewContext(src+'\nthis.cs={codespacesRunner,codespacesLaunch,codespacesPaths,codespacesInfo,codespacesRunnerPath,codespacesAction}',ctx);
 const call=(path,data,token=ticket)=>ctx.cs.codespacesRunner(new Request('https://aigzt.youxuansi.online'+path,{method:'POST',headers:{'X-AIGZT-Work-Ticket':token,'content-type':'application/json'},body:JSON.stringify({id,...data})}),ctx.env,path);
 return {ctx,spec,row,reads,writes,call,remove:()=>binding=null}
}
test('private task ticket is bound to one owner and one Codespace',async()=>{const f=fixture();assert.equal((await f.call('/api/work/codespaces/claim',{codespace:'some-other-instance'})).status,409);assert.equal((await f.call('/api/work/codespaces/claim',{codespace:f.spec.codespace},'b'.repeat(64))).status,403);assert.equal((await f.call('/api/work/codespaces/claim',{codespace:f.spec.codespace},'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.'+'a'.repeat(64))).status,403);assert.equal(f.row.state,'等待云电脑');assert.ok(f.reads.every(r=>!r.sql.includes('imai_work_tasks')||r.sql.includes('user_id=? AND id=?')));});
test('claim only once, result returns idempotently without extra work',async()=>{const f=fixture();const claim=await f.call('/api/work/codespaces/claim',{codespace:f.spec.codespace});assert.equal(claim.status,200);assert.equal(claim.d.claimed,true);assert.equal(f.row.state,'执行中');assert.equal((await f.call('/api/work/codespaces/claim',{codespace:f.spec.codespace})).status,409);const result={state:'completed',result:'实际读取 package.json'};assert.equal((await f.call('/api/work/codespaces/result',result)).status,200);assert.equal(f.row.state,'已完成');assert.equal((await f.call('/api/work/codespaces/result',result)).d.reused,true);assert.equal((await f.call('/api/work/codespaces/result',{state:'failed',result:'changed'})).status,409);});
test('revoked binding and expiry refuse claim',async()=>{const f=fixture();f.remove();assert.equal((await f.call('/api/work/codespaces/claim',{codespace:f.spec.codespace})).status,403);const g=fixture();g.row.updated_at=Date.now()-16*60000;assert.equal((await g.call('/api/work/codespaces/claim',{codespace:g.spec.codespace})).status,409);});
test('private URL generation uses scoped ticket and keeps only its hash',async()=>{const f=fixture();const req=new Request('https://aigzt.youxuansi.online/api/work/codespaces/launch',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id})});const r=await f.ctx.cs.codespacesLaunch(req,f.ctx.env,f.ctx.user);assert.equal(r.status,200);const u=new URL(r.d.url),issued=u.searchParams.get('gzt_ticket');assert.equal(u.hostname,f.spec.codespace+'-8501.app.github.dev');assert.equal(u.searchParams.get('gzt_task'),id);assert.match(issued,/^[a-f0-9-]{36}\.[a-f0-9]{64}$/);assert.equal(f.row.remote_id,crypto.createHash('sha256').update(issued).digest('hex'));assert.notEqual(f.row.remote_id,issued)});
test('sensitive paths and unsupported line slices refused',()=>{const {ctx}=fixture();for(const p of ['.env','src/password.js','src/../evil.js','src/app.js:5-1'])assert.throws(()=>ctx.cs.codespacesPaths(p));assert.equal(ctx.cs.codespacesPaths('src/app.js')[0],'src/app.js')});
test('existing mode routes unchanged and runner exception narrow',()=>{const w=fs.readFileSync(__dirname+'/../worker.js','utf8'),c=fs.readFileSync(__dirname+'/../client.js','utf8');assert.ok(w.includes('if(path.startsWith("/api/work-mode/"))return fail("独立工作模式已下线",410)'));assert.ok(w.includes('codespacesRunnerPath(path)&&CS_TICKET.test'));assert.ok(c.includes('["manus","codespaces"].includes(chatTools.agent)'));assert.ok(c.includes('selectedChatMode==="personal"'));assert.ok(c.includes('aigzt:codespaces-task:'));});

test('edit results can only touch the selected files, and await approval',async()=>{const f=fixture();f.row.prompt=JSON.stringify({...f.spec,role:"edit"});await f.call('/api/work/codespaces/claim',{codespace:f.spec.codespace});const r={state:"completed",result:"真实差异",head:"a".repeat(40),edits:[{path:"unselected.js",old:"old",replacement:"new"}]};assert.equal((await f.call('/api/work/codespaces/result',r)).status,400);assert.equal(f.row.state,"执行中");r.edits[0].path="package.json";assert.equal((await f.call('/api/work/codespaces/result',r)).status,200);assert.equal(f.row.state,"待确认修改");assert.equal(JSON.parse(f.row.prompt).edit.head,r.head);assert.equal((await f.call('/api/work/codespaces/result',r)).d.reused,true);});
test('work mode has separate history and only routes to codespaces',()=>{const client=fs.readFileSync(__dirname+'/../client.js','utf8'),html=fs.readFileSync(__dirname+'/../index.html','utf8');assert.match(html,/data-chat-mode="work"[^>]*><span>工作模式/);assert.ok(worker.includes('["auto","free","personal","work","legacy"].includes(value)'));assert.ok(worker.includes('mode==="work"&&provider==="codespaces"&&body.agent==="codespaces"'));assert.ok(client.includes('setChatModeScope("work")'));assert.ok(client.includes('workOperation'));assert.ok(worker.includes('return codespacesAction(req,env,user)'));});
test('work mutations require original public main token and a verified plan',async()=>{
 const f=fixture(),repo={id:"r1",full_name:f.spec.repo,branch:"main",private:0,ciphertext:"encrypted",updated_at:1};
 f.row.prompt=JSON.stringify({...f.spec,role:"edit",repoId:repo.id,chatId:id,edit:{head:"b".repeat(40),edits:[{path:"package.json",old:"old",replacement:"new"}]}});
 f.row.state="待确认修改";
 let planned=0,approved=0,planState="pending",planId="01234567-aaaa-bbbb-cccc-0123456789ab",head="b".repeat(40);
 Object.assign(f.ctx,{dbGet:async(_,sql,...args)=>{assert.equal(sql.includes("FROM chats")?args[1]:args[0],owner);if(sql.includes("imai_work_tasks"))return {...f.row};if(sql.includes("imai_work_repositories"))return {...repo};if(sql.includes("imai_deep_plans"))return {state:planState,payload:JSON.stringify({kind:"repo_commit_plan",commit:"c".repeat(40)})};return {id,history_mode:"work"}},requireChatHistoryMode:(c,m)=>assert.equal(c.history_mode,m),deepRepoKey:async()=> "scoped",deepRepoCacheScope:async()=>"test",githubWorkRead:async()=>({private:false,full_name:repo.full_name}),deepHead:async()=>head,deepEdits:async()=>({preview:"actual diff"}),deepPlan:async()=>{planned++;return {approvalId:planId,summary:"actual diff"}},deepApprove:async()=>{approved++;planState="complete";return "真实提交"},dbRun:async(_,sql,...args)=>{if(sql.includes("SET prompt=?")){f.row.prompt=args[0];return {meta:{changes:1}}}if(sql.includes("SET state=?,result=?,prompt=?")){f.row.state=args[0];f.row.result=args[1];f.row.prompt=args[2];return {meta:{changes:1}}}throw Error(sql)}});
 const invoke=b=>f.ctx.cs.codespacesAction(new Request('https://aigzt.youxuansi.online/api/work/codespaces/action',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id,...b})}),f.ctx.env,f.ctx.user);
 repo.ciphertext="";assert.equal((await invoke({action:"prepare"})).status,403);repo.ciphertext="encrypted";
 head="d".repeat(40);assert.equal((await invoke({action:"prepare"})).status,409);head="b".repeat(40);
 assert.equal((await invoke({action:"approve",confirm:true,planId})).status,400);assert.equal(planned,0);assert.equal(approved,0);
 assert.equal((await invoke({action:"prepare"})).status,200);assert.equal(planned,1);
 assert.equal((await invoke({action:"approve",confirm:false,planId})).status,400);assert.equal(approved,0);
 assert.equal((await invoke({action:"approve",confirm:true,planId})).d.state,"已提交修改");assert.equal(approved,1);
 assert.equal((await invoke({action:"approve",confirm:true,planId})).status,400);assert.equal(approved,1);
});

test("logical work history preserves database CHECK and personal isolation",()=>{
 const {DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(":memory:");
 const code=worker.slice(worker.indexOf("function historyMode(value)"),worker.indexOf("function requireChatHistoryMode("));
 const api=new Function(code+";return {historyScopeSql,historyModeExpr,storedHistoryMode}")();
 db.exec("CREATE TABLE chats(id TEXT,history_mode TEXT CHECK(history_mode IN ('legacy','auto','free','personal')),provider TEXT,model TEXT)");
 const ins=db.prepare("INSERT INTO chats VALUES(?,?,?,?)");
 ins.run("personal","personal","codespaces","codespaces-review");ins.run("work",api.storedHistoryMode("work"),"codespaces","codespaces-work");ins.run("ordinary","personal",null,null);ins.run("auto","auto","free","free:auto");
 const get=m=>db.prepare("SELECT id,"+api.historyModeExpr()+" AS history_mode FROM chats WHERE "+api.historyScopeSql(m)+" ORDER BY id").all(api.storedHistoryMode(m)).map(x=>[x.id,x.history_mode]);
 assert.deepEqual(get("work"),[["work","work"]]);assert.deepEqual(get("personal"),[["ordinary","personal"],["personal","personal"]]);assert.deepEqual(get("auto"),[["auto","auto"]]);
 assert.throws(()=>ins.run("invalid","work","codespaces","codespaces-work"));
});

test('runner publishes authentic monotonic progress with the scoped ticket and unchanged deadline',async()=>{
 const f=fixture();assert.equal(f.ctx.cs.codespacesRunnerPath('/api/work/codespaces/progress'),true);
 assert.equal((await f.call('/api/work/codespaces/progress',{stage:'verify_repo'})).status,409);
 await f.call('/api/work/codespaces/claim',{codespace:f.spec.codespace});
 const deadline=f.row.updated_at;
 assert.equal((await f.call('/api/work/codespaces/progress',{stage:'fake',detail:'arbitrary text'})).status,400);
 assert.equal((await f.call('/api/work/codespaces/progress',{stage:'verify_repo'})).status,200);
 assert.equal((await f.call('/api/work/codespaces/progress',{stage:'read_files'})).status,200);
 assert.equal((await f.call('/api/work/codespaces/progress',{stage:'verify_repo'})).status,409);
 assert.equal((await f.call('/api/work/codespaces/progress',{stage:'read_files'})).d.reused,true);
 assert.equal(f.row.updated_at,deadline);
 assert.deepEqual(JSON.parse(f.row.prompt).progress.map(x=>x.stage),['verify_repo','read_files']);
 await f.call('/api/work/codespaces/result',{state:'completed',result:'真实结果'});
 assert.equal((await f.call('/api/work/codespaces/progress',{stage:'model'})).status,409);
});
test('chat task polls a prepared launch after refresh and displays only server stages',()=>{
 const c=fs.readFileSync(__dirname+'/../client.js','utf8');
 const card=c.slice(c.indexOf('function renderCodespacesTask('),c.indexOf('function appendManusAccount('));
 assert.match(card,/t\.progress/);assert.match(card,/t\.launchExpiresAt/);assert.match(card,/执行中/);
 assert.match(worker,/t\.progress=.?codespacesProgress/);
});

test("Codespaces allows scoped code line ranges in review and edit while sensitive and workflow edits remain restricted",()=>{
 const {ctx}=fixture(),parse=ctx.cs.codespacesPaths;
 assert.deepEqual(Array.from(parse('standalone/client.js:10-20，README.md; .github/workflows/windows-desktop.yml','review')),['standalone/client.js:10-20','README.md','.github/workflows/windows-desktop.yml']);
 assert.deepEqual(Array.from(parse('README.md\nREADME.md','review')),['README.md']);
 assert.deepEqual(Array.from(parse('standalone/client.js:10-20','edit')),['standalone/client.js:10-20']);
 assert.throws(()=>parse('src/.env:1-2','review'));
 assert.throws(()=>parse('src/a.js:100-10','review'));
 assert.throws(()=>parse('src/a.js:1-1001','review'));
 assert.throws(()=>parse('.github/workflows/windows-desktop.yml','edit'));
});

test("one explicitly started private runner session claims only fresh, authorized chat tasks once",async()=>{
 const {DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(":memory:");
 db.exec("CREATE TABLE imai_work_connections(user_id TEXT,provider TEXT,info TEXT,updated_at INTEGER); CREATE TABLE imai_work_tasks(user_id TEXT,id TEXT,provider TEXT,role TEXT,prompt TEXT,state TEXT,remote_id TEXT,result TEXT,created_at INTEGER,updated_at INTEGER)");
 const f=fixture(),now=Date.now(),spec={...f.spec,bridgeEligible:true};
 db.prepare("INSERT INTO imai_work_connections VALUES(?,?,?,?)").run(owner,"codespaces",JSON.stringify({name:spec.codespace,verifiedAt:0}),now);
 const insert=db.prepare("INSERT INTO imai_work_tasks VALUES(?,?,?,?,?,?,?,?,?,?)");
 insert.run(owner,id,"codespaces","review",JSON.stringify(spec),"等待云电脑",hash,null,now,now);
 Object.assign(f.ctx,{dbGet:async(_,sql,...args)=>db.prepare(sql).get(...args),dbRun:async(_,sql,...args)=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}})});
 const claim=await f.call('/api/work/codespaces/claim',{codespace:spec.codespace,bridge:true});
 assert.equal(claim.status,200);assert.match(claim.d.bridge.ticket,/^[a-f0-9-]+\.[a-f0-9]{64}$/);
 const info=JSON.parse(db.prepare("SELECT info FROM imai_work_connections").get().info);
 assert.notEqual(info.bridge.hash,claim.d.bridge.ticket);
 const nextId="92345678-abcd-1234-abcd-123456789abc",other="a2345678-abcd-1234-abcd-123456789abc";
 const approved={...spec,bridgeSessionId:info.bridge.id};
 insert.run(owner,nextId,"codespaces","review",JSON.stringify(approved),"等待云电脑",null,null,Date.now(),Date.now());
 insert.run(owner,other,"codespaces","review",JSON.stringify(spec),"等待云电脑",null,null,now,now);
 assert.equal((await f.call('/api/work/codespaces/next',{codespace:"other-instance"},claim.d.bridge.ticket)).status,403);
 assert.equal((await f.call('/api/work/codespaces/next',{codespace:spec.codespace},ticket)).status,403);
 const next=await f.call('/api/work/codespaces/next',{codespace:spec.codespace},claim.d.bridge.ticket);
 assert.equal(next.d.task.id,nextId);assert.notEqual(next.d.task.ticket,claim.d.bridge.ticket);
 assert.equal(db.prepare("SELECT state FROM imai_work_tasks WHERE id=?").get(nextId).state,"执行中");
 assert.equal((await f.call('/api/work/codespaces/next',{codespace:spec.codespace},claim.d.bridge.ticket)).d.task,null);
 assert.equal(db.prepare("SELECT state FROM imai_work_tasks WHERE id=?").get(other).state,"等待云电脑");
 assert.equal((await f.call('/api/work/codespaces/close',{codespace:spec.codespace},claim.d.bridge.ticket)).status,200);
 assert.equal((await f.call('/api/work/codespaces/next',{codespace:spec.codespace},claim.d.bridge.ticket)).status,403);
});
