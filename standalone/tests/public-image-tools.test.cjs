const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const client=fs.readFileSync("standalone/client.js","utf8");
const directory=client.match(/^const EXTERNAL_FREE_TOOLS=\[(.*)\];$/m)[1];
const rows=Array.from(directory.matchAll(/\{"provider":"(?:Upsampler|SeedMotion|Dezgo)"[^{}]*\}/g),([row])=>JSON.parse(row));
const marks=vm.runInNewContext(client.match(/^const FREE_TOOL_OFFICIAL_MARKS=Object.freeze\((\{[\s\S]*?\n\})\);/m)[1].replace(/^/,"(")+")");
test("tested public generators occur once as guest web tools with bundled brand icons",()=>{
 for(const [url,access] of [
  ["https://upsampler.com/free-image-generator-no-signup","daily"],
  ["https://seedmotionai.com/image/free-ai-image-generator","community"],
  ["https://dezgo.com/app/text2image","free"]
 ]){
  const matched=rows.filter(row=>row.url===url);
  assert.equal(matched.length,1);
  const [row]=matched;
  assert.equal(row.category,"作图");
  assert.deepEqual(row.categories,["作图"]);
  assert.equal(row.access,access);
  assert.equal(row.guest,true);
  assert.equal(row.verified,true);
  assert.match(marks[new URL(url).host],/^data:image\/png;base64,iVBOR/);
 }
});
