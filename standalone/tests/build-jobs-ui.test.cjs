const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),vm=require("node:vm");
const s=fs.readFileSync(require("node:path").join(__dirname,"..","client.js"),"utf8");
test("import parsing cannot turn another repository link into an AIGZT job",()=>{
 const from=s.indexOf("function readIsolatedBuildId("),to=s.indexOf("function initIsolatedBuildPanel(",from);
 const ctx={};vm.runInNewContext(s.slice(from,to)+"\nthis.parse=readIsolatedBuildId;",ctx);
 assert.equal(ctx.parse("47148765411"),"47148765411");
 assert.equal(ctx.parse("https://github.com/slq520168-creator/aigzt/actions/runs/47148765411"),"47148765411");
 assert.equal(ctx.parse("https://github.com/slq520168-creator/IM/actions/runs/47148765411"),null);
 assert.equal(ctx.parse("https://github.com/slq520168-creator/aigzt/actions/runs/1?token=abc"),null);
});
test("the explicit submit clears its input and does not attach a token to imports or refreshes",()=>{
 const source=s.slice(s.indexOf("function initIsolatedBuildPanel("),s.indexOf("function renderMcpConnections("));
 assert.match(source,/if\(busy\|\|!consent\.checked\)return/);
 assert.match(source,/token\.value="";consent\.checked=false/);
 assert.match(source,/act\("refresh",\{id:job\.id\}/);
 assert.match(source,/act\("import",\{runId:id\}/);
 assert.doesNotMatch(source,/localStorage|sessionStorage|setInterval|innerHTML/);
});
