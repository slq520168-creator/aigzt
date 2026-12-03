import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {webcrypto} from "node:crypto";
import {DatabaseSync} from "node:sqlite";

const fragment=await readFile(new URL("../work/mcp-connectors.js",import.meta.url),"utf8");
const endpoint="https://mcp.example.org/mcp";
const git="https://api.githubcopilot.com/mcp/";
const free="https://api.you.com/mcp/free";
const token="BearerTokenOnlyForExactEndpoint";
function sqlite(){
 const sql=new DatabaseSync(":memory:");
 const db={prepare(text){return{bind(...args){return{
  run:async()=>({meta:{changes:Number(sql.prepare(text).run(...args).changes)}}),
  first:async()=>sql.prepare(text).get(...args),
  all:async()=>({results:sql.prepare(text).all(...args)})
 }}}}};
 db.batch=async queries=>Promise.all(queries.map(x=>x.run()));
 return {db,sql};
}
function harness(opts={}){
 const calls=[],{db,sql}=sqlite();
 let instant=123456;
 const reply=(d,status=200,headers={})=>Response.json(d,{status,headers});
 const ctx=vm.createContext({URL,Headers,Response,Request,TextDecoder,AbortController,setTimeout,clearTimeout,crypto:webcrypto,
  Date:{now:()=>instant},
  response:reply,fail:(error,status)=>reply({ok:false,error},status),
  parseJSON:req=>req.json(),dbRun:(db,q,...args)=>db.prepare(q).bind(...args).run(),dbGet:(db,q,...args)=>db.prepare(q).bind(...args).first(),
  protectKey:async(_env,u,p,t)=>({iv:u+"/"+p,ciphertext:Buffer.from(t).toString("base64")}),
  revealKey:async(_env,u,p,iv,x)=>{assert.equal(iv,u+"/"+p);return Buffer.from(x,"base64").toString()},
  fetch:async(url,init)=>{
   const data=JSON.parse(init.body),method=data.method;calls.push([url,init,data]);
   if(opts.fetch)return opts.fetch(url,init,data,reply);
   if(method==="initialize")return reply({jsonrpc:"2.0",id:data.id,result:{protocolVersion:"2025-11-25",capabilities:{tools:{},resources:{}}}},200,{"mcp-session-id":"server-session"});
   if(method==="notifications/initialized")return new Response(null,{status:202});
   if(method==="tools/list")return new Response('data: {"jsonrpc":"2.0","method":"notifications/message","params":{}}\n\ndata: '+ JSON.stringify({jsonrpc:"2.0",id:data.id,result:{tools:[{name:"read_tool",description:"secret content"}]}})+'\n\n',{headers:{"content-type":"text/event-stream"}});
   throw Error("Unexpected method "+method);
  }});
 vm.runInContext(fragment+"\nglobalThis.testAPI={mcpRoute,mcpDetect,mcpAllowedEndpoints,mcpCanonicalEndpoint};",ctx);
 const api=ctx.testAPI,env={DB:db,AIGZT_MCP_ALLOWED_ENDPOINTS:JSON.stringify([{url:endpoint,auth:"bearer"}])};
 const call=(name="",input,user="owner")=>{
  const path="/api/mcp/connections"+(name?"/"+name:"");
  return api.mcpRoute(new Request("https://site.test"+path,input===undefined?{}:{method:"POST",body:JSON.stringify({owner:user,...input})}),env,{id:user},path);
 };
 return {calls,api,env,call,sql,advance:()=>instant+=31000};
}
test("validates endpoints before egress and disallows secrets on anonymous endpoints", async()=>{
 const h=harness();
 for(const url of ["http://mcp.example.org/mcp","https://mcp.example.org/mcp?x=x","https://mcp.example.org/mcp#x","https://wrong.example.org/mcp","https://a@api.you.com/mcp/free","https://127.0.0.1/mcp","https://[::1]/mcp","https://api.you.com/mcp/free/../free"]){
  const r=await h.call("add",{name:"Test",url,token,accept:true});assert.equal(r.status,400,url);
 }
 assert.equal((await h.call("add",{name:"Public",url:free,token,accept:true})).status,400);
 assert.equal((await h.call("add",{name:"Git",url:git,token,accept:false})).status,400);
 assert.equal((await h.call("add",{owner:"other",name:"Test",url:endpoint,token,accept:true})).status,409);
 assert.equal(h.calls.length,0);
});
test("only sends protocol detection, negotiates session, reports capabilities and excludes secrets",async()=>{
 const h=harness(),r=await h.call("add",{name:"Test",url:endpoint,token,accept:true});assert.equal(r.status,200);const j=await r.json();
 assert.deepEqual(h.calls.map(x=>x[2].method),["initialize","notifications/initialized","tools/list"]);
 assert.ok(h.calls.every(([u,i])=>u===endpoint&&i.redirect==="manual"&&i.headers.get("Authorization")==="Bearer "+token));
 assert.equal(h.calls[2][1].headers.get("Mcp-Session-Id"),"server-session");
 assert.equal(h.calls[2][1].headers.get("MCP-Protocol-Version"),"2025-11-25");
 assert.deepEqual(j.connection.tools,["read_tool"]);
 assert.deepEqual(j.connection.capabilities,["tools","resources"]);
 assert.ok(!JSON.stringify(j).includes(token));
 assert.ok(!JSON.stringify(j).includes("secret content"));
 const row=h.sql.prepare("SELECT ciphertext FROM imai_mcp_connections").get();
 assert.ok(row.ciphertext&&!row.ciphertext.includes(token));
});
test("owner-scoped read, recheck, removal, cooldown and with revoked allowlist",async()=>{
 const h=harness();const r=await h.call("add",{name:"Test",url:endpoint,token,accept:true});assert.equal(r.status,200);
 const {id}= (await r.json()).connection;
 assert.deepEqual((await (await h.call("",undefined,"other")).json()).connections,[]);
 assert.equal((await h.call("recheck",{id},"other")).status,404);
 assert.equal((await h.call("remove",{id},"other")).status,404);
 assert.equal((await h.call("recheck",{id})).status,429);
 h.advance();assert.equal((await h.call("recheck",{id})).status,200);
 h.env.AIGZT_MCP_ALLOWED_ENDPOINTS="";h.advance();
 assert.equal((await h.call("recheck",{id})).status,400);
 assert.equal(h.calls.length,6);
 assert.equal((await h.call("remove",{id})).status,200);
 assert.deepEqual((await (await h.call()).json()).connections,[]);
 assert.equal((await h.call("call",{id})).status,404);
});
test("OAuth challenge, redirects and 429 are not followed or echoed",async()=>{
 for(const [status,headers,code] of [[401,{"www-authenticate":'Bearer resource_metadata="https://untrusted.example/meta"'},"MCP_AUTH_REQUIRED"],[307,{location:"https://example.net"},"MCP_REDIRECT"],[429,{"retry-after":"120"},"MCP_RATE_LIMITED"]]){
  const h=harness({fetch:async(u,i,d,reply)=>reply({secret:token},status,headers)});
  const r=await h.call("add",{name:"Test",url:endpoint,token,accept:true});
  assert.equal((await r.json()).code,code);assert.equal(h.calls.length,1);
  assert.deepEqual((await (await h.call()).json()).connections,[]);
 }
});
test("limits SSE and accepts only matching JSON-RPC messages",async()=>{
 const h=harness({fetch:async(u,i,d)=>new Response('data: '+JSON.stringify({jsonrpc:"2.0",id:"unrelated",result:{}})+'\n\n'+'x'.repeat(160000),{headers:{"content-type":"text/event-stream"}})});
 const r=await h.call("add",{name:"Test",url:endpoint,token,accept:true});
 assert.equal(r.status,502);assert.equal(h.calls.length,1);
});
