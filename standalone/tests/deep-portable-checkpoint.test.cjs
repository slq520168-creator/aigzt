const {test}=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm");
const source=fs.readFileSync(require.resolve("../worker.js"),"utf8");
function section(a,b){const i=source.indexOf(a),j=source.indexOf(b,i+1);return source.slice(i,j)}
const current="deepseek-chat",other="deepseek-reasoner",head="a".repeat(40);
const ctx={repo:{id:"r",full_name:"owner/repo",branch:"main",updated_at:37,private:0,ciphertext:""},links:[],repoHead:head,modelGrant:"g"};
function setup(lookup=async()=>null){
 return vm.runInNewContext(section("function deepTaskScope","function deepTaskHistory")+section("async function deepLoadCheckpoint","async function deepEdits")+
 '\n;({deepTaskScope,deepCanContinueAcrossModel,deepLoadCheckpoint})',
 {DEEP_MODELS:new Set([current,other]),assertDeepGithub:async()=>{},dbGet:lookup,deepCheckpointEntries:entries=>entries,Date});
}
test("only known DeepSeek models on the same public unauthenticated repo with a completed read checkpoint may switch",()=>{
 const {deepTaskScope,deepCanContinueAcrossModel}=setup(),task={portableReadOnly:true,head,scope:deepTaskScope(ctx,current)};
 assert.equal(deepCanContinueAcrossModel(task,ctx,other),true);
 for(const c of [{...ctx,repo:{...ctx.repo,private:1}},{...ctx,repo:{...ctx.repo,ciphertext:"secret"}},{...ctx,links:[{id:"l"}]},{...ctx,repo:{...ctx.repo,updated_at:38}},{...ctx,modelGrant:null}])assert.equal(deepCanContinueAcrossModel(task,c,other),false);
 for(const t of [{...task,portableReadOnly:false},{...task,head:null},{...task,scope:{...task.scope,model:"elsewhere"}}])assert.equal(deepCanContinueAcrossModel(t,ctx,other),false);
 assert.equal(deepCanContinueAcrossModel(task,ctx,"elsewhere"),false);
});
test("portable cache requires exact owner, chat, message, HEAD, grant and original model; no unlocked cache replay",async()=>{
 const entries=[["repo_tree:cached",'{"ok":true}']];let doc;
 const api=setup(async(_,sql,owner,chat,msg,after)=>{
  assert.match(sql,/user_id=\? AND chat_id=\? AND message_id=\? AND expires_at>\?/);
  assert.deepEqual([owner,chat,msg],["owner","chat","message"]);assert.ok(after>Date.now()-1000);
  return {payload:JSON.stringify(doc)};
 });
 const read=(c=ctx,from=current)=>api.deepLoadCheckpoint({}, {id:"owner"}, "chat","message",c,other,null,from);
 const good={head,scope:api.deepTaskScope(ctx,current),portableGrant:"g",entries};
 doc=good;assert.deepEqual(JSON.parse(JSON.stringify(await read())),entries);
 for(const d of [{...good,head:"b".repeat(40)},{...good,portableGrant:"old"},{...good,requestId:"other"},{...good,scope:{...good.scope,model:other}}]){
  doc=d;assert.equal((await read()).length,0);
 }
 doc=good;assert.equal((await read(ctx,null)).length,0);
 assert.equal((await read({...ctx,repo:{...ctx.repo,private:1}})).length,0);
});
