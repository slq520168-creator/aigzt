const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {DatabaseSync}=require("node:sqlite");
const root=path.join(__dirname,"..");
test("history and receipt indexes change plans without changing scope or ordered results",()=>{
 const db=new DatabaseSync(":memory:");
 db.exec("CREATE TABLE chats(id TEXT PRIMARY KEY,user_id TEXT,archived_at INTEGER,pinned_at INTEGER,updated_at INTEGER); CREATE INDEX ix_chats_user_time ON chats(user_id,updated_at DESC); CREATE TABLE image_jobs(id TEXT PRIMARY KEY,user_id TEXT,message_id TEXT,charged_day TEXT,created_at INTEGER);CREATE INDEX ix_image_jobs_user_created ON image_jobs(user_id,created_at DESC); CREATE TABLE imai_request_receipts(user_id TEXT,request_id TEXT,state TEXT,created_at INTEGER,PRIMARY KEY(user_id,request_id));");
 const add=db.prepare("INSERT INTO chats VALUES(?,?,?,?,?)"),job=db.prepare("INSERT INTO image_jobs VALUES(?,?,?,?,?)"),receipt=db.prepare("INSERT INTO imai_request_receipts VALUES(?,?,?,?)");
 for(let i=0;i<370;i++){add.run("c"+i,i<350?"owner":"other",i%8===0?1:0,i%41===0?100+i:0,Math.floor(i/2));job.run("j"+i,i<350?"owner":"other","msg"+i,i%3===0?"video-free":"different",i);receipt.run("owner","r"+i,i%2===0?"complete":"pending",i);}
 const scope=[
  ["SELECT id FROM chats WHERE user_id=? AND archived_at=0 ORDER BY pinned_at DESC,updated_at DESC,id DESC LIMIT 101",["owner"],"ix_aigzt_chats_active_order"],
  ["SELECT id FROM chats WHERE user_id=? AND archived_at=0 AND pinned_at=0 ORDER BY updated_at DESC,id DESC LIMIT -1 OFFSET 20",["owner"],"ix_aigzt_chats_active_order"],
  ["SELECT id FROM image_jobs WHERE user_id=? AND message_id=? AND charged_day='video-free'",["owner","msg3"],"ix_aigzt_image_jobs_user_message_day"],
  ["SELECT request_id FROM imai_request_receipts WHERE state IN ('complete','retryable') AND created_at<?", [165],"ix_aigzt_receipts_terminal_created"],
 ];
 const before=scope.map(([s,p])=>db.prepare(s).all(...p));
 db.exec(fs.readFileSync(path.join(root,"migrations","20261205-targeted-read-indexes.sql"),"utf8"));
 for(const [i,[s,p,idx]] of scope.entries()){
  const result=db.prepare(s).all(...p);
  assert.deepEqual(i===3?result.map(x=>x.request_id).sort():result,i===3?before[i].map(x=>x.request_id).sort():before[i]);
  const plan=db.prepare("EXPLAIN QUERY PLAN "+s).all(...p).map(x=>x.detail).join("\n");
  assert.match(plan,new RegExp(idx));if(i<2)assert.doesNotMatch(plan,/TEMP B-TREE/);
 }
 db.close();
});
test("closed provider panel does not fetch logos and guest catalog is on demand",()=>{
 const s=fs.readFileSync(path.join(root,"client.js"),"utf8");
 assert.match(s,/if\(!\$\("modelDialog"\)\.open\|\|!panel\.open\|\|panel\.hidden\)return;/);
 assert.match(s,/\$\("modelExtra"\)\.addEventListener\("toggle",initDomesticProviderLinks\)/);
 assert.match(s,/void finishOpenRouterOAuth\(\);if\(S\.user\)void loadCatalog\(\)/);
 assert.match(s,/show\("modelDialog"\);void loadCatalog\(\)/);
});
