import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";

const source=await readFile(new URL("../work/mcp-connectors.js",import.meta.url),"utf8");
const secret="provider-secret-never-echo";
const good=(req,result,status=200,headers)=>Response.json({jsonrpc:"2.0",id:req.id,result},{status,headers});
function run(failure,selected=false){
 const ctx={URL,Headers,Response,TextDecoder,AbortController,setTimeout,clearTimeout,
  response:(body,status,headers)=>Response.json(body,{status,headers}),
  fetch:async(_url,opt)=>{
   const req=JSON.parse(opt.body),bad=failure(req);
   if(bad)return bad;
   if(req.method==="initialize")return good(req,{protocolVersion:"2025-11-25",capabilities:{tools:{}}},200,{"mcp-session-id":secret});
   if(req.method==="notifications/initialized")return new Response(null,{status:202});
   if(req.method==="tools/list")return good(req,{tools:[{name:"you-search"}]});
   return good(req,{content:[{type:"text",text:"result"}]});
  }};
 runInNewContext(source+"\nglobalThis.api={mcpDetect,mcpPublicError}",ctx);
 return ctx.api.mcpDetect({url:"https://api.you.com/mcp/free"},"",selected?{name:"you-search",arguments:{query:"public only"}}:null)
  .then(x=>Response.json(x),x=>ctx.api.mcpPublicError(x));
}
test("non-JSON upstream success is classified without media/header/body leakage",async()=>{
 const r=await run(()=>new Response(secret,{headers:{"content-type":"text/html","x-upstream-secret":secret}}));
 assert.equal(r.status,502);
 assert.deepEqual(await r.json(),{ok:false,error:"MCP 响应格式或大小无效",code:"MCP_BAD_RESPONSE",phase:"initialize",upstreamStatus:200,upstreamCode:"unsupported_media_type"});
 assert.equal(r.headers.get("x-upstream-secret"),null);
});
test("RPC code is allowlisted; message, data and server-selected code never escape",async()=>{
 for(const [rpc,expected] of [[-32602,"rpc_invalid_params"],[-32099,"rpc_error"],[secret,"rpc_error"]]){
  const r=await run(req=>req.method==="tools/list"?Response.json({jsonrpc:"2.0",id:req.id,error:{code:rpc,message:secret,data:[secret]}}):null);
  const data=await r.json();assert.equal(data.phase,"tools/list");assert.equal(data.upstreamStatus,200);assert.equal(data.upstreamCode,expected);
  assert.ok(!JSON.stringify(data).includes(secret));
 }
});
test("tool failure preserves exact step and numeric provider rate hint only",async()=>{
 for(const [hint,expected] of [["120",120],[secret,undefined],["999999",86400]]){
  const r=await run(req=>req.method==="tools/call"?new Response(secret,{status:429,headers:{"retry-after":hint,"set-cookie":secret}}):null,true);
  const data=await r.json();assert.equal(r.status,429);assert.equal(data.phase,"tools/call");assert.equal(data.upstreamStatus,429);assert.equal(data.retryAfter,expected);
  assert.equal(r.headers.get("set-cookie"),null);assert.equal(r.headers.get("Retry-After"),expected?String(expected):null);
  assert.ok(!JSON.stringify(data).includes(secret));
 }
});
test("tool-service isError and notification refusal report only per-phase classifications",async()=>{
 const a=await run(req=>req.method==="tools/call"?good(req,{isError:true,content:[{type:"text",text:secret}]}):null,true);
 const x=await a.json();assert.equal(x.phase,"tools/call");assert.equal(x.upstreamCode,"tool_reported_error");assert.ok(!JSON.stringify(x).includes(secret));
 const b=await run(req=>req.method==="notifications/initialized"?new Response(secret,{status:200}):null);
 const y=await b.json();assert.equal(y.phase,"initialized");assert.equal(y.upstreamCode,"invalid_notification_status");assert.ok(!JSON.stringify(y).includes(secret));
});

test("upstream payment refusal is surfaced as 402 without payment instructions",async()=>{
 const r=await run(req=>req.method==="tools/call"?new Response(secret,{status:402,headers:{"payment-required":secret}}):null,true);
 assert.equal(r.status,402);assert.equal(r.headers.get("payment-required"),null);
 const d=await r.json();assert.equal(d.phase,"tools/call");assert.equal(d.upstreamStatus,402);
 assert.equal(d.upstreamCode,"payment_required");assert.equal(d.code,"MCP_PAYMENT_REQUIRED");
 assert.ok(!JSON.stringify(d).includes(secret));assert.equal(d.retryAfter,undefined);
});
