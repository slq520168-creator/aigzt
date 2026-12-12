const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8");
function cut(a,b){const i=w.indexOf(a),j=w.indexOf(b,i+1);assert.ok(i>=0&&j>i);return w.slice(i,j)}
test("automatic reviews reach a fourth distinct route and respect the server grant",async()=>{
 const routes=Array.from({length:4},(_,i)=>({id:"site-zai",model:"test"+i,endpoint:"https://example.invalid/"+i,key:"fake",routeKey:"r"+i,ms:2000}));
 const calls=[],grant=Symbol();
 const env={SITE_AUTO_TEXT:grant,workError:m=>Error(m),freeRouteStates:async()=>new Map(),chatProviderHistory:x=>x,freeSources:()=>[],automaticFreeSources:async()=>routes,
 chatOutputBudget:()=>300,fetch:async(url,req)=>{calls.push(JSON.parse(req.body));return calls.length<4?new Response("",{status:429}):Response.json({choices:[{message:{content:"ok"}}]})},
 freeRouteFailure:async()=>{},freeRouteRecover:async()=>{},verifiedTokenUsage:()=>null,measuredUsageBilling:()=>null,confirmedWebSearch:()=>false,replyWasLimited:()=>false,truncate:x=>x,CHAT_REPLY_CHARS:200};
 const fn=new Function(...Object.keys(env),cut("async function freeText(","/* Reuse the site's existing free text providers")+";return freeText")(...Object.values(env));
 const run=token=>fn({},[{role:"user",content:"审核"}],"code","free:auto",60000,true,"long",true,true,true,null,null,null,{workModel:"free:auto"},null,token);
 await assert.rejects(run(null),{code:"MODEL_RESOURCE_ISOLATION"});
 assert.equal((await run(grant)).content,"ok");assert.equal(calls.length,4);
 assert.deepEqual(calls[3].messages,calls[0].messages);
 assert.match(w,/workModel:selected\},null,SITE_AUTO_TEXT/);
 assert.match(w,/record,shouldStop,taskPolicy,null,SITE_AUTO_TEXT/);
});
test("Agnes edit sends original ordered data URIs, never falls back to prompt only or a billed account",async()=>{
 const fn=new Function("agnesVideoEnabled","nativeAttachmentImage","detectImage","toB64",
 cut("const AGNES_IMAGE_MODEL=","async function agnesImageDownload")+";return agnesImageRequest")(e=>e.enabled,()=>true,()=>"image/png",a=>Buffer.from(a).toString("base64"));
 const env={enabled:true,MEDIA:{get:async key=>key==="u/x"?null:{httpMetadata:{contentType:"image/png"},arrayBuffer:async()=>Buffer.from(key)}}};
 const run=refs=>fn(env,{id:"u"},{v:14,p:"只换背景，保留人物",refs});
 const body=await run(["b","a"]);
 assert.deepEqual(body.extra_body.image.map(s=>Buffer.from(s.split(",")[1],"base64").toString()),["u/b","u/a"]);
 assert.equal(body.prompt,"只换背景，保留人物");
 await assert.rejects(run(["b","x"]));await assert.rejects(run([]));env.enabled=false;await assert.rejects(run(["a"]));
});
test("model-specific rejection moves to sibling, confirmed account quota skips shared pool, unknown submission is held",async()=>{
 const prefix=cut("const AUTO_EDIT_STAGES=","function imageStageRemaining(");
 const status=cut("async function imageV4Status(","async function cancelImageJob(");
 const env={IMAGE_HD_TOTAL_MS:660000,AUTO_IMAGE_SPACES:{"qwen-edit":{},"qwen-edit-lightning":{}},imageStageBudget:()=>120000,
 dbRun:async()=>({meta:{changes:1}}),dbGet:async()=>null,freeRouteFailure:async()=>{},retiredAutoImageStage:()=>false,
 imageV4Move:async(e,j,r,index)=>index,imageV4Pending:async(e,j,r)=>r.phase,submitAutomaticSpaceImage:async e=>{throw e.error}};
 const fn=new Function(...Object.keys(env),prefix+status+";return imageV4Status")(...Object.values(env));
 const run=error=>fn({error},{id:"u"},{status:"pending",created_at:Date.now(),checked_at:0},{v:14,stage:0,stageAt:Date.now(),phase:"new",refs:["a"],editFallback:true,editOrder:"lightning-first",hfFreeAccount:true,agnesBackup:true});
 assert.equal(await run({status:429}),1);
 assert.equal(await run({status:429,headers:new Headers({"x-ratelimit-scope":"account"})}),2);
 assert.equal(await run({uncertain:true}),"unknown");
});

test("capability check runs only once for simultaneous requests per model and key",async()=>{
 const seen=[],fn=new Function("siteZaiKey","SITE_ZAI_MODELS","siteZaiVerificationKey","dbGet","adminRoutingAllowed","dbRun","verifySiteZaiRoute",cut("const zaiChecks=","async function verifiedSiteZaiModels")+";return warmSiteZai")(
  env=>env.key,[{id:"t",inputImages:false},{id:"v",inputImages:true}],async(k,m)=>k+m,
  async()=>null,async()=>true,async()=>({meta:{changes:1}}),async(e,m)=>seen.push(m));
 await Promise.all([false,false,true,true].map(v=>fn({key:"one"},v)));
 assert.deepEqual(seen.sort(),["t","v"]);
 await fn({key:"two"},false);assert.equal(seen.length,3);
});
test("Gemini backup is opt-in and receives only current explicit content",()=>{
 const code=cut("const canUseGemini=","}else if(siteGemini){");
 assert.match(code,/!body.chatId&&body.geminiFreeConsent==="18plus-media-v2"&&siteGeminiRegion/);
 assert.match(code,/await requireSiteGemini/);
 assert.match(code,/\[\{role:"user",body:current\}\]/);
 assert.doesNotMatch(code.slice(code.indexOf("const current=")),/selectedMessages|memory|customInstruction/);
});
