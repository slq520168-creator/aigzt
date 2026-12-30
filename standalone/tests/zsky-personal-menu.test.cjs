const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync("standalone/client.js","utf8"),html=fs.readFileSync("standalone/index.html","utf8");
const section=source.slice(source.indexOf('const ZSKY_MCP_ENDPOINT='),source.indexOf('function renderMcpConnections(){'));
function harness(){
 const buttons={zskyImageMode:{hidden:true},zskyVideoMode:{hidden:true}},ctx=vm.createContext({S:{user:{id:"alice"}},selectedChatMode:"personal",Date,$:id=>buttons[id],Promise,URL});
 vm.runInContext(section+'\nthis.z={zskyBinding,zskyBindingReady,currentZSkyRecord,syncZSkyMediaMenu,acceptZSkyBinding,invalidateZSkyBinding,loadZSkyBinding};',ctx);
 return {ctx,buttons,...ctx.z};
}
const endpoint="https://zsky.ai/mcp",record={id:"test",endpoint,status:"verified",authMode:"oauth",expiresAt:Date.now()+60000};
test("plus menu has independent ZSky image and video controls, default image and other controls untouched",()=>{
 const menu=html.slice(html.indexOf('id="attachmentActions"'),html.indexOf('id="photoAttachment"'));
 assert.match(menu,/id="imageMode"[^>]*>/);assert.match(menu,/id="zskyImageMode" hidden/);assert.match(menu,/id="zskyVideoMode" hidden/);
 assert.match(menu,/id="prexzyImage"/);
 assert.match(source,/\["zskyImageMode","image"\].*\["zskyVideoMode","video"\].*openZSkyMedia\(op\)/);
 assert.match(section,/function openZSkyMedia[\s\S]*?show\("zskyMediaDialog"\)/);
});
test("only verified personal OAuth binding belonging to the signed-in owner exposes both plus controls",()=>{
 const h=harness(),ready=result=>h.acceptZSkyBinding("alice",{owner:"alice",connections:[result],endpoints:[{url:endpoint,oauth:true}]});
 h.syncZSkyMediaMenu();assert.equal(h.buttons.zskyImageMode.hidden,true);
 ready(record);assert.equal(h.buttons.zskyImageMode.hidden,false);assert.equal(h.buttons.zskyVideoMode.hidden,false);
 for(const mode of ["auto","free","work"]){h.ctx.selectedChatMode=mode;h.syncZSkyMediaMenu();assert.equal(h.buttons.zskyImageMode.hidden,true);assert.equal(h.buttons.zskyVideoMode.hidden,true)}
 h.ctx.selectedChatMode="personal";for(const bad of [{...record,authMode:"bearer"},{...record,expired:true},{...record,status:"unverified"},{...record,expiresAt:1}]){ready(bad);assert.equal(h.buttons.zskyImageMode.hidden,true)}
 ready(record);h.ctx.S.user={id:"bob"};h.syncZSkyMediaMenu();assert.equal(h.buttons.zskyVideoMode.hidden,true);
 assert.equal(h.acceptZSkyBinding("alice",{owner:"alice",connections:[record]}),false);
 h.ctx.S.user={id:"alice"};h.invalidateZSkyBinding("alice");assert.equal(h.buttons.zskyImageMode.hidden,true);
});
test("binding uses current model hall standard provider row, OAuth and official get link, not connector manager",()=>{
 assert.doesNotMatch(html,/id="zskyPersonalEntry"/);
 assert.doesNotMatch(source,/zskyPersonalEntry/);
 assert.match(html,/<section id="providerAuthorization"[^>]*hidden>\s*<section id="zskyProviderBinding" class="provider-directory-row"/);
 assert.match(section,/taskPlatformLink\("https:\/\/zsky\.ai\/mcp-setup","获取"\)/);
 assert.match(section,/ready\?"重新授权":"绑定"/);
 assert.match(section,/api\("\/api\/mcp\/oauth\/start",\{owner,name:"ZSky",url:ZSKY_MCP_ENDPOINT,accept:true,mode:"personal"\}/);
 assert.doesNotMatch(section,/openConnectorManager\(/);
 assert.match(source,/if\(returnHall\)\{.*openModels\(false,"personal"\);openKeyPanel\(\)/);
});
test("media view uses the existing personal route, ratio, real generation status and verified preview URL",()=>{
 assert.match(section,/for\(const a of \["16:9","9:16","1:1"\]\)/);
 assert.match(section,/aspect_ratio:ratio.value/);assert.match(section,/zskyMediaRuns\.has\(owner\)/);
 assert.match(section,/api\("\/api\/mcp\/connections\/zsky",\{owner,id:c.id,mode:"personal",op,confirm:true,requestId,input\}/);
 assert.match(section,/queued:"排队中",generating:"生成中"/);
 assert.match(section,/zskyMediaUrl\(d.resultUrl\)/);assert.match(section,/v.controls=true/);
});
