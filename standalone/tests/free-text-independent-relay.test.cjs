const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync(require.resolve("../worker.js"),"utf8");
const source=w.slice(w.indexOf("const freeTextRetryUntil="),w.indexOf("async function requireSiteZai("));
const aion={id:"aion-labs/aion-2.0"},text={id:"glm-4.6v-flash",inputImages:true};
const primary={code:"RATE_LIMIT",upstreamStatus:429};
function fixture({verified=true,enabled=true,partial=false}={}){
 const calls=[],deps={SITE_AION:aion,verifiedSiteZaiModels:async()=>[text],
 adminRoutingAllowed:async()=>enabled,siteAionKey:async()=>verified?"aion-free":null,siteZaiKey:()=>"zai-free",
 sha:async value=>value,callExternal:async(...args)=>{calls.push(args);if(partial){args[7]("收到");throw primary}return {content:"收到"}}};
 const relay=Function(...Object.keys(deps),source+";return dedicatedBackup")(...Object.values(deps));
 return {calls,run:(provider,chatMode="free",parts=[],onDelta=null)=>relay({}, {},{provider,chatMode,model:provider==="site-aion"?aion.id:text.id},
  [{role:"user",body:"测试"}],parts,"standard",()=>12000,null,primary,null,parts.length,onDelta)};
}
test("Z.ai text 429 hands off once to the verified independent Aion account",async()=>{
 const t=fixture();assert.equal((await t.run("site-zai")).content,"收到");
 assert.deepEqual(t.calls.map(x=>x.slice(0,3)),[["site-aion",aion.id,"aion-free"]]);
});
test("Aion text 429 uses only the verified Z.ai text candidate",async()=>{
 const t=fixture();await t.run("site-aion");
 assert.deepEqual(t.calls.map(x=>x.slice(0,3)),[["site-zai",text.id,"zai-free"]]);
});
test("unverified or disabled Aion, images and other modes never reach Aion",async()=>{
 for(const [o,mode,parts] of [[{verified:false},"free",[]],[{enabled:false},"free",[]],[{},"free",[{type:"image_url"}]],[{},"personal",[]],[{},"auto",[]]]){
  const t=fixture(o);await assert.rejects(t.run("site-zai",mode,parts));assert.equal(t.calls.length,0);
 }
});
test("does not try another model after text is visible",async()=>{
 const t=fixture({partial:true}),tokens=[];
 await assert.rejects(t.run("site-zai","free",[],x=>tokens.push(x)),{code:"RATE_LIMIT"});
 assert.deepEqual(tokens,["收到"]);assert.equal(t.calls.length,1);
});

test("reserve first-response time only when an independent route can actually take over",()=>{
 const code=w.slice(w.indexOf("function dedicatedFirstResponseMs("),w.indexOf("async function dedicatedBackup("));
 const first=new Function(code+";return dedicatedFirstResponseMs")();
 assert.equal(first(()=>50000,[{}]),32500);
 assert.equal(first(()=>50000,[]),0);
 assert.equal(first(()=>5000,[{}]),0);
 assert.match(w,/forward\|\|!firstResponseMs\?remaining\(\):firstResponseMs/);
 assert.match(w,/const deliver=piece=>\{clearFirst\(\);onDelta/);
});

test("Free-mode 429 isolation: only a provider retry time suppresses repeated calls on the same credential",async()=>{
 const real=Date.now,first={upstreamStatus:429,providerRetryAt:20000},calls=[];
 Date.now=()=>10000;
 try{
  const send=Function("sha","callExternal",source+";return callDedicatedFreeText")(
   async value=>value,async(provider,model,key)=>{calls.push([provider,model,key]);if(model==="limited")throw first;if(model==="unknown")throw {upstreamStatus:429};return "ok"});
  await assert.rejects(send("site-zai","limited","key"),e=>e===first);
  await assert.rejects(send("site-zai","other-model","key"),{code:"UPSTREAM_COOLDOWN",retrySeconds:10});
  assert.equal(await send("site-aion","aion","key"),"ok");
  assert.equal(await send("site-zai","other-model","new-key"),"ok");
  await assert.rejects(send("site-aion","unknown","independent"),{upstreamStatus:429});
  assert.equal(await send("site-aion","aion","independent"),"ok");
  Date.now=()=>20001;
  assert.equal(await send("site-zai","other-model","key"),"ok");
  assert.equal(calls.length,6);
 }finally{Date.now=real}
});
test("disabled Free text route can hand off, without calling the disabled line",async()=>{
 const code=source+";return dedicatedBackup",calls=[];
 const backup=Function("sha","callExternal",code)(async k=>k,async p=>{calls.push(p);return {content:"接力成功"}});
 const error={code:"ROUTE_DISABLED"};
 const params=[{}, {},{chatMode:"free",provider:"site-zai"},[{role:"user",body:"你好"}],[],"standard",()=>12000,null,error,null,0,null];
 assert.equal((await backup(...params,[{id:aion.id,aionKey:"aion"}])).content,"接力成功");
 await assert.rejects(backup(...params,[]),e=>e===error);
 assert.deepEqual(calls,["site-aion"]);
});
