const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const source=fs.readFileSync(new URL("file:"+__dirname+"/../client.js"),"utf8");
function extract(from,to){const a=source.indexOf(from),b=source.indexOf(to,a+from.length);assert.ok(a>=0&&b>a);return source.slice(a,b)}
test("only verified catalog tools may render a manually initiated action",()=>{
 const ctx={};vm.runInNewContext(extract("function mcpManualAction(","function renderMcpManualCall(")+"\nthis.spec=mcpManualAction;",ctx);
 const wiki={endpoint:"https://mcp.deepwiki.com/mcp",status:"verified",tools:["read_wiki_structure"]};
 assert.equal(ctx.spec(wiki).field,"repoName");
 assert.equal(ctx.spec({...wiki,status:"unverified"}),null);
 assert.equal(ctx.spec({...wiki,tools:["ask_wiki_question"]}),null);
 assert.equal(ctx.spec({...wiki,endpoint:"https://unapproved.example/mcp"}),null);
 assert.equal(ctx.spec({endpoint:"https://api.you.com/mcp/free",status:"verified",tools:["you-search"]}).field,"query");
});
test("tool actions require consent and emit data only as inert text",()=>{
 const source=extract("function renderMcpManualCall(","function renderMcpConnections(");
 assert.match(source,/!agree\.checked/);
 assert.match(source,/\/api\/mcp\/connections\/call/);
 assert.match(source,/output\.textContent\s*=/);
 assert.doesNotMatch(source,/innerHTML|insertAdjacentHTML|eval\(/);
});
