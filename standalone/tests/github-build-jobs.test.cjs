const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {DatabaseSync}=require("node:sqlite"),{webcrypto}=require("node:crypto");
const SOURCE=fs.readFileSync(path.join(__dirname,"../work/github-build-jobs.js"),"utf8"),API="https://api.github.com/repos/slq520168-creator/aigzt/actions",SITE="https://aigzt.youxuansi.online",RUN="47148765411",SHA="18106675087514e81317de6bd279db28c31ad152";
const TOKEN="github_pat_fixtureonly00000000000000000000",REQ="018311b0-242a-418b-bcac-1d7786de46cd";
const repo={id:1466232361,full_name:"slq520168-creator/aigzt"};
const STEP="Verify the exact Worker builds in a networkless unprivileged container";
function setup(){
 const db=new DatabaseSync(":memory:");
 const D1={prepare(sql){return {bind(...args){
  const execute=()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}});
  return {first:async()=>db.prepare(sql).get(...args)??null,all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>execute(),execute};
 }}},async batch(items){db.exec("BEGIN");try{const r=items.map(x=>x.execute());db.exec("COMMIT");return r}catch(e){db.exec("ROLLBACK");throw e}}};
 const calls=[],run={id:Number(RUN),path:".github/workflows/isolated-build.yml",workflow_id:439841311,head_branch:"main",head_sha:SHA,run_attempt:1,
    event:"push",repository:repo,head_repository:repo,status:"completed",conclusion:"success",updated_at:"2026-12-03T20:00:00Z"},
  job={name:"offline-worker-build",run_id:Number(RUN),head_sha:SHA,status:"completed",conclusion:"success",steps:[{name:STEP,status:"completed",conclusion:"success"}]};
 const state={run,job,dispatch:()=>Response.json({workflow_run_id:Number(RUN),html_url:"https://bad.example/not-used"})};
 const context={Response,URL,TextDecoder,AbortController,setTimeout,clearTimeout,Date,crypto:webcrypto,
  dbGet:(d,s,...args)=>d.prepare(s).bind(...args).first(),dbRun:(d,s,...args)=>d.prepare(s).bind(...args).run(),
  response:(obj,status=200)=>Response.json(obj,{status}),fail:(msg,status)=>Response.json({ok:false,error:msg},{status}),parseJSON:r=>r.json(),
  fetch:async(url,opts)=>{
   calls.push({url,opts});
   assert.ok(url.startsWith(API+"/"));
   assert.equal(opts.redirect,"manual");
   if(url.endsWith("/dispatches"))return state.dispatch();
   assert.equal(Object.hasOwn(opts.headers,"authorization"),false);
   if(url.includes("/workflows/439841311/runs?"))return Response.json({workflow_runs:[state.run]});
   if(url.includes("/jobs?"))return Response.json({total_count:state.job?1:0,jobs:state.job?[state.job]:[]});
   if(url===API+"/runs/"+RUN)return Response.json(state.run);
   assert.fail("Unexpected network request "+url);
  }
 };
 vm.runInNewContext(SOURCE+";this.handle=githubBuildJobsRoute;",context);
 const call=(action,body,uid="owner")=>{
  const route="/api/build-jobs"+(action?"/"+action:"");
  return context.handle(new Request(SITE+route,{method:action?"POST":"GET",...(action?{body:JSON.stringify(body)}:{})}),{DB:D1},uid?{id:uid}:null,route);
 };
 const get=async(action,body,uid)=>{const r=await call(action,body,uid);return [r.status,await r.json()]};
 const imports=(run=RUN,uid="owner")=>get("import",{owner:uid,runId:run},uid);
 const dispatch=(token=TOKEN,kwargs={})=>get("dispatch",{owner:"owner",requestId:REQ,confirmed:true,token,...kwargs});
 return {db,state,calls,get,imports,dispatch};
}
test("Imports authentic-shaped GitHub run and per-attempt job metadata once; owner list is local and isolated",async()=>{
 const x=setup(),[status,result]=await x.imports();
 assert.equal(status,200);const job=result.job;
 assert.equal(job.isolated,true);assert.equal(job.sha,SHA);assert.equal(job.runId,RUN);assert.equal(job.attempt,1);
 assert.equal(job.url,"https://github.com/slq520168-creator/aigzt/actions/runs/"+RUN);
 assert.deepEqual(x.calls.map(c=>c.url),[API+"/runs/"+RUN,API+"/runs/"+RUN+"/attempts/1/jobs?per_page=20"]);
 assert.equal((await x.imports())[1].job.id,job.id);
 assert.deepEqual((await x.get(null,null,"other"))[1].jobs,[]);
 assert.equal((await x.get("refresh",{owner:"other",id:job.id},"other"))[0],404);
 assert.equal((await x.get(null,null,""))[0],401);
 assert.equal((await x.get(null,null))[1].jobs.length,1);
 assert.equal(x.calls.length,2);
});
test("Rejects foreign or unproven builds, spoofed paths, wrong head and false completion",async()=>{
 for(const changed of [
  x=>x.state.run.head_repository={id:99,full_name:"different/repo"},
  x=>x.state.run.head_branch="comparison",
  x=>x.state.run.workflow_id=99,
  x=>x.state.run.path=".github/workflows/isolated-build.yml@evil",
  x=>x.state.job.run_id=99,
  x=>x.state.job.steps[0].conclusion="failure",
  x=>x.state.job=null
 ]){
  const x=setup();changed(x);
  const [status,result]=await x.imports();
  assert.ok(status>=400);assert.equal(result.ok,false);
  assert.equal(x.db.prepare("SELECT COUNT(*) n FROM imai_build_jobs").get().n,0);
 }
 const x=setup();assert.equal((await x.imports("https://github.com/arbitrary"))[0],400);assert.equal(x.calls.length,0);
});
test("Explicit fixed dispatch uses ephemeral fine-grained token; replay cannot repeat egress",async()=>{
 const x=setup();
 assert.equal((await x.dispatch("classic_token"))[0],400);
 assert.equal((await x.dispatch(TOKEN,{confirmed:false}))[0],400);
 assert.equal(x.calls.length,0);
 const both=await Promise.all([x.dispatch(),x.dispatch()]);
 for(const [status,result] of both){assert.equal(status,200);assert.equal(result.job.id,both[0][1].job.id);}
 assert.equal(x.calls.length,1);
 const req=x.calls[0];
 assert.equal(req.url,API+"/workflows/439841311/dispatches");
 assert.equal(req.opts.headers.authorization,"Bearer "+TOKEN);
 assert.deepEqual(JSON.parse(req.opts.body),{ref:"main",inputs:{request_id:REQ}});
 const row=x.db.prepare("SELECT * FROM imai_build_jobs").get();
 assert.equal(row.status,"submitted");assert.ok(!JSON.stringify(row).includes(TOKEN));
 assert.equal((await x.get(null,null))[1].jobs[0].url,"https://github.com/slq520168-creator/aigzt/actions/runs/"+RUN);
});
test("Ambiguous dispatch is never retried; only an exact correlated GitHub run can prove it",async()=>{
 const x=setup();x.state.dispatch=()=>new Response(null,{status:204});
 const [status,result]=await x.dispatch();assert.equal(status,200);assert.equal(result.job.status,"dispatch_unknown");assert.equal(result.job.runId,null);
 assert.equal((await x.dispatch())[1].job.status,"dispatch_unknown");assert.equal(x.calls.length,1);
 const refresh=()=>x.get("refresh",{owner:"owner",id:result.job.id});
 assert.equal((await refresh())[1].job.status,"dispatch_unknown");assert.equal(x.calls.length,1);
 x.db.exec("UPDATE imai_build_jobs SET created_at=created_at-18000");
 x.state.run.event="workflow_dispatch";x.state.run.display_title="AIGZT isolated build "+REQ;x.state.run.created_at=new Date().toISOString();
 const r=await refresh();assert.equal(r[0],200);assert.equal(r[1].job.isolated,true);
 assert.equal(x.calls.filter(c=>c.opts.method==="POST").length,1);
});
test("Refresh may show pending with no existing job, then confirmed isolation; stale GitHub metadata cannot roll it back",async()=>{
 const x=setup(),saved=x.state.job;
 x.state.run.status="queued";x.state.run.conclusion=null;x.state.job=null;
 let r=await x.imports();assert.equal(r[0],200);assert.equal(r[1].job.isolated,false);
 const id=r[1].job.id;
 const refresh=()=>{x.db.exec("UPDATE imai_build_job_check_limits SET last_at=0");return x.get("refresh",{owner:"owner",id})};
 x.state.run.status="completed";x.state.run.conclusion="success";x.state.job=saved;
 r=await refresh();assert.equal(r[1].job.isolated,true);
 x.state.run.status="queued";x.state.run.conclusion=null;x.state.job=null;
 r=await refresh();assert.equal(r[1].job.isolated,true);
});
