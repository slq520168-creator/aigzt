/* First-party navigation counts, not server logs or persistent connection tracking.
 * Standalone Worker fragment. Requires existing dbGet, dbRun, sha, fail, response and adminAccess.
 * Enable explicitly only after publishing the collection/retention notice and wiring hourly purge.
 */
const VISIT_RETENTION_MS=30*86400000,VISIT_ACTIVE_MS=5*60000;
const VISIT_ID_COOKIE="aigzt_visitor_v1";
const VISIT_GROUP_FIELDS=Object.freeze(["source","country","region","device","traffic"]);

function adminNavigationEligible(req,res){
 if(req.method!=="GET"||res.status!==200||!(res.headers.get("content-type")||"").toLowerCase().startsWith("text/html"))return false;
 const u=new URL(req.url),h=req.headers;
 if(!["/","/index.html"].includes(u.pathname)||u.searchParams.has("embed"))return false;
 if(h.get("sec-gpc")==="1"||h.get("dnt")==="1")return false;
 if(/(?:prerender|prefetch|preview)/i.test((h.get("sec-purpose")||"")+" "+(h.get("purpose")||"")))return false;
 if(h.get("sec-fetch-mode")&&h.get("sec-fetch-mode")!=="navigate")return false;
 if(h.get("sec-fetch-dest")&&h.get("sec-fetch-dest")!=="document")return false;
 return /(?:^|[,\s])text\/html(?:[;,\s]|$)/i.test(h.get("accept")||"");
}
function adminTrafficContext(req){
 const cf=req.cf||{},h=req.headers;
 const country=typeof cf.country==="string"&&/^[A-Z]{2}$/.test(cf.country)&&cf.country!=="XX"&&cf.country!=="T1"?cf.country:null;
 const rawRegion=cf.region;
 const region=country&&typeof rawRegion==="string"&&rawRegion.length<=80&&/^[\p{L}\p{M}\p{N} .'-]+$/u.test(rawRegion)?rawRegion.trim()||null:null;
 const ua=(h.get("user-agent")||"").slice(0,350),mobile=h.get("sec-ch-ua-mobile");
 const device=/(?:iPad|Tablet|Kindle|Silk\/|Android(?!.*Mobile))/i.test(ua)?"tablet"
  :mobile==="?1"||/(?:iPhone|iPod|Mobile|Windows Phone)/i.test(ua)?"mobile"
  :/(?:Windows NT|Macintosh|X11|CrOS|Linux)/i.test(ua)?"desktop":"unknown";
 let traffic="unknown";
 if(cf.botManagement?.verifiedBot===true)traffic="verified_bot";
 else if(Number.isInteger(cf.botManagement?.score)&&cf.botManagement.score>=1&&cf.botManagement.score<=99)
  traffic=cf.botManagement.score<30?"suspected_bot":"likely_human";
 else if(/(?:bot\b|crawler|spider|headless|curl\/|wget\/|python-requests)/i.test(ua))traffic="suspected_bot";
 let source="direct";
 const ref=h.get("referer");
 if(ref){
  try{
   const r=new URL(ref);
   if(!["https:","http:"].includes(r.protocol)||r.username||r.password||!r.hostname||r.hostname.length>253)source="unknown";
   else source=r.hostname===new URL(req.url).hostname?"internal":r.hostname.toLowerCase();
  }catch{source="unknown"}
 }
 return {country,region,device,traffic,source};
}

function adminObservedVisitor(req){
 const found=(req.headers.get("cookie")||"").match(/(?:^|;\s*)aigzt_visitor_v1=([a-f0-9]{32})(?=;|$)/);
 if(found)return {id:found[1],cookie:null};
 const id=crypto.randomUUID().replaceAll("-","");
 return {id,cookie:VISIT_ID_COOKIE+"="+id+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000"};
}
async function adminWriteNavigation(env,hash,facts,at=Date.now()){
 await env.DB.batch([
  env.DB.prepare("INSERT OR IGNORE INTO aigzt_admin_analytics_meta(key,value) VALUES('visits_since',?)").bind(at),
  env.DB.prepare("INSERT INTO aigzt_admin_visits(at,visitor_hash,source,country,region,device,traffic) VALUES(?,?,?,?,?,?,?)")
    .bind(at,hash,facts.source,facts.country,facts.region,facts.device,facts.traffic)
 ]);
}
function adminRecordNavigation(req,env,ctx,res){
 if(env.AIGZT_ADMIN_VISIT_METRICS!=="1"||!ctx?.waitUntil||!adminNavigationEligible(req,res))return res;
 const facts=adminTrafficContext(req),visitor=adminObservedVisitor(req);
 if(facts.traffic==="verified_bot"||facts.traffic==="suspected_bot"){
  // Record bot hits without assigning a browser identifier (excluded from unique/online counts).
  ctx.waitUntil(adminWriteNavigation(env,"",facts).catch(()=>{}));
  return res;
 }
 ctx.waitUntil(sha(visitor.id).then(hash=>adminWriteNavigation(env,hash,facts)).catch(()=>{}));
 if(!visitor.cookie)return res;
 const headers=new Headers(res.headers);
 headers.append("set-cookie",visitor.cookie);
 // A response carrying a visitor-specific cookie must not be stored by a shared cache.
 headers.set("cache-control","private, no-store");
 return new Response(res.body,{status:res.status,statusText:res.statusText,headers});
}

async function adminVisitSummary(env,window,now=Date.now()){
 const empty={visits:{total:null,unique:null,sources:null,countries:null,regions:null,devices:null,traffic:null,observedSince:null,retentionDays:30,coveragePartial:null},online:null,onlineWindowMinutes:5};
 if(env.AIGZT_ADMIN_VISIT_METRICS!=="1")return empty;
 const from=Math.max(now-VISIT_RETENTION_MS,window.start??-Infinity),end=Math.min(now+1,window.end??Infinity);
 const observed=await dbGet(env.DB,"SELECT value AS since FROM aigzt_admin_analytics_meta WHERE key='visits_since'");
 if(!observed)return empty;
 const covered=from<end&&observed.since<end,coveragePartial=(window.start??-Infinity)<Math.max(now-VISIT_RETENTION_MS,observed.since);
 const online=await dbGet(env.DB,"SELECT COUNT(DISTINCT visitor_hash) AS count FROM aigzt_admin_visits WHERE at>=? AND at<=? AND visitor_hash<>'' AND traffic NOT IN ('verified_bot','suspected_bot')",now-VISIT_ACTIVE_MS,now);
 if(!covered)return {...empty,visits:{...empty.visits,observedSince:observed.since,coveragePartial},online:online.count};
 const totals=await dbGet(env.DB,"SELECT COUNT(*) AS total,COUNT(DISTINCT NULLIF(visitor_hash,'')) AS unique_count FROM aigzt_admin_visits WHERE at>=? AND at<?",from,end);
 const groups=await env.DB.batch(VISIT_GROUP_FIELDS.map(field=>{
  const value=field==="region"?"CASE WHEN region IS NULL THEN NULL ELSE country||': '||region END":field;
  return env.DB.prepare("SELECT "+value+" AS value,COUNT(*) AS count FROM aigzt_admin_visits WHERE at>=? AND at<? GROUP BY 1 ORDER BY count DESC,value ASC LIMIT 20").bind(from,end);
 }));
 const [sources,countries,regions,devices,traffic]=groups.map(q=>q.results);
 return {visits:{total:totals.total,unique:totals.unique_count,sources,countries,regions,devices,traffic,observedSince:observed.since,retentionDays:30,coveragePartial},online:online.count,onlineWindowMinutes:5};
}

function adminTrustedLoginIP(req){
 if(!req.cf||typeof req.cf.colo!=="string"||!req.cf.colo)return null;
 const ip=req.headers.get("cf-connecting-ip")||"";
 if(/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(ip)&&ip.split(".").every(x=>Number(x)<=255))return ip;
 if(!ip.includes(":")||!/^[:0-9a-f.]{2,45}$/i.test(ip))return null;
 try{return new URL("https://["+ip+"]").hostname.slice(1,-1)}catch{return null}
}
function adminRecordLoginHistory(req,env,ctx,userId){
 if(env.AIGZT_ADMIN_LOGIN_HISTORY!=="1"||!ctx?.waitUntil||typeof userId!=="string"||!userId)return;
 const f=adminTrafficContext(req),ip=adminTrustedLoginIP(req);
 ctx.waitUntil(dbRun(env.DB,"INSERT INTO aigzt_admin_login_history(user_id,at,ip,country,region,device) VALUES(?,?,?,?,?,?)",userId,Date.now(),ip,f.country,f.region,f.device).catch(()=>{}));
}
async function adminLoginHistory(env,user,params,now=Date.now()){
 const rights=await adminAccess(env,user,true);
 if(!rights.role)return fail(rights.error,rights.status);
 if(env.AIGZT_ADMIN_LOGIN_HISTORY!=="1")return fail("登录历史未启用",503);
 const id=params.get("userId")??"",limit=Number(params.get("limit")||25);
 if(!/^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$/.test(id)||!Number.isInteger(limit)||limit<1||limit>100)
  return fail("用户或分页参数无效",400);
 const history=await env.DB.prepare("SELECT at,ip,country,region,device FROM aigzt_admin_login_history WHERE user_id=? AND at>=? AND at<=? ORDER BY at DESC,id DESC LIMIT ?")
  .bind(id,now-VISIT_RETENTION_MS,now,limit).all();
 return response({ok:true,items:history.results,retentionDays:30});
}
async function adminPurgeVisitMetrics(env,now=Date.now()){
 // Schedule hourly in the same Worker, even after analytics are disabled.
 // Indexed bounded batches avoid monopolising D1 after maintenance downtime.
 const cut=now-VISIT_RETENTION_MS;
 const tables=["aigzt_admin_visits","aigzt_admin_login_history"];
 for(const table of tables)for(let i=0;i<4;i++){
  const result=await dbRun(env.DB,"DELETE FROM "+table+" WHERE rowid IN (SELECT rowid FROM "+table+" WHERE at<? ORDER BY at LIMIT 2000)",cut);
  if((result.meta?.changes??0)<2000)break;
 }
}
