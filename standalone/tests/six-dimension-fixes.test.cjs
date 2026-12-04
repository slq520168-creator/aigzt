const {test,after}=require("node:test");
const {execFileSync}=require("node:child_process");
const assert=require("node:assert/strict");
const {readFileSync,copyFileSync,mkdtempSync,rmSync}=require("node:fs");
const path=require("node:path"),os=require("node:os");
const {pathToFileURL}=require("node:url");
const http=require("node:http");
const dir=path.join(__dirname,".."),worker=readFileSync(path.join(dir,"worker.js"),"utf8");
const target="https://aigzt.youxuansi.online";
const version=worker.match(/const ASSET_VERSION="([^"]+)"/)[1];
const req=(p,o)=>new Request(target+p,o);
async function moduleAt(file,t){
 const temp=mkdtempSync(path.join(os.tmpdir(),"aigzt-six-"));
 const module=path.join(temp,"worker.mjs");copyFileSync(file,module);t.after(()=>rmSync(temp,{recursive:true,force:true}));
 return (await import(pathToFileURL(module))).default;
}
let built=process.env.AIGZT_TEST_WORKER;
if(!built){
 const output=mkdtempSync(path.join(os.tmpdir(),"aigzt-six-build-"));
 built=path.join(output,"worker.mjs");
 after(()=>rmSync(output,{recursive:true,force:true}));
 execFileSync(process.execPath,[path.join(dir,"build.mjs"),built]);
}
test("versioned resources accept weak validators without weakening cache version isolation",async t=>{
 const w=await moduleAt(built,t);
 for(const [file,ext] of [["/app.js","js"],["/style.css","css"]]){
  const path=file+"?v="+version,etag='"'+version+'-'+ext+'"';
  for(const supplied of [etag,"W/"+etag,'"unrelated", W/'+etag,"*"]){
   const r=await w.fetch(req(path,{headers:{"if-none-match":supplied}}),{});
   assert.equal(r.status,304);assert.equal(await r.text(),"");assert.match(r.headers.get("cache-control"),/immutable/);
  }
  const stale=await w.fetch(req(path,{headers:{"if-none-match":'W/"different"'}}),{});
  assert.equal(stale.status,200);
  const unversioned=await w.fetch(req(file,{headers:{"if-none-match":etag}}),{});
  assert.equal(unversioned.status,200);assert.equal(unversioned.headers.get("cache-control"),"no-store");
 }
});
test("cold and immutable warm icon responses keep identical official bytes and HSTS",async t=>{
 const w=await moduleAt(built,t),png=readFileSync(path.join(dir,"assets","aigzt-premium-192.png"));
 let cached=null,gets=0,puts=0;
 const prev=globalThis.caches;t.after(()=>{globalThis.caches=prev});
 globalThis.caches={default:{match:async()=>cached?.clone(),put:async(_,r)=>{puts++;cached=r}}};
 const env={MEDIA:{get:async()=>{gets++;return {size:png.length,arrayBuffer:async()=>Uint8Array.from(png).buffer}}}};
 const target=req("/tool-icons/v1/longcat.chat");
 const cold=await w.fetch(target,env);assert.equal(cold.status,200);assert.equal(cold.headers.get("x-aigzt-icon-cache"),"miss");
 assert.deepEqual(Buffer.from(await cold.arrayBuffer()),png);assert.equal(gets,1);assert.equal(puts,1);
 const srv=http.createServer((_,res)=>{res.setHeader("content-type","image/png");res.setHeader("cache-control","public,max-age=604800,immutable");res.end(png)});
 await new Promise(resolve=>srv.listen(0,"127.0.0.1",resolve));t.after(()=>srv.close());
 cached=await fetch("http://127.0.0.1:"+srv.address().port);
 assert.throws(()=>cached.headers.set("x-probe","1"),TypeError);
 if(process.env.AIGZT_BASELINE_WORKER){
  const before=await moduleAt(process.env.AIGZT_BASELINE_WORKER,t);
  const old=await before.fetch(target,env);
  assert.equal(old.status,500);assert.equal(old.headers.has("strict-transport-security"),false);
 }
 const warm=await w.fetch(target,env);assert.equal(warm.status,200);assert.equal(warm.headers.get("x-aigzt-icon-cache"),"hit");
 assert.equal(warm.headers.get("strict-transport-security"),"max-age=15552000");assert.deepEqual(Buffer.from(await warm.arrayBuffer()),png);
 assert.equal(gets,1);assert.equal(puts,1);
});
test("liveness never reads dependencies; concurrent readiness calls check once and fail closed",async t=>{
 const w=await moduleAt(built,t),prev=globalThis.caches;t.after(()=>{globalThis.caches=prev});
 let db=0,r2=0,cacheWrites=0;
 globalThis.caches={default:{match:async()=>undefined,put:async()=>{cacheWrites++}}};
 const env={DB:{prepare(sql){assert.equal(sql,"SELECT 1 AS ready");db++;return {first:async()=>1}}},MEDIA:{head:async key=>{r2++;assert.equal(key,"public-tool-previews/v2/category-sprite.png");return null}}};
 const live=await (await w.fetch(req("/health"),env)).json();
 assert.equal(live.worker,"alive");assert.equal(live.readiness,"not_checked");assert.deepEqual(live.dependencies,{database:"not_checked",storage:"not_checked"});assert.equal(db+r2,0);
 const warm=await Promise.all(Array.from({length:3},()=>w.fetch(req("/health/readiness"),env)));
 for(const r of warm){assert.equal(r.status,200);assert.deepEqual((await r.json()).dependencies,{database:"ready",storage:"ready"})}
 assert.deepEqual([db,r2,cacheWrites],[1,1,1]);
 await w.fetch(req("/health/readiness?x=unique"),env);assert.deepEqual([db,r2,cacheWrites],[1,1,1]);
 const w2=await moduleAt(built,t);
 const failure=await w2.fetch(req("/health/readiness"),{DB:{prepare(){throw Error("engine offline")}}});
 assert.equal(failure.status,503);assert.deepEqual((await failure.json()).dependencies,{database:"unavailable",storage:"not_configured"});
});
test("installed manifest does not declare a portrait lock",async t=>{
 const w=await moduleAt(built,t),r=await w.fetch(req("/manifest.webmanifest"),{});
 const m=await r.json();assert.equal(m.display,"standalone");assert.equal(m.start_url,"/");assert.equal(Object.hasOwn(m,"orientation"),false);
});
