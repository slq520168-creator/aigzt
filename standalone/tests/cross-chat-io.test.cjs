const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {DatabaseSync}=require('node:sqlite');
const source=fs.readFileSync(require.resolve('../worker.js'),'utf8');
const run=vm.runInNewContext('('+source.slice(source.indexOf('async function recentOtherChatContext('),source.indexOf('async function getUser(')).trim()+')');

function fixture(){
 const db=new DatabaseSync(':memory:');
 db.exec(`
 CREATE TABLE chats(id TEXT PRIMARY KEY,user_id TEXT,title TEXT,updated_at INTEGER,archived_at INTEGER);
 CREATE INDEX ix_chats_user_time ON chats(user_id,updated_at DESC);
 CREATE TABLE messages(id TEXT PRIMARY KEY,chat_id TEXT,user_id TEXT,role TEXT,body TEXT,created_at INTEGER);
 CREATE INDEX ix_messages_user_chat_time ON messages(user_id,chat_id,created_at DESC);
 CREATE INDEX ix_messages_user_created_usage ON messages(user_id,created_at);
 `);
 const sql=[];
 const api={prepare(query){return {bind(...args){return {async all(){
  sql.push({query,args,plan:db.prepare('EXPLAIN QUERY PLAN '+query).all(...args)});
  return {results:db.prepare(query).all(...args)};
 }}}}}};
 const chat=db.prepare('INSERT INTO chats VALUES(?,?,?,?,?)');
 const message=db.prepare('INSERT INTO messages VALUES(?,?,?,?,?,?)');
 const add=(id,c,user,date)=>message.run(id,c,user,'user',id,date);
 chat.run('open','u','open',3000,0);
 chat.run('other','u','other',500,1);
 chat.run('foreign','v','foreign',3200,0);
 for(let i=0;i<12;i++)add('prior'+i,'other','u',100+i);
 add('wrong-owner','other','v',3100);
 add('wrong-chat','foreign','u',3050);
 return {db,api,sql,add,chat};
}

test('long active chat only seeks message history for a bounded set of other chats',async()=>{
 const {db,api,sql,add,chat}=fixture();
 for(let i=0;i<900;i++){
  chat.run('older'+i,'u','older',i%90,0);
  add('old'+i,'older'+i,'u',i%90);
 }
 for(let i=0;i<250;i++)add('active'+i,'open','u',1000+i);
 const {results}=await run(api,'u','open');
 assert.deepEqual(results.map(x=>x.body),['prior11','prior10','prior9','prior8','prior7','prior6']);
 assert.equal(sql.length,2);
 assert.match(sql[1].query,/WITH candidates AS MATERIALIZED\s*\(SELECT .* FROM chats .*ORDER BY updated_at DESC LIMIT (?:24|\?)/);
 assert.ok(sql[1].plan.some(x=>/SEARCH chats USING INDEX ix_chats_user_time \(user_id=\?\)/.test(x.detail)));
 db.close();
});

test('fast path emits the newest six from other chats in one query with owner checks',async()=>{
 const {db,api,sql,add}=fixture();
 add('active','open','u',250);
 const {results}=await run(api,'u','open');
 assert.deepEqual(results.map(x=>x.body),['prior11','prior10','prior9','prior8','prior7','prior6']);
 assert.equal(sql.length,1);
 db.close();
});

test('former assistant answers are never injected as memories, including errors and archived replies',async()=>{
 const {db,api,sql,add}=fixture();
 const insert=db.prepare('INSERT INTO messages VALUES(?,?,?,?,?,?)');
 for(let i=0;i<40;i++)insert.run('bad'+i,'other','u','assistant','抱歉，我无法满足此请求。',900+i);
 const {results}=await run(api,'u','open');
 assert.ok(results.length>0);assert.ok(results.every(r=>r.role==='user'));
 assert.ok(results.every(r=>!r.body.includes('无法满足')));
 assert.equal(db.prepare("SELECT count(*) AS n FROM messages WHERE role='assistant'").get().n,40);
 assert.match(source,/c\.project_id=\? AND c\.id<>\? AND m\.role='user'/);
 assert.match(source,/former\.results\|\|\[\]\)\.filter\(m=>m\.role==="user"\)/);
 db.close();
});
