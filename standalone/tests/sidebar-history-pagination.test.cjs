const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),w=fs.readFileSync("standalone/worker.js","utf8");
test("history cursor is scoped, ordered and bounded",()=>{
 const src=w.slice(w.indexOf(' if(path==="/api/chats"&&req.method==="GET"){'),w.indexOf(' const hit=path.match('));
 assert.match(src,/where=\["user_id=\?","archived_at"/);
 assert.match(src,/\(pinned_at,updated_at,id\)<\(\?,\?,\?\)/);
 assert.match(src,/ORDER BY pinned_at DESC,updated_at DESC,id DESC LIMIT 101/);
 assert.match(src,/rows.slice\(0,100\)/);
 assert.match(src,/nextCursor:/);
 assert.match(c,/historyScope!==scope/);
 assert.match(c,/box.scrollHeight-box.clientHeight-box.scrollTop>120/);
 assert.match(c,/if\(!currentHistoryRequest\(seq,scope\)\)return/);
});
test("older history merges without duplicate rows",()=>{
 const f=new Function(c.slice(c.indexOf("function mergeHistoryRows("),c.indexOf("function currentHistoryRequest("))+";return mergeHistoryRows")();
 assert.deepEqual(f([{id:"a",title:"old"},{id:"b"}],[{id:"a",title:"new"},{id:"c"}]),[{id:"a",title:"new"},{id:"b"},{id:"c"}]);
});
test("actions do not reopen a manually closed drawer",()=>{
 const src=c.slice(c.indexOf("function actionItem("),c.indexOf("function openChatActions("));
 assert.doesNotMatch(src,/openMenu\(/);
 assert.match(c,/newChat\(Boolean\(anchor\)\)/);
 assert.match(c,/if\(keepDrawer!==true\)closeMenu\(\)/);
});

test("recent cleanup archives only overflow in the current account, without deleting history",()=>{
 const {DatabaseSync}=require("node:sqlite");
 const db=new DatabaseSync(":memory:");
 db.exec("CREATE TABLE chats(id TEXT PRIMARY KEY,user_id TEXT,title TEXT,provider TEXT,model TEXT,updated_at INTEGER,project_id TEXT,pinned_at INTEGER,archived_at INTEGER); CREATE TABLE messages(id TEXT PRIMARY KEY,chat_id TEXT);");
 const route=w.slice(w.indexOf(' if(path==="/api/chats/recent"'),w.indexOf(' if(path==="/api/chats"&&req.method==="GET"){'));
 assert.match(route,/requireUser\(user\)/);
 assert.match(route,/env\.DB\.batch\(\[archive,page\]\)/);
 const [archive,page]=[...route.matchAll(/env\.DB\.prepare\("([^"]+)"\)/g)].map(r=>db.prepare(r[1]));
 const add=db.prepare("INSERT INTO chats VALUES (?,?,?,?,?,?,?,?,?)");
 for(let i=1;i<=23;i++){const id=String(i).padStart(2,"0");add.run(id,"a",id,"deepseek","flash",5,null,0,0)}
 add.run("p","a","p","deepseek","flash",1,null,17,0);
 add.run("x","a","x","deepseek","flash",99,null,0,7);
 add.run("b","b","b","deepseek","flash",0,null,0,0);
 db.exec("INSERT INTO messages VALUES ('m','01')");
 assert.equal(archive.run(88,"a","a").changes,3);
 assert.deepEqual(page.all("a").map(row=>row.id),["p",...Array.from({length:20},(_,i)=>String(23-i).padStart(2,"0"))]);
 assert.equal(page.all("b").length,1);
 assert.equal(db.prepare("SELECT count(*) AS n FROM messages WHERE chat_id='01'").get().n,1);
 assert.equal(db.prepare("SELECT archived_at FROM chats WHERE id='x'").get().archived_at,7);
 assert.equal(archive.run(89,"a","a").changes,0);

 const restoreSql=w.match(/dbRun\(env\.DB,"(UPDATE chats SET archived_at=0,updated_at=CASE WHEN archived_at>0[^"]+)"/)[1];
 const restore=db.prepare(restoreSql);
 assert.equal(restore.run(91,"01","b").changes,0);
 assert.equal(restore.run(91,"01","a").changes,1);
 assert.equal(archive.run(92,"a","a").changes,1);
 assert.deepEqual(page.all("a").slice(0,2).map(x=>x.id),["p","01"]);
 assert.equal(db.prepare("SELECT archived_at FROM chats WHERE id='04'").get().archived_at,92);
 db.close();
});

test("recent cleanup is requested only for the first ordinary history page",()=>{
 const fetchSource=c.slice(c.indexOf("async function fetchChats("),c.indexOf("async function loadOlderHistory("));
 assert.match(fetchSource,/const recent=!S\.archivedView&&!S\.activeProjectId/);
 assert.match(fetchSource,/recent&&!cursor\?await api\("\/api\/chats\/recent",\{\}\):await api\(chatHistoryUrl\(cursor\)\)/);
});
