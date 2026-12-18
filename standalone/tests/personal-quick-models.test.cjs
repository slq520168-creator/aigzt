const {readFileSync}=require("node:fs"),{join}=require("node:path"),vm=require("node:vm"),test=require("node:test"),assert=require("node:assert/strict");
const source=readFileSync(join(__dirname,"../client.js"),"utf8");
const f=vm.runInNewContext("("+source.slice(source.indexOf("function personalQuickModelEligible("),source.indexOf("function quickModelBadge(")).trim()+")");
const row={m:{id:"test",type:"text"},route:"provider",saved:{verified:true},status:{linked:true,usedAt:1},health:{}};
for(const [name,patch,result] of [
 ["successful bound model",{},true],
 ["unbound historical model",{saved:undefined},false],
 ["unverified key",{saved:{verified:false}},false],
 ["retired model",{blocked:{code:"MODEL_RETIRED"}},false],
 ["recent failure",{health:{recentFailure:true}},false],
 ["public site route",{m:{...row.m,siteProvided:true}},false],
 ["inferred catalog row",{status:{linked:true,usedAt:0}},false],
 ["exact authenticated catalog match",{status:{linked:true,usedAt:0},boundModels:[{id:"test"}]},true],
 ["verified custom model",{saved:{verified:true,custom:true,model:"test"},status:{linked:true,usedAt:0}},true],
 ["verified NovAI free model",{m:{...row.m,id:"glm-4.6v-flash"},route:"novai_pro",status:{linked:true,usedAt:0}},true]
])test(name,()=>assert.equal(f({...row,...patch}),result));
test("personal picker restores categories, filters unusable rows and selects without a model call",()=>{
 const mk=(tag,kind="",label="")=>({tag,kind,label,dataset:{},children:[],attrs:{},handlers:{},classList:{toggle(){}},get lastElementChild(){return this.children.at(-1)},focus(){},append(...kids){this.children.push(...kids)},querySelectorAll(){return this.children},replaceChildren(...kids){this.children=kids},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this.handlers[k]=f}});
 const storage=new Map(),menu=mk("div"),models=[
  {id:"gpt-good",type:"text",provider:"openai",used:4},
  {id:"glm-good",type:"text",provider:"zhipu",used:1},
  {id:"glm-failed",type:"text",provider:"zhipu",used:3,failed:true},
  {id:"claude-unbound",type:"text",provider:"claude",used:4},
 ];
 const S={provider:"openai",model:"gpt-good",user:{id:"test"},connectionsLoaded:true,savedProviders:{openai:{verified:true},zhipu:{verified:true}},connected:{}};
 let selected=null,closed=false,refreshes=0;
 const ctx={S,composerCatalogMode:"personal",modelRoute:m=>m.provider,renderModels(){},selectedChatMode:"personal",$:()=>menu,ensureModelHistory(){},allModels:()=>models,modelCatalogScope:()=>"personal",modelRoute:m=>m.provider,
  modelsWithUsageHistory:(_,rows)=>rows,readFavorites:()=>[{key:"glm-good"}],modelFavoriteKey:m=>m.id,
  unavailableChatModel:(route,id)=>id==="glm-failed"?{code:"MODEL_RETIRED"}:null,modelListStatus:m=>({linked:true,usedAt:m.used}),
  quickModelRouteSelectable:()=>true,connected:p=>!!S.savedProviders[p],modelHealth:()=>({}),modeModelAllowed:()=>true,modelAcceptsNativeImage:()=>false,
  quickProviderCategory:m=>({key:m.provider,label:m.provider}),quickModelRank:()=>0,modelCapability:()=>({score:0}),modelIsSelected:m=>m.id===S.model,
  positionQuickModels(){},node:mk,QUICK_MODEL_FAMILIES:[["gpt","GPT"],["glm","GLM"],["claude","Claude"]],
  quickModelFamily:(m,id)=>m.id.startsWith(id),currentQuickModelGroup:(a,b)=>a.provider===b.provider,modelStatusMatches:()=>true,
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},iconSlot:()=>mk("icon"),renderIcons(){},
  providerLabel:p=>p,modelLogo:()=>mk("logo"),quickModelBadge:()=>mk("badge"),personalQuickModelEligible:f,
  closeQuickModels(){closed=true},setModel(m){selected=m.id},refreshConnectedModelCatalog(){refreshes++}};
 const {render,pin}=vm.runInNewContext(source.slice(source.indexOf("function quickModelPinsKey("),source.indexOf("const personalDrawSettingFields="))+";({render:renderQuickModels,pin:showHallModelPin})",ctx);
 render();
 const [header,list]=menu.children, [filters,categories]=header.children;
 const labels=()=>list.children.map(row=>row.children[1]?.children[0].label);
 assert.deepEqual(filters.children.map(b=>b.label),["置顶","当前模型","收藏模型","使用历史","已连接模型","全部模型"]);
 assert.deepEqual(labels(),["gpt-good","glm-good"]);
 assert.ok(categories.children.some(b=>b.label==="GLM"));
 assert.ok(!categories.children.some(b=>b.label==="Claude"||b.label==="claude"));
 categories.children.find(b=>b.label==="GLM").handlers.click();
 assert.deepEqual(labels(),["glm-good"]);
 filters.children.find(b=>b.label==="收藏模型").handlers.click();
 assert.deepEqual(labels(),["glm-good"]);
 const hallPin=()=>pin(models[1],"personal","test",new Set(JSON.parse([...storage.values()][0]||"[]")));
 assert.equal(hallPin().attrs["aria-pressed"],"false");
 hallPin().handlers.click();
 assert.equal(selected,null);assert.equal(closed,false);
 assert.equal(hallPin().attrs["aria-pressed"],"true");
 const reopen=()=>{delete menu.dataset.quickScope;render();return menu.children[1]};
 let next=reopen();assert.equal(next.children[0].children[1].children[0].label,"glm-good");
 assert.equal(menu.children[0].children[0].children[0].attrs["aria-pressed"],"true");
 assert.equal(next.children[0].kind,"quick-model-option");
 menu.children[0].children[0].children.find(b=>b.label==="全部模型").handlers.click();
 assert.deepEqual(next.children.map(row=>row.children[1].children[0].label),["glm-good","gpt-good"]);
 S.user.id="another";next=reopen();assert.equal(menu.children[0].children[0].children[0].attrs["aria-pressed"],"false");
 S.user.id="test";models[1].failed=true;ctx.unavailableChatModel=(route,id)=>models.find(m=>m.id===id)?.failed;
 next=reopen();assert.equal(menu.children[0].children[0].children[0].attrs["aria-pressed"],"false");
 models[1].failed=false;hallPin().handlers.click();assert.equal(selected,null);
 next=reopen();assert.equal(menu.children[0].children[0].children[0].attrs["aria-pressed"],"false");
 next.children[1].handlers.click();
 assert.equal(selected,"glm-good");assert.equal(closed,true);assert.equal(refreshes,0);
});
