const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),h=fs.readFileSync("standalone/index.html","utf8"),w=fs.readFileSync("standalone/worker.js","utf8");
test("one drawer and history with mode-specific icons and routing",()=>{
 assert.doesNotMatch(h,/id="workHistory(?:Heading)?"/);
 assert.equal(h.split('id="history"').length,2);
 assert.match(c,/iconSlot\(x.kind==="work"\?"briefcase":"message-circle"\)/);
 assert.match(c,/function openHistoryRecord\(item\).*switchTopMode\("work"\).*openWorkSession/);
 assert.doesNotMatch(c,/function renderWorkHistory/);
 const merge=new Function(c.slice(c.indexOf("function combinedHistoryRows("),c.indexOf("function visibleWorkHistory("))+";return combinedHistoryRows")();
 assert.deepEqual(merge([{id:"c",updated_at:2},{id:"p",pinned_at:1,updated_at:1}],[{id:"w",updated_at:3}]).map(x=>[x.id,x.kind]),[["p","chat"],["w","work"],["c","chat"]]);
});
test("work records remain separate in storage and paginated",()=>{assert.match(w,/t\.user_id=\?/);assert.match(w,/\(t\.updated_at,t\.session_id\)<\(\?,\?\)/);assert.match(c,/refreshWorkHistory\(true\)/);assert.match(c,/api\("\/api\/work-mode\/history\?q="/);});
