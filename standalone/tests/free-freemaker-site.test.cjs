const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
test("FreeMaker is one verified external text-to-image site, no internal model, API or claim of commercial rights",()=>{
 const client=fs.readFileSync("standalone/client.js","utf8"),worker=fs.readFileSync("standalone/worker.js","utf8");
 const begin=client.indexOf("const CURATED_FREE_TOOLS="),end=client.indexOf("// Favorites are independent",begin);
 const catalog=new Function(client.slice(begin,end)+";return EXTERNAL_FREE_TOOLS;")();
 const url="https://freemaker.net/ai-image-generator",cards=catalog.filter(c=>c.url===url);
 assert.equal(cards.length,1);
 const card=cards[0];assert.equal(card.category,"作图");assert.deepEqual(card.categories,["作图"]);
 assert.equal(card.verified,true);assert.equal(card.guest,true);assert.equal(card.access,"free");
 assert.match(card.note,/1024×1024.*实测/);assert.match(card.note,/商用.*未核实/);assert.equal(card.source,url);
 assert.match(client,/FREE_TOOL_CATEGORY_ONLY_HOSTS=new Set\(\[[^\]]*"freemaker\.net"/);
 assert.ok(!worker.includes(url));
});
