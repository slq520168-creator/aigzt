// Protocol metadata and explicitly confirmed, fixed public read operations.
// https://modelcontextprotocol.io/specification/2025-11-25/basic/transports
const MCP_ZSKY_ENDPOINT="https://zsky.ai/mcp";
const MCP_AICREATE_ENDPOINT="https://aicreate.com/api/mcp";
const MCP_BUILTIN_ENDPOINTS=Object.freeze([
 {name:"AICreate",url:MCP_AICREATE_ENDPOINT,auth:"public",getUrl:"https://aicreate.com/mcp/"},
 {name:"ZSky",url:MCP_ZSKY_ENDPOINT,auth:"bearer",oauthOnly:true,getUrl:"https://zsky.ai/mcp-setup"},
 {name:"You.com 免费 MCP",url:"https://api.you.com/mcp/free",auth:"public",getUrl:"https://you.com/platform/api-keys"},
 {name:"DeepWiki",url:"https://mcp.deepwiki.com/mcp",auth:"public",getUrl:"https://docs.devin.ai/work-with-devin/deepwiki-mcp"},
 {name:"Microsoft Learn",url:"https://learn.microsoft.com/api/mcp",auth:"public",getUrl:"https://learn.microsoft.com/en-us/training/support/mcp"},
 {name:"Cloudflare 文档",url:"https://docs.mcp.cloudflare.com/mcp",auth:"public",getUrl:"https://developers.cloudflare.com/agents/model-context-protocol/cloudflare/servers-for-cloudflare/"},
 {name:"Hugging Face · 公开模型",url:"https://huggingface.co/mcp",auth:"public",getUrl:"https://huggingface.co/docs/hub/agents-mcp"},
 {name:"GitHub MCP",url:"https://api.githubcopilot.com/mcp/",auth:"bearer",getUrl:"https://github.com/settings/personal-access-tokens/new"},
 {name:"Linear MCP",url:"https://mcp.linear.app/mcp",auth:"bearer",getUrl:"https://linear.app/docs/mcp"},
 {name:"Cloudflare API",url:"https://mcp.cloudflare.com/mcp",auth:"bearer",getUrl:"https://dash.cloudflare.com/profile/api-tokens"},
 {name:"Context7",url:"https://mcp.context7.com/mcp",auth:"bearer",getUrl:"https://context7.com/dashboard"}
]);
const MCP_PUBLIC_READ_TOOLS=new Map([
 ["https://api.you.com/mcp/free","you-search"],
 ["https://mcp.deepwiki.com/mcp","read_wiki_structure"],
 ["https://learn.microsoft.com/api/mcp","microsoft_docs_search"],
 ["https://docs.mcp.cloudflare.com/mcp","search_cloudflare_documentation"],
 ["https://huggingface.co/mcp","hub_repo_details"]
]);
const MCP_CALL_TTL=86400000,MCP_CALL_OUTPUT_LIMIT=12000;
// Obvious secret formats are rejected before egress; callers still must supply public input only.
const MCP_SECRET=/-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:^|[^a-z0-9])(?:gh[pousr]_[a-z0-9_]{12,}|github_pat_[a-z0-9_]{12,}|sk[_-][a-z0-9_-]{16,}|AIza[a-z0-9_-]{24,}|AKIA[a-z0-9]{16}|xox[baprs]-[a-z0-9-]{10,}|eyJ[a-z0-9_-]{12,}\.[a-z0-9_-]{12,}\.[a-z0-9_-]{12,})|(?:api[ _-]?key|client[ _-]?secret|token|password|passwd|authorization|cookie|secret)\s*[:=]\s*[^\s,;]{4,}|Bearer\s+[a-z0-9._~+\/=-]{12,}/i;
const MCP_PAUSED_YOU="https://api.you.com/mcp/free";
function mcpPausedQuota(url){return url===MCP_PAUSED_YOU}
function mcpRequireOpenEndpoint(url){
 if(mcpPausedQuota(url))throw Object.assign(mcpError("MCP_QUOTA_PAUSED","You.com 上次正式搜索被上游拒绝（HTTP 402），已暂停发送请求，不自动付费。",402),{upstreamStatus:402,upstreamCode:"payment_required"});
}
const MCP_REVISIONS=new Set(["2025-11-25","2025-06-18","2025-03-26"]);
const MCP_MAX_BYTES=96000,MCP_MAX_TOOLS=100,MCP_COOLDOWN=30000,MCP_MAX_CONNECTIONS=12;
const MCP_SCHEMA=new WeakMap();
const MCP_ID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const MCP_TOOL_NAME=/^[A-Za-z0-9_.:-]{1,128}$/;
const MCP_CAPABILITIES=["tools","resources","prompts","logging","completions","tasks"];
function mcpError(code,message,status=502,retryAfter=null){return Object.assign(new Error(message),{status,code,retryAfter})}
function mcpCanonicalEndpoint(value){
 if(typeof value!=="string"||value.length>512||!/^[\x21-\x7e]+$/.test(value)||/[?#@%\\]/.test(value))return null;
 let url;try{url=new URL(value)}catch{return null}
 // Exact serialization blocks normalization-based aliases (including dot segments, ports and IDN transforms).
 if(url.protocol!=="https:"||url.href!==value||url.port||url.username||url.password||url.search||url.hash||url.pathname.includes("//")||
  !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(url.hostname)||
  /(?:^|\.)(?:localhost|local|internal|home|lan|test|invalid|onion|example|arpa)$/.test(url.hostname))return null;
 return url.href;
}
function mcpAllowedEndpoints(env){
 const allowed=new Map(MCP_BUILTIN_ENDPOINTS.map(x=>[x.url,x]));
 // Operator-controlled, reviewed exact URLs only; never pass a client-supplied origin directly to fetch.
 let extra;try{extra=JSON.parse(String(env.AIGZT_MCP_ALLOWED_ENDPOINTS||"[]").slice(0,24000))}catch{return allowed}
 if(Array.isArray(extra))for(const x of extra.slice(0,24)){
  const url=mcpCanonicalEndpoint(x?.url);
  if(url&&!allowed.has(url)&&(x.auth==="public"||x.auth==="bearer"))allowed.set(url,{url,auth:x.auth,name:url});
 }
 return allowed;
}
function mcpInput(env,b){
 const endpoint=mcpAllowedEndpoints(env).get(mcpCanonicalEndpoint(b?.url));
 if(!endpoint)throw mcpError("MCP_ENDPOINT_DENIED","地址不在已批准的 MCP 清单中",400);
 if(endpoint.oauthOnly)throw mcpError("MCP_OAUTH_REQUIRED","ZSky 请使用官方个人授权",400);
 const name=typeof b.name==="string"?b.name.trim():"";
 if(!name||name.length>60||/[\u0000-\u001f\u007f]/u.test(name))throw mcpError("MCP_INVALID_NAME","请输入 1–60 字的连接名称",400);
 const token=b.token===undefined?"":b.token;
 if(typeof token!=="string"||token.length>4096||(token&&!/^[A-Za-z0-9._~+\/=-]+$/.test(token)))throw mcpError("MCP_INVALID_TOKEN","令牌格式无效",400);
 if(endpoint.auth==="public"&&token)throw mcpError("MCP_TOKEN_NOT_ALLOWED","此公开端点不会接收任何令牌",400);
 if(endpoint.auth==="bearer"&&(!token||b.accept!==true))throw mcpError("MCP_AUTH_CONSENT_REQUIRED","填写最小权限令牌并确认仅发送至该端点",400);
 return {endpoint,name,token};
}
// Diagnostics are fixed enums only: never expose upstream messages, data, URLs or headers.
const MCP_DIAG_PHASE=new Set(["initialize","initialized","tools/list","tools/call"]);
const MCP_RPC_CODE=new Map([[-32700,"rpc_parse_error"],[-32600,"rpc_invalid_request"],[-32601,"rpc_method_not_found"],[-32602,"rpc_invalid_params"],[-32603,"rpc_internal_error"]]);
const MCP_DIAG_CODE=new Set([...MCP_RPC_CODE.values(),"rpc_error","invalid_result","response_too_large","missing_body","unsupported_media_type","invalid_utf8","unmatched_response","invalid_notification_status","invalid_session_id","unsupported_version","invalid_capabilities","invalid_tool_list","invalid_tool_name","invalid_cursor","tool_not_present","tool_reported_error","invalid_tool_output","empty_tool_output","output_blocked","payment_required","timeout","network"]);
function mcpResponseError(code,message,upstreamCode){
 return Object.assign(mcpError(code,message),{upstreamCode});
}
function mcpPublicError(e){
 const known=typeof e?.code==="string"&&e.code.startsWith("MCP_")&&[400,401,402,403,404,409,429,502,504].includes(e.status);
 if(!known)return response({ok:false,error:"MCP 连接处理失败，请稍后再试",code:"MCP_FAILED"},502);
 const phase=MCP_DIAG_PHASE.has(e.phase)?e.phase:null;
 const upstreamStatus=Number.isInteger(e.upstreamStatus)&&e.upstreamStatus>=200&&e.upstreamStatus<=599?e.upstreamStatus:null;
 const upstreamCode=MCP_DIAG_CODE.has(e.upstreamCode)?e.upstreamCode:null;
 const retryAfter=Number.isInteger(e.retryAfter)&&e.retryAfter>0&&e.retryAfter<=86400?e.retryAfter:null;
 return response({ok:false,error:e.message,code:e.code,...(phase?{phase}:{}),...(upstreamStatus?{upstreamStatus}:{}),...(upstreamCode?{upstreamCode}:{}),...(retryAfter?{retryAfter}:{})},e.status,retryAfter?{"Retry-After":String(retryAfter)}:{});
}
function mcpUpstreamStatus(res){
 if(res.status>=300&&res.status<400)throw mcpError("MCP_REDIRECT","端点返回重定向，已阻止转发",502);
 if(res.status===401||res.status===403)throw mcpError("MCP_AUTH_REQUIRED","服务要求有效授权或 OAuth；本站仅支持手动 Bearer 令牌，不会跟随授权链接",401);
 if(res.status===402){
  const raw=res.headers.get("retry-after")||"",n=/^\d{1,6}$/.test(raw)?Number(raw):0;
  throw Object.assign(mcpError("MCP_PAYMENT_REQUIRED","上游拒绝本次免费 MCP 调用（HTTP 402）。本站不会自动付费或改走付费接口。",402,n>0&&n<=86400?n:null),{upstreamCode:"payment_required"});
 }
 if(res.status===429){
  const raw=res.headers.get("retry-after")||"",n=/^\d{1,6}$/.test(raw)?Number(raw):0;
  throw mcpError("MCP_RATE_LIMITED","服务商限流，请稍后重新检测",429,n&&Math.min(n,86400)||null);
 }
 if(!res.ok)throw mcpError("MCP_UPSTREAM","MCP 上游未确认请求成功",502);
}
async function mcpReadReply(res,id,maxBytes=MCP_MAX_BYTES){
 const type=(res.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();
 const declared=Number(res.headers.get("content-length"));
 if(declared>maxBytes)throw mcpResponseError("MCP_BAD_RESPONSE","MCP 响应格式或大小无效","response_too_large");
 if(!res.body)throw mcpResponseError("MCP_BAD_RESPONSE","MCP 响应格式或大小无效","missing_body");
 if(type!=="application/json"&&type!=="text/event-stream")throw mcpResponseError("MCP_BAD_RESPONSE","MCP 响应格式或大小无效","unsupported_media_type");
 const reader=res.body.getReader(),decode=new TextDecoder("utf-8",{fatal:true});let n=0,buf="",dataLines=[];
 function match(raw){let item;try{item=JSON.parse(raw)}catch{return null}
  return item&&!Array.isArray(item)&&item.jsonrpc==="2.0"&&item.id===id?item:null;
 }
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(value){n+=value.byteLength;if(n>maxBytes)throw mcpResponseError("MCP_BAD_RESPONSE","MCP 响应超过大小限制","response_too_large")}
   try{buf+=decode.decode(value,{stream:!done})}catch{throw mcpResponseError("MCP_BAD_RESPONSE","MCP 响应编码无效","invalid_utf8")}
   if(type==="text/event-stream"){
    let newline;while((newline=buf.indexOf("\n"))>=0){
     const line=buf.slice(0,newline).replace(/\r$/,"");buf=buf.slice(newline+1);
     if(!line){if(dataLines.length){const v=match(dataLines.join("\n"));if(v)return v;dataLines=[]}}
     else if(line.startsWith("data:"))dataLines.push(line.slice(5).replace(/^ /,""));
    }
   }
   if(done){const v=type==="application/json"?match(buf):dataLines.length&&match(dataLines.join("\n"));if(v)return v;break}
  }
 }finally{void reader.cancel().catch(()=>{});reader.releaseLock()}
 throw mcpResponseError("MCP_BAD_RESPONSE","未收到匹配的 MCP 协议响应","unmatched_response");
}
async function mcpDetect(endpoint,token,selected=null){
 mcpRequireOpenEndpoint(endpoint.url);
 const aicreate=endpoint.url===MCP_AICREATE_ENDPOINT;
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),aicreate?(selected?80000:25000):12000);
 let revision="",sessionId="",seq=0,phase=null,upstreamStatus=null;
 async function request(method,params,notification=false){
  phase=notification?"initialized":method;upstreamStatus=null;
  const id=notification?undefined:++seq;
  const headers=new Headers({"Content-Type":"application/json","Accept":"application/json, text/event-stream","Mcp-Method":method});
  if(token)headers.set("Authorization","Bearer "+token);
  if(method==="tools/call")headers.set("Mcp-Name",selected.name);
  if(endpoint.url==="https://api.githubcopilot.com/mcp/")headers.set("X-MCP-Readonly","true");
  if(revision)headers.set("MCP-Protocol-Version",revision);
  if(sessionId)headers.set("Mcp-Session-Id",sessionId);
  const res=await fetch(endpoint.url,{method:"POST",headers,body:JSON.stringify({jsonrpc:"2.0",method,...(id!==undefined?{id}:{}),...(params?{params}:{})}),redirect:"manual",signal:controller.signal});
  upstreamStatus=res.status;
  try{
   mcpUpstreamStatus(res);
   if(notification){
    if(res.status!==202&&res.status!==204)throw mcpResponseError("MCP_BAD_RESPONSE","MCP 未确认初始化通知","invalid_notification_status");
    return null;
   }
   const value=await mcpReadReply(res,id,aicreate&&method==="tools/call"?12*1024*1024:MCP_MAX_BYTES);
   if(value.error)throw mcpResponseError("MCP_PROTOCOL_ERROR","上游拒绝 MCP 发现请求",MCP_RPC_CODE.get(value.error.code)||"rpc_error");
   if(!value.result||typeof value.result!=="object"||Array.isArray(value.result))throw mcpResponseError("MCP_PROTOCOL_ERROR","上游拒绝 MCP 发现请求","invalid_result");
   if(method==="initialize"){
    const sid=res.headers.get("mcp-session-id")||"";
    if(sid&&!/^[\x21-\x7e]{1,512}$/.test(sid))throw mcpResponseError("MCP_BAD_RESPONSE","MCP 会话标识无效","invalid_session_id");
    sessionId=sid;
   }
   return value.result;
  }finally{if(res.body&&!res.body.locked)void res.body.cancel().catch(()=>{})}
 }
 try{
  const init=await request("initialize",{protocolVersion:"2025-11-25",capabilities:{},clientInfo:{name:"AIGZT",version:"1.0.0"}});
  if(!MCP_REVISIONS.has(init.protocolVersion))throw mcpResponseError("MCP_VERSION_UNSUPPORTED","该 MCP 协议版本暂未支持","unsupported_version");
  revision=init.protocolVersion;
  if(!init.capabilities||typeof init.capabilities!=="object"||Array.isArray(init.capabilities))throw mcpResponseError("MCP_BAD_RESPONSE","MCP 能力声明异常","invalid_capabilities");
  const capabilities=MCP_CAPABILITIES.filter(x=>Object.hasOwn(init.capabilities,x)&&init.capabilities[x]&&typeof init.capabilities[x]==="object"&&!Array.isArray(init.capabilities[x]));
  await request("notifications/initialized",null,true);
  const tools=new Set(),seen=new Set();let cursor="",truncated=false;
  if(capabilities.includes("tools"))for(let page=0;page<4;page++){
   const result=await request("tools/list",cursor?{cursor}:{});
   if(!Array.isArray(result.tools))throw mcpResponseError("MCP_BAD_RESPONSE","未收到 MCP 工具列表","invalid_tool_list");
   for(const tool of result.tools){
    if(typeof tool?.name!=="string"||!MCP_TOOL_NAME.test(tool.name)||(token.length>=8&&tool.name.includes(token)))throw mcpResponseError("MCP_BAD_RESPONSE","MCP 工具标识无效","invalid_tool_name");
    if(tools.size>=MCP_MAX_TOOLS&&!tools.has(tool.name)){truncated=true;break}
    tools.add(tool.name);
   }
   if(truncated||!result.nextCursor)break;
   cursor=result.nextCursor;
   if(typeof cursor!=="string"||cursor.length>1024||seen.has(cursor))throw mcpResponseError("MCP_BAD_RESPONSE","MCP 列表游标无效","invalid_cursor");
   seen.add(cursor);if(page===3||tools.size>=MCP_MAX_TOOLS){truncated=true;break}
  }
  if(selected){
   if(!tools.has(selected.name))throw Object.assign(mcpError("MCP_TOOL_NOT_PRESENT","服务当前工具清单未提供此只读工具，请重新检测",409),{upstreamCode:"tool_not_present"});
   const result=await request("tools/call",selected);
   return aicreate?mcpAICreateResult(result,selected):endpoint.url===MCP_ZSKY_ENDPOINT?mcpZSkyResult(result,selected.name):mcpPublicToolResult(result,selected.name);
  }
  return {protocol:revision,capabilities,tools:[...tools],truncated};
 }catch(e){
  if(e?.code?.startsWith("MCP_"))throw Object.assign(e,{phase,upstreamStatus});
  const aborted=controller.signal.aborted;
  throw Object.assign(mcpError(aborted?"MCP_TIMEOUT":"MCP_NETWORK",aborted?"MCP 请求超时":"MCP 连接失败",aborted?504:502),{phase,upstreamStatus,upstreamCode:aborted?"timeout":"network"});
 }finally{clearTimeout(timeout)}
}
async function mcpEnsureSchema(db){
 let choice=MCP_SCHEMA.get(db);
 if(!choice){
  choice=db.batch([
   db.prepare("CREATE TABLE IF NOT EXISTS imai_mcp_connections (user_id TEXT NOT NULL,id TEXT NOT NULL,endpoint TEXT NOT NULL,name TEXT NOT NULL,iv TEXT NOT NULL,ciphertext TEXT NOT NULL,protocol TEXT NOT NULL,capabilities TEXT NOT NULL,tools TEXT NOT NULL,truncated INTEGER NOT NULL,checked_at INTEGER NOT NULL,status TEXT NOT NULL,PRIMARY KEY(user_id,id),UNIQUE(user_id,endpoint))").bind(),
   db.prepare("CREATE TABLE IF NOT EXISTS imai_mcp_check_limits (user_id TEXT PRIMARY KEY,last_at INTEGER NOT NULL)").bind(),
   db.prepare("CREATE TABLE IF NOT EXISTS imai_mcp_call_receipts (user_id TEXT NOT NULL,id TEXT NOT NULL,expires_at INTEGER NOT NULL,PRIMARY KEY(user_id,id))").bind(),
   db.prepare("CREATE INDEX IF NOT EXISTS imai_mcp_call_receipts_expiry ON imai_mcp_call_receipts(expires_at)").bind()
  ]);MCP_SCHEMA.set(db,choice);
  choice.catch(()=>MCP_SCHEMA.delete(db));
 }
 await choice;
}
async function mcpTakeCheck(db,uid,now){
 const state=await dbRun(db,"INSERT INTO imai_mcp_check_limits(user_id,last_at) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET last_at=excluded.last_at WHERE last_at<=?",uid,now,now-MCP_COOLDOWN);
 if(!state.meta?.changes)throw mcpError("MCP_LOCAL_LIMIT","请至少间隔 30 秒再检测",429,30);
}
function mcpCallInput(body,name){
 if(body.confirm!==true||typeof body.requestId!=="string"||!MCP_ID.test(body.requestId)||Object.keys(body).some(k=>!["owner","id","requestId","confirm","input"].includes(k)))throw mcpError("MCP_CALL_CONFIRM_REQUIRED","请确认本次只读调用及其公开输入",400);
 const input=body.input,field=["you-search","microsoft_docs_search","search_cloudflare_documentation"].includes(name)?"query":name==="read_wiki_structure"?"repoName":name==="hub_repo_details"?"repoId":null;
 if(!field)throw mcpError("MCP_CALL_NOT_ALLOWED","只开放指定的公开只读工具",403);
 if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).length!==1||typeof input[field]!=="string")throw mcpError("MCP_CALL_INPUT_INVALID","只接受此工具的公开查询参数",400);
 const raw=input[field],value=raw.trim();
 if(!value||value.length>240||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(raw)||MCP_SECRET.test(value)||/(?:https?:\/\/|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|[a-z0-9+/_=-]{48,})/i.test(value))throw mcpError("MCP_CALL_INPUT_INVALID","请输入简短公开信息，不得包含私密数据、网址、邮箱或凭据",400);
 if(name==="you-search")return {name,arguments:{query:value,count:3,safesearch:"strict"}};
 if(name==="microsoft_docs_search"||name==="search_cloudflare_documentation")return {name,arguments:{query:value}};
 if(name==="hub_repo_details"){
  if(!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,95}\/[A-Za-z0-9][A-Za-z0-9_.-]{0,95}$/.test(value)||/\.\.|--|[.-](?:\/|$)/.test(value))throw mcpError("MCP_CALL_INPUT_INVALID","请输入公开 Hugging Face 模型，格式为 owner/repo",400);
  return {name,arguments:{repo_ids:[value],repo_type:"model",operations:["overview"]}};
 }
 if(!/^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9_.-]{1,100}$/.test(value)||/(?:^|\/)\.{1,2}$/.test(value))throw mcpError("MCP_CALL_INPUT_INVALID","请输入公开 GitHub 仓库，格式为 owner/repo",400);
 return {name,arguments:{repoName:value}};
}
function mcpPublicToolResult(result,tool){
 if(result.isError===true)throw mcpResponseError("MCP_TOOL_FAILED","服务未成功返回只读结果","tool_reported_error");
 if(!Array.isArray(result.content))throw mcpResponseError("MCP_TOOL_FAILED","服务未成功返回只读结果","invalid_tool_output");
 const texts=[];
 for(const item of result.content){
  if(item?.type!=="text"||typeof item.text!=="string")continue;
  const text=item.text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,"");
  if(MCP_SECRET.test(text))throw mcpResponseError("MCP_OUTPUT_BLOCKED","上游结果可能包含凭据，已阻止显示","output_blocked");
  texts.push(text);
 }
 const output=texts.join("\n\n").trim();
 if(!output)throw mcpResponseError("MCP_TOOL_FAILED","服务没有返回可显示的文本结果","empty_tool_output");
 const truncated=output.length>MCP_CALL_OUTPUT_LIMIT;
 let text=output.slice(0,MCP_CALL_OUTPUT_LIMIT);
 if(truncated&&/[\uD800-\uDBFF]$/.test(text))text=text.slice(0,-1);
 return {tool,output:text,truncated};
}
async function mcpPublicToolRoute(db,uid,row,endpoint,b,now){
 const name=MCP_PUBLIC_READ_TOOLS.get(endpoint.url);
 if(!name||endpoint.auth!=="public"||row.ciphertext)throw mcpError("MCP_CALL_NOT_ALLOWED","只开放指定的公开只读工具，不使用任何保存的令牌",403);
 const selected=mcpCallInput(b,name);
 let tools=[];try{tools=JSON.parse(row.tools)}catch{}
 if(row.status!=="verified"||!Array.isArray(tools)||!tools.includes(name))throw mcpError("MCP_TOOL_NOT_PRESENT","此连接尚未检测到指定的只读工具，请重新检测",409);
 const id=b.requestId.toLowerCase();
 const previous=await dbGet(db,"SELECT id FROM imai_mcp_call_receipts WHERE user_id=? AND id=? AND expires_at>?",uid,id,now);
 if(previous)throw mcpError("MCP_CALL_ALREADY_USED","此确认已提交，不会重复执行；如需再次查询请重新确认",409);
 await mcpTakeCheck(db,uid,now);
 await dbRun(db,"DELETE FROM imai_mcp_call_receipts WHERE rowid IN (SELECT rowid FROM imai_mcp_call_receipts WHERE expires_at<=? ORDER BY expires_at LIMIT 24)",now);
 const mark=await dbRun(db,"INSERT INTO imai_mcp_call_receipts(user_id,id,expires_at) VALUES(?,?,?) ON CONFLICT(user_id,id) DO NOTHING",uid,id,now+MCP_CALL_TTL);
 if(!mark.meta?.changes)throw mcpError("MCP_CALL_ALREADY_USED","此确认已提交，不会重复执行；如需再次查询请重新确认",409);
 // Mark before outbound. An uncertain/network failure is not replayed automatically.
 const result=await mcpDetect(endpoint,"",selected);
 return response({ok:true,...result});
}
async function mcpConnectionAuthMeta(env,row,uid){
 if(!row.ciphertext||typeof mcpOAuthConnectionMeta!=="function")return null;
 const found=await mcpOAuthConnectionMeta(env,row,uid);
 if(found?.authMode!=="oauth")return null;
 return {authMode:"oauth",expiresAt:Number.isSafeInteger(found.expiresAt)?found.expiresAt:null,expired:found.expired===true};
}
function mcpPresent(row,allowed){
 const paused=mcpPausedQuota(row.endpoint),live=!paused&&allowed.has(row.endpoint)&&row.status==="verified";
 const parse=value=>{try{return JSON.parse(value)}catch{return []}};
 return {id:row.id,name:row.name,endpoint:row.endpoint,hasToken:!!row.ciphertext,status:paused?"paused_quota":!allowed.has(row.endpoint)?"disabled":row.status,checkedAt:row.checked_at,...(paused?{upstreamStatus:402}:{}),
  protocol:live?row.protocol:null,capabilities:live?parse(row.capabilities):[],tools:live?parse(row.tools):[],truncated:live&&row.truncated===1};
}
async function mcpRoute(req,env,user,path){
 const base="/api/mcp/connections";
 if(!user?.id)return fail("请先登录独立 AIGZT 账号",401);
 if(!(path===base&&req.method==="GET")&&!(req.method==="POST"&&["/add","/recheck","/remove","/call","/zsky","/aicreate"].some(x=>path===base+x)))return fail("路径不存在",404);
 const db=env.DB,uid=user.id,allowed=mcpAllowedEndpoints(env),now=Date.now();
 try{
  await mcpEnsureSchema(db);
  if(req.method==="GET"){
   const rows=(await db.prepare("SELECT id,endpoint,name,ciphertext,protocol,capabilities,tools,truncated,checked_at,status FROM imai_mcp_connections WHERE user_id=? ORDER BY checked_at DESC LIMIT 12").bind(uid).all()).results||[];
   const auth=typeof mcpOAuthDecorateConnections==="function"?await mcpOAuthDecorateConnections(env,rows,uid):[];
   const connections=rows.map((row,index)=>{
    const record=mcpPresent(row,allowed),meta=auth[index];
    if(!meta||record.status==="disabled")return record;
    return {...record,...meta,...(meta.expired?{status:"expired",protocol:null,capabilities:[],tools:[],truncated:false}:{})};
   });
   const endpoints=[...allowed.values()].map(x=>({...x,paused:mcpPausedQuota(x.url),oauth:typeof mcpOAuthAvailable==="function"&&mcpOAuthAvailable(env,x.url)}));
   return response({ok:true,owner:uid,endpoints,connections});
  }
  const b=await parseJSON(req,8000);
  if(b?.owner!==uid)throw mcpError("MCP_OWNER_CHANGED","账号已切换，请重新打开连接器后操作",409);
  if(path===base+"/add"){
   const {endpoint,name,token}=mcpInput(env,b);mcpRequireOpenEndpoint(endpoint.url);
   const prev=await dbGet(db,"SELECT id FROM imai_mcp_connections WHERE user_id=? AND endpoint=?",uid,endpoint.url),id=prev?.id||crypto.randomUUID();
   if(!prev&&(await dbGet(db,"SELECT COUNT(*) AS c FROM imai_mcp_connections WHERE user_id=?",uid))?.c>=MCP_MAX_CONNECTIONS)throw mcpError("MCP_LIMIT","每个账号最多保存 12 个 MCP 连接",409);
   const sealed=token?await protectKey(env,uid,"mcp:"+id+":"+endpoint.url,token):{iv:"",ciphertext:""};
   await mcpTakeCheck(db,uid,now);
   const result=await mcpDetect(endpoint,token),at=Date.now(),values=[result.protocol,JSON.stringify(result.capabilities),JSON.stringify(result.tools),result.truncated?1:0,at];
   const saved=prev?await dbRun(db,"UPDATE imai_mcp_connections SET name=?,iv=?,ciphertext=?,protocol=?,capabilities=?,tools=?,truncated=?,checked_at=?,status='verified' WHERE user_id=? AND id=? AND endpoint=?",name,sealed.iv,sealed.ciphertext,...values,uid,id,endpoint.url):
    await dbRun(db,"INSERT INTO imai_mcp_connections(user_id,id,endpoint,name,iv,ciphertext,protocol,capabilities,tools,truncated,checked_at,status) SELECT ?,?,?,?,?,?,?,?,?,?,?,'verified' WHERE (SELECT COUNT(*) FROM imai_mcp_connections WHERE user_id=?)<12 ON CONFLICT(user_id,endpoint) DO NOTHING",uid,id,endpoint.url,name,sealed.iv,sealed.ciphertext,...values,uid);
   if(!saved.meta?.changes)throw mcpError("MCP_CHANGED","连接已被其他操作修改，请刷新后重试",409);
   return response({ok:true,connection:{id,name,endpoint:endpoint.url,hasToken:!!token,status:"verified",checkedAt:at,...result}});
  }
  const id=b?.id;if(typeof id!=="string"||!MCP_ID.test(id))throw mcpError("MCP_INVALID_ID","连接编号无效",400);
  if(path===base+"/remove"){
   const done=await dbRun(db,"DELETE FROM imai_mcp_connections WHERE user_id=? AND id=?",uid,id);
   if(!done.meta?.changes)throw mcpError("MCP_NOT_FOUND","未找到此连接",404);
   return response({ok:true});
  }
  const row=await dbGet(db,"SELECT * FROM imai_mcp_connections WHERE user_id=? AND id=?",uid,id);
  if(!row)throw mcpError("MCP_NOT_FOUND","未找到此连接",404);
  const endpoint=allowed.get(row.endpoint);
  if(!endpoint||(endpoint.auth==="public"&&row.ciphertext)||(endpoint.auth==="bearer"&&!row.ciphertext))throw mcpError("MCP_ENDPOINT_DENIED","该地址或授权方式已不在批准清单内",400);
  mcpRequireOpenEndpoint(endpoint.url);
  if(path===base+"/call")return await mcpPublicToolRoute(db,uid,row,endpoint,b,now);
  if(path===base+"/zsky")return await mcpZSkyRoute(env,uid,row,endpoint,b,now);
  if(path===base+"/aicreate")return await mcpAICreateRoute(db,uid,row,endpoint,b,now);
  if((await mcpConnectionAuthMeta(env,row,uid))?.expired)throw mcpError("MCP_OAUTH_EXPIRED","OAuth 授权已过期，请重新授权",401);
  await mcpTakeCheck(db,uid,now);
  const token=row.ciphertext?await revealKey(env,uid,"mcp:"+id+":"+endpoint.url,row.iv,row.ciphertext):"";
  let result;
  try{result=await mcpDetect(endpoint,token)}
  catch(error){await dbRun(db,"UPDATE imai_mcp_connections SET status='unverified',checked_at=? WHERE user_id=? AND id=? AND checked_at=?",Date.now(),uid,id,row.checked_at);throw error}
  const at=Date.now(),saved=await dbRun(db,"UPDATE imai_mcp_connections SET protocol=?,capabilities=?,tools=?,truncated=?,checked_at=?,status='verified' WHERE user_id=? AND id=? AND checked_at=?",result.protocol,JSON.stringify(result.capabilities),JSON.stringify(result.tools),result.truncated?1:0,at,uid,id,row.checked_at);
  if(!saved.meta?.changes)throw mcpError("MCP_CHANGED","连接已被其他操作修改，请刷新后重试",409);
  return response({ok:true,connection:{id,name:row.name,endpoint:endpoint.url,hasToken:!!token,status:"verified",checkedAt:at,...result}});
 }catch(error){return mcpPublicError(error)}
}

