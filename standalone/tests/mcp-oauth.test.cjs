const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {DatabaseSync}=require("node:sqlite"),{createHash,webcrypto}=require("node:crypto");
const read=name=>fs.readFileSync(path.join(__dirname,"..","work",name),"utf8");
const ORIGIN="https://aigzt.youxuansi.online",ENDPOINT="https://mcp.linear.app/mcp",ISSUER="https://mcp.linear.app",START="/api/mcp/oauth/start",CALLBACK="/api/mcp/oauth/callback",TOKEN="fixture-secret-Bearer";
function setup(){
 const db=new DatabaseSync(":memory:");db.exec("PRAGMA foreign_keys=ON");
 const D1={prepare(sql){return {bind(...args){
  const execute=()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}});
  return {first:async()=>db.prepare(sql).get(...args)??null,all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>execute(),execute};
 }}},async batch(items){db.exec("BEGIN");try{const results=items.map(x=>x.execute());db.exec("COMMIT");return results}catch(e){db.exec("ROLLBACK");throw e}}};
 const env={DB:D1,AIGZT_MCP_ALLOWED_ENDPOINTS:JSON.stringify([{url:ENDPOINT,auth:"bearer"}])},calls=[],detects=[];
 const state={tokenResponse:()=>Response.json({access_token:TOKEN,token_type:"Bearer",expires_in:3600,scope:"read",refresh_token:"do-not-save"})};
 const sha=async value=>createHash("sha256").update(value).digest("hex");
 const key=webcrypto.subtle.importKey("raw",new Uint8Array(32),{name:"AES-GCM"},false,["encrypt","decrypt"]);
 const enc=value=>new TextEncoder().encode(value);
 const context={console,Response,URL,URLSearchParams,TextDecoder,TextEncoder,Request,Headers,AbortController,setTimeout,clearTimeout,Date,crypto:webcrypto,btoa,sha,
  dbGet:(d,s,...args)=>d.prepare(s).bind(...args).first(),dbRun:(d,s,...args)=>d.prepare(s).bind(...args).run(),
  response:(body,status=200,headers)=>Response.json(body,{status,headers}),fail:(msg,status)=>Response.json({ok:false,error:msg},{status}),
  parseJSON:req=>req.json(),
  protectKey:async(e,id,purpose,value)=>{
   const iv=webcrypto.getRandomValues(new Uint8Array(12));
   const ciphertext=await webcrypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:enc(id+"|"+purpose)},await key,enc(value));
   return {iv:Buffer.from(iv).toString("hex"),ciphertext:Buffer.from(ciphertext).toString("base64")};
  },
  revealKey:async(e,id,purpose,iv,ciphertext)=>new TextDecoder().decode(await webcrypto.subtle.decrypt({name:"AES-GCM",iv:Buffer.from(iv,"hex"),additionalData:enc(id+"|"+purpose)},await key,Buffer.from(ciphertext,"base64"))),
  fetch:async(url,opts)=>{calls.push({url,opts});return state.tokenResponse()}
 };
 vm.runInNewContext(read("mcp-connectors.js")+read("mcp-oauth.js")+
  '\nmcpDetect=async (endpoint,token)=>{fixtureDetects.push([endpoint.url,token]);return {protocol:"2025-11-25",capabilities:["tools"],tools:["list_issues"],truncated:false}};this.entry={mcpOauthRoute,mcpOAuthConnectionMeta,mcpOAuthDecorateConnections,mcpOAuthRemoveState,mcpOAuthAvailable};',{...context,fixtureDetects:detects, get entry(){return context.entry},set entry(v){context.entry=v}});
 const cookie=(session)=>"aigzt_session="+session.repeat(64);
 const user=id=>id?{id}:null;
 const start=(url=ENDPOINT,id="owner",session="a")=>context.entry.mcpOauthRoute(new Request(ORIGIN+START,{method:"POST",headers:{cookie:cookie(session)},body:JSON.stringify({url,owner:id,name:url==="https://zsky.ai/mcp"?"ZSky":"Linear",accept:true,...(url==="https://zsky.ai/mcp"?{mode:"personal"}:{})})}),env,user(id),START);
 const callback=(o={},id="owner",session="a")=>{
  const p=new URLSearchParams({code:"fixture-auth-code",iss:ISSUER,...o});
  return context.entry.mcpOauthRoute(new Request(ORIGIN+CALLBACK+"?"+p,{headers:{cookie:cookie(session)}}),env,user(id),CALLBACK);
 };
 const launch=async(url=ENDPOINT)=>{const r=await start(url);assert.equal(r.status,200);return new URL((await r.json()).authorizeUrl)};
 return {db,env,entry:context.entry,state,calls,detects,start,callback,launch,...context};
}
test("reviewed Linear uses fixed redirect, RFC 8707 resource, read-only consent, and actual PKCE S256",async()=>{
 const x=setup(),u=await x.launch(),p=u.searchParams,nonce=p.get("state");
 assert.equal(u.origin+u.pathname,ISSUER+"/authorize");assert.equal(p.get("response_type"),"code");
 assert.equal(p.get("redirect_uri"),ORIGIN+CALLBACK);assert.equal(p.get("client_id"),ORIGIN+"/.well-known/mcp-oauth-client.json");
 assert.equal(p.get("scope"),"read");assert.equal(p.get("resource"),ENDPOINT);assert.equal(p.get("code_challenge_method"),"S256");
 const flow=x.db.prepare("SELECT * FROM imai_mcp_oauth_flows").get();
 assert.notEqual(flow.state_hash,nonce);
 assert.equal((await x.callback({state:nonce})).headers.get("location"),"/?mcpAuth=ok");
 const request=x.calls[0];assert.equal(request.url,ISSUER+"/token");assert.equal(request.opts.redirect,"manual");
 assert.equal(request.opts.body.get("resource"),ENDPOINT);
 const verifier=request.opts.body.get("code_verifier");
 assert.equal(createHash("sha256").update(verifier).digest("base64url"),p.get("code_challenge"));assert.ok(!flow.verifier_ciphertext.includes(verifier));
 const stored=x.db.prepare("SELECT * FROM imai_mcp_connections").get();
 assert.ok(!stored.ciphertext.includes(TOKEN));assert.ok(!JSON.stringify(stored).includes("do-not-save"));
 assert.equal(await x.revealKey(x.env,"owner","mcp:"+stored.id+":"+ENDPOINT,stored.iv,stored.ciphertext),TOKEN);
 await assert.rejects(x.revealKey(x.env,"other","mcp:"+stored.id+":"+ENDPOINT,stored.iv,stored.ciphertext));
 await assert.rejects(x.revealKey(x.env,"owner","mcp:"+stored.id+":https://different-provider.net/mcp",stored.iv,stored.ciphertext));
 assert.deepEqual(JSON.parse(JSON.stringify(x.detects)),[[ENDPOINT,TOKEN]]);
});
test("state is bound to owner and session, consumed exactly once, and rejects a different issuer",async()=>{
 const x=setup(),nonce=(await x.launch()).searchParams.get("state");
 assert.equal((await x.callback({state:nonce},"different")).headers.get("location"),"/?mcpAuth=failed");
 assert.equal((await x.callback({state:nonce},"owner","b")).headers.get("location"),"/?mcpAuth=failed");
 assert.equal(x.calls.length,0);
 const both=await Promise.all([x.callback({state:nonce}),x.callback({state:nonce})]);
 assert.deepEqual(both.map(r=>r.headers.get("location")).sort(),["/?mcpAuth=failed","/?mcpAuth=ok"]);
 assert.equal(x.calls.length,1);
 const y=setup(),other=(await y.launch()).searchParams.get("state");
 assert.equal((await y.callback({state:other,iss:"https://different-provider.net"})).headers.get("location"),"/?mcpAuth=failed");
 assert.equal((await y.callback({state:other})).headers.get("location"),"/?mcpAuth=failed");
 assert.equal(y.calls.length,0);
});
test("expired state or withdrawn allowlist and public endpoints cannot exchange codes",async()=>{
 const x=setup(),nonce=(await x.launch()).searchParams.get("state");
 x.db.exec("UPDATE imai_mcp_oauth_flows SET expires_at=0");
 assert.equal((await x.callback({state:nonce})).headers.get("location"),"/?mcpAuth=failed");
 assert.equal((await x.start("https://api.you.com/mcp/free")).status,400);
 assert.equal((await x.start("https://mcp.linear.app/mcp/")).status,400);
 assert.equal(x.entry.mcpOAuthAvailable(x.env,ENDPOINT),true);
 const y=setup(),custom="https://connector.reviewed-provider.net/mcp",issuer="https://oauth.reviewed-provider.net";
 y.env.AIGZT_MCP_ALLOWED_ENDPOINTS=JSON.stringify([{url:custom,auth:"bearer"}]);
 y.env.AIGZT_MCP_OAUTH_CLIENTS=JSON.stringify([{resource:custom,issuer,authorizationEndpoint:issuer+"/authorize",tokenEndpoint:issuer+"/token",clientId:"reviewed-client",scopes:["read"],requireIssuer:true}]);
 const withdrawn=(await y.launch(custom)).searchParams.get("state");
 delete y.env.AIGZT_MCP_ALLOWED_ENDPOINTS;
 assert.equal((await y.callback({state:withdrawn,iss:issuer})).headers.get("location"),"/?mcpAuth=failed");
 assert.equal(x.calls.length+y.calls.length,0);
});
test("token redirects and excessive scopes fail closed, with no credential leaks",async()=>{
 for(const bad of [
  ()=>new Response(null,{status:302,headers:{location:"https://different-provider.net"}}),
  ()=>Response.json({access_token:TOKEN,token_type:"Bearer",expires_in:3600,scope:"read write"}),
  ()=>Response.json({access_token:TOKEN,token_type:"Bearer",scope:"read"})
 ]){
  const x=setup();x.state.tokenResponse=bad;
  const nonce=(await x.launch()).searchParams.get("state"),r=await x.callback({state:nonce});
  assert.equal(r.headers.get("location"),"/?mcpAuth=failed");assert.equal(r.headers.get("referrer-policy"),"no-referrer");
  assert.equal(await r.text(),"");assert.equal(x.calls.length,1);assert.equal(x.detects.length,0);
  assert.equal(x.db.prepare("SELECT COUNT(*) c FROM imai_mcp_connections").get().c,0);
 }
});
test("OAuth expiry metadata is owner- and credential-bound; removal clears metadata",async()=>{
 const x=setup(),nonce=(await x.launch()).searchParams.get("state");
 assert.equal((await x.callback({state:nonce})).headers.get("location"),"/?mcpAuth=ok");
 const conn=x.db.prepare("SELECT * FROM imai_mcp_connections").get();
 assert.equal((await x.entry.mcpOAuthConnectionMeta(x.env,conn,"owner")).expired,false);
 assert.equal(await x.entry.mcpOAuthConnectionMeta(x.env,conn,"different"),null);
 assert.equal(await x.entry.mcpOAuthConnectionMeta(x.env,{...conn,ciphertext:"manual-replacement"},"owner"),null);
 x.db.exec("UPDATE imai_mcp_oauth_tokens SET expires_at=0");
 assert.equal((await x.entry.mcpOAuthDecorateConnections(x.env,[conn],"owner"))[0].expired,true);
 x.db.exec("DELETE FROM imai_mcp_connections");
 assert.equal(x.db.prepare("SELECT COUNT(*) c FROM imai_mcp_oauth_tokens").get().c,0);
});

