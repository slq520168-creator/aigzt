const assert=require("node:assert/strict"), test=require("node:test"), vm=require("node:vm");
const src=require("node:fs").readFileSync(require("node:path").join(__dirname,"../client.js"),"utf8");
const picker=src.slice(src.indexOf("const QUICK_MODEL_FAMILIES="),src.indexOf("const personalDrawSettingFields="));
function fixture(scope, models){
 const mk=(tag,cls="",textContent="")=>({tag,cls,textContent,dataset:{},children:[],attrs:{},handlers:{},classList:{toggle(){}},append(...c){this.children.push(...c)},replaceChildren(...c){this.children=c},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,v){this.handlers[k]=v}});
 const menu=mk("div");
 const available=new Set(models.filter(m=>m.connected).map(m=>m.provider));
 const S={savedProviders:{},connected:{},connectionsLoaded:true};
 const ctx={S,selectedChatMode:scope,$:()=>menu,ensureModelHistory(){},allModels:()=>models,dedicatedFreeAvailableModels:()=>models.filter(m=>m.connected&&!m.blocked),modelCatalogScope:()=>scope,modelRoute:m=>m.provider,modelsWithUsageHistory:(_,c)=>c,readFavorites:()=>[],modelFavoriteKey:m=>m.id,
  unavailableChatModel:(_,id)=>models.find(m=>m.id===id)?.blocked?{code:"GEMINI_BILLING_BLOCK"}:null,modelListStatus:m=>({linked:!!m.connected,usedAt:m.used||0}),
  connected:p=>available.has(p),quickModelRouteSelectable:()=>true,modelAcceptsNativeImage:()=>false,modelHealth:()=>({}),quickModelRank:()=>0,modelCapability:()=>({score:0}),modelIsSelected:()=>false,
  node:mk,iconSlot:()=>mk("icon"),renderIcons(){},positionQuickModels(){},modelStatusMatches:(status,key)=>key==="connected"?status.linked:key==="recent"?status.usedAt>0:true,modelLogo:()=>mk("logo"),providerLabel:p=>p,quickModelBadge:()=>mk("badge")};
 vm.runInNewContext(picker+";renderQuickModels()",ctx);
 const [header,list]=menu.children,[filters,categories]=header.children;
 return {tabs:()=>categories.children.map(x=>x.textContent),filters,categories,rows:()=>list.children.map(x=>x.children[0]?.children[1].children[0].textContent).filter(Boolean)};
}
for(const scope of ["auto","free"]) test(scope+" shows only connected and selectable model families and providers",()=>{
 const f=fixture(scope,[
  {type:"text",provider:"site-zai",id:"glm-valid",used:1,connected:true},
  {type:"text",provider:"site-gemini",id:"gemini-invalid",used:2,connected:true,blocked:true},
  {type:"text",provider:"openai",id:"gpt-retired",used:5,unlisted:true},
  {type:"text",provider:"anthropic",id:"claude-unconnected",used:7},
 ]);
 assert.deepEqual(f.tabs(),["GLM","site-zai"]);
 assert.deepEqual(f.rows(),["glm-valid"]);
 f.categories.children[0].handlers.click();
 assert.deepEqual(f.rows(),["glm-valid"]);
 f.filters.children.find(x=>x.textContent==="使用历史").handlers.click();
 assert.deepEqual(f.rows(),["glm-valid"]);
});
test("empty picker does not show empty brand categories",()=>{
 const f=fixture("auto",[]);
 assert.deepEqual(f.tabs(),[]);assert.equal(f.categories.hidden,true);
});
test("Hugging Face media key link uses only the official page and follows the selected protocol",()=>{
 assert.match(src,/HUGGING_FACE_TOKEN_URL="https:\/\/huggingface\.co\/settings\/tokens"/);
 assert.match(src,/const tokenLink=taskPlatformLink\(HUGGING_FACE_TOKEN_URL,"获取密钥"\)/);
 assert.match(src,/tokenLink\.hidden=!isMediaBinding\(\)/);
 assert.match(src,/protocol\.addEventListener\("change",show\);show\(\)/);
 assert.match(src,/a\.target="_blank";a\.rel="noopener noreferrer"/);
});
