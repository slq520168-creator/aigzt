const {test}=require("node:test");
const assert=require("node:assert/strict");
const {DatabaseSync}=require("node:sqlite");
const {readFileSync}=require("node:fs");
const worker=readFileSync("standalone/worker.js","utf8"),client=readFileSync("standalone/client.js","utf8");
const html=readFileSync("standalone/index.html","utf8");
test("the existing settings guide describes actual folding, keyboard actions, limits and backup",()=>{
 assert.match(html,/<details class="settings-entry" id="settingsGuide">/);
 for(const text of ["超过五行","展开全文","收起","Shift + Enter","保存 TXT","不打包图片或附件","不能导入恢复","保留 30 天","不承诺永久保存"])assert.ok(html.includes(text),text);
 assert.match(client,/USER_MESSAGE_PREVIEW_LINES=5/);
 assert.match(client,/e.key==="Enter"&&!e.shiftKey&&!e.isComposing/);
 assert.match(client,/settingsExportChat"\)\.addEventListener/);
 assert.match(html,/<button[^>]+id="settingsOpenFiles"/);
});
test("authenticated text export covers 170+ turns, is bounded to initial high-water, and never reads another account",async()=>{
 const route=new Function(worker.replace(/const (HTML|CSS|CLIENT|ADMIN_HTML|ADMIN_CSS|ADMIN_JS|MANAGED_TOOLS_SEED)=__[A-Z_]+__;/g,"const $1='';").replace("export default {","return {"))();
 const db=new DatabaseSync(":memory:");
 db.exec("CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT); CREATE TABLE sessions(tokenhash TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER); CREATE TABLE chats(id TEXT PRIMARY KEY,user_id TEXT,title TEXT,pinned_at INTEGER,archived_at INTEGER,project_id TEXT); CREATE TABLE messages(id TEXT PRIMARY KEY,chat_id TEXT,user_id TEXT,role TEXT,body TEXT,created_at INTEGER);");
 const chats=["11111111-1111-4111-8111-111111111111","22222222-2222-4222-8222-222222222222"];
 const dbBinding={prepare(sql){return{bind(...args){return {first:async()=>db.prepare(sql).get(...args)??null,all:async()=>({results:db.prepare(sql).all(...args)})}}}}};
 for(const id of [1,2]){
  const who="user"+id,key=String(id).repeat(64),hash=Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key))).toString("hex");
  db.prepare("INSERT INTO users VALUES(?,?)").run(who,who+"@example.com");
  db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(hash,who,Date.now()+60000);
  db.prepare("INSERT INTO chats VALUES(?,?,?,0,0,NULL)").run(chats[id-1],who,"备份");
 }
 const save=db.prepare("INSERT INTO messages VALUES(?,?,?,?,?,?)");
 const ids=Array.from({length:172},(_,i)=>"msg-"+String(i).padStart(3,"0"));
 for(const [i,id] of [...ids.entries()].reverse())save.run(id,chats[0],"user1",i%2?"user":"assistant","line "+i,Math.floor(i/2));
 save.run("inconsistent",chats[0],"user2","user","private",1);
 save.run("other",chats[1],"user2","user","private",1);
 const api=(path,id=1)=>route.fetch(new Request("https://aigzt.example"+path,{headers:id?{cookie:"aigzt_session="+String(id).repeat(64)}:{}}),{DB:dbBinding},{});
 const path="/api/chats/"+chats[0]+"?export=text";
 assert.equal((await api(path,0)).status,401);
 assert.equal((await api(path,2)).status,404);
 assert.equal((await api(path+"&cursor=oops")).status,400);
 const readChatExport=new Function(client.slice(client.indexOf("async function readChatExport("),client.indexOf("async function exportChat("))+"\nreturn readChatExport")();
 let count=0;
 const got=await readChatExport(async(url)=>{
  const r=await api(url);assert.equal(r.status,200);
  const d=await r.json();assert.equal(d.messages.length,++count<5?40:12);
  if(count===1)save.run("late",chats[0],"user1","user","after snapshot",200);
  return d;
 },chats[0]);
 assert.equal(count,5);assert.equal(got.title,"备份");
 assert.equal(got.parts.join(""),ids.map((_,i)=>(i%2?"我：":"AI：")+"line "+i).join("\n\n"));
 await assert.rejects(readChatExport(async()=>({messages:[],nextCursor:"repeat"}),chats[0]),/聊天导出未完成/);
});
