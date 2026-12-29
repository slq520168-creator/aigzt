import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {randomUUID,webcrypto} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
const source=await readFile(new URL("../work/mcp-connectors.js",import.meta.url),"utf8");
const oauth=await readFile(new URL("../work/mcp-oauth.js",import.meta.url),"utf8");
const endpoint="https://zsky.ai/mcp",id=randomUUID(),path="/api/mcp/connections/zsky";
function harness({toolData=null}={}){
 const calls=[],reveals=[],sql=new DatabaseSync(":memory:");
 const db={prepare(q){return{bind(...args){return{run:async()=>({meta:{changes:Number(sql.prepare(q).run(...args).changes)}}),first:async()=>sql.prepare(q).get(...args),all:async()=>({results:sql.prepare(q).all(...args)})}}}}};
 db.batch=async items=>Promise.all(items.map(i=>i.run()));
 const response=(b,s=200,h={})=>Response.json(b,{status:s,headers:h});
 const ctx=vm.createContext({Request,Response,Headers,URL,TextDecoder,TextEncoder,URLSearchParams,AbortController,crypto:webcrypto,btoa,setTimeout,clearTimeout,Date,response,fail:(error,status)=>response({ok:false,error},status),parseJSON:req=>req.json(),
 dbRun:(d,q,...args)=>d.prepare(q).bind(...args).run(),dbGet:(d,q,...args)=>d.prepare(q).bind(...args).first(),sha:async x=>"tag:"+x,
 revealKey:async(e,uid,scope,iv,cipher)=>{reveals.push({uid,scope});assert.equal(uid,"alice");assert.equal(scope,"mcp:"+id+":"+endpoint);return "alice-oauth-token"},
 fetch:async(url,opt)=>{const req=JSON.parse(opt.body);calls.push({url,req,headers:opt.headers,redirect:opt.redirect});
 const wrap=result=>response({jsonrpc:"2.0",id:req.id,result});
 if(req.method==="initialize")return wrap({protocolVersion:"2025-11-25",capabilities:{tools:{}}});
 if(req.method==="notifications/initialized")return new Response(null,{status:202});
 if(req.method==="tools/list")return wrap({tools:["zsky_usage","zsky_generate_image","zsky_generate_video","zsky_animate_image","zsky_check_status","zsky_show_result"].map(name=>({name}))});
 if(req.method==="tools/call"){const data=toolData||{ok:true,job_id:id,kind:"video",status:"queued",queue_message:"Waiting in queue"};return wrap({content:[{type:"text",text:JSON.stringify(data)}]})}
 throw Error("unexpected");
 }});
 vm.runInContext(source+oauth+"\nthis.api={mcpEnsureSchema,mcpOAuthSchema,mcpOAuthConfigs,mcpRoute,mcpInput,mcpZSkyMediaUrl,mcpZSkyInput};",ctx);
 const env={DB:db};
 async function seed({expires=Date.now()+3600000,meta=true}={}){
 await ctx.api.mcpEnsureSchema(db);await ctx.api.mcpOAuthSchema(db);
 sql.prepare("INSERT INTO imai_mcp_connections VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run("alice",id,endpoint,"ZSky","iv","sealed","2025-11-25",'["tools"]',JSON.stringify(["zsky_usage","zsky_generate_image","zsky_generate_video","zsky_animate_image","zsky_check_status","zsky_show_result"]),0,Date.now(),"verified");
 if(meta)sql.prepare("INSERT INTO imai_mcp_oauth_tokens VALUES(?,?,?,?,?)").run("alice",id,endpoint,"tag:sealed",expires);
 }
 function body(op="video",input={prompt:"A small dog",aspect_ratio:"16:9"},requestId=randomUUID()){return{owner:"alice",id,mode:"personal",op,confirm:true,requestId,input}}
 const call=(data,uid="alice")=>ctx.api.mcpRoute(new Request("https://aigzt.youxuansi.online"+path,{method:"POST",body:JSON.stringify(data)}),env,{id:uid},path);
 return {calls,reveals,seed,body,call,api:ctx.api,env};
}
test("official ZSky OAuth config pinned to correct host and scope; manual tokens prohibited",()=>{
 const h=harness(),cfg=h.api.mcpOAuthConfigs(h.env).get(endpoint);
 assert.equal(cfg.authorizationEndpoint,"https://mcp.zsky.ai/authorize");assert.equal(cfg.tokenEndpoint,"https://mcp.zsky.ai/token");
 assert.equal(cfg.clientId,"https://aigzt.youxuansi.online/.well-known/zsky-mcp-oauth-client.json");assert.equal(cfg.scopes.join(" "),"zsky:generate");
 assert.throws(()=>h.api.mcpInput(h.env,{url:endpoint,name:"ZSky",token:"token",accept:true}),/官方个人授权/);
});
test("only current OAuth owner in personal mode can submit; no auto or free mode, no expired/manual token",async()=>{
 for(const opts of [{expires:0},{meta:false}]){const h=harness();await h.seed(opts);assert.equal((await h.call(h.body())).status,401);assert.equal(h.calls.length,0)}
 const h=harness();await h.seed();
 for(const mode of ["free","auto","work"]){assert.equal((await h.call({...h.body(),mode})).status,400)}
 assert.equal((await h.call({...h.body(),owner:"bob"},"bob")).status,404);
 assert.equal((await h.call({...h.body(),confirm:false})).status,400);assert.equal(h.reveals.length,0);assert.equal(h.calls.length,0);
});
test("real tool request targets the hosted server with explicit fast five-second generation and durable no-replay receipt",async()=>{
 const h=harness();await h.seed();const b=h.body(),r=await h.call(b);assert.equal(r.status,200);
 const out=await r.json();assert.equal(out.status,"queued");assert.equal(out.jobId,id);assert.equal(out.queueMessage,"Waiting in queue");
 assert.deepEqual(h.calls.map(c=>c.req.method),["initialize","notifications/initialized","tools/list","tools/call"]);
 assert.ok(h.calls.every(c=>c.url===endpoint&&c.headers.get("Authorization")==="Bearer alice-oauth-token"&&c.redirect==="manual"));
 assert.deepEqual(h.calls.at(-1).req.params,{name:"zsky_generate_video",arguments:{prompt:"A small dog",aspect_ratio:"16:9",duration_seconds:5,mode:"fast"}});
 assert.equal((await h.call(b)).status,409);assert.equal(h.calls.length,4);
});
test("only safe known result media URLs, and explicit provider-reported status",async()=>{
 const h=harness({toolData:{ok:true,status:"completed",job_id:id,kind:"image",result_url:"https://zsky.ai/media/generations/"+id+".webp",secret:"should-not-return"}});await h.seed();
 const r=await h.call(h.body("status",{job_id:id})),out=await r.json();assert.equal(r.status,200);assert.equal(out.resultUrl,"https://zsky.ai/media/generations/"+id+".webp");assert.ok(!JSON.stringify(out).includes("should-not-return"));
 for(const url of ["https://evil.example/a.mp4","https://zsky.ai@evil.example/media/generations/"+id+".mp4","https://zsky.ai/media/generations/"+id+".mp4?token=abc","javascript:alert(1)"])assert.equal(h.api.mcpZSkyMediaUrl(url),null);
 assert.throws(()=>h.api.mcpZSkyInput(h.body("video",{prompt:"hello",aspect_ratio:"16:9",duration_seconds:10})));
});
