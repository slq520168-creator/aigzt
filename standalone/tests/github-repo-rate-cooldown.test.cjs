const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../worker.js"),"utf8"),begin=src.indexOf("function normalizeWorkRepo("),end=src.indexOf("async function deepGithubAccountName(",begin);
const code=src.slice(begin,end),epoch=Date.parse("2026-12-04T00:00:00Z");
function fixture(fetch){
 let now=epoch;
 const x=new Function("fetch","Date","workError",code+"\nreturn {githubRepoFailure,githubRepoCatalog,githubWorkRead};")(fetch,{now:()=>now,parse:Date.parse},(message,status=400)=>Object.assign(Error(message),{status}));
 return {...x,advance(ms){now+=ms}};
}
const repo=(owner,name,priv=false)=>({full_name:owner+"/"+name,private:priv,default_branch:"main"});
const reset=seconds=>String(epoch/1000+seconds);
const limit=(headers={})=>Response.json({message:"API rate limit exceeded"},{status:403,headers});

test("real GitHub retry evidence prioritizes Retry-After or uses reset only for exhausted quota",()=>{
 const {githubRepoFailure:failure}=fixture(()=>{});
 assert.equal(failure(403,"0","90",{},false,"",reset(400)).retryAt,epoch+90000);
 assert.equal(failure(429,"17","Fri, 04 Dec 2026 00:03:00 GMT",{},true,"",reset(400)).retryAt,epoch+180000);
 assert.equal(failure(403,"0",null,{},true,"",reset(400)).retryAt,epoch+400000);
 assert.equal(failure(429,"17",null,{},true,"",reset(400)).retryAt,undefined);
 assert.equal(failure(429,"0","9999999999",{},true,"",reset(-5)).retryAt,undefined);
 assert.equal(failure(403,"17",null,{},true,"",reset(400)).code,"REPO_TOKEN_PERMISSION");
});
test("public pages coalesce in flight, cache actual public-only data briefly and preserve all pagination",async()=>{
 let release,calls=[];
 const deferred=new Promise(r=>release=r);
 const x=fixture(async (url,init)=>{
  calls.push({url,init});
  await deferred;
  return Response.json([repo("owner","one"),repo("owner","private",true)],{headers:{link:'<https://api.github.com/user/123/repos?page=2>; rel="next"'}});
 });
 const a=x.githubRepoCatalog({username:"Owner"}),b=x.githubRepoCatalog({username:"owner"});
 assert.equal(calls.length,1);
 release();
 const [first,second]=await Promise.all([a,b]);assert.deepEqual(second,first);assert.equal(first.nextPage,2);assert.equal(first.repos.length,1);
 assert.deepEqual(await x.githubRepoCatalog({username:"owner"}),first);
 assert.equal(calls.length,1);
 x.advance(120000);
 await x.githubRepoCatalog({username:"owner"});
 assert.equal(calls.length,2);
 assert.ok(calls.every(c=>!c.init.headers.authorization));
});
test("public cooldown applies to the next anonymous read, keeps fresh cache, and doesn't retry on its own",async()=>{
 const calls=[];
 const x=fixture(async (url,init)=>{
  calls.push({url,init});
  if(calls.length===1)return Response.json([repo("cached","one")]);
  if(calls.length===2)return limit({"x-ratelimit-remaining":"0","x-ratelimit-reset":reset(95)});
  return Response.json([]);
 });
 const cached=await x.githubRepoCatalog({username:"cached"});
 await assert.rejects(x.githubRepoCatalog({username:"other"}),{code:"REPO_RATE_LIMIT",retryAt:epoch+95000});
 assert.deepEqual(await x.githubRepoCatalog({username:"CACHED"}),cached);
 await assert.rejects(x.githubWorkRead("else/third","/branches/main",""),{code:"REPO_RATE_LIMIT",retryAt:epoch+95000});
 assert.equal(calls.length,2);
 x.advance(95000);
 await x.githubRepoCatalog({username:"other"});
 assert.equal(calls.length,3);
});
test("unknown provider reset triggers conservative pause without inventing a retry timestamp",async()=>{
 let calls=0;
 const x=fixture(async()=>{calls++;return calls===1?limit():Response.json([])});
 await assert.rejects(x.githubRepoCatalog({username:"owner"}),e=>e.code==="REPO_RATE_LIMIT"&&e.retryAt===undefined);
 await assert.rejects(x.githubRepoCatalog({username:"owner"}),e=>e.code==="REPO_RATE_LIMIT"&&e.retryAt===undefined);
 assert.equal(calls,1);
 x.advance(60000);
 await x.githubRepoCatalog({username:"owner"});
 assert.equal(calls,2);
});
test("authenticated pages have no cross-request cache or anonymous fallback; GitHub 429 retains the real reset",async()=>{
 const auth="github_pat_test_fixture",calls=[];
 const x=fixture(async (url,init)=>{
  calls.push({url,init});
  if(calls.length===1)return limit({"x-ratelimit-remaining":"0","x-ratelimit-reset":reset(95)});
  return Response.json([repo("another","private"+calls.length,true)]);
 });
 await assert.rejects(x.githubRepoCatalog({username:"owner"}),{retryAt:epoch+95000});
 const a=await x.githubRepoCatalog({token:auth}),b=await x.githubRepoCatalog({token:auth});
 assert.notDeepEqual(a,b);
 assert.equal(calls.length,3);
 assert.ok(calls.slice(1).every(c=>c.init.headers.authorization==="Bearer "+auth));
});
