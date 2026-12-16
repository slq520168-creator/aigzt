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
test("personal popup renders one list and uses existing selection handler",()=>{
 const at=source.indexOf('menu.replaceChildren(list);showRows("all");');
 assert.ok(at>source.indexOf("function renderQuickModels("));
 assert.match(source.slice(at,at+460),/return;\s*}\s*for\(const \[key,label\] of view\)/);
 assert.match(source,/closeQuickModels\(\);composerCatalogMode=scope;setModel\(m\)/);
});
