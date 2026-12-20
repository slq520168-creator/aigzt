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
 assert.match(c,/\["服务商","本站调用","Tokens","官方额度快照"\]/);
 assert.match(c,/valid\?usageNum\(quota.remaining\):q.sharesSitePool\?"共用":"未提供"/);
});
test("tables share number alignment and distinguish missing measurements from zero",()=>{
 const create=new Function("node",c.slice(c.indexOf("function usageCell("),c.indexOf("function usageTable("))+";return usageCell");
 const cell=create((tag,className,textContent)=>({tag,className,textContent}))("未报告");assert.equal(cell.className,"usage-unreported");
 assert.equal(create((tag,className)=>({className}))("0").className,"");
 assert.match(css,/\.usage-table th,\.usage-table td\{[^}]*text-align:right/);
 assert.match(css,/\.usage-table[^\n]*usage-unreported[^{}]*\{[^}]*appearance-muted/);
});
test("quota stays per service and rejects expired, invalid, or shared personal totals",()=>{
 const current=new Function(c.slice(c.indexOf("function usageQuotaCurrent("),c.indexOf("function usageLoadingPlaceholder("))+";return usageQuotaCurrent")();
 const now=2000,dailyQuota={total:100,remaining:0,at:1000,validUntil:3000};
 assert.equal(current({dailyQuota},now),true);
 assert.equal(current({dailyQuota},3000),false);
 assert.equal(current({dailyQuota:{...dailyQuota,remaining:101}},now),false);
 assert.equal(current({dailyQuota,sharesSitePool:true},now),false);
 assert.doesNotMatch(c,/usageQuotaTotals|d\.pools/);
 assert.match(c,/quota\.total.*所选模型/);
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
