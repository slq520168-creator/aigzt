const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const c=require("node:fs").readFileSync("standalone/client.js","utf8");
const block=(a,b)=>{const start=c.indexOf(a),end=c.indexOf(b,start+1);assert.ok(start>=0&&end>start);return c.slice(start,end)};
function transport(fetch,recoverChatReceipt=()=>{throw Error("unexpected receipt recovery")}){
 const icon={dataset:{}},btn={dataset:{},disabled:true,setAttribute(k,v){this[k]=v},querySelector:()=>icon};
 const S={user:{id:"owner"},busy:false};
 const code=block("function relayRequestStop(","async function api(")+block("let activeComposerRun=","async function recoverChatReceipt(")+block("async function apiChatStream(","// Reveal the activity");
 const global={S,fetch,AbortController,TextDecoder,TextEncoder,setTimeout,clearTimeout,renderIcons(){},$:()=>btn,explicitCodeDeliverable:()=>false,recoverChatReceipt,invalidateUsageOverview(){},chatResponseError:(d,m)=>Object.assign(Error(d?.error||m),{code:d?.code})};
 return {...vm.runInNewContext(code+";({beginComposerRun,stopComposerRun,finishComposerRun,apiChatStream,stopAwareDelay,waitForComposer})",global),S,btn,icon};
}
test("automatic attachment stream reconnects through the original receipt after disconnect without another POST",async()=>{
 const original={requestId:"original-request",provider:"free",chatMode:"auto",attachments:["original-image"],message:"分析原图"};
 const receipt={chatId:"original-chat",reply:"备用识图线路的完整回复"};
 const stages=[];
 let sends=0,lookups=0;
 const t=transport(async(url,options)=>{
  sends++;assert.equal(url,"/api/chat/stream");assert.deepEqual(JSON.parse(options.body),original);
  return new Response('data: {"type":"activity","stage":"context"}\n\n');
 },async(payload,owner)=>{
  lookups++;assert.equal(owner,"owner");assert.equal(payload,original);return receipt;
 });
 assert.equal(await t.apiChatStream(original,()=>assert.fail("no tentative output"),e=>stages.push(e.stage)),receipt);
 assert.deepEqual(stages,["context","recover"]);assert.equal(sends,1);assert.equal(lookups,1);
});
test("terminal automatic vision failure does not submit the original image again",async()=>{
 const t=transport(async()=>new Response('data: {"type":"error","code":"SAVED_RETRYABLE"}\n\n'));
 await assert.rejects(t.apiChatStream({requestId:"original-request",provider:"free",chatMode:"auto",attachments:["original-image"]},()=>{}),{code:"SAVED_RETRYABLE"});
});
test("automatic text and independent free chat recover their own receipt after a transport drop",async()=>{
 for(const [chatMode,provider] of [["auto","free"],["free","site-gemini"]]){
  const payload={chatMode,provider,requestId:"saved-request",message:"original"};
  let posts=0,reads=0;
  const t=transport(async()=>{posts++;return new Response("")},async request=>{assert.strictEqual(request,payload);reads++;return {chatId:"chat",reply:"saved reply"}});
  assert.equal((await t.apiChatStream(payload,()=>{})).reply,"saved reply");
  assert.deepEqual([posts,reads],[1,1]);
 }
});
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
test("quick-switch distinguishes favorites, successful use and vision with favorite vision first, stronger models first within each group, and the existing selection",()=>{
 function elem(){return {hidden:false,children:[],dataset:{},classList:{toggle(){},add(){}},setAttribute(k,v){this[k]=v},append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items},addEventListener(){}}}
 const menu=elem();
 const S={provider:"openrouter",model:"has-image",modelTitle:"Image"};
 const rows=[{id:"text-only",provider:"openrouter",type:"text",inputImages:false},{id:"has-image",provider:"openrouter",type:"text",inputImages:true},{id:"favorite-pro",provider:"openrouter",type:"text",inputImages:true},{id:"openrouter/free",provider:"openrouter",type:"text",inputImages:true},{id:"image-output-only",provider:"openrouter",type:"text",outputImages:true},{id:"also-vision",provider:"openrouter",type:"text",inputImages:true},{id:"vision-pro",provider:"openrouter",type:"text",inputImages:true},{id:"model-pro",provider:"openrouter",type:"text"}];
 const global={S,$:()=>menu,selectedChatMode:"free",allModels:()=>rows,modelCatalogScope:()=>"free",modeModelAllowed:()=>true,modelRoute:m=>m.provider,modelHealth:(_provider,id)=>({last:id==="model-pro"||id==="has-image"?123:0}),readFavorites:()=>[{key:"openrouter\0has-image"},{key:"openrouter\0favorite-pro"},{key:"openrouter\0text-only"},{key:"groq\0image-output-only"}],modelFavoriteKey:m=>m.provider+"\0"+m.id,modelIsSelected:m=>m.id===S.model,positionQuickModels(){},node(_tag,_cls,value){return {...elem(),value}},modelLogo:()=>elem(),iconSlot:()=>elem(),renderIcons(){}};
 vm.runInNewContext(block("function modelCapability(","function modelSortGroup(")+block("function modelAcceptsNativeImage(","function updateComposerModel(")+";renderQuickModels()",global);
 assert.deepEqual(menu.children.map(b=>b.children[1].value),["favorite-pro","has-image","vision-pro","also-vision","model-pro","image-output-only","openrouter/free","text-only"]);
 const byName=id=>menu.children.find(b=>b.children[1].value===id);
 const labels=id=>byName(id).children[3]?.children.map(b=>b["aria-label"])||[];
 assert.deepEqual(labels("has-image"),["已收藏","已成功使用","支持识图"]);
 assert.deepEqual(labels("also-vision"),["支持识图"]);
 assert.deepEqual(labels("model-pro"),["已成功使用"]);
 assert.deepEqual(labels("text-only"),["已收藏"]);
 assert.equal(byName("has-image").children[2].value,"✓");
 for(const id of ["openrouter/free","image-output-only"])assert.deepEqual(labels(id),[]);
});

test("stopping during authorization lookup releases the composer without waiting or sending a chat",async()=>{
 const t=transport(()=>{throw Error("unexpected model request")}),run=t.beginComposerRun("owner");
 let finishLookup;const lookup=new Promise(resolve=>finishLookup=resolve);
 const result=t.waitForComposer(lookup,run.controller.signal);t.stopComposerRun();
 await assert.rejects(result,{code:"USER_STOPPED"});
 t.finishComposerRun(run);finishLookup(true);assert.equal(t.S.busy,false);
});
