const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const client=fs.readFileSync("standalone/client.js","utf8"),html=fs.readFileSync("standalone/index.html","utf8"),worker=fs.readFileSync("standalone/worker.js","utf8");
test("Official video directory offers only confirmed free website entries, not API models",()=>{
 const begin=client.indexOf("const CURATED_FREE_TOOLS="),end=client.indexOf("// Favorites are independent",begin);
 const catalog=new Function(client.slice(begin,end)+";return {sites:EXTERNAL_FREE_TOOLS.filter(officialFreeVideoSite),verified:VERIFIED_CREATION_LINKS,filters:FREE_TOOL_CATEGORIES,allow:officialFreeVideoSite};")();
 assert.deepEqual(catalog.sites.map(x=>x.provider).sort(),["Google Flow","Ima Studio","LoreMotion","ZSky"]);
 assert.equal(catalog.sites.filter(x=>x.provider==="LoreMotion").length,1);
 assert.ok(catalog.filters.includes("免费视频官网"));
 assert.ok(catalog.sites.every(x=>x.url.startsWith("https://")&&(x.category!=="视频"||catalog.verified.has(x.url))));
 assert.equal(catalog.allow({url:"https://loremotion.com/generate/",access:"paid",verified:true}),false);
 assert.equal(catalog.allow({url:"https://unverified.example/",access:"free",verified:true}),false);
 assert.equal(catalog.allow({url:"https://loremotion.com/generate/",access:"free",verified:false}),false);
 assert.ok(!worker.includes("https://loremotion.com/generate/"));
 assert.ok(!worker.includes("https://flow.google.com/"));
 assert.match(client,/a\.href=item\.url;a\.target="_blank";a\.rel="noopener noreferrer"/);
 assert.match(client,/if\(category==="免费视频官网"\)\{if\(!officialFreeVideoSite\(item\)\)return false;categories\.push\(category\)\}/);
});
test("Plus menu opens the existing directory from free/personal only, leaving model, draft and quota untouched",()=>{
 assert.match(html,/id="officialFreeVideo" hidden[^>]*aria-label="免费视频官网/);
 assert.match(client,/\$\("officialFreeVideo"\)\.hidden=!officialVideoMenuAvailable\(\)/);
 assert.match(client,/\$\("officialFreeVideo"\)\.addEventListener\("click"/);
 const begin=client.indexOf("function officialVideoMenuAvailable"),end=client.indexOf("function returnWorkspace",begin);
 const section=client.slice(begin,end);
 for(const mode of ["free","personal","auto","work"]){
  for(const state of [{busy:false,uploading:false},{busy:true,uploading:false},{busy:false,uploading:true}]){
   const S={...state,freeToolsCategory:"全部",model:"original",provider:"original",attachments:[{name:"reference"}],quota:{left:3}};
   const filter={value:"old filter"},opened=[],draft={value:"original draft"}; 
   const f=new Function("S","selectedChatMode","$","enterWorkspace",section+";return {show:officialVideoMenuAvailable,open:openOfficialVideoTools}")(
    S,mode,id=>id==="freeToolsSearch"?filter:id==="prompt"?draft:{querySelector:()=>({scrollIntoView(){}})},name=>opened.push(name));
   assert.equal(f.show(),mode==="free"||mode==="personal");
   f.open();
   const expected=(mode==="free"||mode==="personal")&&!state.busy&&!state.uploading;
   assert.deepEqual(opened,expected?["tools"]:[]);
   assert.equal(S.freeToolsCategory,expected?"免费视频官网":"全部");
   assert.equal(filter.value,expected?"":"old filter");
   assert.equal(S.model,"original");assert.equal(S.provider,"original");assert.equal(draft.value,"original draft");
   assert.deepEqual(S.attachments,[{name:"reference"}]);assert.deepEqual(S.quota,{left:3});
  }
 }
});
