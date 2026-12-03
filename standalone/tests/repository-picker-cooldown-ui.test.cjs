const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../client.js"),"utf8");
function helpers(){
 const code=src.match(/\/\* Repository discovery helpers \*\/([\s\S]*?)\/\* End repository discovery helpers \*\//)?.[1];
 return new Function(code+";return {noteRepoCatalogLimit,repoCatalogCooldown,repoCatalogTry,readRepoCatalogSources,newRepoCatalogScan,requestRepoCatalogPage,repoCatalogRateMessage};")();
}
const rate=retryAt=>Object.assign(Error("GitHub limit"),{code:"REPO_RATE_LIMIT",retryAt});
test("verified reset survives reopening, is owner-scoped and never auto-resumes",()=>{
 const {noteRepoCatalogLimit:note,repoCatalogTry:attempt,repoCatalogCooldown:read,repoCatalogRateMessage:message}=helpers(),now=Date.UTC(2026,11,3,9,0);
 note("a",rate(now+120000),now);
 assert.equal(read("b"),undefined);
 assert.ok(attempt("a",true,now+120000-1));
 assert.ok(attempt("a",false,now+180000));
 assert.match(message(read("a")),/17:02.*北京时间/);
 assert.equal(attempt("a",true,now+120000),undefined);
});
test("unknown provider reset permits a throttled explicit recheck without inventing a recovery time",()=>{
 const {noteRepoCatalogLimit:note,repoCatalogTry:attempt,repoCatalogCooldown:read,repoCatalogRateMessage:message}=helpers(),now=Date.UTC(2026,11,3,9,0);
 note("a",rate(null),now);
 assert.equal(read("a").reportedRetryAt,null);
 assert.match(message(read("a")),/未提供恢复时间/);
 assert.ok(attempt("a",true,now+59999));
 assert.ok(attempt("a",false,now+60000));
 assert.equal(attempt("a",true,now+60000),undefined);
});
test("rate limit stops saved credential and public pagination; actual rows and unfinished page survive",async()=>{
 const {readRepoCatalogSources:scan,newRepoCatalogScan:newScan}=helpers(),saved=[{id:"one",has_token:1},{id:"two",has_token:1}],snapshot=newScan(saved),seen=[],rows=[];
 let blocked=true;
 const read=async params=>{
  seen.push(params);
  if(params.savedId==="one"&&params.page===2&&blocked)throw rate(null);
  return {githubLogin:"owner",repos:[params],nextPage:params.savedId==="one"&&params.page===1?2:null};
 };
 await assert.rejects(scan(snapshot,()=>["owner"],read,()=>true,(_,rs)=>rows.push(...rs),()=>{}),{code:"REPO_RATE_LIMIT"});
 assert.deepEqual(seen,[{savedId:"one",page:1},{savedId:"one",page:2}]);assert.equal(rows.length,1);
 blocked=false;await scan(snapshot,()=>["owner"],read,()=>true,(_,rs)=>rows.push(...rs),()=>{});
 assert.deepEqual(seen.slice(2),[{savedId:"one",page:2},{savedId:"two",page:1},{username:"owner",page:1}]);
 assert.equal(rows.length,4);
});
test("a picker reopened before the old request finished waits, then honors the same limit",async()=>{
 const {requestRepoCatalogPage:request}=helpers();let calls=0,release;
 const first=request("a",{username:"owner"},()=>true,async()=>{calls++;await new Promise(r=>{release=r});throw rate(null)});
 const second=request("a",{savedId:"different"},()=>true,async()=>{calls++;return {}});
 release();await Promise.allSettled([first,second]);
 assert.equal(calls,1);
});
