const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {DatabaseSync}=require("node:sqlite");
const source=fs.readFileSync("standalone/worker.js","utf8");
const client=fs.readFileSync("standalone/client.js","utf8");
const core=source.replace("export default {","const worker={");
const helpers=new Function("caches","fetch","__HTML__","__CSS__","__CLIENT__",core+";return {recordModelUsage,replayUsageOutbox,modelUsageOverview,planNativeChatAttachments,measuredUsageBilling,confirmedWebSearch};");
const fixture=()=> {
 const db=new DatabaseSync(":memory:");
 db.exec(`
  CREATE TABLE messages (user_id TEXT, created_at INTEGER, role TEXT, usage_json TEXT);
  CREATE TABLE user_api_keys (user_id TEXT,provider TEXT,iv TEXT,ciphertext TEXT,model_id TEXT);
  CREATE TABLE image_jobs (user_id TEXT,charged_day TEXT,created_at INTEGER,status TEXT);
 `);
 for(const name of ["20261128-daily-model-usage","20261202-model-usage-receipts"])db.exec(fs.readFileSync("standalone/migrations/"+name+".sql","utf8"));
 const storage=new Map();
 let interrupted=false;
 const env={DB:{prepare(sql){return {bind(...args){return {
  run(){if(interrupted&&sql.startsWith("INSERT INTO model_usage_receipts"))throw Error("temporary failure");return {meta:{changes:Number(db.prepare(sql).run(...args).changes)}}},
  async first(){return db.prepare(sql).get(...args)??null},
  all(){return {results:db.prepare(sql).all(...args)}}
 }}}}},MEDIA:{
  async put(key,val){storage.set(key,val)},
  async list(){return {objects:[...storage.keys()].map(key=>({key}))}},
  async get(key){return storage.has(key)?{json:async()=>JSON.parse(storage.get(key))}:null},
  async delete(key){storage.delete(key)}
 }};
 return {db,env,storage,failWrites(value){interrupted=value}};
};
test("D1 inserts are idempotent and durable retries survive a fresh worker",async()=>{
 const api=helpers(),f=fixture(),user={id:"tester"},now=Date.now();
 const record=(service=api)=>service.recordModelUsage(f.env,user,"free","free:auto","standard",now,
  {actualModel:"vision-model",usage:{input:8,output:4,total:12},costUsd:0,webSearch:true},"openrouter","auto",["vision","file-analysis"],"fixed-event");
 f.failWrites(true);
 assert.equal(await record(),true);
 assert.equal(f.storage.size,1);
 assert.equal(f.db.prepare("SELECT count(*) AS n FROM daily_model_usage").get().n,0);
 f.failWrites(false);
 await record();
 await helpers().replayUsageOutbox(f.env);
 assert.equal(f.storage.size,0);
 const day=f.db.prepare("SELECT requests,succeeded,failed,total_tokens FROM daily_model_usage").get();
 assert.deepEqual({...day},{requests:1,succeeded:1,failed:0,total_tokens:12});
 assert.equal(f.db.prepare("SELECT count(*) AS n FROM model_usage_receipts").get().n,1);
 const overview=await api.modelUsageOverview(f.env,user);
 assert.equal(overview.rows[0].requests,1);
 assert.deepEqual(overview.features.map(r=>r.feature),["file-analysis","vision","web-search"]);
 assert.deepEqual({...overview.billing},{reported:1,charged:0,usd:0});
});
test("overview only reads stored quota and excludes malformed historical tokens",async()=>{
 const api=helpers(undefined,()=>{throw Error("overview must not fetch")}),f=fixture(),user={id:"tester"},now=Date.now();
 f.env.OPENROUTER_FREE_KEY="test-only-openrouter-key";
 const key=require("node:crypto").createHash("sha256").update(f.env.OPENROUTER_FREE_KEY).digest("hex");
 f.db.prepare("INSERT INTO provider_quota_snapshots VALUES(?,?,?,?,?)").run("shared:"+key,"openrouter","account",JSON.stringify({at:now,fields:[{label:"免费模型每日请求",limit:100,remaining:95,resetAt:now+60000}]}),now);
 const add=f.db.prepare("INSERT INTO messages VALUES(?,?,?,?)");
 for(const usage of [{total:-1},{total:9,input:-5},{total:9,output:11},{total:7,input:2,output:5},{total:30,usageAccounting:3,dailyTracked:true}])add.run(user.id,now,"assistant",JSON.stringify(usage));
 f.db.prepare("INSERT INTO daily_model_usage(user_id,day,mode,provider,model,actual_provider,actual_model,level,requests,succeeded) VALUES(?,?,?,?,?,?,?,?,?,?)").run(user.id,new Date(now).toISOString().slice(0,10),"auto","free","free:auto","groq","m","standard",3,3);
 const overview=await api.modelUsageOverview(f.env,user);
 assert.equal(overview.pools.shared.remaining,95);
 assert.equal(overview.billing.usd,null);
 assert.equal(overview.historical.reported,1);
 assert.equal(overview.historical.total_tokens,7);
 assert.equal(overview.rows.length,0);
 assert.equal(overview.legacyRows[0].requests,3);
});
test("auto vision retains original native bytes and has known free routes on a cold catalog",async()=>{
 const api=helpers({default:{match:async()=>null}},()=>{throw Error("image analysis must not wait for a remote catalog")});
 const jpeg=Uint8Array.from([255,216,255,0,0,0,0,0,0,0,0,0]);
 const env={GROQ_FREE_KEY:"test-only-groq-key",OPENROUTER_FREE_KEY:"test-only-openrouter-key",MEDIA:{get:async()=>({size:jpeg.length,arrayBuffer:async()=>jpeg.buffer})}};
 const plan=await api.planNativeChatAttachments(env,"free","free:auto",[{type:"image/jpeg",size:jpeg.length,key:"test"}]);
 assert.equal(plan.groqCandidate,true);
 assert.deepEqual(plan.candidates,["openrouter/free"]);
 assert.equal(plan.parts[0].image_url.url,"data:image/jpeg;base64,"+Buffer.from(jpeg).toString("base64"));
 assert.match(client,/requestChatMode==="auto"&&!retryContext\?\.payload\)\{requestProvider="free";requestModel="free:auto"\}/);
});
