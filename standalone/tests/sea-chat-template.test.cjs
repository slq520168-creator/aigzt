const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync(require("node:path").join(__dirname,"../worker.js"),"utf8");
const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+a.length));
function run(upstream){
 return new Function("chatProviderHistory","customUpstream","validModelIdentifier","truncate","CHAT_REPLY_CHARS","verifiedTokenUsage",cut("function cloudflareTextHistory(","function personalCustomVisionModel(")+cut("async function callCustomModel(","function fixedProviderDraftId(")+";return callCustomModel")(m=>m,upstream,()=>true,s=>s,10000,()=>null);
}
const row={base_url:"https://api.sea-lion.ai/v1",protocol:"openai",model_id:"aisingapore/Gemma-SEA-LION-v4-27B-IT"};
const history=[{role:"system",content:"自定义指令"},{role:"system",content:"画面提示词要求"},{role:"user",content:"北京故宫"},{role:"user",content:"继续自定义指令生成图片提示词"}];
test("SEA-LION sends one leading instruction and alternating turns without dropping the user's text", async()=>{
 let calls=0;
 const call=run(async (selected,key,body)=>{
  ++calls;
  assert.equal(selected.model_id,row.model_id);assert.equal(key,"personal-key");
  assert.deepEqual(body,{model:row.model_id,messages:[{role:"system",content:"自定义指令\n\n画面提示词要求"},{role:"user",content:"北京故宫\n\n继续自定义指令生成图片提示词"}]});
  return {choices:[{message:{content:"文字回复"}}]};
 });
 assert.equal((await call(row,"personal-key",history,100,1000,true)).content,"文字回复");
 assert.equal(calls,1);
 assert.equal(history.length,4);
});
test("another personal OpenAI-compatible provider keeps its original history",async()=>{
 const call=run(async (row,key,body)=>{assert.deepEqual(body.messages,history);return {choices:[{message:{content:"ok"}}]}});
 await call({...row,base_url:"https://some-other-provider.example/v1"},"personal-key",history,100,1000,true);
});
