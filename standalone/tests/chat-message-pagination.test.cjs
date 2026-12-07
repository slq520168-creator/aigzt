const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),w=fs.readFileSync("standalone/worker.js","utf8");
const route=w.slice(w.indexOf('  if(!cmd&&req.method==="GET"){',w.indexOf(' const hit=path.match(/^\\/api\\/chats')),w.indexOf('  if(req.method==="POST"&&cmd==="delete"){'));
const validKey=w.slice(w.indexOf("function chatExportKey("),w.indexOf("async function chatTextExportPage("));
function historyEndpoint(fixtures){
 const fail=(message,status)=>({message,status}),response=value=>value,chat={id:"chat-1"};
 let reads=0;
 const env={DB:{prepare(sql){return {bind(...args){return{async all(){
  reads++;
  assert.match(sql,/m\.chat_id=\? AND m\.user_id=\?/);
  assert.match(sql,/ORDER BY m\.created_at DESC,m\.id DESC LIMIT 151/);
  const [chatId,userId,time,id]=args;
  const cmp=(a,b)=>a.created_at-b.created_at||a.id.localeCompare(b.id);
  const comparison=sql.includes("(m.created_at,m.id)<=")?1:0;
  const results=fixtures.filter(m=>m.chat_id===chatId&&m.user_id===userId&&(time==null||cmp(m,{created_at:time,id})<comparison)).sort((a,b)=>cmp(b,a)).slice(0,151);
  return {results};
 }}}}}}};
 const dbGet=async(_db,sql,chatId,userId,id)=>{
  assert.match(sql,/chat_id=\? AND user_id=\? AND id=\?/);
  return fixtures.find(m=>m.chat_id===chatId&&m.user_id===userId&&m.id===id);
 };
 const run=new Function("env","dbGet","response","fail",validKey+";return async function(url,user){const req={method:'GET'},cmd=null,c={id:'chat-1'},chatId=c.id;"+route+"}");
 const dispatch=run(env,dbGet,response,fail);
 return {get:params=>dispatch(new URL("https://example.test/api/chats/chat-1?"+new URLSearchParams(params)),{id:"owner"}),reads:()=>reads};
}
test("open latest stored messages, then reach all older rows once including identical timestamps",async()=>{
 const rows=Array.from({length:322},(_,i)=>({id:"m-"+String(i).padStart(4,"0"),created_at:Math.floor(i/3),chat_id:"chat-1",user_id:"owner"}));
 const api=historyEndpoint([...rows,{id:"private",created_at:1000,chat_id:"chat-1",user_id:"another"}]);
 const a=await api.get();assert.deepEqual(a.messages,rows.slice(-150));assert.ok(a.olderCursor);
 const b=await api.get({before:a.olderCursor}),d=await api.get({before:b.olderCursor});
 assert.deepEqual([...d.messages,...b.messages,...a.messages],rows);
 assert.equal(d.olderCursor,null);assert.equal(api.reads(),3);
 const want=await api.get({focusMessage:rows[41].id});
 assert.equal(want.focused,true);assert.equal(want.messages.at(-1).id,rows[41].id);
 const denied=await api.get({focusMessage:"private"});
 assert.equal(denied.focused,false);assert.equal(denied.messages.at(-1).id,rows.at(-1).id);
 assert.equal((await api.get({before:"not-json"})).status,400);assert.equal(api.reads(),5);
});
test("client older loader keeps the reading position and ignores a switched conversation",async()=>{
 const source=c.slice(c.indexOf("function appendStoredChatMessage("),c.indexOf("function newChat("));
 const viewport={scrollHeight:100,scrollTop:30};
 const list={querySelectorAll:()=>[{dataset:{messageId:"recent"}}]};
 const button={isConnected:true,disabled:false,addEventListener(_event,fn){this.click=fn},after(fragment){this.added=fragment.rows;viewport.scrollHeight+=20*fragment.rows.length},remove(){this.isConnected=false}};
 const S={user:{id:"owner"},chatId:"chat-1"};
 let deliver,calls=0;
 const api=path=>{calls++;assert.match(path,/^\/api\/chats\/chat-1\?before=/);return new Promise(resolve=>{deliver=resolve})};
 const doc={createDocumentFragment:()=>({rows:[]})};
 const render=(_role,_body,_model,_row,_incomplete,id,_saved,_feedback,_usage,_at,_images,mount)=>{
  const row={id,classList:{contains(){return false}}};mount.rows.push(row);return row;
 };
 const setup=new Function("S","node","api","$","document","appendMessage","flashError","updateUserMessageFold","let chatOpenEpoch=5,cancelOpenedChatAnchor=null;"+source+";return olderChatMessagesButton");
 setup(S,()=>button,api,k=>k==="conversation"?viewport:list,doc,render,assert.fail,()=>{} )("chat-1","owner",5,"cursor");
 const pending=button.click();await button.click();assert.equal(calls,1);
 deliver({messages:[{id:"old"},{id:"recent"},{id:"old"}],olderCursor:"cursor2"});await pending;
 assert.deepEqual(button.added.map(x=>x.id),["old"]);assert.equal(viewport.scrollTop,50);assert.equal(button.isConnected,true);
 const stale=button.click();S.chatId="chat-2";deliver({messages:[{id:"must-not-render"}],olderCursor:null});await stale;
 assert.deepEqual(button.added.map(x=>x.id),["old"]);assert.equal(viewport.scrollTop,50);
});
