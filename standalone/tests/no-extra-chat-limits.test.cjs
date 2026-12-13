const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8'),c=fs.readFileSync('standalone/client.js','utf8');
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i);return s.slice(i,j)}
test('ordinary text and vision attachment entry has no four-file restriction; drawing keeps existing restriction',()=>{
 const upload=cut(c,'async function uploadSelected(', 'function initDomesticProviderLinks(');
 assert.match(upload,/S\.composerMode==="image"&&S\.attachments.length\+files.length>4/);
 const chat=cut(w,'async function chat(req,env,user,','const lines=[],context=[],nativeFiles=');
 assert.doesNotMatch(chat,/attachments.length>4/);
});
test('normalizes complete prior user and assistant text without clipping',()=>{
 const run=new Function('truncate','historicalMediaText',cut(w,'function currentTimeContext(','function deepVisionModel(')+'return chatProviderHistory;')((x,n)=>x.slice(0,n),x=>x);
 const turns=[{role:'user',body:'用户原文'.repeat(2000)},{role:'assistant',body:'回复原文'.repeat(3000)},{role:'user',body:'继续'}];
 assert.deepEqual(run(turns).slice(1),turns.map(({role,body})=>({role,content:body})));
});
test('no legacy raw 8/12/2.8MB model gates; preserve Groq count and exact encoded ceiling',()=>{
 const planning=cut(w,'async function planNativeChatAttachments(', '// History keeps owner-private');
 assert.doesNotMatch(planning,/8000000|12000000|2800000/);
 assert.match(planning,/if\(images.length>3\)/);
 assert.match(w,/provider==="groq"&&inputParts.length&&utf\(json\).byteLength>20000000/);
 assert.match(w,/freeVisionTransportBytes\(provider,files\)/);
});
test('dedicated free chat leaves max output at provider defaults even without attachments',()=>{
 assert.match(w,/siteGeminiCredential,\[\{role:"user",body:thisTurn\}\],true,15000,null,/);
 assert.match(w,/provider==="site-zai"&&policy\?\.useProviderOutputDefault/);
 const route=cut(w,'result=await callExternal("site-zai",model,zaiCredential','primarySucceeded=true;');
 assert.match(route,/useProviderOutputDefault:true/);
});
