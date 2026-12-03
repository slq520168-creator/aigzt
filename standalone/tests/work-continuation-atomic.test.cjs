const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const {DatabaseSync}=require("node:sqlite");
const src=fs.readFileSync(require("node:path").join(__dirname,"../worker.js"),"utf8");
const start=src.indexOf("function chatResponseReceipt("),end=src.indexOf("async function reservedSubmission(",start);
const globals={Date,dbRun:(db,q,...a)=>db.prepare(q).bind(...a).run()};
vm.runInNewContext(src.slice(start,end)+";this.claim=claimDeepContinuation;this.commit=commitDeepContinuation;this.release=releaseRefusedDeepContinuation;",globals);
const p={body:"old half",usage_json:'{"incomplete":true}'},result={chatId:"chat",assistantMessageId:"assistant",usedModel:"deepseek-real",provider:"deepseek",model:"deepseek-configured",incomplete:true,reply:"old half new half",images:[]};
const lock="deep-continuation:assistant";
function fixture(){
 const db=new DatabaseSync(":memory:");
 db.exec("CREATE TABLE imai_request_receipts(user_id TEXT,request_id TEXT,fingerprint TEXT,state TEXT,result_json TEXT,created_at INTEGER,PRIMARY KEY(user_id,request_id));CREATE TABLE messages(id TEXT PRIMARY KEY,chat_id TEXT,user_id TEXT,role TEXT,body TEXT,model TEXT,usage_json TEXT);CREATE TABLE chats(id TEXT,user_id TEXT,provider TEXT,model TEXT,updated_at INTEGER,PRIMARY KEY(user_id,id));CREATE TABLE imai_deep_checkpoints(user_id TEXT,chat_id TEXT,message_id TEXT,payload TEXT,expires_at INTEGER,PRIMARY KEY(user_id,message_id));");
 db.prepare("INSERT INTO messages VALUES('assistant','chat','owner','assistant',?,'previous-model',?)").run(p.body,p.usage_json);
 db.exec("INSERT INTO chats VALUES('chat','owner','deepseek','previous-model',1);INSERT INTO imai_deep_checkpoints VALUES('owner','chat','assistant','old checkpoint',1);");
 const D1={prepare(sql){return {bind(...args){
  const run=()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}});
  return {run:async()=>run(),runNow:run};
 }}},async batch(ops){
  db.exec("BEGIN");
  try{const out=ops.map(x=>x.runNow());db.exec("COMMIT");return out}
  catch(e){db.exec("ROLLBACK");throw e}
 }};
 const env={DB:D1};
 const receipt=(id,uid="owner")=>{
  const r={id,fingerprint:"fingerprint:"+id,claimedAt:123,published:false};
  db.prepare("INSERT INTO imai_request_receipts(user_id,request_id,fingerprint,state,created_at) VALUES(?,?,?,'pending',?)").run(uid,id,r.fingerprint,r.claimedAt);
  return r;
 };
 const message=()=>db.prepare("SELECT * FROM messages WHERE id='assistant'").get();
 const row=id=>db.prepare("SELECT * FROM imai_request_receipts WHERE request_id=? AND user_id='owner'").get(id);
 const checkpoint=()=>db.prepare("SELECT * FROM imai_deep_checkpoints WHERE message_id='assistant'").get();
 const chat=()=>db.prepare("SELECT * FROM chats WHERE id='chat'").get();
 const tryClaim=(r,previous=p,uid="owner")=>globals.claim(env,uid,r,"chat","assistant",previous);
 const commit=(r,next={payload:"new checkpoint",expiresAt:20},previous=p)=>globals.commit(env,"owner",r,result,previous,result.reply,"new usage",next);
 return {db,receipt,message,row,checkpoint,chat,tryClaim,commit,release:(r,error)=>globals.release(env,"owner",r,"assistant",error)};
}
test("persist selected assistant, checkpoint, chat and receipt in one transaction and release claim",async()=>{
 const x=fixture(),r=x.receipt("first");
 await x.tryClaim(r);assert.equal(x.row(lock).fingerprint,r.id);
 await x.commit(r);assert.equal(x.message().body,result.reply);assert.equal(x.message().usage_json,"new usage");
 assert.equal(x.checkpoint().payload,"new checkpoint");assert.equal(x.chat().model,result.model);
 assert.equal(x.row(r.id).state,"complete");assert.equal(JSON.parse(x.row(r.id).result_json).replyFromMessage,true);
 assert.equal(x.row(lock),undefined);assert.equal(r.published,true);
});
test("checkpoint write or cleanup errors roll back reply and metadata and retain uncertain claim",async()=>{
 for(const [operation,checkpoint] of [["UPDATE",{payload:"checkpoint",expiresAt:2}],["DELETE",null]]){
  const x=fixture(),r=x.receipt("first");await x.tryClaim(r);
  x.db.exec("CREATE TRIGGER prevent_checkpoint BEFORE "+operation+" ON imai_deep_checkpoints BEGIN SELECT RAISE(ABORT,'checkpoint fault'); END;");
  await assert.rejects(x.commit(r,checkpoint),/checkpoint fault/);
  assert.equal(x.message().body,p.body);assert.equal(x.message().usage_json,p.usage_json);
  assert.equal(x.checkpoint().payload,"old checkpoint");assert.equal(x.chat().model,"previous-model");assert.equal(x.row(r.id).state,"pending");
  assert.equal(x.row(lock).fingerprint,r.id);
  await assert.rejects(x.tryClaim(x.receipt("retry")),e=>e.code==="REQUEST_UNCERTAIN");
 }
});
test("parallel same-owner, stale revision and other owner cannot win existing continuation",async()=>{
 const x=fixture(),a=x.receipt("first"),b=x.receipt("second"),foreign=x.receipt("foreign","other");
 await assert.rejects(x.tryClaim(foreign,p,"other"),e=>e.code==="REQUEST_UNCERTAIN");
 await x.tryClaim(a);
 await assert.rejects(x.tryClaim(b),e=>e.code==="REQUEST_UNCERTAIN");
 await assert.rejects(x.commit(b),e=>e.code==="REQUEST_UNCERTAIN");
 await x.commit(a);
 const c=x.receipt("third");await assert.rejects(x.tryClaim(c),e=>e.code==="REQUEST_UNCERTAIN");
 const current={body:result.reply,usage_json:"new usage"};
 await x.tryClaim(c,current);await x.commit(c,null,current);
 assert.equal(x.checkpoint(),undefined);assert.equal(x.row(c.id).state,"complete");
});
test("compare-and-swap also fences usage-only edits and owner-mismatched checkpoint records",async()=>{
 const x=fixture(),r=x.receipt("first");await x.tryClaim(r);
 x.db.exec("UPDATE messages SET usage_json='new side edit'");
 await assert.rejects(x.commit(r),e=>e.code==="REQUEST_UNCERTAIN");
 assert.equal(x.message().body,p.body);assert.equal(x.checkpoint().payload,"old checkpoint");assert.equal(x.row(r.id).state,"pending");
 const y=fixture(),s=y.receipt("first");await y.tryClaim(s);
 y.db.exec("UPDATE imai_deep_checkpoints SET chat_id='separate-chat'");
 await assert.rejects(y.commit(s),e=>e.code==="REQUEST_UNCERTAIN");
 assert.equal(y.message().body,p.body);assert.equal(y.checkpoint().chat_id,"separate-chat");
});
test("existing chat route claims before model/tool use and commits only DeepSeek work continuation atomically",()=>{
 const chat=src.slice(src.indexOf("async function chat(req"),src.indexOf("function speechWav"));
 assert.ok(chat.indexOf("await claimDeepContinuation(")<chat.indexOf("result=await deepAgent("));
 assert.match(chat,/if\(atomicallyPublish\)\{[\s\S]*?await commitDeepContinuation\(env,user.id,reservation,chatResult\(\),continuation/);
 assert.match(chat,/else if\(continuation&&!atomicallyPublish\)await dbRun/);
});

test("explicit pre-tool upstream refusal releases the winning continuation but uncertain failure does not",async()=>{
 const x=fixture(),a=x.receipt("first"),b=x.receipt("second");await x.tryClaim(a);
 assert.equal(await x.release(a,{workPreToolRefusal:true,upstreamStatus:504}),false);
 assert.equal(await x.release(b,{workPreToolRefusal:true,upstreamStatus:429}),false);
 assert.equal(x.row(lock).fingerprint,a.id);
 assert.equal(await x.release(a,{workPreToolRefusal:true,upstreamStatus:429}),true);
 assert.equal(x.row(lock),undefined);
 assert.equal(x.message().body,p.body);assert.equal(x.checkpoint().payload,"old checkpoint");
 await x.tryClaim(b);assert.equal(x.row(lock).fingerprint,b.id);
});
