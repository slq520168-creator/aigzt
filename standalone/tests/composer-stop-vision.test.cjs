const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const c=require("node:fs").readFileSync("standalone/client.js","utf8");
const block=(a,b)=>{const start=c.indexOf(a),end=c.indexOf(b,start+1);assert.ok(start>=0&&end>start);return c.slice(start,end)};
function transport(fetch){
 const icon={dataset:{}},btn={dataset:{},disabled:true,setAttribute(k,v){this[k]=v},querySelector:()=>icon};
 const S={user:{id:"owner"},busy:false};
 const code=block("function relayRequestStop(","async function api(")+block("let activeComposerRun=","/* Recover the original paid request")+block("async function apiChatStream(","// Reveal the activity");
 const global={S,fetch,AbortController,TextDecoder,TextEncoder,setTimeout,clearTimeout,renderIcons(){},$:()=>btn,explicitCodeDeliverable:()=>false,recoverChatReceipt:()=>{throw Error("must not recover a user-stopped stream")},invalidateUsageOverview(){},chatResponseError:(d,m)=>Error(d?.error||m)};
 return {...vm.runInNewContext(code+";({beginComposerRun,stopComposerRun,finishComposerRun,apiChatStream,stopAwareDelay,waitForComposer})",global),S,btn,icon};
}
test("the original send button becomes Stop and aborts a stalled request before first token",async()=>{
 let pendingSignal,requests=0;
 const t=transport((_,o)=>{requests++;pendingSignal=o.signal;return new Promise((resolve,reject)=>o.signal.addEventListener("abort",()=>reject(o.signal.reason),{once:true}))});
 const run=t.beginComposerRun("owner");
 const pending=t.apiChatStream({deepWork:{consent:true},chatMode:"personal"},()=>{},null,run.controller.signal);
 assert.equal(t.btn.disabled,false);assert.equal(t.btn.dataset.action,"stop");assert.equal(t.icon.dataset.icon,"stop-output");
 assert.equal(t.stopComposerRun(),true);assert.equal(pendingSignal.aborted,true);
 await assert.rejects(pending,{code:"USER_STOPPED"});
 t.finishComposerRun(run);assert.equal(t.S.busy,false);assert.equal(t.btn.disabled,false);assert.equal(t.icon.dataset.icon,"arrow-up");assert.equal(requests,1);
});
test("stop while streaming preserves received tokens and never opens receipt recovery",async()=>{
 const tokens=[];let chunk,stop;const first=new Promise(r=>stop=r);
 const t=transport((_,o)=>Promise.resolve(new Response(new ReadableStream({start(controller){chunk=controller;o.signal.addEventListener("abort",()=>controller.error(o.signal.reason),{once:true});}}))));
 const run=t.beginComposerRun("owner"),p=t.apiChatStream({chatMode:"personal",chatId:"a"},s=>{tokens.push(s);stop()},null,run.controller.signal);
 await new Promise(r=>setImmediate(r));
 chunk.enqueue(new TextEncoder().encode('data: {"type":"delta","text":"已收到"}\n\n'));
 await first;t.stopComposerRun();await assert.rejects(p,{code:"USER_STOPPED"});t.finishComposerRun(run);
 assert.deepEqual(tokens,["已收到"]);assert.equal(t.btn["aria-label"],"发送消息");
});
test("a receipt wait can be interrupted and a foreign run cannot reset a newer button",async()=>{
 const t=transport(()=>{throw Error("unexpected request")}),old=t.beginComposerRun("owner");
 const p=t.stopAwareDelay(20000,old.controller.signal);
 t.stopComposerRun();await assert.rejects(p,{code:"USER_STOPPED"});
 const newer=t.beginComposerRun("owner");t.finishComposerRun(old);assert.equal(t.btn.dataset.action,"stop");t.finishComposerRun(newer);
});
test("quick-switch marks only currently supported image-input models and preserves selection",()=>{
 function elem(){return {hidden:false,children:[],dataset:{},classList:{toggle(){},add(){}},setAttribute(k,v){this[k]=v},append(...items){this.children.push(...items)},replaceChildren(){this.children=[]},addEventListener(){}}}
 const menu=elem();
 const S={provider:"openrouter",model:"has-image",modelTitle:"Image"};
 const rows=[{id:"text-only",provider:"openrouter",type:"text",inputImages:false},{id:"has-image",provider:"openrouter",type:"text",inputImages:true},{id:"openrouter/free",provider:"openrouter",type:"text",inputImages:true},{id:"image-output-only",provider:"openrouter",type:"text",outputImages:true},{id:"also-vision",provider:"openrouter",type:"text",inputImages:true},{id:"model-pro",provider:"openrouter",type:"text"}];
 const global={S,$:()=>menu,selectedChatMode:"free",allModels:()=>rows,modelCatalogScope:()=>"free",modeModelAllowed:()=>true,modelRoute:m=>m.provider,modelHealth:()=>({last:0}),modelIsSelected:m=>m.id===S.model,positionQuickModels(){},node(_tag,_cls,value){return {...elem(),value}},modelLogo:()=>elem(),iconSlot:()=>elem(),renderIcons(){}};
 vm.runInNewContext(block("function modelCapability(","function modelSortGroup(")+block("function modelAcceptsNativeImage(","function updateComposerModel(")+";renderQuickModels()",global);
 assert.deepEqual(menu.children.map(b=>b.children[1].value),["has-image","also-vision","model-pro","text-only","openrouter/free","image-output-only"]);
 const byName=id=>menu.children.find(b=>b.children[1].value===id);
 assert.equal(byName("has-image").children.at(-1)["aria-label"],"支持识图");
 assert.equal(byName("has-image").children.at(-2).value,"✓");
 for(const id of ["text-only","openrouter/free","image-output-only"])assert.equal(byName(id).children.at(-1).hidden,true);
});

test("stopping during authorization lookup releases the composer without waiting or sending a chat",async()=>{
 const t=transport(()=>{throw Error("unexpected model request")}),run=t.beginComposerRun("owner");
 let finishLookup;const lookup=new Promise(resolve=>finishLookup=resolve);
 const result=t.waitForComposer(lookup,run.controller.signal);t.stopComposerRun();
 await assert.rejects(result,{code:"USER_STOPPED"});
 t.finishComposerRun(run);finishLookup(true);assert.equal(t.S.busy,false);
});
