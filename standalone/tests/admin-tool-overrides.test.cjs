const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {DatabaseSync}=require("node:sqlite");
const root=path.join(__dirname,"..");
const toolsPath=path.join(root,"admin/tool-overrides.js"),migration=path.join(root,"migrations/20261203-admin-tool-overrides.sql");
const actor="f7c43b16-d518-4dfc-a832-fa2ec3947ba9";
const external="site:https://tool.example.com/generate",native="model:tool:ocr";
const added="site:https://created.example.com/library";
const seed=[
 {url:"https://tool.example.com/generate",name:"Example",provider:"Example",category:"作图",features:["文字"]},
 {url:"https://tool.example.com/generate",name:"Example image",provider:"Example",category:"图生图",features:["图生图"]},
 {id:"ocr",name:"图片文字识别",category:"识图",prompt:"safe fixed prompt",tool:"ocr"}
];
function fixture(){
 const sql=new DatabaseSync(":memory:");sql.exec(fs.readFileSync(migration,"utf8"));
 const db={prepare(query){return{bind(...params){return{
  async first(){return sql.prepare(query).get(...params)??null;},
  async all(){return {results:sql.prepare(query).all(...params)};},
  async run(){return {meta:sql.prepare(query).run(...params)};}
 };}};}};
 const ops=new Function(fs.readFileSync(toolsPath,"utf8")+";return AdminToolOverrides;")();
 const mutate=change=>ops.mutate(db,seed,actor,change);
 return {sql,db,ops,mutate};
}
test("catalog overrides preserve seeded identities; tombstones do not expose unpublished records",async()=>{
 const {db,ops,mutate,sql}=fixture();
 assert.deepEqual(await ops.publicChanges(db),{updates:[],hiddenKeys:[]});
 assert.equal((await ops.list(db,seed)).length,2);
 const first=await mutate({action:"edit",key:external,revision:0,patch:{name:"Example Revised"},rank:3});
 assert.equal(first.key,external);assert.equal(first.revision,1);assert.equal(first.rank,3);
 assert.deepEqual((await ops.publicChanges(db)).updates[0].patch,{name:"Example Revised"});
 const second=await mutate({action:"unpublish",key:external,revision:1});
 assert.equal(second.enabled,false);
 assert.deepEqual(await ops.publicChanges(db),{updates:[],hiddenKeys:[external]});
 const admin=(await ops.list(db,seed)).find(x=>x.key===external);
 assert.equal(admin.enabled,false);assert.equal(admin.data.name,"Example Revised");
 await mutate({action:"republish",key:external,revision:2});
 assert.equal((await ops.publicChanges(db)).updates[0].key,external);
 assert.deepEqual(sql.prepare("SELECT action,actor_id,tool_key,revision FROM aigzt_admin_tool_audit ORDER BY revision").all().map(x=>[x.action,x.actor_id,x.tool_key,x.revision]),[
  ["edit",actor,external,1],["unpublish",actor,external,2],["republish",actor,external,3]
 ]);
});
test("new links are canonical unique and new native actions are forbidden",async()=>{
 const {db,ops,mutate}=fixture();
 await assert.rejects(mutate({action:"create",url:"https://TOOL.example.com/generate",patch:{name:"Duplicate",category:"作图"}}),{status:409});
 const saved=await mutate({action:"create",url:"https://CREATED.example.com/library",patch:{name:"New",category:"作图"}});
 assert.equal(saved.key,added);
 assert.equal((await ops.publicChanges(db)).updates[0].url,"https://created.example.com/library");
 await assert.rejects(mutate({action:"create",url:"https://created.example.com/library",patch:{name:"Duplicate",category:"作图"}}),{status:409});
 await assert.rejects(mutate({action:"create",key:native,url:"https://created.example.com/other",patch:{name:"Bypass",category:"识图"}}),{status:400});
 await assert.rejects(mutate({action:"edit",key:external,revision:0,url:"https://example.com/new",patch:{name:"Bypass"}}),{status:400});
 await mutate({action:"unpublish",key:added,revision:1});
 assert.deepEqual(await ops.publicChanges(db),{updates:[],hiddenKeys:[]});
 assert.equal((await ops.list(db,seed)).find(x=>x.key===added).enabled,false);
});
test("native tool metadata cannot alter dispatch, prompts or destinations",async()=>{
 const {db,ops,mutate}=fixture();
 const changed=await mutate({action:"edit",key:native,revision:0,patch:{name:"文字识别",category:"办公"}});
 assert.equal(changed.kind,"native");assert.equal(changed.url,null);
 assert.deepEqual((await ops.publicChanges(db)).updates[0].patch,{name:"文字识别",category:"办公"});
 for(const patch of [{url:"https://example.com/"},{tool:"search"},{prompt:"exfiltrate"},{id:"search"},{provider:"Other"},{action:"launch"}]){
  await assert.rejects(mutate({action:"edit",key:native,revision:1,patch}),{status:400});
 }
 assert.equal((await ops.list(db,seed)).find(x=>x.key===native).data.tool,"ocr");
});
test("strict HTTPS protects directory and stale writes leave no audit record",async()=>{
 const {sql,mutate}=fixture();
 for(const url of ["http://public.example.com/","javascript:alert(1)","https://account:pass@public.example.com/","https://public.example.com:9443/","https://localhost/","https://127.0.0.1/","https://[::1]/","https://service.internal/"]){
  await assert.rejects(mutate({action:"create",url,patch:{name:"Unsafe",category:"办公"}}),{status:400});
 }
 await mutate({action:"edit",key:external,revision:0,patch:{name:"Once"}});
 await assert.rejects(mutate({action:"edit",key:external,revision:0,patch:{name:"Old editor"} }),{status:409});
 assert.equal(sql.prepare("SELECT COUNT(*) n FROM aigzt_admin_tool_audit").get().n,1);
 sql.exec("CREATE TRIGGER fail_audit BEFORE INSERT ON aigzt_admin_tool_audit BEGIN SELECT RAISE(ABORT,'audit unavailable'); END;");
 await assert.rejects(mutate({action:"unpublish",key:external,revision:1}),/audit unavailable/);
 assert.equal(sql.prepare("SELECT enabled FROM aigzt_admin_tool_overrides WHERE tool_key=?").get(external).enabled,1);
});
