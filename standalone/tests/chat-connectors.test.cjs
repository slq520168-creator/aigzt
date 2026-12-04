const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),p=require("node:path");const read=f=>fs.readFileSync(p.join(__dirname,"..",f),"utf8"),w=read("worker.js"),c=read("client.js"),h=read("index.html");
test("one composer, authorized tools, retired work screen",()=>{assert.match(h,/id="chatRepoButton"/);assert.match(h,/id="chatConnectorButton"/);assert.match(w,/path==="\/work"\|\|path.startsWith\("\/work\/"\)/);assert.match(w,/return workRoutes\(req,env,user,path\)/);assert.match(w,/body.agentConsent!==true/);assert.match(w,/ids.some\(x=>!allowed.some/);assert.match(w,/body.repositoryConsent!==true/);assert.match(c,/renderChatAgentTask\(bubble,agentTask\[1\]\)/);assert.doesNotThrow(()=>new Function(c));assert.doesNotThrow(()=>new Function(w.replace("export default {","return {")))});
test("asset versions match",()=>{const v=w.match(/const ASSET_VERSION="([^"]+)"/)[1];assert.ok(h.includes("/app.js?v="+v));assert.ok(h.includes("/style.css?v="+v))});

test("Manus follow-up keeps the original chat, validates ownership, and sends to the same remote task once",async()=>{
 const source=w.slice(w.indexOf("async function chatAgentFollowup("),w.indexOf("async function chatAgentTurn("));
 const taskId="11111111-1111-4111-8111-111111111111",mark="[[aigzt:agent-task:"+taskId+"]]",calls=[],writes=[];
 const ctx={chatId:"original",key:"fixture-own-key",ids:[],instruction:"next",prompt:"next",id:"unique-request",now:1,messageId:"u",assistantMessageId:"a"};
 const run=new Function("dbGet","dbRun","workFetch","workError","sha","recordModelUsage",source+"return chatAgentFollowup")(
  async(_db,sql,...args)=>{
   if(sql.includes("FROM messages")){assert.deepEqual(args.slice(1),["owner",mark]);return args[0]==="original"?{id:"old"}:null;}
   assert.deepEqual(args,["owner",taskId]);return {remote_id:"remote-original"};
  },
  async(_db,sql,...args)=>{writes.push([sql,args]);return {meta:{changes:sql.includes("INSERT INTO imai_work_actions")&&writes.filter(([q])=>q.includes("INSERT INTO imai_work_actions")).length>1?0:1}}},
  async(url,key,name,body)=>{assert.equal(key,ctx.key);assert.equal(name,"manus");calls.push([url,body]);
   if(url.includes("task.detail"))return {ok:true,task:{id:"remote-original",status:"stopped"}};
   assert.match(url,/task\.sendMessage$/);assert.equal(body.task_id,"remote-original");assert.equal(body.clear_connectors,true);
   return {ok:true,task_id:"remote-original"};
  },
  (message,status)=>Object.assign(Error(message),{status}),
  async()=>"fingerprint",async()=>{});
 const env={DB:{prepare:sql=>({bind:(...args)=>({sql,args})}),batch:async q=>{assert.equal(q[0].args[1],"original");assert.equal(q[1].args[1],"original")}}};
 await assert.rejects(run(env,{id:"owner"},{agentTaskId:taskId},{...ctx,chatId:"another"},()=>{}),{status:403});assert.equal(calls.length,0);
 const result=await run(env,{id:"owner"},{agentTaskId:taskId},ctx,()=>{});assert.equal(result.chatId,"original");assert.equal(result.reply,mark);
 await assert.rejects(run(env,{id:"owner"},{agentTaskId:taskId},ctx,()=>{}),{status:409});
 assert.equal(calls.filter(([url])=>url.endsWith("task.sendMessage")).length,1);
 assert.match(c,/chatTools.taskChatId===requestChatId\?\{agentTaskId:chatTools.taskId/);
 assert.match(c,/taskChatId=chatId;chatTools.agent="manus"/);
});
test("only authenticated personal text chat exposes work controls, with matching submission and server gates",()=>{
 for(const id of ["chatRepoButton","chatConnectorButton"])assert.match(h,new RegExp('id="'+id+'"[^>]* hidden'));
 const visibility=new Function(c.slice(c.indexOf("function chatToolVisibility("),c.indexOf("function chatToolVisible("))+"return chatToolVisibility")();
 for(const mode of ["auto","free","personal"])for(const composer of ["text","image","video"])for(const workspace of [true,false])for(const logged of [true,false]){
  const allowed=mode==="personal"&&composer==="text"&&logged&&!workspace;
  assert.deepEqual(visibility(mode,composer,workspace,logged,true,"manus"),{repo:allowed,connector:allowed});
 }
 assert.match(c,/const repoTurn=selectedChatMode==="personal"/);
 assert.match(c,/useRepo&&requestChatMode==="personal"\?\{repositoryId:/);
 assert.match(c,/chatTools.connectors.length,chatTools.agent/);assert.match(c,/chat-tool-check/);
 assert.match(w,/body.chatMode!=="personal"\|\|provider==="free"/);
 assert.match(w,/仅个人模式开放仓库、连接器和工作任务/);
 assert.match(read("style.css"),/composer-connection\[hidden\]/);
});
