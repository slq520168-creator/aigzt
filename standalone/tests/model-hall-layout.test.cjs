const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8");
const HTML=fs.readFileSync("standalone/index.html","utf8");
function load(){
 const make=(tag,cls,text)=>({tag,cls,textContent:text||"",children:[],setAttribute(k,v){this[k]=v},append(x){if(x.parentNode)x.parentNode.children=x.parentNode.children.filter(n=>n!==x);this.children.push(x);x.parentNode=this},after(x){const root=this.parentNode;if(x.parentNode)x.parentNode.children=x.parentNode.children.filter(n=>n!==x);root.children.splice(root.children.indexOf(this)+1,0,x);x.parentNode=root},querySelector(q){return this.children.find(x=>q.includes(x.source??"none"))}});
 const page=make("dialog"),toolbar=make("div"),chips=make("div"),search=make("input"),filter=make("select"),count=make("div"),select=make("select");
 page.dataset={};[search,filter,count].forEach(x=>toolbar.append(x));
 for(const source of ["all","favorites","recent","connected"]){const x=make("button");x.source=source;chips.append(x)}
 chips.append(select);
 const deps={modelListStatus:m=>({linked:m.provider==="deepseek",usedAt:m.id==="recent"?1:0}),modelsWithUsageHistory:scope=>scope==="personal"?[{provider:"deepseek",id:"recent"}]:[],node:make,KEY_SITES:{cerebras:{url:"https://cloud.cerebras.ai/platform"}},providerLabel:p=>p,$:id=>({modelDialog:page,modelSourceSelect:select,modelCount:count,sourceChips:chips,modelFilter:filter})[id],modelRoute:m=>m.availableWith==="openrouter-key"?"openrouter":m.provider,modelHistoryKey:(p,id)=>p+":"+id,modelFavoriteKey:m=>m.id,modelHealth:(p,id)=>({last:id==="recent"?123:0}),connected:p=>p==="deepseek"};
 const code=c.slice(c.indexOf("const MODEL_PROVIDER_DASHBOARDS="),c.indexOf("function renderModels(){"));
 return {page,toolbar,chips,count,select,filter,...new Function(...Object.keys(deps),code+";return {arrangeModelHall,modelProviderDashboard}")( ...Object.values(deps))};
}
test("personal and free reuse existing controls and keep mode-scoped filter counts",()=>{
 const x=load(),models=[{provider:"deepseek",id:"recent"},{provider:"deepseek",id:"recent"},{provider:"openrouter",id:"xxx"}],fav=new Map([["recent",0],["other-scope",1]]);
 assert.deepEqual(x.arrangeModelHall("personal",models,fav),{favorites:1});
 assert.equal(x.toolbar.children.at(-1),x.count);assert.equal(x.chips.children.at(-1),x.select);
 assert.equal(x.chips.querySelector("recent").textContent,"历史 1");assert.equal(x.chips.querySelector("connected").textContent,"已连接 1");
 x.arrangeModelHall("free",[],fav);assert.equal(x.toolbar.children.at(-1),x.count);assert.equal(x.chips.querySelector("recent").textContent,"历史 0");
 x.arrangeModelHall("auto",[],fav);assert.equal(x.toolbar.children[2],x.count);assert.equal(x.chips.children.at(-1),x.select);
 assert.equal(x.chips.querySelector("recent").textContent,"历史 0");
 for(const id of ["modelSearch","modelFilter","modelSourceSelect","sourceChips"])assert.equal(HTML.split('id="'+id+'"').length,2);
});
test("links use the known API route and never derive a billing URL from custom model text",()=>{
 const x=load(),out=x.modelProviderDashboard("openrouter").children;
 assert.deepEqual(out.map(a=>a.href),["https://openrouter.ai/","https://openrouter.ai/activity","https://openrouter.ai/settings/credits"]);
 assert.ok(out.every(a=>a.target==="_blank"&&a.rel==="noopener noreferrer"));
 assert.equal(x.modelProviderDashboard("cerebras").children.length,1);
 for(const p of ["https://example.invalid","constructor","__proto__","custom_fake"])assert.equal(x.modelProviderDashboard(p),null);
 const detail=c.slice(c.indexOf("function modelDetail("),c.indexOf("function customProviderId("));
 assert.ok(detail.includes("modelProviderDashboard(via)"));
 assert.ok(!c.slice(c.indexOf("function renderModels(){"),c.indexOf("const domesticCatalogRequested")).includes("modelProviderDashboard(via)"));
});
test("provider management reuses one fullscreen hall and opens below its toolbar",()=>{
 const hall=HTML.slice(HTML.indexOf('id="modelDialog"'),HTML.indexOf('id="voiceDialog"'));
 assert.match(hall,/id="modelScroll"[\s\S]+id="providerAuthorization"[\s\S]+id="providerDirectory"[\s\S]+id="keyForm"[\s\S]+id="modelList"/);
 assert.doesNotMatch(hall,/<dialog id="keyDialog"|id="modelHallTaskPlatforms"|id="providerPicker"/);
 assert.doesNotMatch(c,/show\("keyDialog"\)|hide\("keyDialog"\)/);
});
test("saved provider rows do not offer binding again or expose key input by default",()=>{
 const directory=c.slice(c.indexOf("function renderProviderDirectory(){"),c.indexOf("function connected("));
 assert.match(directory,/if\(!hasSaved\)\{const bind=button\("绑定"/);
 assert.match(directory,/\$\("keyAdvanced"\)\.hidden=existingManagement/);
 assert.match(directory,/\$\("providerReplaceKey"\)\.hidden=!existingManagement/);
 const editor=c.slice(c.indexOf("function openCustomModelEditor("),c.indexOf("const MODEL_PROVIDER_DASHBOARDS="));
 assert.match(editor,/if\(item&&inProviderPanel\)\{[\s\S]+key\.parentElement\.hidden=true/);
});

test("only personal mode shows the management controls without reserving an empty column",()=>{
 const start=c.indexOf("function syncModelHallView(){"), end=c.indexOf("\nfunction renderHallProviders(",start);
 const elements=new Map();
 const get=id=>{if(!elements.has(id))elements.set(id,{hidden:true,dataset:{},setAttribute(){},getAttribute(){}});return elements.get(id)};
 const run=new Function("$","composerCatalogMode","selectedChatMode","providerAuthorizationOpen",c.slice(start,end)+";syncModelHallView();");
 for(const mode of ["auto","free","personal"]){
  run(get,null,mode,()=>false);
  assert.equal(get("modelHallActions").hidden,mode!=="personal");
  assert.equal(get("modelHallSelects").hidden,false);
 }
 assert.match(HTML,/id="modelHallActions" hidden/);
 const css=fs.readFileSync("standalone/style.css","utf8");
 const hall=HTML.slice(HTML.indexOf('id="modelDialog"'),HTML.indexOf('id="modelScroll"'));
 assert.match(hall,/class="page-heading"[\s\S]+id="chatModeMenu"[\s\S]+id="modelHallActions"[\s\S]+id="modelSearchToggle"/);
 assert.match(hall,/class="model-hall-filter-row"[\s\S]+id="sourceChips"[\s\S]+id="modelHallSelects"[\s\S]+id="modelSearchPanel"/);
 assert.doesNotMatch(hall,/id="modelCount"|总数/);
 assert.match(css,/#modelDialog \.model-hall-filter-row\{[^}]*grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
 assert.match(css,/#modelDialog \.source-chips\{display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 assert.match(css,/#modelDialog \.model-catalog-head>\.hall-icon-action\{[^}]*border:0;[^}]*background:transparent/);
 assert.match(hall,/id="addModelTop" class="hall-icon-action"[^>]*><span[^>]*data-icon="plus"/);
 assert.match(hall,/id="bindProviderQuick" class="hall-icon-action"[^>]*><span[^>]*data-icon="settings"/);
});
