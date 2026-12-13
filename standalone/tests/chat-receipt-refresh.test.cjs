const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs');
test('only a current known chat can reuse a complete server receipt; pinned ordering survives',()=>{
 const s=fs.readFileSync(__dirname+'/../client.js','utf8');
 const state={chatId:'a',chats:[{id:'p',pinned_at:1},{id:'b',updated_at:2,pinned_at:0},{id:'a',pinned_at:0,updated_at:1}]};
 const apply=new Function('S','historyLoading','historyScope','chatHistoryScope','renderHistory',s.slice(s.indexOf('function applyChatReceipt('),s.indexOf('async function fetchChats('))+'return applyChatReceipt')(state,false,'owner',()=> 'owner',()=>{});
 const r={assistantMessageId:'t',chatId:'a',provider:'free',model:'free:auto',createdAt:3};
 assert.equal(apply(r),true);assert.deepEqual(state.chats.map(c=>c.id),['p','a','b']);
 for(const change of [{chatId:'x'},{createdAt:1},{replayed:true},{model:null}])assert.equal(apply({...r,...change}),false);
 state.archivedView=true;assert.equal(apply(r),false)
});
