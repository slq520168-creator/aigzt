const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../worker.js"),"utf8");
const block=src.slice(src.indexOf("/* DeepSeek work tools in the existing chat;"),src.indexOf("async function chat(req,env,user"));
const adapter=(fetch=async()=>assert.fail("unexpected public fetch"))=>new Function("fetch","workError","keyForProvider",block+";return deepWorkModelAdapter;")(fetch,(message,status)=>Object.assign(Error(message),{status}),async()=>({key:"official-test-key"}));
const messages=[{role:"user",content:"read repository"}],tools=[{type:"function",function:{name:"repo_tree"}}],request={messages,tools,maxTokens:100,timeout:1000};
test("official work model preserves its endpoint, credential, protocol and tool arguments",async()=>{
 const expected={choices:[{message:{content:"ok"}}]};
 const a=await adapter(async(url,init)=>{
  assert.equal(url,"https://api.deepseek.com/chat/completions");
  assert.equal(init.headers.authorization,"Bearer official-test-key");
  assert.equal(init.redirect,"manual");
  assert.deepEqual(JSON.parse(init.body),{model:"deepseek-flash",messages,tools,tool_choice:"auto",thinking:{type:"disabled"},max_tokens:100,stream:false});
  return expected;
 })({},{},"deepseek","deepseek-flash");
 assert.equal(await a.request(request),expected);
});
test("self-hosted work model is unavailable without the private binding and accepts no arbitrary route",async()=>{
 const load=adapter();
 await assert.rejects(load({},{},"work-vllm","qwen3-8b"),{status:503});
 await assert.rejects(load({WORK_INFERENCE:{fetch(){assert.fail("unsupported model reached service")}}},{},"work-vllm","user-supplied-endpoint"),{status:403});
});
test("self-hosted adapter uses the private binding, native tools and no DeepSeek credential",async()=>{
 const expected={choices:[{message:{content:"ok"}}]};
 const a=await adapter()({WORK_INFERENCE:{fetch:(url,init)=>{
  assert.equal(url,"https://work-inference.internal/v1/chat/completions");
  assert.equal(init.headers.authorization,undefined);
  assert.equal(init.redirect,"manual");
  assert.deepEqual(JSON.parse(init.body),{model:"qwen3-8b",messages,tools,tool_choice:"auto",max_tokens:100,stream:false});
  return expected;
 }}},{},"work-vllm","qwen3-8b");
 assert.equal(await a.request(request),expected);
});
