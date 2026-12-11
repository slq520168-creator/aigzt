const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const js=fs.readFileSync('standalone/client.js','utf8');
const cut=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)));
test('reply draw and prompt cards explicitly use the same image action, without replacing attachments',()=>{
 const calls=[], S={busy:false,freeToolsMode:false,attachments:[]}, input={value:'',focus(){}};
 const draft=new Function('S','$','confirm','flashError','setComposerMode','sendMessage',cut('function messageDraft(','function retiredImageMessage(')+'return messageDraft')(S,()=>input,()=>true,()=>{},()=>{},(...args)=>calls.push(args));
 assert.equal(draft('a forest cabin',true,'image'),true);
 assert.deepEqual(calls[0],[null,false,null,null,false,true]);
 assert.equal(draft('hello',true,'text'),true);
 assert.equal(calls[1][5],false);
 S.attachments.push({id:'existing'});
 assert.equal(draft('another image',true,'image'),false);
 assert.equal(calls.length,2);
 assert.equal(S.attachments.length,1);
});
test('explicit image uses automatic site image job, not selected free or personal chat credentials; ordinary free remains isolated',()=>{
 assert.match(js,/replyDraw=replyDraw===true\|\|retryContext\?\.replyDraw===true/);
 assert.match(js,/selectedChatMode==="free"&&submittedMode!=="text"&&!replyDraw/);
 assert.match(js,/replyDraw\?"free":retryContext\?\.payload\?\.imageProvider/);
 assert.match(js,/const requestChatMode=replyDraw\?"auto":/);
 assert.match(js,/if\(replyDraw\)\{requestProvider="free";requestModel="free:auto"\}/);
 assert.match(js,/requestChatMode==="auto"&&imageProvider!=="replicate"\?\{chatMode:"auto"\}/);
 assert.match(js,/payload:retryPayload,replyDraw/);
});
