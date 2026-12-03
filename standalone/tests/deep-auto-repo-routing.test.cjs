const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {DatabaseSync}=require("node:sqlite");
const src=fs.readFileSync(path.join(__dirname,"../worker.js"),"utf8");
const origin=src.indexOf("function deepRepoRouteError("),end=src.indexOf("async function deepContext(");
const impl=new Function("DEEP_UUID","workError","dbGet",(origin<0?"":src.slice(origin,end))+"\nreturn deepAutoRepositories;")(/^[0-9a-f-]{36}$/i,(message,status)=>Object.assign(new Error(message),{status}),(db,sql,...args)=>db.prepare(sql).bind(...args).first());
const id=n=>"00000000-0000-0000-0000-"+String(n).padStart(12,"0");
const a=id(1),b=id(2),c=id(3),d=id(4),e=id(5),foreign=id(9),chat=id(100),reply=id(101),plan=id(102);
function fixture(t,all=true){
 const db=new DatabaseSync(":memory:");
 t.after(()=>db.close());
 db.exec("CREATE TABLE imai_work_repositories(user_id,id,full_name,branch,private,ciphertext,updated_at); CREATE TABLE messages(user_id,chat_id,id,role,usage_json,created_at); CREATE TABLE imai_deep_plans(user_id,chat_id,id,payload)");
 const repo=(user,r,name,branch,priv=0,seal="")=>db.prepare("INSERT INTO imai_work_repositories VALUES(?,?,?,?,?,?,?)").run(user,r,name,branch,priv,seal,10);
 repo("me",a,"team/service","main");repo("other",foreign,"other/secret","main",1,"no");
 if(all){repo("me",b,"team/service","dev/fix");repo("me",c,"else/service","main");repo("me",d,"team/dashboard","main",1,"real-seal");}
 const save=(uid,cid,r,usage,role="assistant")=>db.prepare("INSERT INTO messages VALUES(?,?,?,?,?,?)").run(uid,cid,r,role,JSON.stringify(usage),100);
 const approval=(uid,cid,r,p)=>db.prepare("INSERT INTO imai_deep_plans VALUES(?,?,?,?)").run(uid,cid,r,JSON.stringify(p));
 const env={DB:{prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args),all:async()=>({results:db.prepare(sql).all(...args)})}}}}}};
 const run=(message,body={},who="me")=>impl(env,{id:who},{chatId:chat,message,deepWork:{autoRepo:true,links:[]},...body});
 return {run,repo,save,approval,db};
}
const ids=rows=>rows.map(x=>x.id);
test("route explicit fully-qualified and short targets, with a precise branch and multiple explicit names",async t=>{
 const {run}=fixture(t);
 assert.deepEqual(ids(await run("检查 Team/Service@dev/fix 和 dashboard 的测试")), [b,d]);
 assert.deepEqual(ids(await run("检查 TEAM/DASHBOARD 的测试")), [d]);
 const rows=await run("检查 dashboard");assert.equal(rows[0].ciphertext,"real-seal");
});
test("no guessing among repositories or branches; unknown or foreign targets fail before fallback",async t=>{
 const {run}=fixture(t);
 for(const text of ["请梳理项目依赖","查一下 team/service","查一下 service"]){
  await assert.rejects(run(text),e=>e.code==="WORK_REPO_AMBIGUOUS"&&e.message.includes("team/service@main")&&!e.message.includes("other/secret"));
 }
 for(const text of ["检查 https://github.com/other/secret","检查不存在的仓库: unknown-repo","检查 dashboard 和仓库 other/unknown","查看 team/service@bad-dev"]){
  await assert.rejects(run(text),e=>e.code==="WORK_REPO_NOT_FOUND");
 }
});
test("sole connected repo works; all is owner-scoped and cannot exceed four",async t=>{
 const f=fixture(t,false);
 assert.deepEqual(ids(await f.run("检查入口文件")), [a]);
 assert.deepEqual(ids(await f.run("检查 modules/internal 的入口和 packages/web")), [a]);
 await assert.rejects(f.run("检查仓库 none/orphan"),{code:"WORK_REPO_NOT_FOUND"});
 const multi=fixture(t);
 assert.deepEqual(new Set(ids(await multi.run("检查所有已连接仓库"))),new Set([a,b,c,d]));
 multi.repo("me",e,"one/extra","main");
 await assert.rejects(multi.run("检查全部仓库"),{code:"WORK_REPO_LIMIT"});
 assert.deepEqual(ids(await multi.run("检查 one/extra")), [e]);
});
test("continue binds original saved repo ids, not newly typed or browser-supplied resources",async t=>{
 const f=fixture(t);
 f.save("me",chat,reply,{deepTask:{scope:{repos:[{id:b},{id:d}],links:[]}}});
 const req={continueFrom:reply,repositoryId:c};
 assert.deepEqual(ids(await f.run("检查 other/secret",req)), [b,d]);
 await assert.rejects(f.run("继续",{...req,chatId:id(88)}),{code:"WORK_REPO_SCOPE"});
 await assert.rejects(f.run("继续",req,"other"),{code:"WORK_REPO_SCOPE"});
 f.db.prepare("UPDATE messages SET usage_json=?").run(JSON.stringify({deepTask:{scope:{repo:{id:a},links:[]}}}));
 assert.deepEqual(ids(await f.run("继续",req)), [a]);
 f.db.prepare("UPDATE messages SET usage_json=?").run(JSON.stringify({deepTask:{scope:{repo:{id:foreign},links:[]}}}));
 await assert.rejects(f.run("继续",req),{code:"WORK_REPO_SCOPE"});
});
test("approvals bind only original owner-chat plan; connector-only plans and connector continuations never auto-add a repo",async t=>{
 const f=fixture(t);
 f.approval("me",chat,plan,{id:b,kind:"repo_commit_plan"});
 assert.deepEqual(ids(await f.run("确认执行 "+plan,{repositoryId:d})),[b]);
 await assert.rejects(f.run("确认执行 "+plan,{},"other"),{code:"WORK_REPO_SCOPE"});
 await assert.rejects(f.run("确认执行 "+plan,{chatId:id(333)}),{code:"WORK_REPO_SCOPE"});
 f.db.prepare("UPDATE imai_deep_plans SET payload=?").run(JSON.stringify({id:c,kind:"database_query"}));
 assert.deepEqual(await f.run("确认执行 "+plan),[]);
 f.save("me",chat,reply,{deepTask:{scope:{repo:null,links:[{id:id(999)}]}}});
 assert.deepEqual(await f.run("继续",{continueFrom:reply}),[]);
 assert.deepEqual(await f.run("只查询数据库连接器",{deepWork:{autoRepo:true,links:[id(999)]}}),[]);
});
test("negative target constraints do not grant an all-repo route or access to an excluded repo",async t=>{
 const {run}=fixture(t);
 await assert.rejects(run("不要检查所有已连接仓库"),{code:"WORK_REPO_AMBIGUOUS"});
 await assert.rejects(run("检查 team/dashboard，不要检查 team/service@main"),{code:"WORK_REPO_AMBIGUOUS"});
 assert.deepEqual(ids(await run("检查 team/dashboard，不要修改代码")),[d]);
});
