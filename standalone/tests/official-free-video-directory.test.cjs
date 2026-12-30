const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const client=fs.readFileSync("standalone/client.js","utf8"),html=fs.readFileSync("standalone/index.html","utf8"),worker=fs.readFileSync("standalone/worker.js","utf8");
test("Four official video websites are discoverable by the existing video category and search",()=>{
 const begin=client.indexOf("const CURATED_FREE_TOOLS="),end=client.indexOf("// Favorites are independent",begin);
 const catalog=new Function(client.slice(begin,end)+";return {sites:EXTERNAL_FREE_TOOLS.filter(t=>!['视频','动图','贴纸'].includes(t.category)||VERIFIED_CREATION_LINKS.has(t.url)),filters:FREE_TOOL_CATEGORIES};")();
 const expected=[["Google Flow","https://flow.google.com/"],["Ima Studio","https://www.imastudio.com/ai-video-generator"],["LoreMotion","https://loremotion.com/generate/"],["ZSky","https://zsky.ai/create"]];
 for(const [provider,url] of expected){
  const rows=catalog.sites.filter(x=>x.provider===provider&&x.url===url);
  assert.equal(rows.length,1,provider);
  const item=rows[0];assert.ok((item.categories||[item.category]).includes("视频"));
  assert.ok(["free","daily"].includes(item.access));assert.equal(item.verified,true);
 }
 assert.ok(catalog.filters.includes("视频"));
 assert.ok(!catalog.filters.includes("免费视频官网"));
 assert.match(client,/a\.href=item\.url;a\.target="_blank";a\.rel="noopener noreferrer"/);
 assert.ok(!worker.includes("https://loremotion.com/generate/"));
 assert.ok(!worker.includes("https://flow.google.com/"));
 assert.ok(!worker.includes("https://www.imastudio.com/ai-video-generator"));
});
test("Existing plus controls remain intact; website-only links do not become chat models",()=>{
 assert.doesNotMatch(html,/id="officialFreeVideo"/);
 assert.doesNotMatch(client,/officialVideoMenuAvailable|openOfficialVideoTools|officialFreeVideoSite/);
 assert.match(html,/id="imageMode"/);assert.match(html,/id="prexzyImage"/);
 assert.match(html,/id="zskyImageMode" hidden/);assert.match(html,/id="zskyVideoMode" hidden/);
 assert.match(client,/syncZSkyMediaMenu\(\);if\(selectedChatMode==="personal"\)void loadZSkyBinding\(\)/);
});