test("ZSky uses its dedicated HTTPS client metadata and owner-bound PKCE generation scope",async()=>{
 const x=setup(),resource="https://zsky.ai/mcp";
 x.state.tokenResponse=()=>Response.json({access_token:TOKEN,token_type:"Bearer",expires_in:3600,scope:"zsky:generate",refresh_token:"do-not-save"});
 const u=await x.launch(resource),p=u.searchParams;
 assert.equal(u.origin+u.pathname,"https://mcp.zsky.ai/authorize");
 assert.equal(p.get("client_id"),ORIGIN+"/.well-known/zsky-mcp-oauth-client.json");
 assert.equal(p.get("resource"),resource);assert.equal(p.get("scope"),"zsky:generate");assert.equal(p.get("code_challenge_method"),"S256");
 const result=await x.callback({state:p.get("state"),iss:"https://mcp.zsky.ai"});
 assert.equal(result.headers.get("location"),"/?mcpAuth=ok");
 assert.equal(x.calls[0].url,"https://mcp.zsky.ai/token");
 assert.equal(x.calls[0].opts.body.get("resource"),resource);
 const stored=x.db.prepare("SELECT * FROM imai_mcp_connections WHERE endpoint=?").get(resource);
 assert.ok(stored.ciphertext&&!stored.ciphertext.includes(TOKEN));
 assert.equal(await x.revealKey(x.env,"owner","mcp:"+stored.id+":"+resource,stored.iv,stored.ciphertext),TOKEN);
});

test("ZSky callback reports safe stage, never code or token, without relaxing issuer or token validation",async()=>{
 const resource="https://zsky.ai/mcp",issuer="https://mcp.zsky.ai";
 for(const [make,expected] of [[()=>new Response(null,{status:400}),"token-http-400"],[()=>Response.json({access_token:TOKEN,token_type:"Bearer",scope:"zsky:generate"}),"token-expiry"],[()=>Response.json({access_token:TOKEN,token_type:"Bearer",expires_in:3600,scope:"zsky:generate excessive"}),"token-scope"]]){
  const x=setup();x.state.tokenResponse=make;const state=(await x.launch(resource)).searchParams.get("state");
  const reply=await x.callback({state,iss:issuer});assert.equal(reply.headers.get("location"),"/?mcpAuth=failed-zsky-"+expected);
  assert.equal(x.detects.length,0);assert.equal(x.db.prepare("SELECT COUNT(*) c FROM imai_mcp_connections").get().c,0);
 }
 const x=setup();const state=(await x.launch(resource)).searchParams.get("state");
 assert.equal((await x.callback({state,iss:"https://wrong.test"})).headers.get("location"),"/?mcpAuth=failed-zsky-issuer-mismatch");assert.equal(x.calls.length,0);
});
