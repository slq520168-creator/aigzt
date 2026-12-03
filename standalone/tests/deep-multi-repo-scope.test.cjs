const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),crypto=require("node:crypto");
const src=fs.readFileSync(require.resolve("../worker.js"),"utf8");
function part(a,b){const i=src.indexOf(a),j=src.indexOf(b,i+1);assert.ok(i>=0&&j>i);return src.slice(i,j)}
const alpha={id:"1",full_name:"acct/alpha",branch:"main",private:0,ciphertext:"",updated_at:7};
const beta={id:"2",full_name:"acct/beta",branch:"main",private:1,ciphertext:"opaque",updated_at:8};
function sandbox(overrides={}){
 return vm.runInNewContext(part("function deepTaskScope","async function assertDeepGithub")+part("async function deepLoadCheckpoint","async function deepEdits")+part("function deepReadCallKey","function deepParseTextCalls")+ 
 ';({deepDefs,deepTaskScope,deepTargetContext,deepPinRepoSet,deepLoadCheckpoint,deepReadCallKey})',
 {DEEP_MODELS:new Set(["deepseek-chat","deepseek-reasoner"]),DEEP_REVIEW_CACHE_BYTES:16*2**20,sha:async s=>crypto.createHash("sha256").update(s).digest("hex"),assertDeepGithub:async()=>{},deepRepoCacheScope:async()=>null,deepRepoKey:async(_,u,r)=>u.id+':'+r.id,deepHead:async r=>r.id.repeat(40),workError:(s,status)=>Object.assign(Error(s),{status}),deepCheckpointEntries:items=>items,...overrides});
}
test("multi-repo tools require a repo scope; unselected aliases, absent target and tokenless writes fail before I/O",async()=>{
 const {deepDefs,deepTargetContext,deepPinRepoSet}=sandbox(),ctx={repos:[alpha,beta],links:[]};
 await deepPinRepoSet({}, {id:"owner"},ctx);
 for(const tool of deepDefs(ctx)){
  if(!tool.function.name.startsWith("repo_"))continue;
  const p=tool.function.parameters;
  assert.ok(p.required.includes("repository"));assert.equal(p.properties.repository.enum.length,2);
 }
 assert.equal(deepTargetContext(ctx,"repo_read","acct/beta@main").repo.id,"2");
 assert.throws(()=>deepTargetContext(ctx,"repo_read","other/repo@main"),e=>e.status===403);
 assert.throws(()=>deepTargetContext(ctx,"repo_read",undefined),e=>e.status===403);
 assert.throws(()=>deepTargetContext(ctx,"repo_commit_plan","acct/alpha@main"),e=>e.status===403);
 assert.equal(deepTargetContext(ctx,"repo_commit_plan","acct/beta@main").repo.id,"2");
});
test("repo-set keys, cache roots and authorization revisions are distinct and checkpoint requires all heads",async()=>{
 let row;const api=sandbox({dbGet:async(_,sql,...a)=>{assert.match(sql,/user_id=\? AND chat_id=\? AND message_id=\?/);assert.deepEqual(a.slice(0,3),["owner","chat","message"]);return row}});
 const ctx={repos:[beta,alpha],links:[]},model="deepseek-chat";
 await api.deepPinRepoSet({}, {id:"owner"},ctx);
 const a=api.deepTargetContext(ctx,"repo_read","acct/alpha@main"),b=api.deepTargetContext(ctx,"repo_read","acct/beta@main");
 assert.notEqual(a.repoHead,b.repoHead);assert.notEqual(a,b);
 assert.notEqual(api.deepReadCallKey("repo_read",{repository:"acct/alpha@main",path:"README.md"}),api.deepReadCallKey("repo_read",{repository:"acct/beta@main",path:"README.md"}));
 const scope=api.deepTaskScope(ctx,model),entries=[["repo_read:cached","evidence"]];
 row={payload:JSON.stringify({scope,head:ctx.repoHead,entries})};
 const read=c=>api.deepLoadCheckpoint({}, {id:"owner"}, "chat","message",c,model);
 assert.equal((await read(ctx)).length,1);
 assert.equal((await read({...ctx,repoHead:"0".repeat(64)})).length,0);
 assert.equal((await read({...ctx,repos:[alpha,{...beta,updated_at:9}]})).length,0);
});
