const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
test("ModelScope and Cloudinary appear once as clickable official site tools, not chat models",()=>{
 const client=fs.readFileSync("standalone/client.js","utf8"),worker=fs.readFileSync("standalone/worker.js","utf8");
 const catalog=Function(client.slice(client.indexOf("const CURATED_FREE_TOOLS="),client.indexOf("// Favorites are independent"))+";return EXTERNAL_FREE_TOOLS")();
 for(const [provider,url,category,access] of [
  ["魔搭社区","https://www.modelscope.cn/aigc/image-generation","作图","daily"],
  ["Cloudinary","https://cloudinary.com/tools/ai-image-generator","作图","daily"],
  ["Cloudinary","https://cloudinary.com/tools/ai-generative-fill","图生图","free"],
 ]){
  const rows=catalog.filter(t=>t.url===url);
  assert.equal(rows.length,1,url);
  assert.equal(rows[0].provider,provider);
  assert.equal(rows[0].access,access);
  assert.ok(rows[0].categories.includes("作图")&&rows[0].categories.includes(category));
  assert.ok(!worker.includes(url));
 }
});
