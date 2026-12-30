import test from 'node:test';
import assert from 'node:assert/strict';
const loader=()=>import('../local-models/chat-session.mjs').catch(()=>null);
const fakeStorage=()=>{const m=new Map();return {getItem:key=>m.get(key)||null,setItem:(k,v)=>m.set(k,v),keys:()=>[...m.keys()]}};
test('local history is owner scoped, multi-turn, and never overwrites cloud history keys',async()=>{
 const m=await loader();assert.ok(m,'missing local chat history implementation');
 const storage=fakeStorage(),a=m.createLocalChatSession({storage,owner:'a',id:()=> 'l1',now:()=>123});
 const session=a.create('qwen3');
 a.append(session.id,{role:'user',content:'你好'});a.append(session.id,{role:'assistant',content:'你好！'});
 const b=m.createLocalChatSession({storage,owner:'b'}),reload=m.createLocalChatSession({storage,owner:'a'});
 assert.equal(b.history().length,0);assert.equal(reload.get(session.id).messages.length,2);
 assert.equal(reload.get(session.id).title,'你好');
 assert.ok(storage.keys().every(k=>k.startsWith('aigzt:local-chat:')));
});
test('regeneration removes only the last assistant response, preserving the original question',async()=>{
 const m=await loader();assert.ok(m);const a=m.createLocalChatSession({storage:fakeStorage(),owner:'a',id:()=> 'l2'});
 const s=a.create('qwen3');a.append(s.id,{role:'user',content:'一'});a.append(s.id,{role:'assistant',content:'二'});a.append(s.id,{role:'user',content:'三'});a.append(s.id,{role:'assistant',content:'四'});
 assert.deepEqual(a.regenerate(s.id).messages.map(x=>x.content),['一','二','三']);
});
