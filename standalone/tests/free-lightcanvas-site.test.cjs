const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
test("LightCanvas is one official external text-to-image tool, not a new API or internal chat card",()=>{
 const client=fs.readFileSync("standalone/client.js","utf8"),worker=fs.readFileSync("standalone/worker.js","utf8");
 const begin=client.indexOf("const CURATED_FREE_TOOLS="),end=client.indexOf("// Favorites are independent",begin);
 const catalog=new Function(client.slice(begin,end)+";return EXTERNAL_FREE_TOOLS;")();
 const url="https://lightcanvasai.com/zh-hans/free-ai-image-generator/";
 const cards=catalog.filter(c=>c.url===url);
 assert.equal(cards.length,1);
 const card=cards[0];
 assert.equal(card.category,"作图");assert.deepEqual(card.categories,["作图"]);assert.equal(card.verified,true);assert.equal(card.guest,true);
 assert.match(card.name,/轻画/);assert.match(card.note,/60 分钟.*20 张.*每日上限/);assert.match(card.note,/图生图.*3 张/);
 assert.equal(card.source,url);
 assert.match(client,/FREE_TOOL_CATEGORY_ONLY_HOSTS=new Set\(\[[^\]]*"lightcanvasai\.com"/);
 assert.ok(!worker.includes(url));
});
