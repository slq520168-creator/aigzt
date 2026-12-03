// This planner admits a route; it does not dispatch or mutate a task.
// Scope, quota and acceptance evidence must be built on the server, never supplied by a client.
function decideWorkDispatch(routes,request,now=Date.now()){
 const caps=["read","commitPlan","testPlan","deployPlan"],sources={groq:"groq:rate-limit-headers",openrouter:"openrouter:/api/v1/key"};
 const text=v=>typeof v==="string"&&v.trim().length>0,quantity=v=>Number.isSafeInteger(v)&&v>=0;
 if(!request||!text(request.owner)||!["manual","automatic"].includes(request.mode)||!Array.isArray(request.required)||!request.required.length||
   !request.required.every(c=>caps.includes(c))||!Number.isFinite(now)||(request.minimumTokens!=null&&!quantity(request.minimumTokens))||
   request.mode==="manual"&&!text(request.preferred))return {selected:null,diagnostics:[{id:null,code:"invalid_request"}]};
 const catalogue=Array.isArray(routes)?routes.filter(r=>r&&text(r.id)):[],manual=request.mode==="manual",diagnostics=[],eligible=[];
 for(const r of catalogue){
  if(manual&&r.id!==request.preferred)continue;
  const q=r.quota,source=Object.hasOwn(sources,r.provider)?sources[r.provider]:null;
  const fresh=!!q&&source&&q.source===source&&q.owner===r.owner&&q.grant===r.grant&&Number.isFinite(q.observedAt)&&q.observedAt<=now&&now-q.observedAt<=300000;
  const reset=fresh&&Number.isFinite(q.resetAt)&&q.resetAt>now;
  const requestsOnly=fresh&&r.provider==="openrouter"&&q.basis==="daily_requests"&&request.minimumTokens==null&&request.required.every(c=>c==="read");
  const low=fresh&&(!Number.isFinite(q.resetAt)||reset)&&(
   quantity(q.remainingRequests)&&q.remainingRequests<1||quantity(q.remainingTokens)&&q.remainingTokens<Math.max(1,request.minimumTokens??0));
  let code;
  if(catalogue.filter(x=>x.id===r.id).length!==1)code="ambiguous_route";
  else if(r.authorized!==true||r.owner!==request.owner||!text(r.grant))code="not_authorized";
  else if(!Array.isArray(r.capabilities)||!request.required.every(c=>r.capabilities.includes(c)))code="missing_capability";
  else if(r.billing!=="zero"&&!(manual&&r.billing==="metered"&&request.allowMetered===true))code="billing_not_permitted";
  else if(!manual&&r.liveAccepted!==true)code="live_acceptance_required";
  else if(!manual&&r.automaticAuthorized!==true)code="automatic_consent_required";
  else if(low&&r.billing==="zero")code="quota_exhausted";
  else if(!manual&&(!fresh||!quantity(q.remainingRequests)||(!requestsOnly&&(!reset||!quantity(q.remainingTokens)))))code="quota_unverified";
  else{code="eligible";eligible.push(r)}
  diagnostics.push({id:r.id,code});
 }
 if(!diagnostics.length&&manual)diagnostics.push({id:request.preferred,code:"route_not_found"});
 const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
 if(!manual)eligible.sort((a,b)=>caps.filter(c=>b.capabilities.includes(c)).length-caps.filter(c=>a.capabilities.includes(c)).length||
  b.quota.remainingRequests-a.quota.remainingRequests||(b.quota.remainingTokens??0)-(a.quota.remainingTokens??0)||byId(a,b));
 return {selected:eligible[0]??null,diagnostics:diagnostics.sort(byId)};
}