// ZSky's official hosted OAuth connector, not its paid developer API.
// Each user explicitly invokes one tool in personal mode; no agent routing,
// shared credentials, background job submission or automatic retries.
const MCP_ZSKY_OPS=Object.freeze({usage:"zsky_usage",image:"zsky_generate_image",video:"zsky_generate_video",animate:"zsky_animate_image",status:"zsky_check_status",result:"zsky_show_result"});
function mcpZSkyInput(b){
 const op=b?.op,name=MCP_ZSKY_OPS[op];
 if(!Object.hasOwn(MCP_ZSKY_OPS,op)||b.mode!=="personal"||b.confirm!==true||
  typeof b.requestId!=="string"||!MCP_ID.test(b.requestId)||
  Object.keys(b).some(k=>!["owner","id","mode","op","confirm","requestId","input"].includes(k)))
  throw mcpError("MCP_ZSKY_CONFIRM","请在个人模式确认本次 ZSky 操作",400);
 const input=b.input;
 if(!input||typeof input!=="object"||Array.isArray(input))throw mcpError("MCP_ZSKY_INPUT","参数无效",400);
 const generation=["image","video","animate"].includes(op),args={};
 const keys=op==="usage"?[]:generation?["prompt","aspect_ratio",...(op==="animate"?["source_job_id"]:[])]:["job_id"];
 if(Object.keys(input).some(k=>!keys.includes(k)))throw mcpError("MCP_ZSKY_INPUT","参数无效",400);
 if(generation){
  const prompt=typeof input.prompt==="string"?input.prompt.trim():"";
  const ratios=op==="image"?["1:1","16:9","9:16","4:3","3:4","3:2","2:3"]:["1:1","16:9","9:16"];
  if(!prompt||prompt.length>2000||MCP_SECRET.test(prompt)||!ratios.includes(input.aspect_ratio))throw mcpError("MCP_ZSKY_INPUT","请输入提示词及有效比例，不要包含凭据",400);
  Object.assign(args,{prompt,aspect_ratio:input.aspect_ratio});
  if(op!=="image")Object.assign(args,{duration_seconds:5,mode:"fast"});
  if(op==="animate"){
   if(typeof input.source_job_id!=="string"||!MCP_ID.test(input.source_job_id))throw mcpError("MCP_ZSKY_INPUT","请输入本人 ZSky 图片任务编号",400);
   args.source_job_id=input.source_job_id;
  }
 }else if(op!=="usage"){
  if(typeof input.job_id!=="string"||!MCP_ID.test(input.job_id))throw mcpError("MCP_ZSKY_INPUT","请输入本人任务编号",400);
  args.job_id=input.job_id;
 }
 return {op,selected:{name,arguments:args},generation};
}
function mcpZSkyMediaUrl(value){
 if(typeof value!=="string"||value.length>2400)return null;
 let u;try{u=new URL(value)}catch{return null}
 if(u.protocol!=="https:"||u.username||u.password||u.port||u.search||u.hash)return null;
 if(u.hostname==="zsky.ai"&&/^\/media\/generations\/[a-f0-9-]{36}\.(?:webp|png|jpe?g|mp4)$/i.test(u.pathname))return u.href;
 if(u.hostname==="mcp.zsky.ai"&&/^\/results\/[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(u.pathname))return u.href;
 return null;
}
function mcpZSkyResult(result,tool){
 let data=result?.structuredContent;
 if(!data||typeof data!=="object"||Array.isArray(data)){
  for(const item of result?.content||[])if(item?.type==="text"&&typeof item.text==="string"&&item.text.length<=16000){try{data=JSON.parse(item.text);break}catch{}}
 }
 if(!data||typeof data!=="object"||Array.isArray(data))throw mcpResponseError("MCP_TOOL_FAILED","ZSky 未返回有效结果","invalid_tool_output");
 const safeText=value=>typeof value==="string"&&!MCP_SECRET.test(value)?value.replace(/[\x00-\x1f\x7f]/g," ").slice(0,500):"";
 if(result.isError===true||data.ok===false)throw mcpError("MCP_ZSKY_UPSTREAM",safeText(data.error||data.queue_message)||"ZSky 未完成操作，请检查原任务",502);
 if(data.ok!==true)throw mcpResponseError("MCP_TOOL_FAILED","ZSky 未确认本次结果","invalid_tool_output");
 if(tool==="zsky_usage")return {tool,plan:safeText(data.plan),connectorUse:safeText(data.connector_use),
  includes:Object.fromEntries(["images","video","at_once","queue","outputs"].map(k=>[k,safeText(data.includes?.[k])]))};
 const status=typeof data.status==="string"&&["queued","generating","processing","completed","failed","error","blocked","cancelled"].includes(data.status)?data.status:null;
 if(!MCP_ID.test(data.job_id||"")||!status)throw mcpResponseError("MCP_TOOL_FAILED","ZSky 未返回有效任务状态","invalid_tool_output");
 const kind=["image","video"].includes(data.kind)?data.kind:null,resultUrl=mcpZSkyMediaUrl(data.result_url);
 return {tool,jobId:data.job_id,kind,status,queueMessage:safeText(data.queue_message||data.error||data.message),resultUrl,
  ...(Number.isInteger(data.queue_position)&&data.queue_position>=0?{queuePosition:data.queue_position}:{}),
  ...(Number.isInteger(data.estimated_wait_high)&&data.estimated_wait_high>=0?{estimatedWaitHigh:data.estimated_wait_high}:{})};
}
async function mcpZSkyRoute(env,uid,row,endpoint,b,now){
 if(endpoint.url!==MCP_ZSKY_ENDPOINT||row.status!=="verified"||!row.ciphertext)throw mcpError("MCP_ZSKY_AUTH","请先授权本人 ZSky 账号",403);
 const {selected,generation}=mcpZSkyInput(b);
 const auth=await mcpConnectionAuthMeta(env,row,uid);
 if(!auth||auth.authMode!=="oauth"||auth.expired)throw mcpError("MCP_OAUTH_EXPIRED","请重新授权本人 ZSky 账号",401);
 let tools=[];try{tools=JSON.parse(row.tools)}catch{}
 if(!Array.isArray(tools)||!tools.includes(selected.name))throw mcpError("MCP_TOOL_NOT_PRESENT","当前连接未检测到此工具，请重新验证",409);
 const db=env.DB,id=b.requestId.toLowerCase();
 if(generation){
  // Reuse the existing durable replay gate. Never resubmit a generation after an uncertain response.
  await dbRun(db,"DELETE FROM imai_mcp_call_receipts WHERE rowid IN (SELECT rowid FROM imai_mcp_call_receipts WHERE expires_at<=? ORDER BY expires_at LIMIT 24)",now);
  const mark=await dbRun(db,"INSERT INTO imai_mcp_call_receipts(user_id,id,expires_at) VALUES(?,?,?) ON CONFLICT(user_id,id) DO NOTHING",uid,id,now+MCP_CALL_TTL);
  if(!mark.meta?.changes)throw mcpError("MCP_CALL_ALREADY_USED","此生成请求已提交，不会重复执行",409);
 }
 const token=await revealKey(env,uid,"mcp:"+row.id+":"+endpoint.url,row.iv,row.ciphertext);
 return response({ok:true,...await mcpDetect(endpoint,token,selected)},200,{"Cache-Control":"no-store"});
}


// AICreate anonymous hosted MCP: only explicitly bound personal image generation.
// Do not return server instructions or run arbitrary tool names.
function mcpAICreateInput(b){
 if(b?.mode!=="personal"||b.confirm!==true||typeof b.requestId!=="string"||!MCP_ID.test(b.requestId)||
  Object.keys(b).some(k=>!["owner","id","mode","confirm","requestId","input"].includes(k)))
  throw mcpError("MCP_AICREATE_CONFIRM","请在个人模式确认本次作图",400);
 const input=b.input;
 const sizes={"1:1":[1536,1536],"3:4":[1152,1536],"4:3":[1536,1152],"16:9":[1536,864],"9:16":[864,1536]};
 const dims=input&&Object.hasOwn(sizes,input.ratio)?sizes[input.ratio]:null;
 const prompt=typeof input?.prompt==="string"?input.prompt.trim():"";
 if(!dims||Object.keys(input).some(k=>!["prompt","ratio"].includes(k))||!prompt||prompt.length>2000||MCP_SECRET.test(prompt))
  throw mcpError("MCP_AICREATE_INPUT","请输入有效提示词及比例，不要包含凭据",400);
 return {name:"generate_image",arguments:{prompt,width:dims[0],height:dims[1]}};
}
function mcpAICreateResult(result,selected){
 if(result?.isError===true||!Array.isArray(result?.content))throw mcpResponseError("MCP_TOOL_FAILED","AICreate 未返回图片","tool_reported_error");
 const image=result.content.find(x=>x?.type==="image"&&x.mimeType==="image/png");
 const data=image?.data;
 if(typeof data!=="string"||data.length>11000000||data.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))throw mcpResponseError("MCP_TOOL_FAILED","AICreate 未返回有效 PNG 图片","invalid_tool_output");
 let bytes;try{bytes=atob(data.slice(0,40))}catch{}
 const sig="\x89PNG\r\n\x1a\n";
 const read32=n=>((bytes.charCodeAt(n)*16777216)+(bytes.charCodeAt(n+1)<<16)+(bytes.charCodeAt(n+2)<<8)+bytes.charCodeAt(n+3));
 if(!bytes||!bytes.startsWith(sig)||bytes.slice(12,16)!=="IHDR"||read32(16)!==selected.arguments.width||read32(20)!==selected.arguments.height)
  throw mcpResponseError("MCP_TOOL_FAILED","AICreate 图片格式或尺寸不符","invalid_tool_output");
 return {tool:"generate_image",image:"data:image/png;base64,"+data,width:read32(16),height:read32(20)};
}
async function mcpAICreateRoute(db,uid,row,endpoint,b,now){
 if(endpoint.url!==MCP_AICREATE_ENDPOINT||endpoint.auth!=="public"||row.ciphertext||row.status!=="verified")throw mcpError("MCP_AICREATE_AUTH","请先绑定 AICreate MCP",403);
 const selected=mcpAICreateInput(b);let tools=[];try{tools=JSON.parse(row.tools)}catch{}
 if(!Array.isArray(tools)||!tools.includes(selected.name))throw mcpError("MCP_TOOL_NOT_PRESENT","当前连接未检测到作图工具，请重新检测",409);
 const id=b.requestId.toLowerCase();
 await dbRun(db,"DELETE FROM imai_mcp_call_receipts WHERE rowid IN (SELECT rowid FROM imai_mcp_call_receipts WHERE expires_at<=? ORDER BY expires_at LIMIT 24)",now);
 const mark=await dbRun(db,"INSERT INTO imai_mcp_call_receipts(user_id,id,expires_at) VALUES(?,?,?) ON CONFLICT(user_id,id) DO NOTHING",uid,id,now+MCP_CALL_TTL);
 if(!mark.meta?.changes)throw mcpError("MCP_CALL_ALREADY_USED","此生成请求已提交，不会重复执行",409);
 return response({ok:true,...await mcpDetect(endpoint,"",selected)},200,{"Cache-Control":"no-store"});
}
