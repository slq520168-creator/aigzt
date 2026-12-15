const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),{DatabaseSync}=require("node:sqlite");
const read=n=>fs.readFileSync(__dirname+"/../"+n,"utf8"),worker=read("worker.js"),client=read("client.js"),html=read("index.html");
test("the existing settings page provides one switch per section and multiline editors without adding a dialog",()=>{
 assert.match(html,/<textarea id="memoryInput"[^>]*rows="3"/);
 assert.match(html,/<textarea id="modelInstruction"[^>]*rows="5"/);
 assert.equal((html.match(/>自定义指令<\//g)||[]).length,1);
 assert.equal((html.match(/>会话记忆<\//g)||[]).length,1);
 assert.match(html,/id="settingsMemoryTab" aria-controls="settingsMemoryPane" aria-pressed="true"/);
 assert.match(html,/id="settingsDirectivePane" hidden/);
 assert.match(client,/settingsDirectiveTab"\).addEventListener\("click",\(\)=>setSettingsCustomizePane\("directive"\)/);
 assert.match(client,/anchor\.scrollIntoView\(\{block:"start"/);
 assert.match(client,/field\.style\.height=\(field\.scrollHeight\+border\)/);
});
test("updating an owned memory preserves its id and creation date; another account cannot write it",async()=>{
 const db=new DatabaseSync(":memory:"),id="aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
 db.exec("CREATE TABLE memory_notes(id TEXT PRIMARY KEY,user_id TEXT,note TEXT,created_at INTEGER)");
 db.prepare("INSERT INTO memory_notes VALUES (?,?,?,?)").run(id,"owner","原内容",42);
 const src=worker.slice(worker.indexOf(" const memoryEdit=path.match"),worker.indexOf(" const memHit=path.match"));
 const run=new Function("dbGet","parseJSON","truncate","response","fail","return async (req,path,user,env)=>{"+src+"}")(
  (d,sql,...args)=>d.prepare(sql).get(...args),r=>r.json(),(s,n)=>String(s||"").slice(0,n),body=>new Response(JSON.stringify(body)),(_,status=400)=>new Response(null,{status}));
 const send=(owner,note)=>run(new Request("https://test/api/memory",{method:"POST",body:JSON.stringify({note})}),"/api/memory/"+id+"/update",{id:owner},{DB:db});
 assert.equal((await send("other","别人的内容")).status,404);
 assert.equal((await send("owner"," ")).status,400);
 const note="第一行\n第二行";
 assert.deepEqual(await (await send("owner",note)).json(),{ok:true,note:{id,note,created_at:42}});
 assert.equal(db.prepare("SELECT count(*) AS n FROM memory_notes").get().n,1);
});
