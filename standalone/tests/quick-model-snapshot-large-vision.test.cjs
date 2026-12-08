const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const client=fs.readFileSync("standalone/client.js","utf8"),worker=fs.readFileSync("standalone/worker.js","utf8");
const block=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
test("the same open menu keeps its current rows and scrollbar when catalog/history signals arrive",()=>{
 function element(){return {hidden:false,children:[],dataset:{},classList:{add(){},toggle(){}},setAttribute(){},append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items;this.writes=(this.writes||0)+1},addEventListener(){}}}
 const menu=element(),rows=[{type:"text",provider:"openrouter",id:"one",inputImages:true}],context={S:{user:{id:"test"},provider:"openrouter",model:"one",savedProviders:{openrouter:{verified:true}}},ensureModelHistory(){},modelHistoryRecords:{},connected:()=>true,unavailableChatModel:()=>null,providerLabel:p=>p,$:()=>menu,selectedChatMode:"personal",allModels:()=>rows,modelCatalogScope:()=>"personal",modeModelAllowed:()=>true,modelRoute:m=>m.provider,modelHealth:()=>({last:0}),readFavorites:()=>[],modelFavoriteKey:m=>m.id,modelIsSelected:m=>m.id==="one",positionQuickModels(){},node:()=>element(),modelCapability:()=>({score:0}),modelLogo:element,iconSlot:element,renderIcons(){},document:{createDocumentFragment:element}};
 const render=vm.runInNewContext(block(client,"function modelAcceptsNativeImage(","function updateComposerModel(")+";renderQuickModels",context);
 render();const first=menu.children[0],writes=menu.writes;menu.scrollTop=300;rows.push({type:"text",provider:"openrouter",id:"two",inputImages:true});render();
 assert.equal(menu.children[0],first);assert.equal(menu.writes,writes);assert.equal(menu.scrollTop,300);
});
test("original images above eight MB survive the existing native vision transport for a single image and a multi-image turn",async()=>{
 const src=block(worker,"function deepVisionModel(","const visionRoutePerformance=");
 const plan=new Function("toB64",src+";return planNativeChatAttachments")(x=>Buffer.from(x).toString("base64"));
 const bytes=Array.from([9_000_001,2_000_000],(n,i)=>{const b=new Uint8Array(n).fill(71+i);b.set([137,80,78,71,13,10,26,10]);return b});
 const files=bytes.map((b,i)=>({key:String(i),type:"image/png",size:b.length}));
 const env={MEDIA:{get:async id=>({size:bytes[id].length,arrayBuffer:async()=>bytes[id].buffer})}};
 for(const count of [1,2]){
  const result=await plan(env,"openai","gpt-4.1-mini",files.slice(0,count));
  assert.equal(result.parts.length,count);
  result.parts.forEach((p,i)=>assert.deepEqual(Buffer.from(p.image_url.url.split(",")[1],"base64"),Buffer.from(bytes[i])));
 }
 await assert.rejects(plan(env,"groq","qwen/qwen3.8-27b",files),{status:413});
 await assert.rejects(plan({...env,MEDIA:{get:async()=>{throw Error("must not read above budget")}}},"openai","gpt-4.1-mini",[{...files[0],size:12_000_001}]),{status:413});
});
