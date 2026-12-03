const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(require.resolve("../worker.js"),"utf8");
function runtime(){
 const a=src.indexOf("const GITHUB_WORK_CACHE_LIMIT="),b=src.indexOf("async function githubWorkRead(",a);assert(a>=0&&b>a);
 return vm.runInNewContext(src.slice(a,b)+";({githubWorkCached,githubWorkStats})",{Date});
}
test("immutable tree and blob reuse; new HEAD refreshes tree only, unchanged Blob SHA independently hits",async()=>{
 const {githubWorkCached:c,githubWorkStats:s}=runtime();let hits=0;
 const fun=async()=>{hits++;return {tree:[{path:"file.js",sha:"one"}],sha:"one",content:"YQ==",encoding:"base64"}};
 const call=(suffix,f=fun)=>c("owner/repo",suffix,{scope:"same-owner-grant"},f);
 await call("/git/trees/old?recursive=1");await call("/git/blobs/one");await call("/git/trees/new?recursive=1");await call("/git/blobs/one");
 assert.equal(hits,3);assert.equal(s().interfaces.blob.cacheHits,1);assert.equal(s().interfaces.tree.upstream,2);
});
test("same key coalesces in flight but separate authorizations never receive private cache hits",async()=>{
 const {githubWorkCached:c,githubWorkStats:s}=runtime();let release,up=0;
 const f=()=>{up++;return new Promise(r=>release=()=>r({sha:"x",content:"eA==",encoding:"base64"}))};
 const one=c("acct/private","/git/blobs/x",{scope:"owner-1-grant-revision"},f),also=c("acct/private","/git/blobs/x",{scope:"owner-1-grant-revision"},f);
 await Promise.resolve();release();
 await Promise.all([one,also]);
 assert.equal(up,1);assert.equal(s().interfaces.blob.coalesced,1);
 let owner2=0;await c("acct/private","/git/blobs/x",{scope:"owner-2-grant-revision"},async()=>{owner2++;return {sha:"x",content:"YQ==",encoding:"base64"}});
 assert.equal(owner2,1);
 assert.doesNotMatch(JSON.stringify(s()),/acct\/private|grant-revision/);
});
test("private HEAD is revalidated, and a final ref check is not coalesced or cached",async()=>{
 const {githubWorkCached:c,githubWorkStats:s}=runtime();let calls=0;
 const f=async()=>{calls++;return {commit:{sha:"h"}}};
 const path="/branches/main";
 await c("acct/repo",path,{scope:"private",privateHead:true},f);
 await c("acct/repo",path,{scope:"private",privateHead:true},f);
 await c("acct/repo",path,{scope:"private",refresh:true},f);
 assert.equal(calls,3);assert.equal(s().interfaces.head.cacheHits,0);assert.equal(s().interfaces.head.duplicateUpstream,2);
 await assert.rejects(c("acct/repo","/git/trees/a",{scope:"private"},async()=>{throw Error("rate limit")}));
 assert.equal((await c("acct/repo","/git/trees/a",{scope:"private"},async()=>({tree:[]}))).tree.length,0);
});
