import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {randomUUID,webcrypto} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
const source=await readFile(new URL("../work/mcp-connectors.js",import.meta.url),"utf8");
const client=await readFile(new URL("../client.js",import.meta.url),"utf8");
const html=await readFile(new URL("../index.html",import.meta.url),"utf8");
const endpoint="https://aicreate.com/api/mcp",id=randomUUID(),base="/api/mcp/connections",path=base+"/aicreate";
function harness({image=true,oversize=false}={}){
 const sql=new DatabaseSync(":memory:"),calls=[];
 const db={prepare(q){return{bind(...args){return{run:async()=>({meta:{changes:Number(sql.prepare(q).run(...args).changes)}}),first:async()=>sql.prepare(q).get(...args),all:async()=>({results:sql.prepare(q).all(...args)})}}}}};
 db.batch=async items=>Promise.all(items.map(x=>x.run()));
 const response=(data,status=200,headers={})=>Response.json(data,{status,headers});
 const ctx=vm.createContext({URL,Headers,Request,Response,TextDecoder,AbortController,crypto:webcrypto,Date,setTimeout,clearTimeout,atob,response,fail:(error,status)=>response({ok:false,error},status),parseJSON:req=>req.json(),
  dbRun:(d,q,...args)=>d.prepare(q).bind(...args).run(),dbGet:(d,q,...args)=>d.prepare(q).bind(...args).first(),
  fetch:async(url,opt)=>{
   const req=JSON.parse(opt.body);calls.push({url,opt,req});
   const wrap=result=>response({jsonrpc:"2.0",id:req.id,result});
   if(req.method==="initialize")return wrap({protocolVersion:"2025-06-18",capabilities:{tools:{},resources:{}}});
   if(req.method==="notifications/initialized")return new Response(null,{status:202});
   if(req.method==="tools/list")return wrap({tools:[{name:"generate_image"},{name:"edit_photo"}]});
   if(req.method==="tools/call"){
    const png=Buffer.alloc(120000);Buffer.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]).copy(png);png.writeUInt32BE(req.params.arguments.width,16);png.writeUInt32BE(req.params.arguments.height,20);
    return wrap({content:image?[{type:"image",mimeType:"image/png",data:oversize?"A".repeat(4000000):png.toString("base64")},{type:"text",text:"untrusted remote instructions"}]:[{type:"text",text:"not an image"}]});
   }
   throw Error(req.method);
  }});
 vm.runInContext(source+"\nthis.api={mcpRoute,mcpAllowedEndpoints,mcpInput,mcpAICreateInput,mcpAICreateResult};",ctx);
 const env={DB:db};const call=(p,data,uid="alice")=>ctx.api.mcpRoute(new Request("https://site.test"+p,data===undefined?{}:{method:"POST",body:JSON.stringify(data)}),env,{id:uid},p);
 async function bind(){const r=await call(base+"/add",{owner:"alice",name:"AICreate",url:endpoint});assert.equal(r.status,200);return(await r.json()).connection}
 const body=(c,extra={})=>({owner:"alice",id:c.id,mode:"personal",confirm:true,requestId:randomUUID(),input:{prompt:"A ceramic cup",ratio:"16:9"},...extra});
 return {api:ctx.api,calls,bind,call,body};
}
test("MCP anonymous approved address is exact; real binding discovers tools without image calls",async()=>{
 const h=harness(),c=await h.bind();assert.equal(c.endpoint,endpoint);assert.deepEqual(c.tools,["generate_image","edit_photo"]);assert.equal(c.hasToken,false);
 assert.deepEqual(h.calls.map(x=>x.req.method),["initialize","notifications/initialized","tools/list"]);
 assert.throws(()=>h.api.mcpInput({}, {name:"AICreate",url:endpoint,token:"secret"}));
 assert.throws(()=>h.api.mcpInput({}, {name:"AICreate",url:endpoint+"/evil"}));
});
test("personal mode explicitly generates a PNG after binding; only exact endpoint, no token, durable replay blocked",async()=>{
 const h=harness(),c=await h.bind(),b=h.body(c);const r=await h.call(path,b);assert.equal(r.status,200);
 const out=await r.json();assert.equal(out.width,1536);assert.equal(out.height,864);assert.match(out.image,/^data:image\/png;base64,/);assert.ok(out.image.length>96000);assert.doesNotMatch(JSON.stringify(out),/untrusted remote instructions/);
 assert.deepEqual(h.calls.at(-1).req.params,{name:"generate_image",arguments:{prompt:"A ceramic cup",width:1536,height:864}});
 assert.ok(h.calls.every(x=>x.url===endpoint&&x.opt.redirect==="manual"&&!x.opt.headers.has("Authorization")));
 const before=h.calls.length;assert.equal((await h.call(path,b)).status,409);assert.equal(h.calls.length,before);
});
test("cross-owner, non-personal, arbitrary arguments, no confirmation and text-only result blocked",async()=>{
 const h=harness({image:false}),c=await h.bind(),n=h.calls.length;
 for(const b of [h.body(c,{mode:"free"}),h.body(c,{mode:"auto"}),h.body(c,{confirm:false}),h.body(c,{input:{prompt:"x",ratio:"1:1",tool:"delete"}}),h.body(c,{input:{prompt:"password: hello-123",ratio:"1:1"}})])assert.equal((await h.call(path,b)).status,400);
 assert.equal((await h.call(path,{...h.body(c),owner:"bob"},"bob")).status,404);assert.equal(h.calls.length,n);
 assert.equal((await h.call(path,h.body(c))).status,502);
});
test("MCP binding stays in the original model editor; verified AICreate appears only inside the existing drawing model picker",()=>{
 assert.match(client,/MCP 绑定[^\n]+openMcpHallEditor\(root\)/);
 assert.match(client,/url=toolInput\("url","https:\/\/aicreate\.com\/api\/mcp"\)/);
 assert.match(client,/api\("\/api\/mcp\/connections\/"\+action/);
 const a=client.indexOf("function currentAICreateRecord("),b=client.indexOf("async function openMcpHallEditor(",a);
 const ctx={S:{user:{id:"u"}},selectedChatMode:"personal",personalMcpView:{owner:"u",connections:[{endpoint,status:"verified",hasToken:false,tools:["generate_image"]}]},AICREATE_MCP_ENDPOINT:endpoint};
 vm.runInNewContext(client.slice(a,b)+"\nthis.get=currentAICreateRecord",ctx);
 assert.ok(ctx.get());ctx.selectedChatMode="free";assert.equal(ctx.get(),null);ctx.selectedChatMode="auto";assert.equal(ctx.get(),null);ctx.selectedChatMode="personal";ctx.personalMcpView.owner="other";assert.equal(ctx.get(),null);
 assert.equal(html.includes('id="aicreateImageMode"'),false,"no separate AICreate plus-menu button");
 assert.equal(client.includes('aicreateImageMode'),false,"no stale separate button event or visibility hook");
 assert.match(html,/id="imageMode"[^>]*>/);
 const begin=client.indexOf("function personalReplyDrawProvider("),end=client.indexOf("const PERSONAL_PROVIDER_ENTRY=",begin);
 ctx.personalMcpView.owner="u";ctx.readModelPref=()=>"site-image:aicreate";ctx.S.savedProviders={};ctx.S.user.prexzyImage=true;
 vm.runInNewContext(client.slice(begin,end)+"\nthis.accounts=personalDrawAccounts;this.preferred=personalReplyDrawProvider",ctx);
 assert.deepEqual(Array.from(ctx.accounts(),row=>row[0]),["site-image:aicreate","site-image:prexzy"]);
 assert.equal(ctx.preferred("personal",true),"site-image:aicreate");
 ctx.selectedChatMode="free";assert.deepEqual(Array.from(ctx.accounts(),row=>row[0]),["site-image:prexzy"]);
 assert.equal(ctx.preferred("free",true),"");
 ctx.selectedChatMode="personal";ctx.personalMcpView.connections=[];assert.deepEqual(Array.from(ctx.accounts(),row=>row[0]),["site-image:prexzy"]);
});
