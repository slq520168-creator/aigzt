const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {DatabaseSync}=require("node:sqlite");
const source=fs.readFileSync(path.join(__dirname,"../worker.js"),"utf8");
const block=source.slice(source.indexOf("/* DeepSeek work tools in the existing chat;"),source.indexOf("async function chat(req,env,user"));
const id="b1b1b1b1-b1b1-41b1-a1b1-b1b1b1b1b1b1",other="c1c1c1c1-c1c1-41c1-a1c1-c1c1c1c1c1c1",repoHead="a".repeat(40),model="deepseek-flash";
function fixture(){
 const DB=new DatabaseSync(":memory:");
 const ddl=block.match(/prepare\("(CREATE TABLE IF NOT EXISTS imai_deep_checkpoints[^"]+)"/)[1];
 DB.exec("PRAGMA foreign_keys=ON; CREATE TABLE messages(id TEXT PRIMARY KEY)");DB.exec(ddl);
 DB.prepare("INSERT INTO messages VALUES(?)").run(id);
 const api=new Function("dbRun","dbGet","workSensitive",block+";return {deepSaveCheckpoint,deepLoadCheckpoint};")((d,s,...v)=>d.prepare(s).run(...v),(d,s,...v)=>d.prepare(s).get(...v),v=>v.includes("SECRET_SAMPLE"));
 const ctx={repo:{id:"repo",full_name:"x/y",branch:"main",updated_at:1},links:[],repoHead};
 return {DB,api,ctx,env:{DB}};
}
test("in-flight repository evidence survives reopening and is bound to account, chat, request, scope and HEAD",async()=>{
 const f=fixture(), {api,ctx,env,DB}=f,identity={id:"owner"};
 const original=[["repo_read:ok","actual file text"],["repo_read:bad","SECRET_SAMPLE"],["database_query:no","private rows"]];
 await api.deepSaveCheckpoint(env,identity,"chat",id,ctx,model,original,other);
 const reopen=()=>fixture().api;
 assert.deepEqual(await reopen().deepLoadCheckpoint(env,identity,"chat",id,ctx,model,other),[["repo_read:ok","actual file text"]]);
 assert.equal(await api.deepSaveCheckpoint(env,identity,"another-chat",id,ctx,model,original,id),false);
 assert.deepEqual(await api.deepLoadCheckpoint(env,identity,"chat",id,ctx,model,other),[["repo_read:ok","actual file text"]]);
 for(const [u,c,x,m,r] of [
  [{id:"another"},"chat",ctx,model,other],[identity,"other-chat",ctx,model,other],
  [identity,"chat",{...ctx,repoHead:"b".repeat(40)},model,other],
  [identity,"chat",{...ctx,repo:{...ctx.repo,updated_at:2}},model,other],
  [identity,"chat",ctx,"deepseek-v4-pro",other],[identity,"chat",ctx,model,id]
 ]) assert.deepEqual(await api.deepLoadCheckpoint(env,u,c,id,x,m,r),[]);
 DB.prepare("UPDATE imai_deep_checkpoints SET expires_at=?").run(Date.now()-1000);
 assert.deepEqual(await api.deepLoadCheckpoint(env,identity,"chat",id,ctx,model,other),[]);
 DB.prepare("DELETE FROM messages WHERE id=?").run(id);
 assert.equal(DB.prepare("SELECT COUNT(*) n FROM imai_deep_checkpoints").get().n,0);
});
