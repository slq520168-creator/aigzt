import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {randomUUID,webcrypto} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
const source=await readFile(new URL("../work/mcp-connectors.js",import.meta.url),"utf8");
const you="https://api.you.com/mcp/free",wiki="https://mcp.deepwiki.com/mcp",git="https://api.githubcopilot.com/mcp/";
const path="/api/mcp/connections/call";
function harness({tool="you-search",result={content:[{type:"text",text:"Visible text"}]},status=200,networkTool=tool}={}){
 const calls=[],sql=new DatabaseSync(":memory:");let now=200000000;
 const db={prepare(text){return{bind(...args){return {
 run:async()=>({meta:{changes:Number(sql.prepare(text).run(...args).changes)}}),first:async()=>sql.prepare(text).get(...args),
 all:async()=>({results:sql.prepare(text).all(...args)})}}}}};
 db.batch=async items=>Promise.all(items.map(i=>i.run()));
 const reply=(d,status=200,h={})=>Response.json(d,{status,headers:h});
 const ctx=vm.createContext({Request,Response,Headers,URL,TextDecoder,AbortController,crypto:webcrypto,setTimeout,clearTimeout,
  Date:{now:()=>now},response:reply,fail:(error,status)=>reply({ok:false,error},status),parseJSON:req=>req.json(),
  dbRun:(db,q,...args)=>db.prepare(q).bind(...args).run(),dbGet:(db,q,...args)=>db.prepare(q).bind(...args).first(),
  revealKey:async()=>assert.fail("No secret store access allowed for public calls"),
  fetch:async (url,opt)=>{
   const parsed=JSON.parse(opt.body);calls.push({url,opt,parsed});
   const wrap=(r)=>({jsonrpc:"2.0",id:parsed.id,result:r});
   if(parsed.method==="initialize")return reply(wrap({protocolVersion:"2025-11-25",capabilities:{tools:{}}}),200,{"Mcp-Session-Id":"public-session"});
   if(parsed.method==="notifications/initialized")return new Response(null,{status:202});
   if(parsed.method==="tools/list")return reply(wrap({tools:[{name:networkTool}]}));
   if(parsed.method==="tools/call")return reply(wrap(result),status,status===429?{"retry-after":"50"}:{});
   throw Error("Unknown method");
  }
 });
 vm.runInContext(source+"\nglobalThis.fixture={mcpEnsureSchema,mcpRoute};",ctx);
 const env={DB:db},id=randomUUID(),requestId=randomUUID();
 const call=(body,owner="a")=>ctx.fixture.mcpRoute(new Request("https://site.test"+path,{method:"POST",body:JSON.stringify({owner,...body})}),env,{id:owner},path);
 async function seed(endpoint=you,cred=""){await ctx.fixture.mcpEnsureSchema(db);sql.prepare("INSERT INTO imai_mcp_connections VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run("a",id,endpoint,"Explicit","",cred,"2025-11-25",'["tools"]',JSON.stringify([tool]),0,now,"verified");}
 function input(query="Cloudflare Worker documentation"){return {id,requestId,confirm:true,input:{query}}}
 return {calls,call,seed,advance:()=>now+=31000,input};
}
test("owner, confirmation, registered tool input and secret block before egress",async()=>{
 const h=harness();await h.seed();
 assert.equal((await h.call(h.input(),"b")).status,404);
 for(const body of [{...h.input(),confirm:false},{...h.input(),requestId:"bad"},{...h.input(),tool:"arbitrary"},{...h.input(),input:{query:"hello",url:"other"}},h.input("api_key: aaaaaaaaaaaa"),h.input("ghp_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"),h.input("prefix\nprivate")]){
  assert.equal((await h.call(body)).status,400);
 }
 assert.equal(h.calls.length,0);
});
test("You.com one user-initiated call, plain bounded output and durable replay gate",async()=>{
 const h=harness({result:{content:[{type:"image",data:"untrusted-image"},{type:"text",text:"<b>safe as text</b>\u202e\u0001"+"x".repeat(13000)}],structuredContent:{token:"never"}}});await h.seed();
 const resp=await h.call(h.input());assert.equal(resp.status,200);
 const data=await resp.json();assert.equal(data.tool,"you-search");assert.equal(data.truncated,true);assert.equal(data.output.length,12000);assert.match(data.output,/^<b>safe as text<\/b>x/);
 assert.deepEqual(h.calls.map(x=>x.parsed.method),["initialize","notifications/initialized","tools/list","tools/call"]);
 assert.ok(h.calls.every(x=>!x.opt.headers.has("Authorization")&&x.opt.redirect==="manual"));
 assert.equal(h.calls.at(-1).opt.headers.get("Mcp-Session-Id"),"public-session");
 assert.ok(h.calls.every(x=>!x.opt.headers.has("X-Allowed-Tools")));
 assert.equal(h.calls.at(-1).opt.headers.get("Mcp-Name"),"you-search");
 assert.deepEqual(h.calls.at(-1).parsed.params,{name:"you-search",arguments:{query:"Cloudflare Worker documentation",count:3,safesearch:"strict"}});
 h.advance();assert.equal((await h.call(h.input())).status,409);assert.equal(h.calls.length,4);
});
test("DeepWiki sends only a public repository identifier; bearer endpoints disallowed",async()=>{
 const h=harness({tool:"read_wiki_structure"});await h.seed(wiki);
 const b={...h.input(),input:{repoName:"cloudflare/workers-sdk"}};
 assert.equal((await h.call({...b,input:{repoName:"https://github.com/a/b"}})).status,400);
 assert.equal((await h.call(b)).status,200);
 assert.deepEqual(h.calls.at(-1).parsed.params,{name:"read_wiki_structure",arguments:{repoName:"cloudflare/workers-sdk"}});
 const p=harness();await p.seed(git,"secret");
 assert.equal((await p.call(p.input())).status,403);assert.equal(p.calls.length,0);
});
test("fresh tool disappearance and service errors never fall back or retry",async()=>{
 const h=harness({networkTool:"alternate"});await h.seed();assert.equal((await h.call(h.input())).status,409);
 assert.equal(h.calls.length,3);
 for(const spec of [{status:429,result:{content:[]}},{status:200,result:{isError:true,content:[{type:"text",text:"provider-secret"}]}}]){
  const v=harness(spec);await v.seed();const r=await v.call(v.input());assert.equal(r.status,spec.status===429?429:502);assert.ok(!JSON.stringify(await r.json()).includes("provider-secret"));assert.equal(v.calls.length,4);
 }
});
