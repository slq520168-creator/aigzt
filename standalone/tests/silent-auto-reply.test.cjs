const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const w=fs.readFileSync(path.join(__dirname,'../worker.js'),'utf8');
const c=fs.readFileSync(path.join(__dirname,'../client.js'),'utf8');
test('delayed automatic retry retains normal reply UI with no transition message',()=>{
 const block=c.slice(c.indexOf('function showQueuedReply('),c.indexOf('function appendStoredChatMessage('));
 const children=[],states=[],bubble={replaceChildren(...v){children.push(...v)}};
 const row={querySelector:()=>bubble};
 const run=new Function('node','setPortraitState','setTimeout','clearTimeout',block+';return showQueuedReply')(
  (_t,_css,label)=>({label}),(_row,state)=>states.push(state),()=>1,()=>{});
 run({requestId:'receipt'},row,'owner');
 assert.deepEqual(states,['thinking']);assert.deepEqual(children.map(x=>x.label),['停止']);
 assert.doesNotMatch(block,/等待免费线路|取消等待/);
});
test('queued retries keep the originating project and reply settings',()=>{
 assert.match(w,/projectId:b\.projectId,creativeMode:b\.creativeMode,attempt:0/);
 assert.match(w,/attachments:item\.attachments,replyLevel:item\.level,projectId:item\.projectId,creativeMode:item\.creativeMode/);
});
