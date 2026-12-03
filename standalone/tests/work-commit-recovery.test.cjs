const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {DatabaseSync}=require("node:sqlite");
const src=fs.readFileSync(path.join(__dirname,"../worker.js"),"utf8");
const block=src.slice(src.indexOf("/* DeepSeek work tools in the existing chat;"),src.indexOf("async function chat(req,env,user"));
const base="a".repeat(40),tree="b".repeat(40),commit="c".repeat(40),later="d".repeat(40);
function fixture({accept=true,deploy=false,getStatus="completed",runHead=base}={}){
 const DB=new DatabaseSync(":memory:");DB.exec(block.match(/prepare\("(CREATE TABLE IF NOT EXISTS imai_deep_plans[^"]+)"/)[1]);
 const p={id:"repository",revision:1,kind:deploy?"repo_deploy_plan":"repo_commit_plan",args:deploy?{head:base,workflow:42}:{head:base,message:"test",edits:[{path:"src/a.js",old:"",replacement:"let n=1"}]}};
 DB.prepare("INSERT INTO imai_deep_plans VALUES(?,?,?,?,?,?)").run("owner","plan","chat",JSON.stringify(p),"pending",Date.now());
 const user={id:"owner"},ctx={repo:{id:"repository",full_name:"owner/project",branch:"main",updated_at:1,ciphertext:"test-only"},links:[]};
 let head=base,updates=0;
 const read=async(_r,route)=>{
  if(route.startsWith("/branches/"))return {commit:{sha:head}};
  if(route.startsWith("/git/trees/"))return {tree:[]};
  if(route.startsWith("/git/commits/"))return {tree:{sha:tree}};
  if(route==="/actions/runs/121")return {id:121,workflow_id:42,event:"workflow_dispatch",head_sha:runHead,head_branch:"main",status:getStatus,conclusion:getStatus==="completed"?"success":null};
  if(route==="/compare/"+commit+"..."+later)return {status:"ahead",merge_base_commit:{sha:commit}};
  throw new Error(route);
 };
 const send=async(url,options)=>{
  if(url.endsWith("/actions/workflows/42/dispatches")){assert.equal(++updates,1);assert.equal(options.headers["x-github-api-version"],"2026-03-10");return Response.json({workflow_run_id:121,html_url:"https://github.com/owner/project/actions/runs/121"});}
  if(url.endsWith("/git/trees"))return Response.json({sha:tree});
  if(url.endsWith("/git/commits"))return Response.json({sha:commit});
  if(url.endsWith("/git/refs/heads/main")){
   assert.equal(++updates,1,"never repeat the branch mutation");
   assert.deepEqual(JSON.parse(options.body),{sha:commit,force:false});
   const saved=JSON.parse(DB.prepare("SELECT payload FROM imai_deep_plans").get().payload);
   assert.equal(saved.commit,commit,"persist expected commit before the ambiguous operation");
   if(accept)head=commit;
   throw new Error("simulated connection loss");
  }
  throw new Error(url);
 };
 const api=new Function("dbRun","dbGet","githubWorkRead","revealKey","fetch","workError","workSensitive","utf",block+";return {deepApprove};")(
  (async(d,s,...v)=>({meta:d.prepare(s).run(...v)})),(d,s,...v)=>d.prepare(s).get(...v),read,async()=>"test-only",send,(m,status)=>Object.assign(Error(m),{status}),()=>false,s=>Buffer.from(s));
 return {approve:()=>api.deepApprove({DB},user,ctx,"chat","plan"),refresh:()=>api.deepApprove({DB},user,ctx,"chat","plan"),get changes(){return updates},get state(){return DB.prepare("SELECT state FROM imai_deep_plans").get().state},advance:()=>{head=later}};
}
test("confirm exact commit after a lost response without a second push, even if branch moved forward",async()=>{
 const f=fixture();assert.match(await f.approve(),/未确认/);
 assert.equal(f.state,"uncertain");f.advance();
 const reconciled=await f.refresh();assert.match(reconciled,/已核实/);assert.ok(reconciled.includes(commit));
 assert.equal(f.state,"complete");assert.equal(f.changes,1);
});
test("a commit not found on the branch stays uncertain; repeated confirmation does not retry the write",async()=>{
 const f=fixture({accept:false});assert.match(await f.approve(),/未确认/);
 assert.match(await f.refresh(),/未确认/);assert.equal(f.state,"uncertain");assert.equal(f.changes,1);
});

test("workflow acceptance preserves the exact run and only verified Actions status is reported on repeat",async()=>{
 const f=fixture({deploy:true});assert.match(await f.approve(),/已受理.*121|121.*已受理/);assert.equal(f.state,"submitted");
 const report=await f.refresh();assert.match(report,/工作流成功/);assert.match(report,/不代表正式站验收/);assert.equal(f.changes,1);
});
test("a deployment run with a different commit is not counted as a successful target run",async()=>{
 const f=fixture({deploy:true,runHead:later});await f.approve();assert.match(await f.refresh(),/不一致/);assert.equal(f.changes,1);
});
