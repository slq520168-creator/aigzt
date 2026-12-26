const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const s=fs.readFileSync("standalone/worker.js","utf8");
const code=s.slice(s.indexOf("const CUSTOM_MODEL_ORIGINS="),s.indexOf("/* GigaChat authorization keys"));
const make=new Function("adminAccountView","fetch","chatProviderHistory","attachNativeChatParts","truncate","CHAT_REPLY_CHARS","validModelIdentifier","verifiedTokenUsage",code+";return {customModelEndpoint,requireNvidiaInternalOwner,nvidiaNimInternal,personalCustomVisionModel,callCustomModel,exposeCustomModel,customModelAction}");
const url="https://integrate.api.nvidia.com/v1",model="nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",row={base_url:url,protocol:"openai",model_id:model};
const owner={id:"approved"},other={id:"other"};
let calls=0;
const h=make((_env,u)=>({adminEntry:u.id===owner.id}),async (endpoint,init)=>{
 calls++;
 assert.equal(endpoint,url+"/chat/completions");assert.equal(init.headers.authorization,"Bearer dummy-only");
 const req=JSON.parse(init.body);assert.equal(req.model,model);
 assert.ok(req.messages.at(-1).content.some(p=>p.type==="image_url"));
 return Response.json({model,choices:[{message:{content:"ok"}}]});
},history=>history.map(m=>({role:m.role,content:m.body})),(messages,parts)=>[...messages.slice(0,-1),{role:"user",content:[{type:"text",text:messages.at(-1).content},...parts]}],v=>v,10000,()=>true,()=>null);
test("NIM host exact allowlist, only owner and pinned multimodal model",()=>{
 assert.equal(h.customModelEndpoint(url,"openai"),url);
 assert.throws(()=>h.customModelEndpoint(url,"anthropic"));
 assert.throws(()=>h.customModelEndpoint("https://integrate.api.nvidia.com.evil.invalid/v1","openai"));
 assert.throws(()=>h.customModelEndpoint(url+"?x=1","openai"));
 assert.doesNotThrow(()=>h.requireNvidiaInternalOwner({},owner));
 assert.throws(()=>h.requireNvidiaInternalOwner({},other),e=>e.status===403);
 assert.equal(h.personalCustomVisionModel(row),true);
 assert.equal(h.personalCustomVisionModel({...row,model_id:"another/model"}),false);
 assert.equal(h.exposeCustomModel(row).internalTest,true);
});
test("NIM image payload goes to official endpoint, other model cannot send",async()=>{
 const part={type:"image_url",image_url:{url:"data:image/png;base64,dummy"}};
 const reply=await h.callCustomModel(row,"dummy-only",[{role:"user",body:"image?"}],128,1000,true,[part],1);
 assert.equal(reply.content,"ok");assert.equal(calls,1);
 await assert.rejects(h.callCustomModel({...row,model_id:"other/model"},"dummy-only",[{role:"user",body:"test"}],128,1000),e=>e.code==="MODEL_TASK_MISMATCH");
 assert.equal(calls,1);
});
