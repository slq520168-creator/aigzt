const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const plan=vm.runInNewContext(fs.readFileSync(require.resolve("../work/work-dispatch-policy.js"),"utf8")+";decideWorkDispatch",{}), now=1700000000000;
const full=["read","commitPlan","testPlan","deployPlan"], owner="actual-owner",grant="current-grant";
const route={id:"groq-test",provider:"groq",model:"tested-model",owner,grant,capabilities:full,billing:"zero",authorized:true,liveAccepted:true,automaticAuthorized:true,quota:{owner,grant,observedAt:now-100,resetAt:now+60000,remainingRequests:20,remainingTokens:1000,source:"groq:rate-limit-headers"}};
const automatic={mode:"automatic",owner,required:full,minimumTokens:500}, manual={mode:"manual",owner,preferred:route.id,required:full,allowMetered:true};
test("automatic ranking picks eligible capacity only, never paid or read-only for full work",()=>{
 const picked=plan([{...route,id:"read",capabilities:["read"]},{...route,id:"metered",billing:"metered"},{...route,id:"low",quota:{...route.quota,remainingTokens:499}},route,{...route,id:"higher",quota:{...route.quota,remainingRequests:21}}],automatic,now);
 assert.equal(picked.selected.id,"higher");assert.equal(picked.diagnostics.find(r=>r.id==="metered").code,"billing_not_permitted");
});
test("unknown, stale, or mismatched authorization, free evidence and actual live approval fail closed",()=>{
 for(const r of [{...route,billing:"unknown"},{...route,liveAccepted:false},{...route,automaticAuthorized:false},{...route,quota:null},{...route,quota:{...route.quota,owner:"foreign"}},{...route,quota:{...route.quota,grant:"revoked"}},{...route,quota:{...route.quota,observedAt:now-301000}},{...route,quota:{...route.quota,resetAt:null}},{...route,quota:{...route.quota,remainingRequests:"100"}},{...route,quota:{...route.quota,remainingTokens:0}}])assert.equal(plan([r],automatic,now).selected,null);
});
test("manual uses only the explicitly selected route; known zero pauses only a confirmed zero route",()=>{
 assert.equal(plan([{...route,billing:"metered",quota:null}],manual,now).selected.id,route.id);
 assert.equal(plan([{...route,billing:"metered"}],{...manual,allowMetered:false},now).selected,null);
 assert.equal(plan([{...route,id:"alternate"}, {...route,quota:{...route.quota,remainingRequests:0}}],manual,now).selected,null);
});
