// Fixed, read-only provider contract. The browser's one-time key is not persisted.
function youCreditError(status,message,retryAfter=null){return Object.assign(new Error(message),{status,retryAfter})}
async function readYouAccountCredit(token){
 if(typeof token!=="string"||token.length<8||token.length>1024||!/^[-a-zA-Z0-9_.~+/=]+$/.test(token))
  throw youCreditError(400,"请输入有效的 You.com API Key");
 try{
  const r=await fetch("https://api.you.com/v1/billing/account_balance",{method:"GET",headers:{accept:"application/json","X-API-Key":token},redirect:"manual",signal:AbortSignal.timeout(8000)});
  if(!r.ok){
   if(r.body)void r.body.cancel().catch(()=>{});
   if(r.status===401||r.status===403)throw youCreditError(r.status,"Access Key 未获余额查询授权");
   if(r.status===429){
    const hint=r.headers.get("retry-after"),seconds=/^\d{1,6}$/.test(hint||"")?Number(hint):hint?Math.ceil((Date.parse(hint)-Date.now())/1000):NaN;
    throw youCreditError(429,"You.com 余额查询限流",Number.isFinite(seconds)&&seconds>0&&seconds<=86400?seconds:null);
   }
   throw youCreditError(502,"You.com 未返回可验证的余额");
  }
  if(!(r.headers.get("content-type")||"").includes("application/json")||!r.body){
   if(r.body)void r.body.cancel().catch(()=>{});
   throw youCreditError(502,"You.com 余额响应格式异常");
  }
  const reader=r.body.getReader(),decoder=new TextDecoder();let size=0,raw="";
  try{
   while(true){
    const x=await reader.read();if(x.done)break;
    size+=x.value.byteLength;if(size>16384)throw youCreditError(502,"You.com 余额响应过大");
    raw+=decoder.decode(x.value,{stream:true});
   }
   raw+=decoder.decode();
  }finally{void reader.cancel().catch(()=>{});reader.releaseLock()}
  const doc=JSON.parse(raw),balance=doc?.data?.attributes?.balance,kind=doc?.data?.type;
  if(typeof balance!=="number"||!Number.isFinite(balance)||balance<0||balance>Number.MAX_SAFE_INTEGER)
   throw youCreditError(502,"You.com 未报告可验证的余额");
  return {balanceCents:balance,currency:"USD",scope:kind==="tenant"?"organization":kind==="account"?"account":null,checkedAt:Date.now(),resetAt:null};
 }catch(error){if(Number.isInteger(error?.status))throw error;throw youCreditError(502,"You.com 余额接口暂不可用")}
}
async function youCreditRoute(req){
 if(req.method!=="POST")return fail("路径不存在",404);
 const b=await parseJSON(req,2048);
 try{return response({ok:true,...await readYouAccountCredit(b?.key)})}
 catch(error){const retry=error.retryAfter,next=retry?Date.now()+retry*1000:null;const when=next?"；可在 "+new Date(next).toLocaleString("zh-CN",{timeZone:"Asia/Shanghai"})+"（北京时间）后重试":"";return response({ok:false,error:error.message+when,nextRetryAt:next},error.status,retry?{"retry-after":String(retry)}:{})}
}
