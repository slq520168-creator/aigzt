const assert=require("node:assert/strict");
const {test}=require("node:test");
const {readFileSync,mkdtempSync,rmSync}=require("node:fs");
const {tmpdir}=require("node:os");
const {join}=require("node:path");
const {pathToFileURL}=require("node:url");
const {execFileSync}=require("node:child_process");
const {createHmac,randomBytes}=require("node:crypto");
const {DatabaseSync}=require("node:sqlite");

test("ADMIN uses normal routing revisions, persists actor identity, and rejects replays",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"aigzt-admin-"));
 const sql=new DatabaseSync(":memory:");
 try{
  const root=join(__dirname,"..");
  const source=join(dir,"worker.mjs");
  execFileSync(process.execPath,[join(root,"build.mjs"),source]);
  const worker=(await import(pathToFileURL(source))).default;
  for(const file of ["20261203-admin-routing-controls.sql","20261205-unified-admin-routing.sql"])
    sql.exec(readFileSync(join(root,"migrations",file),"utf8"));
  const DB={prepare(query){return{bind(...args){return{
   first:async()=>sql.prepare(query).get(...args)??null,
   all:async()=>({results:sql.prepare(query).all(...args)}),
   run:async()=>({meta:sql.prepare(query).run(...args)})
  }}}}};
  const secret=randomBytes(32).toString("hex"),actor="control:92487988-cd49-4da7-ad45-714ccec214c8";
  const url="https://aigzt.youxuansi.online/api/meta/unified-admin-routing",env={DB,AIGZT_UNIFIED_ROUTING_SECRET:secret,AIGZT_ADMIN_ROUTE_CONTROLS:"1"};
  function signed(command,nonce=randomBytes(18).toString("hex")){
   const ts=String(Math.floor(Date.now()/1000)),body=JSON.stringify({...command,actor});
   const signature=createHmac("sha256",secret).update(["aigzt-admin-routing-v1",ts,nonce,body].join("\n")).digest("hex");
   return ()=>worker.fetch(new Request(url,{method:"POST",body,headers:{"content-type":"application/json","x-yx-ts":ts,"x-yx-nonce":nonce,"x-yx-sign":signature}}),env);
  }
  assert.equal((await worker.fetch(new Request(url,{method:"POST",body:"{}"}),env)).status,401);
  const first=await(await signed({action:"list",page:1})()).json();
  assert.ok(first.connectorIds.includes("github"));
  const toggle={action:"save",change:{kind:"connector",connector:"github",enabled:false,revision:0}};
  const run=signed(toggle);
  assert.equal((await(await run()).json()).revision,1);
  assert.equal((await run()).status,401);
  assert.equal((await signed(toggle)()).status,409);
  const listed=await(await signed({action:"list",page:1})()).json();
  assert.equal(listed.items.find(x=>x.key==="github").effectiveEnabled,false);
  assert.equal(sql.prepare("select actor_user_id from aigzt_admin_route_audit").get().actor_user_id,actor);
 }finally{sql.close();rmSync(dir,{recursive:true,force:true})}
});
