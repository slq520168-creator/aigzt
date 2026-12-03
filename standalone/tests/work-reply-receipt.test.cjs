const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {DatabaseSync}=require("node:sqlite");
const source=fs.readFileSync("standalone/worker.js","utf8");
const publish=new Function(source.slice(source.indexOf("function chatResponseReceipt("),source.indexOf("async function reservedSubmission("))+";return commitCompletedWorkReply")();
function fixture(){
 const db=new DatabaseSync(":memory:");
 db.exec(`CREATE TABLE chats(id TEXT PRIMARY KEY,user_id TEXT,provider TEXT,model TEXT,updated_at INTEGER);
 CREATE TABLE messages(id TEXT PRIMARY KEY,chat_id TEXT,user_id TEXT,role TEXT,body TEXT,model TEXT,created_at INTEGER,usage_json TEXT);
 CREATE TABLE imai_deep_checkpoints(user_id TEXT,chat_id TEXT,message_id TEXT,payload TEXT,expires_at INTEGER,PRIMARY KEY(user_id,message_id));
 CREATE TABLE imai_request_receipts(user_id TEXT,request_id TEXT,fingerprint TEXT,state TEXT,created_at INTEGER,result_json TEXT,PRIMARY KEY(user_id,request_id));
 INSERT INTO chats VALUES('chat','owner','deep','before',1);
 INSERT INTO messages VALUES('user-turn','chat','owner','user','run task','before',1,NULL);
 INSERT INTO imai_request_receipts VALUES('owner','req','fingerprint','pending',10,NULL);`);
 const env={DB:{prepare(sql){return{bind(...args){return{run:()=>db.prepare(sql).run(...args)}}}},async batch(statements){
  db.exec("BEGIN");try{const results=statements.map(q=>q.run());db.exec("COMMIT");return results}catch(e){db.exec("ROLLBACK");throw e}
 }}};
 const reservation={id:"req",claimedAt:10,fingerprint:"fingerprint"},result={chatId:"chat",userMessageId:"user-turn",assistantMessageId:"reply",provider:"deep",model:"requested",usedModel:"actual",createdAt:20,images:["data:image/png;base64,synthetic"],reply:"do not duplicate reply"};
 const receipt=()=>db.prepare("SELECT * FROM imai_request_receipts").get();
 const messages=()=>db.prepare("SELECT * FROM messages WHERE role='assistant'").all();
 return {db,env,reservation,result,receipt,messages};
}
test("completed work writes its reply and original pollable receipt atomically and does not repeat",async()=>{
 const f=fixture();const run=()=>publish(f.env,"owner",f.reservation,f.result,"saved work reply","{\"total\":42}");
 await run();assert.equal(f.reservation.published,true);assert.equal(f.messages()[0].body,"saved work reply");
 const receipt=JSON.parse(f.receipt().result_json);
 assert.equal(f.receipt().state,"complete");assert.equal(receipt.replyFromMessage,true);assert.equal(receipt.assistantMessageId,"reply");
 assert.deepEqual(receipt.images,[]);assert.equal(receipt.reply,undefined);assert.equal(f.db.prepare("SELECT model FROM chats").get().model,"requested");
 await assert.rejects(run(),e=>e.code==="REQUEST_UNCERTAIN");assert.equal(f.messages().length,1);
 assert.match(source,/if\(reservation\.published\)return result/);
 assert.match(source,/commitCompletedWorkReply\(env,user\.id,reservation,chatResult\(\)/);
});
test("a stale reservation or different account cannot publish and a receipt failure rolls back the reply",async()=>{
 const f=fixture(),call=(owner,res)=>publish(f.env,owner,res,f.result,"reply","{}");
 for(const [owner,claim] of [["other",f.reservation],["owner",{...f.reservation,claimedAt:9}],["owner",{...f.reservation,fingerprint:"changed"}]]){
  await assert.rejects(call(owner,claim),e=>e.code==="REQUEST_UNCERTAIN");
  assert.equal(f.messages().length,0);assert.equal(f.receipt().state,"pending");
 }
 f.db.exec("CREATE TRIGGER fault BEFORE UPDATE ON imai_request_receipts BEGIN SELECT RAISE(ABORT,'fixture fault'); END;");
 await assert.rejects(call("owner",f.reservation),/fixture fault/);
 assert.equal(f.receipt().state,"pending");assert.equal(f.messages().length,0);
 assert.equal(f.db.prepare("SELECT updated_at FROM chats").get().updated_at,1);
});

test("an incomplete reply preserves its existing verified checkpoint in the same batch",async()=>{
 const f=fixture(),checkpoint={payload:JSON.stringify({scope:"authorized",head:"original-head",entries:[["repo_file","local evidence"]]}),expiresAt:100};
 const publishIncomplete=()=>publish(f.env,"owner",f.reservation,{...f.result,incomplete:true},"partial reply","{}",checkpoint);
 f.db.exec("CREATE TRIGGER prevent_checkpoint BEFORE INSERT ON imai_deep_checkpoints BEGIN SELECT RAISE(ABORT,'checkpoint write failed'); END;");
 await assert.rejects(publishIncomplete(),/checkpoint write failed/);
 assert.equal(f.messages().length,0);assert.equal(f.receipt().state,"pending");
 f.db.exec("DROP TRIGGER prevent_checkpoint");await publishIncomplete();
 assert.equal(f.receipt().state,"complete");assert.equal(JSON.parse(f.receipt().result_json).incomplete,true);
 const dbRow=f.db.prepare("SELECT * FROM imai_deep_checkpoints").get();
 assert.equal(dbRow.user_id,"owner");assert.equal(dbRow.message_id,"reply");assert.equal(dbRow.payload,checkpoint.payload);
});
