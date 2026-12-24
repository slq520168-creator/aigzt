const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {DatabaseSync}=require("node:sqlite");
const worker=fs.readFileSync("standalone/worker.js","utf8");
const cut=(a,b)=>worker.slice(worker.indexOf(a),worker.indexOf(b,worker.indexOf(a)));

for(const [name,kind,statusName] of [["prexzy","image-prexzy-free","prexzyStatus"],["grex","image-grex-free","grexStatus"]]){
 test(name+" independent jobs can start together while one task remains atomic",async()=>{
  const db=new DatabaseSync(":memory:");
  db.exec("CREATE TABLE image_jobs(id TEXT PRIMARY KEY,user_id TEXT,status TEXT,created_at INTEGER,checked_at INTEGER,charged_day TEXT)");
  const now=Date.now(),user={id:"owner"},env={DB:db,AIGZT_ADMIN_OWNER_ID:user.id};
  for(const id of ["one","two"])db.prepare("INSERT INTO image_jobs VALUES(?,?,'pending',?,0,?)").run(id,user.id,now,kind);
  let calls=0;const release=[];
  const upstream=()=>{calls++;return new Promise(resolve=>release.push(()=>resolve(new Response("",{status:429}))))};
  const run=new Function("fetch","dbRun","failKreaJob","response",cut("const PREXZY_IMAGE_DISPLAY=","async function mediaChat(")+";return "+statusName)(
   upstream,async(_db,sql,...args)=>({meta:db.prepare(sql).run(...args)}),async()=>{},v=>v);
  const task=id=>({id,user_id:user.id,status:"pending",created_at:now,checked_at:0,charged_day:kind});
  const a=run(env,user,task("one"),{p:"first",s:"square"});
  const b=run(env,user,task("two"),{p:"different",s:"square"});
  const duplicate=run(env,user,task("one"),{p:"first",s:"square"});
  await new Promise(r=>setImmediate(r));
  const count=calls;release.forEach(fn=>fn());
  await Promise.all([a,b,duplicate]);db.close();
  assert.equal(count,2,"different tasks both reach provider; same task cannot submit twice");
 });
}
test("personal OpenAI-compatible chat leaves optional output count to provider but verification retains its bound",async()=>{
 const wire=[];
 const call=new Function("chatProviderHistory","customUpstream","truncate","CHAT_REPLY_CHARS","validModelIdentifier","verifiedTokenUsage",cut("async function callCustomModel(","function fixedProviderDraftId(")+";return callCustomModel")(
  m=>m,async(_row,_key,body)=>{wire.push(body);return {choices:[{message:{content:"ok"},finish_reason:"stop"}]}},s=>s,240000,()=>true,()=>null);
 const turns=[{role:"user",content:"hello"}],base={base_url:"https://example.test/v1",protocol:"openai",model_id:"fixture"};
 await call(base,"fixture",turns,4096,12000,true);
 await call({...base,base_url:"https://api.openai.com/v1",model_id:"gpt-5"},"fixture",turns,4096,12000,true);
 await call(base,"fixture",turns,128,12000,false);
 assert.ok(!("max_tokens" in wire[0]));assert.ok(!("max_completion_tokens" in wire[1]));assert.equal(wire[2].max_tokens,128);
});
test("standalone text-to-image preserves original long prompt",async()=>{
 const writes=[],prompt="完整商品细节".repeat(350);
 const submit=new Function("requireUser","parseJSON","truncate","rejectRetiredImageEdit","KREA_SHAPES","KREA_STYLES","dbRun",cut("async function submitKrea(","async function failKreaJob(")+";return submitKrea")(
  ()=>{},r=>r.json(),(s,n)=>s.slice(0,n),()=>{},{portrait:[]},{none:""},async(_db,_sql,...v)=>writes.push(v));
 await submit(new Request("https://fixture.invalid",{method:"POST",body:JSON.stringify({prompt,imageProvider:"free"})}),{DB:{}},{id:"fixture"},()=>{},false);
 assert.equal(JSON.parse(writes[1][2]).p,prompt);
});
test("image route observes explicit provider Retry-After, does not fabricate a quota window",async()=>{
 const run=new Function("dbRun","Date",cut("function freeRetrySeconds(","function modelLimitDetails(")+cut("async function freeRouteFailure(","async function freeRouteRecover(")+"return freeRouteFailure")(async()=>{}, {now:()=>1000});
 assert.equal((await run({},"auto:image:huggingface-edit-free:qwen-edit",429,null,new Headers())).cool_until,1000);
 assert.equal((await run({},"auto:image:huggingface-edit-free:qwen-edit",429,null,new Headers({"retry-after":"3600"}))).cool_until,3601000);
});
