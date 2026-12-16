const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8");
const part=w.slice(w.indexOf("async function freeText("),w.indexOf("/* Reuse the site's existing free text providers"));

function fixture({router=true,alternate=true,respond}){
 const groq={id:"groq",model:"first",key:"groq-test",endpoint:"https://groq.test",ms:65000};
 const openrouter={id:"openrouter",model:"openrouter/free",key:"router-test",endpoint:"https://router.test",ms:65000,zeroOnly:true};
 const base=router?[groq,openrouter]:[groq];
 const known=alternate?[...base,{...groq,model:"second",routeKey:"groq:second"}]:base;
 const grant=Symbol(),calls=[],delivered=[],failures=[],timers=new Map();
 let now=0,seq=0,catalogLookups=0;
 const fn=new Function("SITE_AUTO_TEXT","freeSources","automaticFreeSources","freeRouteStates","chatProviderHistory","groqReasoning","fetch","freeRouteFailure","freeRouteRecover","readChatCompletionStream","Date","setTimeout","clearTimeout","externalModelFailure","providerPoolRejected","chatOutputBudget",
 part+";return freeText")(
  grant,()=>base,async()=>{catalogLookups++;return known},async()=>new Map(),x=>x,()=>({}),
  async(_url,r)=>{
   const body=JSON.parse(r.body);calls.push(body);
   return respond(body,()=>{const d=Math.min(...timers.values());assert.ok(Number.isFinite(d));now+=d;throw new DOMException("test timeout","AbortError")},[...timers.values()]);
  },async(_env,key,status)=>failures.push([key,status]),async()=>{},
  async(res,model,delta)=>{if(res.visible)delta(res.visible);return {actualModel:model,content:res.visible||"ok",interrupted:!!res.interrupted}},
  {now:()=>now},(_cb,ms)=>{timers.set(++seq,ms);return seq},n=>timers.delete(n),
  async()=>({code:"AUTH"}),e=>e.code==="AUTH",()=>600);
 const history=[{role:"user",content:"原始上下文"}];
 return {calls,delivered,history,failures,catalogLookups:()=>catalogLookups,run:()=>fn({},history,"general","free:auto",50000,false,"long",false,true,true,x=>delivered.push(x),null,null,null,null,grant)};
}

test("generic backup timeout leaves enough time for another eligible model",async()=>{
 const f=fixture({respond:(body,timeout)=>body.model==="first"||body.model==="openrouter/free"?timeout():{ok:true}});
 assert.equal((await f.run()).content,"ok");
 assert.deepEqual(f.calls.map(c=>c.model),["first","openrouter/free","second"]);
 assert.ok(f.calls.every(c=>JSON.stringify(c.messages)===JSON.stringify(f.history)));
 assert.equal(f.catalogLookups(),1);
 assert.deepEqual(f.calls[1].provider.max_price,{prompt:0,completion:0,request:0,image:0});
});

test("one eligible route does not get a shorter handoff timer",async()=>{
 const f=fixture({router:false,alternate:false,respond:(_b,_t,timers)=>{assert.deepEqual(timers,[50000]);return {ok:true}}});
 assert.equal((await f.run()).content,"ok");
 assert.equal(f.calls.length,1);
});

test("an interrupted reply after visible text keeps the original model",async()=>{
 const f=fixture({respond:()=>({ok:true,visible:"已经输出",interrupted:true})});
 const r=await f.run();
 assert.equal(r.incomplete,true);
 assert.deepEqual(f.delivered,["已经输出"]);
 assert.equal(f.calls.length,1);
 assert.equal(f.catalogLookups(),0);
});

test("a confirmed credential rejection does not try a second model with the same key",async()=>{
 const f=fixture({respond:body=>body.model==="first"?new Response("unauthorized",{status:401}):{ok:true}});
 assert.equal((await f.run()).source,"openrouter");
 assert.deepEqual(f.calls.map(c=>c.model),["first","openrouter/free"]);
});
