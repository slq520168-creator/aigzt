const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require("node:path").join(__dirname,"../client.js"),"utf8");
const block=(a,b)=>{const i=src.indexOf(a);assert.ok(i>=0,a);return src.slice(i,src.indexOf(b,i+a.length))};
test("verified binding, saved but unverified, public, and successful usage are independent",()=>{
 const S={savedProviders:{groq:{verified:true},openrouter:{verified:false}}};
 const read=new Function("S","modelHealth","modelRoute",block("function modelListStatus","function modelStatusMatches")+";return modelListStatus")(S,(p,m)=>({last:m==="old"?123:0}),m=>m.availableWith==="openrouter-key"?"openrouter":m.provider);
 assert.deepEqual(read({provider:"groq",id:"new"}),{linked:true,usedAt:0,label:"已连接"});
 assert.deepEqual(read({provider:"openrouter",id:"old"}),{linked:false,usedAt:123,label:"待验证"});
 assert.deepEqual(read({provider:"gemini",id:"old"}),{linked:false,usedAt:123,label:"未连接"});
 assert.deepEqual(read({provider:"site-gemini",id:"old"}),{linked:false,usedAt:123,label:"站点线路"});
 assert.equal(read({provider:"free",availableWith:"openrouter-key",id:"old"}).label,"待验证");
});
test("history retains previously successful models absent from the current directory without crossing mode boundaries",()=>{
 const make=new Function("modelCatalogScope","modelRoute","modelHistoryRecords","retiredVideoModel",block("function modelsWithUsageHistory","function quickModelRouteSelectable")+";return modelsWithUsageHistory")(m=>m.provider==="free"?"auto":m.provider==="groq"?"free":"personal",m=>m.provider,{"groq\0gone":{success:1},"groq\0bad":{failure:2},"openai\0private":{success:1},"groq\0known":{success:1}},()=>false);
 const known={provider:"groq",id:"known",name:"Original"};
 const models=make("free",[known]);assert.equal(models[0],known);assert.deepEqual(models.slice(1).map(x=>[x.id,x.unlisted]),[["gone",true]]);
});
test("the hall and quick chooser use the same filter semantics",()=>{
 assert.match(block("function modelMatches","function modelIsSelected"),/modelStatusMatches\(/);
 assert.match(block("function renderQuickModels","function updateComposerModel"),/modelStatusMatches\(/);
 assert.match(block("function renderQuickModels","function updateComposerModel"),/modelsWithUsageHistory\(/);
 assert.match(block("function renderModels","async function loadConnectedDomesticCatalogs"),/modelsWithUsageHistory\(/);
});
test("quick chooser exposes connected and usage history separately on the current mode snapshot",()=>{
 function el(tag,cls,value){return {tag,cls,value,children:[],dataset:{},attrs:{},classList:{add(){},toggle(){}},setAttribute(k,v){this.attrs[k]=v},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},addEventListener(k,v){this[k]=v}}}
 const menu=el("div"),S={user:{id:"u"},provider:"groq",model:"known",savedProviders:{groq:{verified:true},openrouter:{verified:false}}};
 const deps={S,$:()=>menu,selectedChatMode:"personal",ensureModelHistory(){},allModels:()=>[{type:"text",provider:"groq",id:"known"},{type:"text",provider:"openrouter",id:"pending"}],modelCatalogScope:()=>"personal",modeModelAllowed:()=>true,modelRoute:m=>m.provider,modelHealth:(p,m)=>({last:m==="old"?4:0}),modelHistoryRecords:{"cohere\0old":{success:4}},retiredVideoModel:()=>false,connected:p=>Boolean(S.savedProviders[p]),unavailableChatModel:()=>null,readFavorites:()=>[],modelFavoriteKey:m=>m.id,modelIsSelected:m=>m.id==="known",positionQuickModels(){},node:el,modelCapability:()=>({score:0}),modelLogo:()=>el("img"),iconSlot:()=>el("span"),renderIcons(){},providerLabel:p=>p};
 const render=new Function(...Object.keys(deps),block("function modelAcceptsNativeImage","function updateComposerModel")+";return renderQuickModels")(...Object.values(deps));
 render();const [header,list]=menu.children,controls=header.children[0];
 assert.deepEqual(controls.children.map(t=>t.value),["当前模型","收藏模型","使用历史","已连接模型","全部模型"]);
 assert.equal(list.children.length,1);assert.equal(header.children[1].hidden,true);
 controls.children[4].click();assert.equal(list.children.length,3);
 controls.children[3].click();assert.equal(list.children.length,1);
 assert.equal(list.children[0].children[1].children[1].value,"groq · 已连接");
 controls.children[2].click();assert.equal(list.children.length,1);
 assert.equal(list.children[0].children[1].children[1].value,"cohere · 未连接 · 已用过");
 assert.equal(list.children[0].disabled,true);
});
test("official model icon files are embedded assets shared by the two pickers and active input model",()=>{
 const marks=new Function(block("const OFFICIAL_MODEL_MARKS","function providerLogo")+";return OFFICIAL_MODEL_MARKS")();
 for(const key of ["nvidia","cohere","perplexity","sambanova","gemma","yi","opengvlab"]){
  assert.deepEqual([...Buffer.from(marks[key].split(",")[1],"base64").subarray(0,8)],[137,80,78,71,13,10,26,10]);
 }
 assert.match(src,/button\.append\(modelLogo\(m\),label/);assert.match(src,/title\.replaceChildren\(modelLogo\(item\)/);assert.match(src,/setBrandSlot\(catalog,modelBrandMark\(brand\),brand\)/);
});
test("Cloudflare text and verified Flux appear in personal composer without leaking into free mode",()=>{
 function el(tag,cls,value){return {tag,cls,value,children:[],dataset:{},attrs:{},classList:{add(){},toggle(){}},setAttribute(k,v){this.attrs[k]=v},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},addEventListener(k,v){this[k]=v}}}
 const cloudText={provider:"custom-"+"a".repeat(28),id:"@cf/openai/gpt-oss-20b",type:"text",custom:true};
 const cloudImage={provider:"custom-"+"b".repeat(28),id:"@cf/black-forest-labs/flux-1-schnell",type:"image",custom:true,outputImages:true};
 const publicImage={provider:"replicate",id:"other",type:"image",outputImages:true};
 const S={user:{id:"u"},provider:"",model:"",savedProviders:{[cloudText.provider]:{verified:true},[cloudImage.provider]:{verified:true}}};
 function picker(scope){
  const menu=el("div"),deps={S,$:()=>menu,selectedChatMode:scope,ensureModelHistory(){},allModels:()=>[cloudText,cloudImage,publicImage],modelCatalogScope:()=>"personal",modeModelAllowed:()=>true,modelRoute:m=>m.provider,modelHealth:()=>({last:0}),modelHistoryRecords:{},retiredVideoModel:()=>false,connected:p=>Boolean(S.savedProviders[p]),unavailableChatModel:()=>null,readFavorites:()=>[],modelFavoriteKey:m=>m.id,modelIsSelected:()=>false,positionQuickModels(){},node:el,modelCapability:()=>({score:0}),modelLogo:()=>el("img"),iconSlot:()=>el("span"),renderIcons(){},providerLabel:()=>"Cloudflare"};
  new Function(...Object.keys(deps),block("function modelAcceptsNativeImage","function updateComposerModel")+";renderQuickModels()")(...Object.values(deps));
  return menu.children[1].children;
 }
 const rows=picker("personal");assert.equal(rows.length,2);assert.ok(rows.some(row=>row.children[1].children[0].value===cloudImage.id&&row.children[1].children[1].value.includes("文生图")));
 assert.equal(picker("free")[0].value,"暂无可选模型");
 const allowed=new Function("S","connected","retiredVideoModel","unavailableChatModel","allModels","modelRoute",block("function modeModelAllowed","function modeCandidate")+";return modeModelAllowed")(S,()=>true,()=>false,()=>false,()=>[cloudText,cloudImage,publicImage],m=>m.provider);
 assert.equal(allowed(cloudImage.provider,cloudImage.id),true);assert.equal(allowed(publicImage.provider,publicImage.id),false);
});
test("verified Workers AI models show the bundled Cloudflare mark rather than the model author's mark",()=>{
 const id="custom-"+"a".repeat(28),S={savedProviders:{[id]:{custom:true,verified:true,baseUrl:"https://api.cloudflare.com/client/v4/accounts/"+"1".repeat(32)+"/ai/v1"}}};
 const brand=new Function("S","customProviderId","domesticGroupFor","russianGroupFor","modelRoute",block("function modelBrand(m)","function modelBrandMark")+";return modelBrand")(S,p=>p===id,()=>null,()=>null,m=>m.provider);
 assert.equal(brand({provider:id,id:"@cf/openai/gpt-oss-20b"}),"cloudflare");
 assert.equal(brand({provider:id,id:"@cf/black-forest-labs/flux-1-schnell"}),"cloudflare");
 assert.equal(brand({provider:"openai",id:"gpt-4.1"}),"openai");
 const svg=new Function(block("const BUNDLED_BRAND_SVGS=","function bundledBrandURL")+";return BUNDLED_BRAND_SVGS")();
 assert.match(svg["developers.cloudflare.com"],/<title>Cloudflare<\/title>/);
 assert.match(block("function providerLogo","function modelBrand(m)"),/compactBrand\("developers\.cloudflare\.com","Cloudflare Workers AI"\)/);
});
test("provider categories isolate actual credential routes and show exact IDs while retaining status filters",()=>{
 function el(tag,cls,value){return {tag,cls,value,children:[],dataset:{},attrs:{},classList:{add(){},toggle(){}},setAttribute(k,v){this.attrs[k]=v},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},addEventListener(k,v){this[k]=v}}}
 const a="custom-"+"a".repeat(28),b="custom-"+"b".repeat(28),base="https://api.cloudflare.com/client/v4/accounts/"+"1".repeat(32)+"/ai/v1";
 const rows=[{provider:"openrouter",id:"deepseek/deepseek-v4-flash",name:"DeepSeek via OpenRouter",type:"text"},{provider:"deepseek",id:"deepseek-flash",name:"DeepSeek Flash",type:"text"},{provider:a,id:"@cf/openai/gpt-oss-20b",name:"GPT-OSS",type:"text",custom:true},{provider:b,id:"@cf/black-forest-labs/flux-1-schnell",name:"Flux",type:"image",custom:true,outputImages:true}];
 const S={user:{id:"u"},provider:"",model:"",savedProviders:{openrouter:{verified:true},deepseek:{verified:true},[a]:{verified:true,custom:true,baseUrl:base},[b]:{verified:true,custom:true,baseUrl:base}}},menu=el("div");
 const deps={S,$:()=>menu,selectedChatMode:"personal",deepVisionModel:()=>false,ensureModelHistory(){},allModels:()=>rows,modelCatalogScope:()=>"personal",modeModelAllowed:()=>true,modelRoute:m=>m.provider,modelHealth:(p,m)=>({last:p===a?1:0}),modelHistoryRecords:{},retiredVideoModel:()=>false,connected:p=>Boolean(S.savedProviders[p]),unavailableChatModel:()=>null,readFavorites:()=>[],modelFavoriteKey:m=>m.id,modelIsSelected:()=>false,positionQuickModels(){},node:el,modelCapability:()=>({score:0}),modelLogo:()=>el("img"),iconSlot:()=>el("span"),renderIcons(){},providerLabel:p=>p===a||p===b?"Cloudflare Workers AI":p==="openrouter"?"OpenRouter":"DeepSeek"};
 new Function(...Object.keys(deps),block("function modelAcceptsNativeImage","function updateComposerModel")+";renderQuickModels()")(...Object.values(deps));
 const [header,list]=menu.children,[states,categories]=header.children,choose=name=>categories.children.find(c=>c.value===name).click(),names=()=>list.children.map(row=>row.children[1]?.children[0]?.value||row.value);
 assert.equal(categories.children.filter(c=>c.value==="Cloudflare").length,1);
 choose("Cloudflare");assert.deepEqual(new Set(names()),new Set([rows[2].id,rows[3].id]));
 states.children[2].click();assert.deepEqual(names(),[rows[2].id]);
 states.children[4].click();choose("DeepSeek");assert.deepEqual(new Set(names()),new Set([rows[0].id,rows[1].id]));
 choose("DeepSeek 直连");assert.deepEqual(names(),[rows[1].id]);
 choose("OpenRouter");assert.deepEqual(names(),[rows[0].id]);
 choose("GPT");assert.deepEqual(names(),[rows[2].id]);
 choose("GPT");assert.equal(names().length,4);assert.ok(!categories.children.some(c=>c.value==="全部系列"));
});
test("one fixed account catalog fetch populates all received IDs, coalesces requests, and preserves the bound image model",async()=>{
 const id="custom-"+"a".repeat(28),base="https://api.cloudflare.com/client/v4/accounts/"+"1".repeat(32)+"/ai/v1",image="@cf/black-forest-labs/flux-1-schnell";
 const S={user:{id:"u"},savedProviders:{[id]:{provider:id,model:image,baseUrl:base,protocol:"openai",updatedAt:1,custom:true,verified:true,name:"Cloudflare"}},connected:{}};
 let calls=0;const ids=["@cf/openai/gpt-oss-20b","@cf/meta/llama-3.1-8b-instruct"];
 const deps={S,VIDEO_ONLY_PROVIDERS:new Set(),customProviderId:p=>p===id,api:async(path,body)=>{calls++;assert.equal(path,"/api/connections/custom");assert.equal(body.provider,id);assert.equal(body.owner,"u");assert.equal(body.action,"models");return {ok:true,models:ids}},chatModelKey:(p,m)=>p+m,unavailableChatModels:new Map(),refreshSourceChips(){},$:()=>({open:false}),humanError:e=>e.message};
 const code=block("function fixedPersonalCatalogKind","const QUICK_MODEL_FAMILIES")+block("const providerCatalogRefresh=","const PUBLIC_MODEL_CACHE")+";return refreshConnectedModelCatalog";
 const refresh=new Function(...Object.keys(deps),code)(...Object.values(deps));
 await Promise.all([refresh(id,true),refresh(id,true)]);await refresh(id,true);
 assert.equal(calls,1);assert.deepEqual(new Set(S.connected[id].map(x=>x.id)),new Set([...ids,image]));
 assert.equal(S.connected[id].find(x=>x.id===image).outputImages,true);
 assert.equal(S.connected[id].find(x=>x.id===ids[0]).catalogOnly,true);
 assert.equal(S.savedProviders[id].model,image);
});
test("current tab groups the selected route and family, anchors the selected ID first, and hides secondary category row",()=>{
 function el(tag,cls,value){return {tag,cls,value,children:[],dataset:{},attrs:{},classList:{add(){},toggle(){}},setAttribute(k,v){this.attrs[k]=v},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},addEventListener(k,v){this[k]=v}}}
 const text="custom-"+"a".repeat(28),image="custom-"+"b".repeat(28),other="custom-"+"c".repeat(28),base="https://api.cloudflare.com/client/v4/accounts/"+"1".repeat(32)+"/ai/v1";
 const rows=[{provider:"openrouter",id:"openai/gpt-4.1",type:"text"},{provider:"openrouter",id:"openai/gpt-5.4-image-2",type:"text"},{provider:"openrouter",id:"xiaomi/mimo-v2.6-pro",type:"text"},{provider:"openrouter",id:"xiaomi/mimo-v2.6-pro-ultraspeed",type:"text"},{provider:"openai",id:"gpt-4.1",type:"text"},{provider:"deepseek",id:"deepseek-flash",type:"text"},{provider:"deepseek",id:"deepseek-pro",type:"text"},{provider:text,id:"@cf/qwen/qwen2.5-coder-32b-instruct",type:"text",custom:true},{provider:image,id:"@cf/black-forest-labs/flux-1-schnell",type:"image",custom:true,outputImages:true},{provider:other,id:"@cf/openai/gpt-oss-20b",type:"text",custom:true}];
 const S={user:{id:"u"},provider:"openrouter",model:rows[1].id,savedProviders:{openrouter:{verified:true},openai:{verified:true},deepseek:{verified:true},[text]:{verified:true,custom:true,baseUrl:base},[image]:{verified:true,custom:true,baseUrl:base},[other]:{verified:true,custom:true,baseUrl:base.replace("1","2")}}};
 function open(provider,id){S.provider=provider;S.model=id;const menu=el("div"),deps={S,$:()=>menu,selectedChatMode:"personal",deepVisionModel:()=>false,ensureModelHistory(){},allModels:()=>rows,modelCatalogScope:()=>"personal",modeModelAllowed:()=>true,modelRoute:m=>m.provider,modelHealth:()=>({last:0}),modelHistoryRecords:{},retiredVideoModel:()=>false,connected:()=>true,unavailableChatModel:()=>null,readFavorites:()=>[],modelFavoriteKey:m=>m.id,modelIsSelected:m=>m.provider===provider&&m.id===id,positionQuickModels(){},node:el,modelCapability:()=>({score:0}),modelLogo:()=>el("img"),iconSlot:()=>el("span"),renderIcons(){},providerLabel:p=>p};
  new Function(...Object.keys(deps),block("function modelAcceptsNativeImage","function updateComposerModel")+";renderQuickModels()")(...Object.values(deps));const [header,list]=menu.children;
  assert.equal(header.children[0].children[0].attrs["aria-pressed"],"true");assert.equal(header.children[1].hidden,true);
  assert.equal(list.children[0].children[2].value,"✓");
  return list.children.map(r=>r.children[1].children[0].value);
 }
 assert.deepEqual(open("openrouter",rows[1].id),[rows[1].id,rows[0].id]);
 assert.deepEqual(open("openrouter",rows[3].id),[rows[3].id,rows[2].id]);
 assert.deepEqual(open("deepseek",rows[6].id),[rows[6].id,rows[5].id]);
 assert.deepEqual(open(text,rows[7].id),[rows[7].id,rows[8].id]);
});
