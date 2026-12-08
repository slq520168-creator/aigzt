const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const js=fs.readFileSync(require.resolve("../client.js"),"utf8");
const css=fs.readFileSync(require.resolve("../style.css"),"utf8");
function slice(a,b){
 const from=js.indexOf(a),to=js.indexOf(b,from+a.length);
 assert.ok(from>=0&&to>from,a);return js.slice(from,to);
}
const runtime=vm.runInNewContext(slice("function modelAcceptsNativeImage","function renderQuickModels")+slice("function chatResponseError","/* Streaming transport;")+";({modelAcceptsNativeImage,quickModelRank,confirmedChatModelRate,chatResponseError,chatRetryState,chatRatePause})",{deepVisionModel:model=>["deepseek-flash","deepseek-v4-flash","deepseek-v4-flash-vision-exp"].includes(model)});

test("native image routing rejects unknown and text-only routes before submitting the draft",()=>{
 const capable=runtime.modelAcceptsNativeImage;
 assert.equal(capable("openrouter","openrouter/free",{inputImages:true}),false);
 assert.equal(capable("openrouter","vendor/text:free",{inputImages:false}),false);
 assert.equal(capable("openrouter","vendor/vision:free",{inputImages:true}),true);
 assert.equal(capable("groq","qwen/qwen3.8-27b"),true);
 assert.equal(capable("groq","openai/gpt-oss-20b"),false);
 assert.equal(capable("deepseek","deepseek-v4-flash"),true);
 assert.equal(capable("deepseek","deepseek-v4-pro"),false);
 assert.equal(capable("openai","gpt-4.1-mini-2025-04-14"),true);
 assert.equal(capable("openai","gpt-3.5-turbo"),false);
 assert.equal(capable("openai","gpt-5.1-codex"),false);
 const send=slice("async function sendMessage(","// Keep confirmed failures scoped");
 assert.ok(send.indexOf("!modelAcceptsNativeImage")<send.indexOf("S.attachments=[]"));
 assert.ok(send.indexOf("!modelAcceptsNativeImage")<send.indexOf("apiChatStream(submittedPayload"));
 assert.doesNotMatch(send,/手动使用免费自动重试/);
});

test("favorites with vision, other vision, successful text then remaining text; 429 attribution stays separate",()=>{
 const rank=runtime.quickModelRank;
 assert.equal(rank({vision:true,favorite:true}),0);
 assert.equal(rank({vision:true,favorite:false}),1);
 assert.equal(rank({vision:false,last:1}),2);
 assert.equal(rank({vision:false,last:0,rateLimited:true}),3);
 const rate=runtime.confirmedChatModelRate;
 assert.equal(rate({code:"RATE_LIMIT",upstreamStatus:429,retrySource:"model"}),true);
 for(const code of ["SITE_RATE_LIMIT","MODEL_COOLDOWN","SHARED_QUOTA","LIMIT_UNKNOWN","REPO_RATE_LIMIT"])
  assert.equal(rate({code,upstreamStatus:429}),false,code);
 assert.equal(rate({code:"RATE_LIMIT"}),false);
});

test("model history retains capability-specific successes, a cooldown never becomes a provider reset",()=>{
 const f=slice("function recordModelOutcome(","async function loadModelHistory");
 const r=vm.runInNewContext("const modelHistoryRecords={};"+f+";({recordModelOutcome,modelHealth})",{
  ensureModelHistory:()=>{},saveModelHistory:()=>{},modelHistoryOwner:"test",modelHistoryKey:(p,m)=>p+":"+m
 });
 r.recordModelOutcome("p","m",true,"",100,false,{visionAt:90});
 r.recordModelOutcome("p","m",true,"",105,false);assert.equal(r.modelHealth("p","m",110).visionAt,90);
 r.recordModelOutcome("p","m",false,"RATE_LIMIT",120,false,{rateLimited:true});
 assert.equal(r.modelHealth("p","m",121).rateLimited,true);
 assert.equal(r.modelHealth("p","m",120+15*60000).rateLimited,false);
 r.recordModelOutcome("p","m",true,"",130,false,{vision:true});
 assert.equal(r.modelHealth("p","m",131).rateLimited,false);assert.equal(r.modelHealth("p","m",131).visionAt,130);
 const e=runtime.chatResponseError({code:"MODEL_COOLDOWN",cooldownUntil:200,retryState:"SAVED_RETRYABLE"},"waiting");
 assert.equal(e.providerRetryAt,null);assert.equal(runtime.chatRatePause(e,199),true);assert.equal(runtime.chatRatePause(e,200),false);
 assert.equal(runtime.chatRetryState(e),"SAVED_RETRYABLE");
});

test("one existing picker uses vertical scroll, full names and a check; selection doesn't mutate the draft",()=>{
 assert.match(css,/\.composer-quick-models\{[^}]*overflow:hidden auto;[^}]*touch-action:pan-y/);
 assert.match(css,/\.quick-model-label\{[^}]*overflow-wrap:anywhere/);
 const render=slice("function renderQuickModels(){","function updateComposerModel");
 assert.match(render,/modelLogo\(m\),label,node\("span","composer-mode-mark",selected\?"✓":""\)/);
 assert.match(render,/closeQuickModels\(\);composerCatalogMode=scope;setModel\(m\)/);
 const select=slice("function setModel(row){","let viewportLayoutFrame");
 assert.doesNotMatch(select,/\$\("prompt"\)\.value\s*=|S.attachments\s*=/);
 assert.match(js,/panelHeight=Math.max\(1,Math.min\(Math.round\(height\*2\/3\),bottom-firstY\)\)/);
});
