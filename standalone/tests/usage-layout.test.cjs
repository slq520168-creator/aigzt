const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const h=fs.readFileSync("standalone/index.html","utf8"),c=fs.readFileSync("standalone/client.js","utf8"),css=fs.readFileSync("standalone/style.css","utf8");
test("the original usage controls precede results and visible help",()=>{
 const usage=h.slice(h.indexOf('id="settingsUsage"'),h.indexOf('id="settingsOpenFiles"'));
 assert.equal((usage.match(/id="settingsUsageResults"/g)||[]).length,1);
 assert.match(usage,/settingsQuotaSummary[\s\S]*settingsUsageExplain[\s\S]*settingsUsageRefresh[\s\S]*usage-range[\s\S]*settingsUsageResults[\s\S]*settingsUsageExplanation"/);
 assert.match(usage,/<input id="youCreditKey" type="password"/);
});
test("all modes have pictograms; mode shares and quota fields retain the original semantics",()=>{
 const mode=c.slice(c.indexOf("function usageModeBar("),c.indexOf("function usageModelRows("));
 for(const key of ["auto","free","personal","work"])assert.match(mode,new RegExp('\\b'+key+':"[^"]+"'));
 assert.match(mode,/100\*total.requests\/all.requests/);
 assert.match(c,/\["服务商","调用","Tokens","额度剩余"\]/);
 assert.match(c,/valid\?usageNum\(quota.remaining\):q.sharesSitePool\?"共用":"未提供"/);
});
test("tables share number alignment and distinguish missing measurements from zero",()=>{
 const create=new Function("node",c.slice(c.indexOf("function usageCell("),c.indexOf("function usageTable("))+";return usageCell");
 const cell=create((tag,className,textContent)=>({tag,className,textContent}))("未报告");assert.equal(cell.className,"usage-unreported");
 assert.equal(create((tag,className)=>({className}))("0").className,"");
 assert.match(css,/\.usage-table th,\.usage-table td\{[^}]*text-align:right/);
 assert.match(css,/\.usage-table[^\n]*usage-unreported[^{}]*\{[^}]*appearance-muted/);
});
test("quota totals show only fresh verified request pools, separately from period calls",()=>{
 const totals=new Function(c.slice(c.indexOf("function usageQuotaCurrent("),c.indexOf("function usageNum("))+c.slice(c.indexOf("function usageQuotaTotals("),c.indexOf("function renderUsageOverview("))+";return usageQuotaTotals")();
 const now=2000,entry={total:100,remaining:0,at:1000,validUntil:3000};
 assert.deepEqual(totals({entries:[entry],unknown:1},now),{used:100,remaining:0,partial:true});
 assert.equal(totals({entries:[entry]},3000),null);
 assert.equal(totals({entries:[{...entry,remaining:101}]},now),null);
});
test("usage content has no internal disclosures or hidden provider details",()=>{
 const usage=h.slice(h.indexOf('class="settings-entry-body usage-body"'),h.indexOf('id="settingsOpenFiles"'));
 assert.doesNotMatch(usage,/<(?:details|summary)\b/);
 assert.doesNotMatch(usage,/settingsUsageExplanation"[^>]*hidden/);
 const rendered=c.slice(c.indexOf("function compactQuotaTable("),c.indexOf("function renderUsageDetails("));
 assert.doesNotMatch(rendered,/node\("details"|detail\.hidden|aria-expanded/);
 assert.match(c,/usageExplain\.addEventListener\("click",\(\)=>usageCounting\.scrollIntoView/);
});
test("usage icons keep fixed space and numeric cells never break digits",()=>{
 assert.match(css,/\.usage-label>\.ui-icon,\.usage-label>\.provider-brand-mark\{[^}]*width:24px[^}]*height:24px[^}]*flex:none/);
 assert.match(css,/\.usage-table th,\.usage-table td\{[^}]*white-space:nowrap/);
 assert.doesNotMatch(css,/\.usage-table \.usage-name\{[^}]*line-clamp/);
});
