const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {DatabaseSync}=require("node:sqlite");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8");
function cut(s,a,b){let pos=s.indexOf(a),end=s.indexOf(b,pos+1);assert.ok(pos>=0&&end>pos);return s.slice(pos,end)}
function fixture(){
 const db=new DatabaseSync(":memory:");
 db.exec(`CREATE TABLE free_provider_state(provider TEXT PRIMARY KEY,last_status INTEGER,updated_at INTEGER);
 CREATE TABLE imai_request_receipts(user_id TEXT,request_id TEXT,fingerprint TEXT,state TEXT,result_json TEXT,created_at INTEGER,PRIMARY KEY(user_id,request_id));
 CREATE TABLE messages(id TEXT PRIMARY KEY,chat_id TEXT,user_id TEXT,role TEXT,body TEXT,model TEXT,created_at INTEGER,usage_json TEXT);
 CREATE TABLE users(id TEXT,email TEXT);CREATE TABLE sessions(user_id TEXT,expires_at INTEGER);
 CREATE TABLE chats(id TEXT,user_id TEXT,provider TEXT,model TEXT,updated_at INTEGER);
 INSERT INTO users VALUES('u','example');INSERT INTO sessions VALUES('u',9999999999999);
 INSERT INTO chats VALUES('c','u','free','free:auto',1);
 INSERT INTO messages VALUES('m','c','u','user','original',NULL,1,NULL);
 INSERT INTO imai_request_receipts VALUES('u','r','f','pending',NULL,1);`);
 const run=(_db,sql,...args)=>({meta:db.prepare(sql).run(...args)}),get=(_db,sql,...args)=>db.prepare(sql).get(...args);
 const env={DB:{prepare:sql=>({bind:(...args)=>({run:()=>run(null,sql,...args),all:()=>({results:db.prepare(sql).all(...args)})})}),batch:list=>list.map(i=>i.run())}};
 let calls=0;
 const api=new Function("dbGet","dbRun","ensureStabilitySchema","requireUser","chatReceiptStatus","chat",
 cut(w,"function chatResponseReceipt(","function deepContinuationFence(")+cut(w,"function autoQueueable(","async function reservedSubmission(")+"return {enqueueAutomatic,resumeAutomatic,cancelAutomatic,commitCompletedWorkReply,autoQueueable,drainAutomatic}")(get,run,async()=>{},()=>{},()=>{},async(_r,e,u,delta,mark,saved,b,fn,res)=>{
  calls++;assert.equal(b.message,"original");
  await api.commitCompletedWorkReply(env,u.id,res,{...saved,provider:"free",model:"free:auto",usedModel:"mock",assistantMessageId:"a",createdAt:1000},"reply","{}");
 });
 const b={provider:"free",model:"free:auto",chatMode:"auto",message:"original"},err={safeRetry:true,transient:true,code:"FREE_FALLBACK_FAILED",savedTurn:{userMessageId:"m",chatId:"c"}};
 return {db,env,api,b,err,calls:()=>calls,async queue(){await api.enqueueAutomatic(env,{id:"u"},b,err,{id:"r",fingerprint:"f",claimedAt:1});db.exec("UPDATE imai_request_receipts SET created_at=10");return db.prepare("SELECT * FROM imai_request_receipts").get()}};
}
test("queued automatic replies publish exactly once under competing workers",async()=>{
 const f=fixture();await f.queue();await Promise.all([f.api.drainAutomatic(f.env),f.api.drainAutomatic(f.env)]);
 assert.equal(f.calls(),1);assert.equal(f.db.prepare("SELECT state FROM imai_request_receipts").get().state,"complete");
 assert.equal(f.db.prepare("SELECT count(*) n FROM messages").get().n,2);
});
test("wait cancellation, new turn and account isolation",async()=>{
 for(const op of ["cancel","new","logout"]){
 const f=fixture(),row=await f.queue();
 assert.ok(f.api.autoQueueable(f.b,f.err));
 for(const change of [{chatMode:"personal"},{chatMode:"free"},{continueFrom:"a"},{agent:true},{outputImages:true}])assert.ok(!f.api.autoQueueable({...f.b,...change},f.err));
 if(op==="cancel")await f.api.cancelAutomatic(f.env,{id:"u"},"r");
 if(op==="new")f.db.exec("INSERT INTO messages VALUES('m2','c','u','user','changed',NULL,2,NULL)");
 if(op==="logout")f.db.exec("DELETE FROM sessions");
 await f.api.resumeAutomatic(f.env,row);assert.equal(f.calls(),0);
 }
});
test("both reply drawing buttons send text only, explicit image editing remains separate",()=>{
 const S={attachments:[]},calls=[];
 const draw=new Function("S","messageDraft","chatOpenLoading",cut(c,"function drawFromReply(","function messageDraft(")+"return drawFromReply")(S,(...args)=>calls.push(args),false);
 draw({isConnected:true},"蓝色背景");
 assert.deepEqual(calls,[["蓝色背景",true,"image"]]);
 assert.deepEqual(S.attachments,[]);
 assert.doesNotMatch(cut(c,"function drawFromReply(","function messageDraft("),/messageQuestion|replyReferenceFiles|sendMessage/);
 const stages=new Function(cut(w,"const AUTO_EDIT_STAGES=","function imageSpaceNextAfterQuota(")+"return imageStages")();
 assert.deepEqual(stages({v:14,agnesBackup:true,agnesFirst:true,editFallback:true,refs:["one","two"]}),["agnes-image","qwen-edit"]);
 assert.match(c,/drawFromReply\(event.currentTarget/);assert.match(c,/drawFromReply\(row,drawPrompt\)/);
});

test("edit delivery survives a lost first response without sharing between owners",async()=>{
 const cache=new Map(),api=new Function("caches","sha","downloadImage","transientImageUrl","response","AGNES_IMAGE_MODEL",cut(w,"async function editCacheKey(","// Only a database operator")+"return {rememberEdit,recoverEdit}")(
  {default:{put:(k,v)=>cache.set(k,v),match:k=>cache.get(k)}},async s=>s,
  async r=>({a:await r.text(),mime:r.headers.get("content-type")}),a=>a,x=>x,"agnes-image-2.5-flash");
 const env={KEY_ENCRYPTION_SECRET:"test"},job={user_id:"one",id:"same"};
 await api.rememberEdit(env,job,"bytes","image/png");
 assert.equal((await api.recoverEdit(env,{...job,user_id:"two"})),null);
 assert.equal((await api.recoverEdit(env,job)).image,"bytes");
 assert.equal(cache.size,1);
});

test("Qwen queue consumes only the matching task and keeps successful gallery output",async()=>{
 const get=cut(w,"async function queryGradioImageEvent(","function imageRefV4(");
 async function read(frame){
  const fetch=async url=>{
   assert.equal(url,"https://example.test/gradio_api/queue/data?session_hash=owner1");
   const stream=[{msg:"heartbeat"},{msg:"process_completed",event_id:"other",success:false},{msg:"process_completed",event_id:"mine",...frame}];
   return new Response(stream.map(r=>"data: "+JSON.stringify(r)+"\n\n").join(""));
  };
  const run=new Function("fetch","AUTO_IMAGE_SPACES","imageEditAuthHeaders","findImageUrl",get+";return queryGradioImageEvent")(fetch,{q:{origin:"https://example.test"}},async()=>({}),data=>data[0]?.image?.url);
  return run({},"q","mine",5000,true,"owner1");
 }
 assert.deepEqual(await read({success:true,output:{data:[{image:{url:"https://example.test/result"}}]}}),{status:"complete",url:"https://example.test/result"});
 assert.equal((await read({success:false,output:{error:"GPU quota exceeded"}})).httpStatus,429);
 assert.equal((await read({success:false,output:{error:"Invalid input"}})).httpStatus,422);
});
test('an overdue vision receipt competes safely with cron and never replays a completed image',async()=>{
 const f=fixture(); f.err.visionTurn=true;f.b.attachments=['image'];
 const row=await f.queue(),tasks=[];
 const status=new Function('requireUser','ensureStabilitySchema','dbGet','response','publicAutoWait','resumeAutomatic',
 cut(w,'async function chatReceiptStatus(','function githubRateDetails(')+'return chatReceiptStatus')(
 ()=>{},async()=>{},(_db,sql,...args)=>f.db.prepare(sql).get(...args),v=>v,
 new Function(cut(w,'function publicAutoWait(','async function enqueueAutomatic(')+'return publicAutoWait')(),f.api.resumeAutomatic);
 const read=()=>status(f.env,{id:'u'},'r',{waitUntil:t=>tasks.push(t)});
 assert.equal((await read()).state,'queued');
 assert.equal(tasks.length,1);
 await Promise.all([...tasks,f.api.resumeAutomatic(f.env,row)]);
 assert.equal((await read()).state,'complete');assert.equal(f.calls(),1);
});
test('exhausted background image routes keep the turn retryable instead of requeueing forever',async()=>{
 const f=fixture(); f.err.visionTurn=true;f.b.attachments=['image'];
 const row=await f.queue();
 const resume=new Function('dbRun','dbGet','chat','autoQueueable',cut(w,'async function resumeAutomatic(','async function streetVisionFixture(')+'return resumeAutomatic')(
 (_db,sql,...args)=>({meta:f.db.prepare(sql).run(...args)}),(_db,sql,...args)=>f.db.prepare(sql).get(...args),async()=>{throw f.err},f.api.autoQueueable);
 await resume(f.env,row);
 const after=f.db.prepare('SELECT state,result_json FROM imai_request_receipts').get();
 assert.equal(after.state,'retryable');assert.equal(JSON.parse(after.result_json).userMessageId,'m');
});
test('expired queue access stops the waiting indicator without attempting a second request',async()=>{
 let timer,portrait;
 const bubble={replaceChildren(){}},row={isConnected:true,querySelector:()=>bubble};
 const show=new Function('node','setPortraitState','S','document','api','setTimeout','clearTimeout',cut(c,'function showQueuedReply(','function appendStoredChatMessage(')+'return showQueuedReply')(
 ()=>({}),(_,v)=>portrait=v,{user:{id:'u'},chatId:'c'},{hidden:false},async()=>{throw {httpStatus:401}},fn=>{timer=fn},()=>{timer=null});
 show({requestId:'r',chatId:'c'},row,'u');timer();await Promise.resolve();
 assert.equal(portrait,'idle');assert.equal(timer,null);assert.match(bubble.textContent,/登录/);
});
