const assert=require("node:assert/strict");
const fs=require("node:fs");
const {test}=require("node:test");
const source=fs.readFileSync(require.resolve("../worker.js"),"utf8");
const chunk=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+a.length));
const model="qwen/qwen3.8-max:free";
const base="https://api.xkiro.com/v1";
const row={base_url:base,protocol:"openai",model_id:model,xkiroOffer:{id:model,inputImages:true}};
const images=["YQ==","Yg=="].map(data=>({type:"image_url",image_url:{url:"data:image/png;base64,"+data}}));
const history=[{role:"user",content:"上一个问题"},{role:"assistant",content:"上一个回复"},{role:"user",content:"比较原图"}];
const usage={prompt_tokens:5,completion_tokens:4,total_tokens:9};
function load(fetch,offers=[{id:model}]){
 const deps={
  customModelEndpoint:x=>x,personalModelFetch:fetch,xkiroPublicChatCatalog:async()=>offers,
  customModelError:(message,status,code)=>Object.assign(Error(message),{status,code}),
  chatProviderHistory:x=>x,attachNativeChatParts:(messages,parts)=>messages.map((m,i)=>i===messages.length-1?{...m,content:[{type:"text",text:m.content},...parts]}:m),
  verifiedTokenUsage:p=>p.usage||null,measuredUsageBilling:()=>null,confirmedWebSearch:()=>false,
  validModelIdentifier:x=>typeof x==="string"&&x.includes("/"),replyWasLimited:x=>["length","max_tokens"].includes(x),
  truncate:(x,n)=>x.slice(0,n),CHAT_REPLY_CHARS:200000
 };
 return new Function(...Object.keys(deps),chunk("async function customUpstream(","function fixedProviderDraftId(")+
  chunk("async function readChatCompletionStream(","async function callExternal(")+";return callCustomModel")(...Object.values(deps));
}
const encoder=new TextEncoder();
const frame=data=>encoder.encode("data: "+(typeof data==="string"?data:JSON.stringify(data))+"\n\n");
test("personal xKiro image sends the same images, model and history and exposes real text before upstream ends",async()=>{
 let end,observed,finished=false;const calls=[],seen=[];
 const first=new Promise(r=>{observed=r});
 const upstream=new Response(new ReadableStream({start(c){end=c;c.enqueue(frame({choices:[{delta:{reasoning_content:"not an answer"}}]}));c.enqueue(frame({choices:[{delta:{content:"第一张图"}}]}));}}),{headers:{"content-type":"text/event-stream"}});
 const call=load(async(url,init)=>{const body=JSON.parse(init.body);calls.push({url,headers:init.headers,body});return body.stream?upstream:Response.json({model,choices:[{message:{content:"完整回复"}}]});});
 const pending=call(row,"personal-test-key",history,750,5000,true,images,2,t=>{seen.push(t);observed()});
 pending.then(()=>{finished=true},()=>{finished=true});
 try{
  await Promise.race([first,pending.then(()=>assert.fail("whole response returned before first delta"))]);
  assert.equal(finished,false);
  assert.deepEqual(seen,["第一张图"]);
  assert.equal(calls.length,1);
  assert.equal(calls[0].url,base+"/chat/completions");
  assert.equal(calls[0].headers.authorization,"Bearer personal-test-key");
  assert.deepEqual(calls[0].body,{model,messages:[...history.slice(0,-1),{role:"user",content:[{type:"text",text:"比较原图"},...images]}],stream:true,stream_options:{include_usage:true}});
  end.enqueue(frame({model,choices:[{delta:{content:"是蓝色"},finish_reason:"stop"}]}));
  end.enqueue(frame({choices:[],usage}));end.enqueue(frame("[DONE]"));end.close();
  const result=await pending;
  assert.equal(result.content,"第一张图是蓝色");assert.equal(result.incomplete,false);assert.deepEqual(result.usage,usage);
 }finally{if(!finished)try{end.close()}catch{}}
});
test("personal xKiro text uses provider output default and JSON compatibility with no second request",async()=>{
 let calls=0;
 const call=load(async(url,init)=>{
  calls++;const body=JSON.parse(init.body);assert.equal(body.stream,true);assert.equal(body.max_tokens,undefined);
  return Response.json({model,choices:[{message:{content:"完整回复"},finish_reason:"stop"}],usage});
 });
 const result=await call(row,"personal-test-key",history,750,5000,true,[],0,()=>{});
 assert.equal(calls,1);assert.equal(result.content,"完整回复");assert.deepEqual(result.usage,usage);
});
test("an incomplete xKiro stream stays incomplete and is never submitted again",async()=>{
 let calls=0;
 const call=load(async()=>{calls++;return new Response(frame({choices:[{delta:{content:"部分内容"}}]}),{headers:{"content-type":"text/event-stream"}})});
 const result=await call(row,"personal-test-key",history,750,5000,true,[],0,()=>{});
 assert.equal(calls,1);assert.equal(result.content,"部分内容");assert.equal(result.incomplete,true);
});
test("the existing unpaid catalog gate still blocks unlisted xKiro models before inference",async()=>{
 let calls=0;const call=load(async()=>{calls++},[]);
 await assert.rejects(call(row,"personal-test-key",history,750,5000,true,[],0,()=>{}),{code:"MODEL_PAID_PLAN"});
 assert.equal(calls,0);
});
test("non-xKiro routes retain one non-streaming call",async()=>{
 const call=load(async(url,init)=>{assert.equal(JSON.parse(init.body).stream,false);return Response.json({model,choices:[{message:{content:"原样"}}]})});
 const result=await call({...row,base_url:"https://openrouter.ai/api/v1"},"personal-test-key",history,750,5000,true,[],0,()=>assert.fail("unexpected stream"));
 assert.equal(result.content,"原样");
});
