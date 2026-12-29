// Reviewed MCP endpoints only. No discovery-directed redirects, DCR, dynamic client secrets, or refresh tokens.
const MCP_OAUTH_CLIENT_URL="https://aigzt.youxuansi.online/.well-known/mcp-oauth-client.json";
const MCP_OAUTH_CALLBACK="https://aigzt.youxuansi.online/api/mcp/oauth/callback";
const MCP_OAUTH_LINEAR=Object.freeze({resource:"https://mcp.linear.app/mcp",issuer:"https://mcp.linear.app",authorizationEndpoint:"https://mcp.linear.app/authorize",tokenEndpoint:"https://mcp.linear.app/token",clientId:MCP_OAUTH_CLIENT_URL,scopes:["read"],requireIssuer:true});
const MCP_OAUTH_ZSKY_CLIENT="https://aigzt.youxuansi.online/.well-known/zsky-mcp-oauth-client.json";
const MCP_OAUTH_ZSKY=Object.freeze({resource:"https://zsky.ai/mcp",issuer:"https://mcp.zsky.ai",authorizationEndpoint:"https://mcp.zsky.ai/authorize",tokenEndpoint:"https://mcp.zsky.ai/token",clientId:MCP_OAUTH_ZSKY_CLIENT,scopes:["zsky:generate"],requireIssuer:true});
const MCP_OAUTH_FLOW_TTL=600000,MCP_OAUTH_START_GAP=15000;
const MCP_OAUTH_SCHEMA=new WeakMap();
const MCP_OAUTH_NONCE=/^[A-Za-z0-9_-]{43}$/;
const MCP_OAUTH_TOKEN=/^[A-Za-z0-9._~+\/=-]{1,4096}$/;
const MCP_OAUTH_SCOPE=/^[A-Za-z0-9:_./-]{1,80}$/;
function mcpOAuthConfigs(env){
 const reviewed=mcpAllowedEndpoints(env),allowed=new Map();
 let extra;try{extra=JSON.parse(String(env.AIGZT_MCP_OAUTH_CLIENTS||"[]").slice(0,24000))}catch{}
 for(const raw of [MCP_OAUTH_LINEAR,MCP_OAUTH_ZSKY,...(Array.isArray(extra)?extra.slice(0,24):[])]){
  if(!raw||typeof raw!=="object")continue;
  const {resource,issuer,authorizationEndpoint,tokenEndpoint,clientId,scopes}=raw;
  if(allowed.has(resource)||reviewed.get(resource)?.auth!=="bearer"||resource!==mcpCanonicalEndpoint(resource)||
    typeof issuer!=="string"||!mcpCanonicalEndpoint(issuer.endsWith("/")?issuer:issuer+"/")||
    authorizationEndpoint!==mcpCanonicalEndpoint(authorizationEndpoint)||tokenEndpoint!==mcpCanonicalEndpoint(tokenEndpoint)||
    !authorizationEndpoint||!tokenEndpoint||authorizationEndpoint===tokenEndpoint||authorizationEndpoint===resource||tokenEndpoint===resource||
    new URL(authorizationEndpoint).origin!==new URL(issuer).origin||new URL(tokenEndpoint).origin!==new URL(issuer).origin||
    typeof clientId!=="string"||!/^[!-~]{1,512}$/.test(clientId)||
    !Array.isArray(scopes)||scopes.length<1||scopes.length>12||!scopes.every(s=>typeof s==="string"&&MCP_OAUTH_SCOPE.test(s)))continue;
  allowed.set(resource,{resource,issuer,authorizationEndpoint,tokenEndpoint,clientId,scopes:[...new Set(scopes)].sort(),requireIssuer:true});
 }
 return allowed;
}
function mcpOAuthAvailable(env,url){return mcpOAuthConfigs(env).has(url)}
function mcpOAuthBase64(bytes){return btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function mcpOAuthNonce(){return mcpOAuthBase64(crypto.getRandomValues(new Uint8Array(32)))}
async function mcpOAuthChallenge(verifier){return mcpOAuthBase64(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier))))}
async function mcpOAuthSession(req){
 const cookie=req.headers.get("cookie")||"",sid=cookie.match(/(?:^|;\s*)aigzt_session=([a-f0-9]{64})(?:;|$)/)?.[1];
 if(!sid)throw mcpError("MCP_OAUTH_SESSION","请重新登录再授权连接器",401);
 return sha("mcp-oauth-session:"+sid);
}
async function mcpOAuthSchema(db){
 let pending=MCP_OAUTH_SCHEMA.get(db);
 if(!pending){
  pending=db.batch([
   db.prepare("CREATE TABLE IF NOT EXISTS imai_mcp_oauth_flows (state_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL,session_tag TEXT NOT NULL,endpoint TEXT NOT NULL,name TEXT NOT NULL,pin TEXT NOT NULL,verifier_iv TEXT NOT NULL,verifier_ciphertext TEXT NOT NULL,prior_id TEXT,prior_token_tag TEXT,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,UNIQUE(user_id,endpoint))").bind(),
   db.prepare("CREATE INDEX IF NOT EXISTS imai_mcp_oauth_flows_expiry ON imai_mcp_oauth_flows(expires_at)").bind(),
   db.prepare("CREATE TABLE IF NOT EXISTS imai_mcp_oauth_tokens (user_id TEXT NOT NULL,connection_id TEXT NOT NULL,endpoint TEXT NOT NULL,token_tag TEXT NOT NULL,expires_at INTEGER NOT NULL,PRIMARY KEY(user_id,connection_id),FOREIGN KEY(user_id,connection_id) REFERENCES imai_mcp_connections(user_id,id) ON DELETE CASCADE)").bind()
  ]);
  MCP_OAUTH_SCHEMA.set(db,pending);pending.catch(()=>MCP_OAUTH_SCHEMA.delete(db));
 }
 await pending;
}
async function mcpOAuthConnectionMeta(env,row,userId){
 if(!row?.id||!row.endpoint||!row.ciphertext)return null;
 if(!userId)return null;
 await mcpOAuthSchema(env.DB);
 const meta=await dbGet(env.DB,"SELECT token_tag,expires_at FROM imai_mcp_oauth_tokens WHERE user_id=? AND connection_id=? AND endpoint=?",userId,row.id,row.endpoint);
 if(!meta||meta.token_tag!==await sha(row.ciphertext))return null;
 return {authMode:"oauth",expiresAt:meta.expires_at,expired:meta.expires_at<=Date.now()};
}
async function mcpOAuthDecorateConnections(env,rows,userId){
 if(!userId||!rows.some(row=>row?.ciphertext))return rows.map(()=>null);
 await mcpOAuthSchema(env.DB);
 const list=(await env.DB.prepare("SELECT connection_id,endpoint,token_tag,expires_at FROM imai_mcp_oauth_tokens WHERE user_id=? LIMIT 12").bind(userId).all()).results||[];
 const byId=new Map(list.map(meta=>[meta.connection_id,meta]));
 return Promise.all(rows.map(async row=>{
  const meta=byId.get(row?.id);
  if(!row?.ciphertext||!meta||meta.endpoint!==row.endpoint||meta.token_tag!==await sha(row.ciphertext))return null;
  return {authMode:"oauth",expiresAt:meta.expires_at,expired:meta.expires_at<=Date.now()};
 }));
}
async function mcpOAuthRemoveState(env,userId,endpoint){
 await mcpOAuthSchema(env.DB);
 await dbRun(env.DB,"DELETE FROM imai_mcp_oauth_flows WHERE user_id=? AND endpoint=?",userId,endpoint);
}
async function mcpOAuthStart(req,env,uid){
 const db=env.DB,sessionTag=await mcpOAuthSession(req),b=await parseJSON(req,8000);
 if(b?.owner!==uid)throw mcpError("MCP_OWNER_CHANGED","账号已切换，请重新打开连接器后操作",409);
 const cfg=mcpOAuthConfigs(env).get(b?.url);
 if(!cfg||b.accept!==true||(cfg.resource===MCP_ZSKY_ENDPOINT&&b.mode!=="personal"))throw mcpError("MCP_OAUTH_NOT_AVAILABLE","此端点未配置 OAuth，或未确认授权",400);
 const name=typeof b.name==="string"?b.name.trim():"";
 if(!name||name.length>60||/[\u0000-\u001f\u007f]/u.test(name))throw mcpError("MCP_INVALID_NAME","请输入 1–60 字的连接名称",400);
 await mcpEnsureSchema(db);await mcpOAuthSchema(db);
 const prior=await dbGet(db,"SELECT id,ciphertext FROM imai_mcp_connections WHERE user_id=? AND endpoint=?",uid,cfg.resource);
 if(!prior&&(await dbGet(db,"SELECT COUNT(*) AS c FROM imai_mcp_connections WHERE user_id=?",uid))?.c>=MCP_MAX_CONNECTIONS)throw mcpError("MCP_LIMIT","每个账号最多保存 12 个 MCP 连接",409);
 const now=Date.now(),state=mcpOAuthNonce(),verifier=mcpOAuthNonce(),stateHash=await sha(state),pin=await sha(JSON.stringify(cfg)),
  sealed=await protectKey(env,uid,"mcp-oauth:"+cfg.resource+":"+stateHash,verifier);
 // Bound cleanup: never scan or delete unbounded rows during an interactive request.
 await dbRun(db,"DELETE FROM imai_mcp_oauth_flows WHERE state_hash IN (SELECT state_hash FROM imai_mcp_oauth_flows WHERE expires_at<=? LIMIT 64)",now);
 const saved=await dbRun(db,"INSERT INTO imai_mcp_oauth_flows(state_hash,user_id,session_tag,endpoint,name,pin,verifier_iv,verifier_ciphertext,prior_id,prior_token_tag,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id,endpoint) DO UPDATE SET state_hash=excluded.state_hash,session_tag=excluded.session_tag,name=excluded.name,pin=excluded.pin,verifier_iv=excluded.verifier_iv,verifier_ciphertext=excluded.verifier_ciphertext,prior_id=excluded.prior_id,prior_token_tag=excluded.prior_token_tag,created_at=excluded.created_at,expires_at=excluded.expires_at WHERE imai_mcp_oauth_flows.created_at<=?",
  stateHash,uid,sessionTag,cfg.resource,name,pin,sealed.iv,sealed.ciphertext,prior?.id||null,prior?await sha(prior.ciphertext):null,now,now+MCP_OAUTH_FLOW_TTL,now-MCP_OAUTH_START_GAP);
 if(!saved.meta?.changes)throw mcpError("MCP_LOCAL_LIMIT","请至少间隔 15 秒再开始授权",429,15);
 const url=new URL(cfg.authorizationEndpoint);
 url.search=new URLSearchParams({response_type:"code",client_id:cfg.clientId,redirect_uri:MCP_OAUTH_CALLBACK,scope:cfg.scopes.join(" "),state,code_challenge:await mcpOAuthChallenge(verifier),code_challenge_method:"S256",resource:cfg.resource});
 return response({ok:true,authorizeUrl:url.href},200,{"Cache-Control":"no-store","Referrer-Policy":"no-referrer"});
}
async function mcpOAuthToken(cfg,code,verifier){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 let failure="token-network";
 try{
  const res=await fetch(cfg.tokenEndpoint,{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded","accept":"application/json"},body:new URLSearchParams({grant_type:"authorization_code",code,client_id:cfg.clientId,redirect_uri:MCP_OAUTH_CALLBACK,code_verifier:verifier,resource:cfg.resource}),signal:controller.signal,redirect:"manual"});
  failure=res.ok?"token-format":"token-http-"+res.status;
  const limit=24576,type=(res.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();
  if(!res.ok||type!=="application/json"||!res.body||Number(res.headers.get("content-length"))>limit){if(res.body)void res.body.cancel().catch(()=>{});throw Error()}
  const reader=res.body.getReader(),dec=new TextDecoder("utf-8",{fatal:true});
  let size=0,text="";
  try{for(;;){const {done,value}=await reader.read();if(value){size+=value.byteLength;if(size>limit)throw Error();text+=dec.decode(value,{stream:true})}if(done){text+=dec.decode();break}}}
  finally{void reader.cancel().catch(()=>{});reader.releaseLock()}
  const data=JSON.parse(text),token=data?.access_token,life=data?.expires_in;
  failure="token-format";
  if(typeof token!=="string"||!MCP_OAUTH_TOKEN.test(token)||typeof data.token_type!=="string"||data.token_type.toLowerCase()!=="bearer")throw Error();
  failure="token-expiry";
  if(!Number.isSafeInteger(life)||life<1||life>31536000)throw Error();
  failure="token-scope";
  if(Object.hasOwn(data,"scope")&&(typeof data.scope!=="string"||!data.scope.split(/ +/).every(s=>cfg.scopes.includes(s))))throw Error();
  return {token,expiresAt:Date.now()+life*1000};
 }catch{const error=mcpError("MCP_OAUTH_EXCHANGE","OAuth 授权未完成，请发起新的授权",502);if(cfg.resource===MCP_ZSKY_ENDPOINT)error.zskyOAuthStage=controller.signal.aborted?"token-timeout":failure;throw error}
 finally{clearTimeout(timer)}
}
async function mcpOAuthSave(env,uid,flow,cfg,token,expiresAt){
 const db=env.DB,previous=await dbGet(db,"SELECT id,ciphertext FROM imai_mcp_connections WHERE user_id=? AND endpoint=?",uid,cfg.resource);
 if((previous?.id||null)!==flow.prior_id||(previous?await sha(previous.ciphertext):null)!==flow.prior_token_tag)throw mcpError("MCP_CHANGED","授权期间连接已更改",409);
 const id=previous?.id||crypto.randomUUID(),sealed=await protectKey(env,uid,"mcp:"+id+":"+cfg.resource,token);
 await mcpTakeCheck(db,uid,Date.now());
 const endpoint=mcpAllowedEndpoints(env).get(cfg.resource),result=await mcpDetect(endpoint,token),at=Date.now();
 if(expiresAt<=at)throw mcpError("MCP_OAUTH_EXPIRED","OAuth 授权已过期，请重新授权",401);
 const values=[result.protocol,JSON.stringify(result.capabilities),JSON.stringify(result.tools),result.truncated?1:0,at];
 const write=previous?db.prepare("UPDATE imai_mcp_connections SET name=?,iv=?,ciphertext=?,protocol=?,capabilities=?,tools=?,truncated=?,checked_at=?,status='verified' WHERE user_id=? AND id=? AND endpoint=? AND ciphertext=?").bind(flow.name,sealed.iv,sealed.ciphertext,...values,uid,id,cfg.resource,previous.ciphertext):
  db.prepare("INSERT INTO imai_mcp_connections(user_id,id,endpoint,name,iv,ciphertext,protocol,capabilities,tools,truncated,checked_at,status) SELECT ?,?,?,?,?,?,?,?,?,?,?,'verified' WHERE (SELECT COUNT(*) FROM imai_mcp_connections WHERE user_id=?)<12 ON CONFLICT(user_id,endpoint) DO NOTHING").bind(uid,id,cfg.resource,flow.name,sealed.iv,sealed.ciphertext,...values,uid);
 const [written]=await db.batch([write,db.prepare("INSERT INTO imai_mcp_oauth_tokens(user_id,connection_id,endpoint,token_tag,expires_at) SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM imai_mcp_connections WHERE user_id=? AND id=? AND endpoint=? AND ciphertext=?) ON CONFLICT(user_id,connection_id) DO UPDATE SET endpoint=excluded.endpoint,token_tag=excluded.token_tag,expires_at=excluded.expires_at").bind(uid,id,cfg.resource,await sha(sealed.ciphertext),expiresAt,uid,id,cfg.resource,sealed.ciphertext)]);
 if(!written.meta?.changes)throw mcpError("MCP_CHANGED","授权期间连接已更改",409);
}
function mcpOAuthRedirect(result){return new Response(null,{status:303,headers:{Location:"/?mcpAuth="+result,"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}})}
async function mcpOAuthCallback(req,env,uid){
 const db=env.DB,url=new URL(req.url),params=url.searchParams;
 let zsky=false,stage="state";const failed=()=>mcpOAuthRedirect(zsky?"failed-zsky-"+stage:"failed");
 if(url.origin+url.pathname!==MCP_OAUTH_CALLBACK||url.search.length>12000)return mcpOAuthRedirect("failed");
 try{
  const sessionTag=await mcpOAuthSession(req),state=params.get("state");
  if(params.getAll("state").length!==1||!MCP_OAUTH_NONCE.test(state||""))return mcpOAuthRedirect("failed");
  await mcpEnsureSchema(db);await mcpOAuthSchema(db);
  const stateHash=await sha(state);
  // Consume only the current authenticated owner's flow, atomically, before exchanging the code.
  const flow=await dbGet(db,"DELETE FROM imai_mcp_oauth_flows WHERE state_hash=? AND user_id=? AND session_tag=? AND expires_at>? RETURNING endpoint,name,pin,verifier_iv,verifier_ciphertext,prior_id,prior_token_tag",stateHash,uid,sessionTag,Date.now());
  if(!flow)return failed();
  zsky=flow.endpoint===MCP_ZSKY_ENDPOINT;stage="provider-denied";if(params.has("error"))return failed();
  const cfg=mcpOAuthConfigs(env).get(flow.endpoint),code=params.get("code"),iss=params.get("iss");
  stage="client-state";if(!cfg||flow.pin!==await sha(JSON.stringify(cfg)))return failed();
  stage=iss===null?"issuer-missing":"issuer-mismatch";
  if(params.getAll("iss").length>1||(cfg.requireIssuer||iss!==null)&&iss!==cfg.issuer)return failed();
  stage="code";if(params.getAll("code").length!==1||typeof code!=="string"||!/^[\x21-\x7e]{1,4096}$/.test(code))return failed();
  stage="verifier";const verifier=await revealKey(env,uid,"mcp-oauth:"+flow.endpoint+":"+stateHash,flow.verifier_iv,flow.verifier_ciphertext);
  if(!MCP_OAUTH_NONCE.test(verifier))return failed();
  stage="token-network";const {token,expiresAt}=await mcpOAuthToken(cfg,code,verifier);
  stage="verify";await mcpOAuthSave(env,uid,flow,cfg,token,expiresAt);
  return mcpOAuthRedirect("ok");
 }catch(e){
  if(zsky&&typeof e?.zskyOAuthStage==="string"&&/^(?:token-(?:network|timeout|format|expiry|scope)|token-http-[1-5][0-9]{2})$/.test(e.zskyOAuthStage))stage=e.zskyOAuthStage;
  if(zsky&&stage==="verify"&&/^MCP_[A-Z_]+$/.test(e?.code||""))stage="verify-"+e.code.toLowerCase().replace(/_/g,"-");
  return failed();
 }
}
async function mcpOauthRoute(req,env,user,path){
 const uid=user?.id;
 if(!uid)return fail("请先登录独立 AIGZT 账号",401);
 if(path==="/api/mcp/oauth/callback"&&req.method==="GET")return mcpOAuthCallback(req,env,uid);
 if(path!=="/api/mcp/oauth/start"||req.method!=="POST")return fail("路径不存在",404);
 try{
  if(new URL(req.url).origin!==new URL(MCP_OAUTH_CALLBACK).origin)throw mcpError("MCP_OAUTH_ORIGIN","请从 AIGZT 正式站发起授权",400);
  return await mcpOAuthStart(req,env,uid);
 }catch(error){return mcpPublicError(error)}
}
