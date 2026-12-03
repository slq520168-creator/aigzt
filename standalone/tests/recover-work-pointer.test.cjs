const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync("standalone/client.js","utf8");
const source=src.slice(src.indexOf("const WORK_RECEIPT_POINTER_TTL="),src.indexOf("/* Recover the original paid request"));
const id="094bdb13-81a7-4385-bda7-4e316889f720",chat="65c94adc-9d5c-4b9f-8d7f-79c1940e5efc";
function create(owner,storage,newApi){
 const S={user:owner?{id:owner}:null},button={},label={},calls=[],chatReads=[];
 const api=async(...args)=>{calls.push(args);return newApi(...args)};
 const get=new Function("S","$","localStorage","api","loadChat","flashError",source+"\nreturn {workReceiptPointer,rememberWorkReceipt,syncWorkReceiptPointer,syncWorkReceiptOwner};");
 const f=get(S,n=>n==="recoverWorkButton"?button:label,{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},api,async id=>{chatReads.push(id);S.chatId=id},()=>{});
 return {S,button,label,calls,chatReads,...f};
}
test("a reopened work receipt uses only its original GET, and chats are revealed only after the user opens it",async()=>{
 const store=new Map(),a=create("alice",store,async()=>({state:"pending"}));a.rememberWorkReceipt("alice",id,null);
 assert.equal(a.button.hidden,false);assert.deepEqual(Object.keys(JSON.parse([...store.values()][0])),["requestId","chatId","at"]);
 const reopened=create("alice",store,async()=>({state:"complete",result:{chatId:chat}}));
 await reopened.syncWorkReceiptPointer("alice");
 assert.equal(reopened.label.textContent,"查看上次工作回复");assert.deepEqual(reopened.chatReads,[]);
 assert.deepEqual(reopened.calls[0],["/api/chat/receipt/"+id,undefined,6500]);
 await reopened.syncWorkReceiptPointer("alice",true);
 assert.deepEqual(reopened.chatReads,[chat]);assert.equal(reopened.button.hidden,true);
});
test("recovery never leaks across account switches and ignores expired pointers",async()=>{
 const store=new Map(),a=create("alice",store,async()=>({state:"pending"}));
 a.rememberWorkReceipt("alice",id,chat);
 const b=create("bob",store,async()=>{throw Error("must not query another account")});
 b.syncWorkReceiptOwner("bob");assert.equal(b.button.hidden,true);assert.equal(b.calls.length,0);
 let unpause;const w=create("alice",store,()=>new Promise(r=>{unpause=r}));
 const pending=w.syncWorkReceiptPointer("alice",true);w.S.user={id:"bob"};unpause({state:"complete",result:{chatId:chat}});await pending;
 assert.deepEqual(w.chatReads,[]);assert.ok(store.has("aigzt:last-work-receipt:alice"));
 const expired=JSON.parse(store.get("aigzt:last-work-receipt:alice"));expired.at=Date.now()-8*86400000;store.set("aigzt:last-work-receipt:alice",JSON.stringify(expired));
 assert.equal(a.workReceiptPointer("alice"),null);
});
