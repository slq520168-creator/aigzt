const test=require("node:test"),a=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8");
function helpers(fetch){ const start=w.indexOf("const LIGHTCANVAS_MODELS="),end=w.indexOf("async function mediaChat(",start);a.ok(start>=0&&end>start);return new Function("fetch",w.slice(start,end)+";return {lightcanvasAllowed,lightcanvasSubmit,lightcanvasFreeCharge,lightcanvasBody};")(fetch); }
const env={LIGHTCANVAS_API_KEY:"test",AIGZT_ADMIN_OWNER_ID:"owner"};
test("LightCanvas allows only the owner and always uses standard",async()=>{
 const calls=[];const h=helpers(async(u,o)=>{calls.push([u,o]);return Response.json({id:"a".repeat(32),state:"queued",charge:{quality:"standard",source:"free",credits:1,wallet_mills:0}},{status:202})});
 a.equal(h.lightcanvasAllowed(env,{id:"owner"}),true);a.equal(h.lightcanvasAllowed(env,{id:"other"}),false);a.equal(h.lightcanvasAllowed({}, {id:"owner"}),false);
 await h.lightcanvasSubmit(env,{p:"商品图",edit:false,s:"landscape169"},"");
 await h.lightcanvasSubmit(env,{p:"背景变蓝",edit:true,s:"square"},"abc");
 const [t,e]=calls.map(x=>JSON.parse(x[1].body));a.equal(calls[0][0],"https://lightcanvasai.com/v1/jobs");
 a.equal(t.quality,"standard");a.equal(e.quality,"standard");a.equal(t.model,"ming-image-0.2-design");a.equal(e.image,"abc");a.equal(e.mode,"remix");a.equal(t.aspect,"16:9");a.equal(e.strength,"medium");
 a.equal(h.lightcanvasFreeCharge({quality:"hd",source:"pack",wallet_mills:0}),false);
 a.equal(h.lightcanvasFreeCharge({quality:"standard",source:"free",wallet_mills:1}),false);
});
test("LightCanvas has isolated resumable task dispatch and owner entry",()=>{
 a.match(w,/if\(ref\.v===16\)return lightcanvasStatus/);a.match(w,/LIGHTCANVAS_SUBMISSION_UNKNOWN/);
 a.match(c,/selectedImageProvider="lightcanvas"/);a.match(w,/lightcanvas&&\(b\.chatMode!=="personal"/);
});
