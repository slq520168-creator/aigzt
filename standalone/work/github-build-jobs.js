// Fixed, user-initiated build workflow only. No shell input, logs, writes, or deployment.
// GitHub REST workflow dispatch API version 2026-03-10 returns workflow_run_id on HTTP 200.
const BUILD_JOBS_BASE="/api/build-jobs",BUILD_JOBS_REPO="slq520168-creator/aigzt";
const BUILD_JOBS_REPO_ID=1466232361,BUILD_JOBS_WORKFLOW=439841311;
const BUILD_JOBS_BRANCH="main",BUILD_JOBS_WORKFLOW_PATH=".github/workflows/isolated-build.yml";
const BUILD_JOBS_JOB="offline-worker-build",BUILD_JOBS_STEP="Verify the exact Worker builds in a networkless unprivileged container";
const BUILD_JOBS_API="https://api.github.com/repos/"+BUILD_JOBS_REPO+"/actions";
const BUILD_JOBS_WEB="https://github.com/"+BUILD_JOBS_REPO+"/actions/runs/";
const BUILD_JOBS_RUNNAME="AIGZT isolated build ";
const BUILD_JOBS_ID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const BUILD_JOBS_STATUS=new Set(["queued","in_progress","completed","requested","waiting","pending"]);
const BUILD_JOBS_CONCLUSION=new Set(["success","failure","cancelled","skipped","timed_out","action_required","neutral","stale","startup_failure"]);
const BUILD_JOBS_SCHEMA=new WeakMap();
function buildJobsError(code,message,status=502){return Object.assign(Error(message),{code,status})}
function buildJobsRunId(raw){
 if(typeof raw!=="string"&&typeof raw!=="number")return null;
 const value=String(raw);
 return /^[1-9][0-9]{0,15}$/.test(value)&&Number.isSafeInteger(Number(value))?value:null;
}
function buildJobsResult(item){
 if(!item||!BUILD_JOBS_STATUS.has(item.status))return false;
 return item.status==="completed"?BUILD_JOBS_CONCLUSION.has(item.conclusion):item.conclusion===null;
}
function buildJobsSameRepo(repo){return repo?.id===BUILD_JOBS_REPO_ID&&repo.full_name===BUILD_JOBS_REPO}
async function buildJobsSchema(db){
 let ready=BUILD_JOBS_SCHEMA.get(db);
 if(!ready){
  ready=db.batch([
   db.prepare("CREATE TABLE IF NOT EXISTS imai_build_jobs (owner_id TEXT NOT NULL,id TEXT NOT NULL,request_id TEXT,run_id TEXT,sha TEXT,status TEXT NOT NULL,conclusion TEXT,job_status TEXT,job_conclusion TEXT,build_conclusion TEXT,attempt INTEGER,github_updated_at INTEGER,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY(owner_id,id),UNIQUE(owner_id,request_id),UNIQUE(owner_id,run_id))").bind(),
   db.prepare("CREATE INDEX IF NOT EXISTS imai_build_jobs_owner_recent ON imai_build_jobs(owner_id,created_at DESC)").bind(),
   db.prepare("CREATE TABLE IF NOT EXISTS imai_build_job_check_limits (owner_id TEXT PRIMARY KEY,last_at INTEGER NOT NULL)").bind()
  ]);
  BUILD_JOBS_SCHEMA.set(db,ready);ready.catch(()=>BUILD_JOBS_SCHEMA.delete(db));
 }
 await ready;
}
function buildJobsPresent(row){
 if(!row)return null;
 return {id:row.id,requestId:row.request_id??null,runId:row.run_id??null,sha:row.sha??null,status:row.status,
  conclusion:row.conclusion??null,jobStatus:row.job_status??null,jobConclusion:row.job_conclusion??null,buildConclusion:row.build_conclusion??null,
  isolated:row.status==="completed"&&row.conclusion==="success"&&row.job_status==="completed"&&row.job_conclusion==="success"&&row.build_conclusion==="success",
  attempt:row.attempt??null,url:row.run_id?BUILD_JOBS_WEB+row.run_id:null,createdAt:row.created_at,updatedAt:row.updated_at};
}
async function buildJobsGithub(path,{token,body}={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
 try{
  const res=await fetch(BUILD_JOBS_API+path,{
   method:body?"POST":"GET",redirect:"manual",signal:controller.signal,
   headers:{"accept":"application/vnd.github+json","user-agent":"AIGZT-isolated-builds","x-github-api-version":"2026-03-10",...(body?{"content-type":"application/json"}:{}),...(token?{authorization:"Bearer "+token}:{})},
   ...(body?{body:JSON.stringify(body)}:{})
  });
  if(!res.ok||res.status!==200){if(res.body)void res.body.cancel().catch(()=>{});return {status:res.status,data:null}}
  const limit=196608,type=(res.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();
  if(type!=="application/json"||!res.body||Number(res.headers.get("content-length"))>limit){if(res.body)void res.body.cancel().catch(()=>{});return {status:res.status,data:null}}
  const reader=res.body.getReader(),decode=new TextDecoder("utf-8",{fatal:true});
  let raw="",size=0;
  try{for(;;){const {value,done}=await reader.read();if(value){size+=value.byteLength;if(size>limit)throw Error();raw+=decode.decode(value,{stream:true})}if(done){raw+=decode.decode();break}}}
  finally{void reader.cancel().catch(()=>{});reader.releaseLock()}
  return {status:res.status,data:JSON.parse(raw)};
 }catch{return {status:null,data:null}}
 finally{clearTimeout(timer)}
}
function buildJobsGithubData(result){
 if(result.status===404)throw buildJobsError("BUILD_RUN_NOT_FOUND","未找到指定 GitHub 构建",404);
 if(result.status===429||result.status===403)throw buildJobsError("BUILD_UPSTREAM_LIMIT","GitHub 暂未提供构建元数据，请稍后重试",429);
 if(result.status!==200||!result.data||typeof result.data!=="object")throw buildJobsError("BUILD_METADATA_UNAVAILABLE","无法读取 GitHub 构建元数据");
 return result.data;
}
function buildJobsVerifiedRun(run,id){
 return !!id&&buildJobsRunId(run?.id)===id&&run.workflow_id===BUILD_JOBS_WORKFLOW&&
  (run.path===BUILD_JOBS_WORKFLOW_PATH||run.path===BUILD_JOBS_WORKFLOW_PATH+"@main")&&run.head_branch===BUILD_JOBS_BRANCH&&
  (run.event==="push"||run.event==="workflow_dispatch")&&buildJobsSameRepo(run.repository)&&buildJobsSameRepo(run.head_repository)&&
  /^[a-f0-9]{40}$/.test(run.head_sha||"")&&Number.isSafeInteger(run.run_attempt)&&run.run_attempt>=1&&run.run_attempt<=1000&&
  Number.isFinite(Date.parse(run.updated_at||""))&&buildJobsResult(run);
}
async function buildJobsSnapshot(id,verifiedRun=null){
 const run=verifiedRun||buildJobsGithubData(await buildJobsGithub("/runs/"+id));
 if(!buildJobsVerifiedRun(run,id))throw buildJobsError("BUILD_OUT_OF_SCOPE","运行记录不属于指定仓库、主分支和隔离构建工作流",400);
 const data=buildJobsGithubData(await buildJobsGithub("/runs/"+id+"/attempts/"+run.run_attempt+"/jobs?per_page=20"));
 if(!Array.isArray(data.jobs)||!Number.isSafeInteger(data.total_count)||data.total_count<0||data.total_count!==data.jobs.length||data.total_count>1)
  throw buildJobsError("BUILD_JOB_MISMATCH","无法确认 GitHub 执行的是指定的隔离构建任务");
 const job=data.jobs[0];
 if((run.status==="completed"&&!job)||(job&&(job.name!==BUILD_JOBS_JOB||buildJobsRunId(job.run_id)!==id||job.head_sha!==run.head_sha||!buildJobsResult(job))))
  throw buildJobsError("BUILD_JOB_MISMATCH","无法确认 GitHub 执行的是指定的隔离构建任务");
 const steps=job&&Array.isArray(job.steps)?job.steps.filter(step=>step?.name===BUILD_JOBS_STEP):[];
 if(steps.length>1||(run.conclusion==="success"&&(job?.status!=="completed"||job?.conclusion!=="success"||steps.length!==1||steps[0]?.status!=="completed"||steps[0]?.conclusion!=="success")))
  throw buildJobsError("BUILD_PROOF_MISSING","GitHub 未提供隔离构建成功的可核验证据");
 return {id,sha:run.head_sha,status:run.status,conclusion:run.conclusion,jobStatus:job?.status??null,
  jobConclusion:job?.conclusion??null,buildConclusion:BUILD_JOBS_CONCLUSION.has(steps[0]?.conclusion)?steps[0].conclusion:null,attempt:run.run_attempt,githubUpdatedAt:Date.parse(run.updated_at)};
}
async function buildJobsCheckGate(db,uid){
 const now=Date.now();
 const changed=await dbRun(db,"INSERT INTO imai_build_job_check_limits(owner_id,last_at) VALUES(?,?) ON CONFLICT(owner_id) DO UPDATE SET last_at=excluded.last_at WHERE last_at<=?",uid,now,now-3000);
 if(!changed.meta?.changes)throw buildJobsError("BUILD_CHECK_LIMIT","请至少间隔 3 秒后再查询 GitHub",429);
}
async function buildJobsImport(db,uid,runId){
 const old=await dbGet(db,"SELECT * FROM imai_build_jobs WHERE owner_id=? AND run_id=?",uid,runId);
 if(old)return old;
 await buildJobsCheckGate(db,uid);
 const x=await buildJobsSnapshot(runId),now=Date.now();
 await dbRun(db,"INSERT INTO imai_build_jobs(owner_id,id,run_id,sha,status,conclusion,job_status,job_conclusion,build_conclusion,attempt,github_updated_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(owner_id,run_id) DO NOTHING",
  uid,crypto.randomUUID(),runId,x.sha,x.status,x.conclusion,x.jobStatus,x.jobConclusion,x.buildConclusion,x.attempt,x.githubUpdatedAt,now,now);
 return dbGet(db,"SELECT * FROM imai_build_jobs WHERE owner_id=? AND run_id=?",uid,runId);
}
async function buildJobsReconcile(row){
 if(!row.request_id||row.created_at>Date.now()-15000)return null;
 const result=buildJobsGithubData(await buildJobsGithub("/workflows/"+BUILD_JOBS_WORKFLOW+"/runs?branch=main&event=workflow_dispatch&per_page=20"));
 if(!Array.isArray(result.workflow_runs)||result.workflow_runs.length>20)throw buildJobsError("BUILD_METADATA_UNAVAILABLE","无法确认 GitHub 运行列表");
 const matches=result.workflow_runs.filter(run=>run.event==="workflow_dispatch"&&run.display_title===BUILD_JOBS_RUNNAME+row.request_id&&Date.parse(run.created_at||"")>=row.created_at-10000&&buildJobsVerifiedRun(run,buildJobsRunId(run.id)));
 if(matches.length>1)throw buildJobsError("BUILD_RECEIPT_AMBIGUOUS","发现多个匹配的 GitHub 运行，未自动关联");
 return matches.length===1?buildJobsSnapshot(buildJobsRunId(matches[0].id),matches[0]):null;
}
async function buildJobsRefresh(db,uid,id){
 const row=await dbGet(db,"SELECT * FROM imai_build_jobs WHERE owner_id=? AND id=?",uid,id);
 if(!row)throw buildJobsError("BUILD_JOB_NOT_FOUND","未找到此账号的构建任务",404);
 if(row.status==="dispatch_rejected"||(!row.run_id&&row.created_at>Date.now()-15000))return row;
 await buildJobsCheckGate(db,uid);
 const x=row.run_id?await buildJobsSnapshot(row.run_id):await buildJobsReconcile(row);
 if(!x){
  await dbRun(db,"UPDATE imai_build_jobs SET status='dispatch_unknown',updated_at=? WHERE owner_id=? AND id=? AND run_id IS NULL AND status='dispatching'",Date.now(),uid,id);
  return dbGet(db,"SELECT * FROM imai_build_jobs WHERE owner_id=? AND id=?",uid,id);
 }
 await db.batch([
  db.prepare("DELETE FROM imai_build_jobs WHERE owner_id=? AND run_id=? AND request_id IS NULL AND id<>? AND EXISTS (SELECT 1 FROM imai_build_jobs WHERE owner_id=? AND id=? AND run_id IS NULL)").bind(uid,x.id,id,uid,id),
  db.prepare("UPDATE imai_build_jobs SET run_id=?,sha=?,status=?,conclusion=?,job_status=?,job_conclusion=?,build_conclusion=?,attempt=?,github_updated_at=?,updated_at=? WHERE owner_id=? AND id=? AND (run_id IS NULL OR run_id=?) AND (attempt IS NULL OR attempt<? OR (attempt=? AND github_updated_at<=? AND (status<>'completed' OR ?='completed')))").bind(x.id,x.sha,x.status,x.conclusion,x.jobStatus,x.jobConclusion,x.buildConclusion,x.attempt,x.githubUpdatedAt,Date.now(),uid,id,x.id,x.attempt,x.attempt,x.githubUpdatedAt,x.status)
 ]);
 return dbGet(db,"SELECT * FROM imai_build_jobs WHERE owner_id=? AND id=?",uid,id);
}
async function buildJobsDispatch(db,uid,b){
 const {requestId,confirmed,token}=b;
 if(typeof requestId!=="string"||!BUILD_JOBS_ID.test(requestId)||confirmed!==true)throw buildJobsError("BUILD_CONFIRM_REQUIRED","请先确认只提交指定的隔离构建任务",400);
 const known=await dbGet(db,"SELECT * FROM imai_build_jobs WHERE owner_id=? AND request_id=?",uid,requestId);
 if(known)return known;
 if(typeof token!=="string"||!/^github_pat_[a-zA-Z0-9_]{22,240}$/.test(token))throw buildJobsError("BUILD_TOKEN_INVALID","只接受本次使用的 GitHub 细粒度令牌",400);
 const now=Date.now(),id=crypto.randomUUID();
 const inserted=await dbRun(db,"INSERT INTO imai_build_jobs(owner_id,id,request_id,status,created_at,updated_at) SELECT ?,?,?,'dispatching',?,? WHERE NOT EXISTS (SELECT 1 FROM imai_build_jobs WHERE owner_id=? AND request_id IS NOT NULL AND created_at>?) AND (SELECT COUNT(*) FROM imai_build_jobs WHERE owner_id=? AND request_id IS NOT NULL AND created_at>?)<10 ON CONFLICT(owner_id,request_id) DO NOTHING",
  uid,id,requestId,now,now,uid,now-30000,uid,now-86400000);
 if(!inserted.meta?.changes){
  const old=await dbGet(db,"SELECT * FROM imai_build_jobs WHERE owner_id=? AND request_id=?",uid,requestId);
  if(old)return old;
  throw buildJobsError("BUILD_DISPATCH_LIMIT","每次提交需间隔至少 30 秒，每 24 小时最多 10 次",429);
 }
 // GitHub handles permission verification. The one-shot credential is sent to this fixed endpoint only.
 const receipt=await buildJobsGithub("/workflows/"+BUILD_JOBS_WORKFLOW+"/dispatches",{token,body:{ref:BUILD_JOBS_BRANCH,inputs:{request_id:requestId}}});
 const runId=receipt.status===200?buildJobsRunId(receipt.data?.workflow_run_id):null;
 const rejected=[400,401,403,404,405,422,429].includes(receipt.status);
 if(runId){
  await db.batch([
   db.prepare("DELETE FROM imai_build_jobs WHERE owner_id=? AND run_id=? AND request_id IS NULL AND id<>?").bind(uid,runId,id),
   db.prepare("UPDATE imai_build_jobs SET run_id=?,status='submitted',updated_at=? WHERE owner_id=? AND id=? AND status='dispatching'").bind(runId,Date.now(),uid,id)
  ]);
 }else await dbRun(db,"UPDATE imai_build_jobs SET status=?,updated_at=? WHERE owner_id=? AND id=? AND status='dispatching'",rejected?"dispatch_rejected":"dispatch_unknown",Date.now(),uid,id);
 return dbGet(db,"SELECT * FROM imai_build_jobs WHERE owner_id=? AND id=?",uid,id);
}
async function githubBuildJobsRoute(req,env,user,path){
 const uid=user?.id;
 if(!uid)return fail("请先登录独立 AIGZT 账号",401);
 const isList=path===BUILD_JOBS_BASE&&req.method==="GET",action=path.startsWith(BUILD_JOBS_BASE+"/")?path.slice(BUILD_JOBS_BASE.length+1):"";
 if(!isList&&!(req.method==="POST"&&["import","dispatch","refresh"].includes(action)))return fail("路径不存在",404);
 const db=env.DB;
 try{
  await buildJobsSchema(db);
  if(isList){
   const rows=(await db.prepare("SELECT * FROM imai_build_jobs WHERE owner_id=? ORDER BY created_at DESC LIMIT 40").bind(uid).all()).results||[];
   return response({ok:true,owner:uid,jobs:rows.map(buildJobsPresent)});
  }
  const body=await parseJSON(req,4000);
  if(body?.owner!==uid)throw buildJobsError("BUILD_OWNER_CHANGED","账号已切换，请重新打开构建任务",409);
  if(action==="dispatch")return response({ok:true,job:buildJobsPresent(await buildJobsDispatch(db,uid,body))});
  if(action==="import"){
   const runId=buildJobsRunId(body.runId);
   if(!runId)throw buildJobsError("BUILD_RUN_ID_INVALID","请输入 GitHub 数字运行编号",400);
   return response({ok:true,job:buildJobsPresent(await buildJobsImport(db,uid,runId))});
  }
  if(typeof body.id!=="string"||!BUILD_JOBS_ID.test(body.id))throw buildJobsError("BUILD_JOB_ID_INVALID","构建任务编号无效",400);
  return response({ok:true,job:buildJobsPresent(await buildJobsRefresh(db,uid,body.id))});
 }catch(e){
  if(e?.code?.startsWith("BUILD_"))return response({ok:false,error:e.message,code:e.code},e.status);
  if(e?.status===400||e?.status===413)return fail("构建请求格式或大小无效",e.status);
  return response({ok:false,error:"构建任务暂不可用，请稍后再试",code:"BUILD_FAILED"},502);
 }
}
