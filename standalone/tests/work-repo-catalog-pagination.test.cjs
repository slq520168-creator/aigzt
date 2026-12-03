const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../worker.js"),"utf8")
 .replace("const HTML=__HTML__;","const HTML='';").replace("const CSS=__CSS__;","const CSS='';")
 .replace("const CLIENT=__CLIENT__;","const CLIENT='';").replace("export default","const worker=");
const bindings=fetch=>new Function("fetch",source+"\nreturn {githubRepoCatalog,repoConnect,workRoutes};")(fetch);
const row=(owner,name,priv=false)=>({full_name:owner+"/"+name,private:priv,default_branch:"main"});
const page=(rows,link="")=>Response.json(rows,{headers:link?{Link:link}:{}});
const next=(pathname,p)=>"<https://api.github.com"+pathname+"?per_page=100&page="+p+'>; rel="next"';
const auth="github_pat_TEST_dummy";
test("public catalog reads the next GitHub page, never forwards a token, and returns only public repos for that account",async()=>{
 const calls=[];
 const {githubRepoCatalog}=bindings(async (input,init)=>{
  const u=new URL(input);calls.push({u,init});
  return u.searchParams.get("page")==="1"?page([row("Sample-Dev","one"),row("other","x"),row("Sample-Dev","hidden",true)],next("/user/9919/repos",2)):page([row("sample-dev","two")]);
 });
 const first=await githubRepoCatalog({username:"Sample-Dev"}),second=await githubRepoCatalog({username:"Sample-Dev",page:first.nextPage});
 assert.deepEqual(first,{repos:[{full_name:"sample-dev/one",url:"https://github.com/sample-dev/one",branch:"main",private:false}],nextPage:2});
 assert.equal(second.repos[0].full_name,"sample-dev/two");assert.equal(second.nextPage,null);
 assert.ok(calls.every(({u,init})=>u.pathname==="/users/Sample-Dev/repos"&&u.searchParams.get("type")==="owner"&&u.searchParams.get("per_page")==="100"&&!init.headers.authorization&&init.redirect==="manual"));
});
test("token catalog uses the authenticated user endpoint across owners, collaborations and organization memberships",async()=>{
 const {githubRepoCatalog}=bindings(async(input,init)=>{
  const u=new URL(input);
  assert.equal(u.origin,"https://api.github.com");
  assert.equal(u.pathname,"/user/repos");
  assert.equal(u.searchParams.get("affiliation"),"owner,collaborator,organization_member");
  assert.equal(init.headers.authorization,"Bearer "+auth);
  assert.equal(init.redirect,"manual");
  return page([row("user","a",true),row("org","b",true),row("collaborator","c")]);
 });
 assert.deepEqual((await githubRepoCatalog({token:auth,page:3})).repos.map(r=>[r.full_name,r.private]),[["user/a",true],["org/b",true],["collaborator/c",false]]);
});
test("catalog rejects caller URL syntax, mixed credentials, illegal pages and untrusted pagination links",async()=>{
 let count=0;
 const {githubRepoCatalog}=bindings(async(input)=>{
  count++;
  assert.equal(new URL(input).hostname,"api.github.com");
  return page([],'<https://example.test/user/repos?page=2>; rel="next"');
 });
 for(const input of [{username:"abc/../user"},{username:"abc",token:auth},{token:"x\r\na: b"},{username:"abc",page:-1},{username:"abc",page:"1"}]){
  await assert.rejects(()=>githubRepoCatalog(input),{status:400});
 }
 assert.equal(count,0);
 await assert.rejects(()=>githubRepoCatalog({token:auth}),{status:502});assert.equal(count,1);
});
test("GitHub denial never falls back to anonymous and quota remains distinct",async()=>{
 for(const [status,headers,code] of [[401,{},"REPO_TOKEN_INVALID"],[403,{},"REPO_TOKEN_PERMISSION"],[403,{"x-ratelimit-remaining":"0"},"REPO_RATE_LIMIT"],[429,{},"REPO_RATE_LIMIT"]]){
  let requests=0;
  const {githubRepoCatalog}=bindings(async()=>{requests++;return Response.json({message:"never forward provider details "+auth},{status,headers})});
  await assert.rejects(()=>githubRepoCatalog({token:auth}),error=>error.code===code&&!error.message.includes(auth));assert.equal(requests,1);
 }
});
test("selected repo returns the existing chat ID and stores a new token only for that repo, without changing four existing authorizations",async()=>{
 const {DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(":memory:");
 try{
  db.exec("CREATE TABLE imai_work_repositories (user_id TEXT NOT NULL,id TEXT NOT NULL,full_name TEXT NOT NULL,url TEXT NOT NULL,branch TEXT NOT NULL,private INTEGER NOT NULL,iv TEXT NOT NULL,ciphertext TEXT NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY(user_id,id),UNIQUE(user_id,full_name,branch))");
  for(let n=1;n<=4;n++)db.prepare("INSERT INTO imai_work_repositories VALUES ('owner',?,?,?,'main',1,'unchanged-iv',?,7)").run("old-"+n,"owner/old-"+n,"https://github.com/owner/old-"+n,"unchanged-seal-"+n);
  const before=db.prepare("SELECT * FROM imai_work_repositories ORDER BY id").all();
  const env={KEY_ENCRYPTION_SECRET:Buffer.alloc(32,73).toString("base64"),DB:{prepare(q){return {bind(...args){return {
   first:async()=>db.prepare(q).get(...args),run:async()=>({meta:{changes:Number(db.prepare(q).run(...args).changes)}})
  }}}}}};
  let calls=[];
  const {repoConnect}=bindings(async (input,init)=>{
   calls.push(input);
   assert.equal(init.headers.authorization,"Bearer "+auth);
   return Response.json(input.endsWith("/branches/main")?{name:"main",commit:{sha:"a".repeat(40)}}:row("org","selected",true));
  });
  const res=await repoConnect(env,{id:"owner"},{url:"https://github.com/org/selected",branch:"main",token:auth});
  const result=await res.json();
  assert.equal(res.headers.get("cache-control"),"no-store");
  assert.equal(calls.length,2);
  assert.deepEqual(result,{ok:true,repo:{id:result.repo.id,full_name:"org/selected",url:"https://github.com/org/selected",branch:"main",private:1,has_token:1}});
  assert.ok(!JSON.stringify(result).includes(auth));
  assert.deepEqual(db.prepare("SELECT * FROM imai_work_repositories WHERE id LIKE 'old-%' ORDER BY id").all(),before);
  const saved=db.prepare("SELECT * FROM imai_work_repositories WHERE user_id='owner' AND id=?").get(result.repo.id);
  assert.equal(saved.private,1);assert.ok(saved.iv);assert.ok(saved.ciphertext);assert.ok(!JSON.stringify(saved).includes(auth));
 }finally{db.close()}
});
