const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {DatabaseSync}=require("node:sqlite");
const worker=fs.readFileSync(require.resolve("../worker.js"),"utf8").replace(/const (HTML|CSS|CLIENT|ADMIN_HTML|ADMIN_CSS|ADMIN_JS)=__[A-Z_]+__;/g,"const $1='';").replace("export default","const worker=");
const jobs=fs.readFileSync(require.resolve("../work/github-build-jobs.js"),"utf8");
const jobConstants=jobs.slice(0,jobs.indexOf("function "));
const workDispatchPolicy=fs.readFileSync(require.resolve("../work/work-dispatch-policy.js"),"utf8");
const runtime=new Function("fetch",worker+"\n"+jobConstants+"\n"+workDispatchPolicy+"\nreturn {protectKey,deepAgent,deepApprove,prepareConnectedWorkRoute,deepConnectedWorkRequested};");
const chatId="11111111-1111-4111-8111-111111111111",replyId="22222222-2222-4222-8222-222222222222",requestId="33333333-3333-4333-8333-333333333333";
const user={id:"fixture-owner"};
const model="openai/gpt-oss-20b",repoName="fixture-owner/fixture-repo";
const head="a".repeat(40),blob="b".repeat(40),tree="c".repeat(40),newTree="d".repeat(40),next="e".repeat(40),raced="f".repeat(40);
const groqKey="fixture-groq-key",githubKey="fixture-github-authorized-key";
const original="const greeting = 'old';\n",replacement="const greeting = 'new';";
const tool=(name,args,id=name)=>({id,type:"function",function:{name,arguments:JSON.stringify(args)}});
const completion=(message,finish_reason="stop")=>Response.json({model,choices:[{finish_reason,message}],usage:{prompt_tokens:10,completion_tokens:2,total_tokens:12}});
const commitTool=tool("repo_commit_plan",{head,message:"Update fixture",edits:[{path:"src/main.js",old:original.trim(),replacement}]});
const repoOwner={repo:{id:"44444444-4444-4444-8444-444444444444",full_name:repoName,branch:"main",private:1,updated_at:42},links:[]};
async function fixture(t,{responses=[],branchRace=false}={}){
 const db=new DatabaseSync(":memory:");
 t.after(()=>db.close());
 db.exec("CREATE TABLE user_api_keys(user_id,provider,iv,ciphertext,model_id,consent,updated_at,verified); CREATE TABLE imai_deep_plans(user_id,id,chat_id,payload,state,created_at,PRIMARY KEY(user_id,id));");
 const env={KEY_ENCRYPTION_SECRET:Buffer.alloc(32,21).toString("base64"),DB:{prepare(sql){return {bind(...args){return {
  first:async()=>db.prepare(sql).get(...args),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}})
 }}}}}};
 const plans=()=>db.prepare("SELECT * FROM imai_deep_plans").all();
 const gh=[],inference=[],events=[],issuedRun=1919,workflowId=3333;
 let branchHead=head,summary;
 const external=async(url,init)=>{
  const u=new URL(url),body=init.body?JSON.parse(init.body):undefined,method=init.method||"GET";
  if(u.origin==="https://api.groq.com"){
   assert.equal(u.pathname,"/openai/v1/chat/completions");
   assert.equal(init.headers.authorization,"Bearer "+groqKey);
   assert.equal(init.redirect,"manual");
   assert.ok(!init.body.includes(githubKey));
   inference.push(body);
   const response=responses[inference.length-1];
   if(response)return completion({content:"",tool_calls:response},"tool_calls");
   return completion({content:"准备工作已完成，外部操作仍需人工确认。"});
  }
  assert.equal(u.origin,"https://api.github.com","external I/O is stubbed; no other origin allowed");
  assert.equal(init.headers.authorization,"Bearer "+githubKey);
  assert.equal(init.redirect,"manual");
  assert.ok(u.pathname.startsWith("/repos/"+repoName+"/"));
  const p=u.pathname.slice(("/repos/"+repoName).length);
  gh.push({p,method,body});
  if(method==="GET"&&p==="/branches/main")return Response.json({name:"main",commit:{sha:branchHead}});
  if(method==="GET"&&p==="/git/trees/"+head){assert.equal(u.searchParams.get("recursive"),"1");return Response.json({tree:[{path:"src/main.js",type:"blob",mode:"100644",sha:blob}]})}
  if(method==="GET"&&p==="/contents/src/main.js"){assert.equal(u.searchParams.get("ref"),head);return Response.json({type:"file",path:"src/main.js",size:original.length,encoding:"base64",content:Buffer.from(original).toString("base64")})}
  if(method==="GET"&&p==="/git/commits/"+head)return Response.json({tree:{sha:tree}});
  if(method==="POST"&&p==="/git/trees"){
   assert.deepEqual(body,{base_tree:tree,tree:[{path:"src/main.js",mode:"100644",content:replacement+"\n",type:"blob"}]});
   assert.equal(plans()[0].state,"executing");
   return Response.json({sha:newTree});
  }
  if(method==="POST"&&p==="/git/commits"){
   assert.deepEqual(body,{message:"Update fixture",tree:newTree,parents:[head]});
   if(branchRace)branchHead=raced;
   return Response.json({sha:next});
  }
  if(method==="PATCH"&&p==="/git/refs/heads/main"){
   assert.deepEqual(body,{sha:next,force:false});
   assert.equal(plans()[0].state,"executing");
   assert.equal(JSON.parse(plans()[0].payload).commit,next,"commit receipt must be recorded before update");
   branchHead=next;
   return Response.json({object:{sha:next}});
  }
  if(method==="GET"&&p==="/actions/workflows")return Response.json({workflows:[{id:workflowId,name:"Fixture CI and deploy",path:".github/workflows/fixture.yml",state:"active"}]});
  if(method==="GET"&&p==="/actions/workflows/"+workflowId)return Response.json({id:workflowId,name:"Fixture CI and deploy",state:"active"});
  if(method==="POST"&&p==="/actions/workflows/"+workflowId+"/dispatches"){
   assert.equal(init.headers["x-github-api-version"],"2026-03-10");
   assert.deepEqual(body,{ref:"main"});
   assert.equal(plans()[0].state,"executing");
   return Response.json({workflow_run_id:issuedRun});
  }
  if(method==="GET"&&p==="/actions/runs/"+issuedRun)return Response.json({id:issuedRun,workflow_id:workflowId,event:"workflow_dispatch",head_branch:"main",head_sha:head,status:"completed",conclusion:"success"});
  throw Error("Unexpected fixture path: "+method+" "+u.href);
 };
 const x=runtime(external);
 const repo={...repoOwner.repo,...await x.protectKey(env,user.id,"work-repo:"+repoOwner.repo.id,githubKey)};
 const seal=await x.protectKey(env,user.id,"groq",groqKey);
 db.prepare("INSERT INTO user_api_keys VALUES(?,?,?,?,?,?,?,?)").run(user.id,"groq",seal.iv,seal.ciphertext,model,1,13,1);
 const ctx={repo,repoHead:head,links:[],connectedHandoff:true};
 ctx.handoffRoute=await x.prepareConnectedWorkRoute(env,user,"groq",model,ctx);
 const request={allowPaid:true,chatMode:"personal",chatId,continueFrom:replyId,requestId,attachments:[],deepWork:{consent:true,autoRepo:true,links:[],handoff:"connected-work"}};
 assert.equal(x.deepConnectedWorkRequested(request,"groq",model),true);
 const audit=(event)=>events.push(event);
 return {
  plans,gh,inference,events,ctx,request,workflowId,db,
  async run(options){summary=await x.deepAgent(env,user,model,[{role:"user",body:"Continue approved fixture engineering work"}],{...ctx,...options},chatId,"standard",[],async()=>{},audit);return summary},
  approve(id,{owner=user,context=ctx,chat=chatId}={}){return x.deepApprove(env,owner,context,chat,id,audit)},
  approvalIsSeparate(id){assert.throws(()=>x.deepConnectedWorkRequested({...request,message:"确认执行 "+id},"groq",model),e=>e.code==="WORK_HANDOFF_SCOPE")},
  writes(){return gh.filter(call=>call.method!=="GET").map(({p,method})=>[method,p]);}
 };
}
test("Groq handoff preserves editable repo and workflow tools, but actual commit is owner/chat/revision-bound and one-time",async t=>{
 const f=await fixture(t,{responses:[[commitTool]]});
 const result=await f.run();
 assert.equal(result.actualModel,model);
 const tools=f.inference[0].tools.map(t=>t.function.name);
 for(const n of ["repo_tree","repo_read","repo_commit_plan","repo_workflows","repo_deploy_plan"])assert.ok(tools.includes(n),n);
 assert.equal(f.plans().length,1);
 const [p]=f.plans();assert.equal(p.state,"pending");assert.match(result.content,new RegExp("确认执行 "+p.id));f.approvalIsSeparate(p.id);
 assert.deepEqual(f.writes(),[]);
 const prior=f.gh.length;
 await assert.rejects(f.approve(p.id,{owner:{id:"foreign"}}),{status:409});
 await assert.rejects(f.approve(p.id,{chat:"33333333-3333-4333-8333-333333333333"}),{status:409});
 await assert.rejects(f.approve(p.id,{context:{...f.ctx,repo:{...f.ctx.repo,updated_at:43}}}),{status:409});
 assert.equal(f.gh.length,prior);assert.equal(f.plans()[0].state,"pending");
 assert.match(await f.approve(p.id),new RegExp(next));assert.equal(f.plans()[0].state,"complete");
 const executed=[["POST","/git/trees"],["POST","/git/commits"],["PATCH","/git/refs/heads/main"]];
 assert.deepEqual(f.writes(),executed);
 assert.match(await f.approve(p.id),/未重复写入/);assert.deepEqual(f.writes(),executed);
});
test("Groq workflow plan discovers real adapter results, dispatches only after confirmation and does not replay",async t=>{
 const workflowId=3333;
 const f=await fixture(t,{responses:[[tool("repo_workflows",{})],[tool("repo_deploy_plan",{workflow_id:workflowId})]]});
 const result=await f.run();
 const [p]=f.plans();assert.equal(p.state,"pending");assert.match(result.content,/Fixture CI and deploy/);
 assert.equal(f.writes().length,0);
 assert.match(await f.approve(p.id),/1919/);assert.equal(f.plans()[0].state,"submitted");
 assert.match(await f.approve(p.id),/工作流成功，不代表正式站验收/);
 assert.deepEqual(f.writes(),[["POST","/actions/workflows/"+workflowId+"/dispatches"]]);
 assert.ok(f.gh.some(x=>x.p==="/actions/runs/1919"));
});
test("branch movement during a confirmed commit prevents ref write and preserves uncertain state",async t=>{
 const f=await fixture(t,{responses:[[commitTool]],branchRace:true});
 await f.run();
 const [p]=f.plans();
 assert.match(await f.approve(p.id),/分支已在准备提交期间更新/);
 assert.equal(f.plans()[0].state,"uncertain");
 assert.deepEqual(f.writes(),[["POST","/git/trees"],["POST","/git/commits"]]);
 await assert.rejects(f.approve(p.id),{status:409});
 assert.equal(f.writes().length,2);
});
test("existing handoff plan does not permit unadvertised plan calls from the model",async t=>{
 const f=await fixture(t,{responses:[[commitTool]]});
 const result=await f.run({pendingHandoffPlan:true});
 assert.ok(!f.inference[0].tools.some(t=>t.function.name.endsWith("_plan")));
 assert.ok(f.events.some(e=>e.stage==="work-step"&&e.label==="核对修改草案"&&e.status==="failed"));
 assert.ok(!f.events.some(e=>e.stage==="work-step"&&e.label==="核对修改草案"&&e.status==="running"));
 assert.doesNotMatch(result.content,/\*\*实际工具记录/);
 assert.equal(f.plans().length,0);assert.equal(f.gh.length,0);assert.equal(f.writes().length,0);
});
