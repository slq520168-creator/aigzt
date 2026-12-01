const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),css=fs.readFileSync("standalone/style.css","utf8");
const usage=new Function(c.slice(c.indexOf("let usageOverviewCache="),c.indexOf("function usageNum("))+";return {usageSnapshotHistorical,usageFieldHistorical,usageQuotaCurrent,usageRangeCache,usageCachedRange}")();
test("expired, future and invalid quota data cannot appear as current",()=>{
 const now=1700000000000,snap={at:now-1},f={limit:50,remaining:0,resetAt:now+1};
 assert.equal(usage.usageSnapshotHistorical({at:now-86400000},now),true);
 assert.equal(usage.usageSnapshotHistorical({at:now+1},now),true);
 assert.equal(usage.usageFieldHistorical(snap,f,now),false);
 for(const bad of [{...f,remaining:-1},{...f,remaining:51},{...f,limit:0},{...f,resetAt:now}])assert.equal(usage.usageFieldHistorical(snap,bad,now),true);
 const q={dailyQuota:{at:now-1,validUntil:now+1,total:50,remaining:0}};
 assert.equal(usage.usageQuotaCurrent(q,now),true);assert.equal(usage.usageQuotaCurrent(q,now+1),false);assert.equal(usage.usageQuotaCurrent({...q,sharesSitePool:true},now),false);
});
test("date cache is account and Beijing-day scoped",()=>{
 usage.usageRangeCache.set("today",{owner:"u",data:{day:"2026-12-01",range:"today"}});
 assert.ok(usage.usageCachedRange("u","today","2026-12-01"));
 assert.equal(usage.usageCachedRange("v","today","2026-12-01"),null);
 assert.equal(usage.usageCachedRange("u","today","2026-12-02"),null);
 assert.equal(usage.usageCachedRange("u","7","2026-12-01"),null);
 assert.match(c,/root.dataset.usageState="loading"/);assert.match(c,/root.dataset.usageState="error"/);
 assert.match(css,/position:sticky;left:0/);
});
test("navigation inserts entries on opening, replaces equal depth, and consumes entries on closing",()=>{
 const f=new Function(c.slice(c.indexOf("function sameLayerPath("),c.indexOf("function layerState("))+";return layerHistoryAction")();
 assert.equal(f([],["settingsDialog"]),"push");
 assert.equal(f(["settingsDialog"],["settingsDialog","keyDialog"]),"push");
 assert.equal(f(["settingsDialog"],["modelDialog"]),"replace");
 assert.equal(f(["settingsDialog","keyDialog"],["settingsDialog"]),"back");
 assert.equal(f(["settingsDialog"],[]),"back");
 assert.equal(f(["settingsDialog"],["settingsDialog"]),"none");
 const pop=c.slice(c.indexOf("function onLayerPop("),c.indexOf("function rememberLayerScroll("));
 assert.doesNotMatch(pop,/pushState/);
 assert.match(c,/if\(parent\)\{show\(parent\);restoreLayerScroll/);
 assert.match(c,/addEventListener\("popstate",onLayerPop\)/);
 assert.match(c,/iv.origin=null;queueLayerSync/);
 assert.doesNotThrow(()=>new Function(c));
});
