import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {randomUUID} from "node:crypto";
const source=await readFile(new URL("../work/mcp-connectors.js",import.meta.url),"utf8");
const client=await readFile(new URL("../client.js",import.meta.url),"utf8");
const definitions=[
 ["https://learn.microsoft.com/api/mcp","microsoft_docs_search","query","Azure Functions HTTP triggers",{query:"Azure Functions HTTP triggers"}],
 ["https://docs.mcp.cloudflare.com/mcp","search_cloudflare_documentation","query","Cloudflare Workers static assets",{query:"Cloudflare Workers static assets"}],
 ["https://huggingface.co/mcp","hub_repo_details","repoId","openai/gpt-oss-120b",{repo_ids:["openai/gpt-oss-120b"],repo_type:"model",operations:["overview"]}]
];
function server(fetch){
 const ctx=vm.createContext({URL,Headers,Response,TextDecoder,AbortController,setTimeout,clearTimeout,fetch});
 vm.runInContext(source+"\nthis.fixture={mcpAllowedEndpoints,mcpInput,mcpCallInput,mcpDetect,mcpPausedQuota};",ctx);
 return ctx.fixture;
}
const body=(field,value)=>({owner:"a",id:randomUUID(),requestId:randomUUID(),confirm:true,input:{[field]:value}});
test("official public endpoint catalog requires no bearer and is exact, user-supplied aliases or tokens are rejected",()=>{
 const h=server(),catalog=h.mcpAllowedEndpoints({});
 for(const [url] of definitions){
  const entry=catalog.get(url);assert.equal(entry.auth,"public");assert.match(entry.getUrl,/^https:\/\//);
  assert.equal(h.mcpInput({}, {url,name:"Public docs"}).token,"");
  assert.throws(()=>h.mcpInput({}, {url,name:"Public docs",token:"dont-send"}),e=>e.code==="MCP_TOKEN_NOT_ALLOWED");
  assert.throws(()=>h.mcpInput({}, {url:url+"/arbitrary",name:"Other"}),e=>e.code==="MCP_ENDPOINT_DENIED");
 }
 for(const url of ["https://mcp.cloudflare.com/mcp","https://mcp.context7.com/mcp"]){
  const entry=catalog.get(url);assert.equal(entry.auth,"bearer");assert.match(entry.getUrl,/^https:\/\//);
  assert.throws(()=>h.mcpInput({}, {url,name:"Private"}),e=>e.code==="MCP_AUTH_CONSENT_REQUIRED");
  assert.equal(h.mcpInput({}, {url,name:"Private",token:"mytoken",accept:true}).token,"mytoken");
 }
 assert.equal(h.mcpPausedQuota("https://api.you.com/mcp/free"),true);
});
test("all three read actions use fixed upstream schemas, session-bound discovery, no token, no arbitrary tool/args",async()=>{
 for(const [url,tool,field,value,expected] of definitions){
  const seen=[],h=server(async (called,opt)=>{
   seen.push({called,opt,body:JSON.parse(opt.body)});
   const req=seen.at(-1).body;
   if(req.method==="notifications/initialized")return new Response(null,{status:202});
   let data;
   if(req.method==="initialize")data={protocolVersion:"2025-11-25",capabilities:{tools:{}}};
   else if(req.method==="tools/list")data={tools:[{name:tool},{name:"unsafe_write"}]};
   else if(req.method==="tools/call")data={content:[{type:"text",text:"Official documentation"}]};
   else throw Error("unexpected method");
   return new Response(JSON.stringify({jsonrpc:"2.0",id:req.id,result:data}),{status:200,headers:{"Content-Type":"application/json","Mcp-Session-Id":"public-session"}});
  });
  for(const bad of [{...body(field,value),confirm:false},{...body(field,value),tool:"unsafe_write"},{...body(field,value),input:{[field]:value,operations:["write"]}},body(field,"ghp_aaaaaaaaaaaaaaaaaaaaaaaaaaaa"),body(field,"https://private.example"),body(field,"test@example.com")]){
   assert.throws(()=>h.mcpCallInput(bad,tool));
  }
  assert.throws(()=>h.mcpCallInput(body(field,value),"unsafe_write"));
  const parsed=h.mcpCallInput(body(field,value),tool);
  assert.deepEqual(JSON.parse(JSON.stringify(parsed)),{name:tool,arguments:expected});
  const result=await h.mcpDetect(h.mcpAllowedEndpoints({}).get(url),"",parsed);
  assert.equal(result.output,"Official documentation");
  assert.deepEqual(seen.map(x=>x.body.method),["initialize","notifications/initialized","tools/list","tools/call"]);
  assert.ok(seen.every(x=>x.called===url&&!x.opt.headers.has("Authorization")&&x.opt.redirect==="manual"));
  assert.deepEqual(seen.at(-1).body.params,{name:tool,arguments:expected});
 }
});
test("manual action is available only after actual detection of the approved tool, and existing form has official acquisition link",()=>{
 const a=client.indexOf("function mcpManualAction("),b=client.indexOf("function renderMcpManualCall(",a),ctx={};
 vm.runInNewContext(client.slice(a,b)+"\nthis.spec=mcpManualAction;",ctx);
 for(const [endpoint,tool,field] of definitions){
  const c={endpoint,status:"verified",tools:[tool]};
  assert.equal(ctx.spec(c).field,field);assert.equal(ctx.spec({...c,status:"unverified"}),null);
  assert.equal(ctx.spec({...c,tools:["unsafe_write"]}),null);
 }
 assert.equal(ctx.spec({endpoint:"https://mcp.cloudflare.com/mcp",status:"verified",tools:["execute"]}),null);
 assert.equal(ctx.spec({endpoint:"https://mcp.context7.com/mcp",status:"verified",tools:["query-docs"]}),null);
 const ui=client.slice(client.indexOf("function renderMcpConnections("),client.indexOf("function renderConnectorManager("));
 assert.match(ui,/service\?\.getUrl/);
 assert.match(ui,/taskPlatformLink\(/);
 assert.match(ui,/form\.append\([^\n]+get/);
});
