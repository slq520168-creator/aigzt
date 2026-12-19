const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const worker=fs.readFileSync(require.resolve("../worker.js"),"utf8"),client=fs.readFileSync(require.resolve("../client.js"),"utf8");
const cut=(src,first,last)=>{
 const begin=src.indexOf(first),end=src.indexOf(last,begin+first.length);
 assert.ok(begin>=0&&end>begin);
 return src.slice(begin,end);
};
const guard=vm.runInNewContext(`(async({kind,mode="personal",extra={},plan="free",shared=false})=>{
 const customCloudImage=kind==="cf",customHfImage=kind==="hf",resourceMode=mode,customRoute=true,personalMedia="";
 const cloud={cloudReplyDraw:true,cloudImageFreeOnly:true};
 const body={outputImages:true,imageOnly:true,...(customCloudImage?cloud:{hfReplyDraw:true}),...extra};
 const typed="one blue circle",attachments=[],model="fixture";
 const env={},user={id:"fixture-user"},provider="fixture-draw",customConnection={iv:"fixture",ciphertext:"fixture"};
 const HF_PERSONAL_RATIOS=new Set(["3:4"]),CF_PERSONAL_FLUX="fixture";
 const customModelError=(message,status,code)=>Object.assign(Error(message),{status,code});
 const revealKey=async()=> "fixture-key";
 const requireIndependentModelKey=(_,key)=>{if(shared)throw customModelError("shared",403,"MODEL_RESOURCE_ISOLATION");return key};
 const cloudflareImagePlan=async()=>plan;
 ${cut(worker," const cloudReplyDraw=body.cloudReplyDraw===true;", " const personalCustomVision=")}
 return true;
})`);
const clientGuard=vm.runInNewContext(`(({reply=false,chatId=null,attachments=[]})=>{
 const S={chatId,attachments,composerMode:"image"},retryContext=null;
 const personalDrawTurn=true,personalMedia="",continueFrom=null,voiceTurn=null,personalReplyDraw=reply,personalMediaIntent=true,input="one blue circle";
 const isDirectVideoRequest=()=>false,flashError=()=>{},$=()=>({value:input});
 ${cut(client,' const prompt=$("prompt").value.trim();if(!prompt&&S.attachments.length===0)return;', ' const approvalCommand=')}
 return true;
})`);
test("new personal conversation can submit a direct draw on already-bound HF and Cloudflare",async()=>{
 assert.equal(clientGuard({}),true);
 for(const kind of ["hf","cf"])assert.equal(await guard({kind}),true);
 assert.match(worker,/else\{\s*markMutation\(\);chatId=crypto\.randomUUID\(\);\s*await dbRun\(env\.DB,"INSERT INTO chats\(id,user_id/);
});
test("reply-only client entry still needs its chat and no first-turn provider can borrow another mode",async()=>{
 assert.equal(clientGuard({reply:true}),undefined);
 assert.equal(clientGuard({reply:true,chatId:"owned-chat"}),true);
 assert.equal(clientGuard({attachments:[{type:"image/png"}]}),undefined);
 for(const kind of ["hf","cf"]){
  await assert.rejects(guard({kind,mode:"free"}));
  await assert.rejects(guard({kind,extra:{freeFallback:true}}));
  await assert.rejects(guard({kind,extra:{allowPaid:true}}));
 }
 await assert.rejects(guard({kind:"cf",plan:"unknown"}),{code:"CLOUDFLARE_PLAN_UNVERIFIED"});
 await assert.rejects(guard({kind:"cf",shared:true}),{code:"MODEL_RESOURCE_ISOLATION"});
});
