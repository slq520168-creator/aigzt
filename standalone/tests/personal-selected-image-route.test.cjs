const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(require.resolve("../client.js"),"utf8"),worker=fs.readFileSync(require.resolve("../worker.js"),"utf8");
const cut=(start,end,source=src)=>{
 const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
 assert.ok(a>=0&&b>a,"production code marker not found");
 return source.slice(a,b);
};
const selections=vm.runInNewContext(`${src.includes("function selectedPersonalRouterImage")?cut("function selectedPersonalRouterImage","async function sendMessage"):""}
function choose({provider,model,models,inputMode="image",explicitEdit=false,video=false,retryContext=null,replyDraw=false,personalReplyDraw=false,hf=""}){
 const requestedHfVideo="",selectedChatMode="personal",forceText=false,continueFrom=null,videoTurn=false,forceFreeOnce=false;
 const input="fixture";const selectedImageProvider="free";
 const isDirectImageRequest=()=>inputMode==="prompt",automaticReferenceEdit=()=>explicitEdit,isDirectVideoRequest=()=>video;
 const S={provider,model,remoteModels:models,composerMode:inputMode==="prompt"?"text":inputMode,attachments:explicitEdit?[{type:"image/png"}]:[],code:false};
 const personalReplyDrawProvider=(_,requested,previous)=>requested?(previous||hf):"";
 const personalSiteDrawChoice=()=>null;
 ${cut(" const personalMediaIntent="," if(retryContext?.payload?.cloudReplyDraw")}
 return {selectedRouterImage:typeof selectedRouterImage!=="undefined"&&selectedRouterImage,hfRequested,hfProvider};
} choose`);
const fixtures=[{id:"image-model",outputText:true,outputImages:true,inputImages:true},{id:"pure-image-model",outputText:false,outputImages:true},{id:"text-model",outputText:true,outputImages:false}];
test("explicit image prompt and ＋作图 keep the selected OpenRouter image model",()=>{
 for(const inputMode of ["image","prompt"]){
  const decision=selections({provider:"openrouter",model:"image-model",models:fixtures,inputMode,hf:"hf-other"});
  assert.equal(decision.selectedRouterImage,true);
  assert.equal(decision.hfRequested,false);
  assert.equal(decision.hfProvider,"");
 }
 assert.match(src,/const submittedMode=personalDrawTurn\|\|selectedRouterImage\|\|/);
 assert.match(src,/let requestProvider=retryContext\?\.payload\?\.provider\|\|S\.provider,requestModel=visionSwitch\?"deepseek-flash":retryContext\?\.payload\?\.model\|\|S\.model;/);
 assert.match(src,/outputImages:!videoTurn&&\(personalCloudImage\|\|personalHfImage\|\|requestProvider==="openrouter"&&S\.remoteModels\.some\(m=>m\.id===requestModel&&m\.outputImages\)\)/);
});
test("ordinary text, video, retry, explicit HF reply and text-only choices retain prior routing",()=>{
 const args={provider:"openrouter",model:"image-model",models:fixtures,hf:"hf-other"};
 assert.equal(selections({...args,inputMode:"text"}).hfRequested,false);
 assert.equal(selections({...args,inputMode:"text",explicitEdit:true}).selectedRouterImage,true);
 assert.equal(selections({...args,video:true}).hfProvider,"hf-other");
 assert.equal(selections({...args,model:"text-model"}).hfProvider,"hf-other");
 assert.equal(selections({...args,model:"pure-image-model"}).hfProvider,"hf-other");
 assert.equal(selections({...args,model:"text-model",hf:""}).hfProvider,"");
 assert.equal(selections({...args,personalReplyDraw:true}).hfProvider,"hf-other");
 assert.equal(selections({...args,provider:"custom-cf"}).hfProvider,"hf-other");
 assert.equal(selections({...args,retryContext:{payload:{provider:"original",hfReplyDraw:true}}}).hfProvider,"original");
});
test("new direct route honors personal authorization and explicit charge confirmation",()=>{
 const validate=vm.runInNewContext(`(({allowed=true,consent=true,verified=true,model="image-model",confirmed=true,opened,errors})=>{
  const selectedRouterImage=true,requestProvider="openrouter",requestModel=model;
  const S={allowPaid:allowed,savedProviders:{openrouter:{verified,consent}}},window={confirm:()=>confirmed};
  const openKeyPanel=p=>opened.push(p),flashError=e=>errors.push(e);
  ${cut(" if(selectedRouterImage){"," if(siteFreeTurn&&requestProvider")}
  return true;
 })`);
 const params={opened:[],errors:[]};
 assert.equal(validate({...params,confirmed:false}),undefined);
 assert.equal(validate({...params,allowed:false}),undefined);
 assert.equal(validate({...params,consent:false}),undefined);
 assert.equal(validate({...params,verified:false}),undefined);
 assert.equal(validate({...params,model:"provider/model:free"}),undefined);
 assert.equal(params.opened.length,3);assert.equal(params.errors.length,1);
 assert.equal(validate(params),true);
});

test("reference uses the same OpenRouter model only with advertised image input support",async()=>{
 const frontend=vm.runInNewContext(cut("function modelAcceptsNativeImage","function dedicatedFreeVisionTurn")+";modelAcceptsNativeImage");
 assert.equal(frontend("openrouter","image-model",fixtures[0]),true);
 assert.equal(frontend("openrouter","pure-image-model",fixtures[1]),false);
 const backend=vm.runInNewContext(cut("async function planNativeChatAttachments","// History keeps owner-private file references",worker)+";planNativeChatAttachments",{
  freeVisionTransportBytes:()=>{},listModels:async()=>({models:fixtures})
 });
 const input="data:image/png;base64,fixture";
 const plan=await backend({},"openrouter","image-model",[{type:"image/png",inline:input}]);
 assert.equal(plan.provider,"openrouter");assert.equal(plan.model,"image-model");
 assert.equal(plan.parts[0].type,"image_url");assert.equal(plan.parts[0].image_url.url,input);
 await assert.rejects(backend({},"openrouter","pure-image-model",[{type:"image/png",inline:input}]),{code:"ATTACHMENT_UNSUPPORTED"});
});
