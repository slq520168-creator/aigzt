const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8'),c=fs.readFileSync('standalone/client.js','utf8');
function slice(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i);return s.slice(i,j)}
test('both client and worker detect explicit appearance modifications, not recognition',()=>{
 const a=slice(c,'function automaticReferenceEdit(','// Resolve each turn'),b=slice(w,'function automaticReferenceEdit(','function imagePromptTaskIntent(');assert.equal(a.trim(),b.trim());
 const check=new Function(a+'return automaticReferenceEdit')();
 for(const text of ['修改发型','帮我更换衣服','发型换成短发','服装改成白色','请把人物的头发改成黑色','给这张照片换个发型','保持面部不变，修改服装','换个发型，不要改脸','Change the hairstyle to short hair','Please change the outfit'])assert.equal(check(text),true,text);
 for(const text of ['识别这张图片','解释这张照片','分析她的发型','怎么修改发型','不要改发型','保持服装和背景','请写修改发型的提示词','Explain how to change the hair'])assert.equal(check(text),false,text);
 assert.match(w,/resourceMode==="auto"&&body.chatMode==="auto"&&body.mode!=="code"/);
 assert.match(w,/imageIds.size===attachments.length&&automaticReferenceEdit\(typed\)/);
});
test('new single-reference edits use Qwen then compatible Qwen lightning; multi-reference stays original',()=>{
 const fn=new Function(slice(w,'const IM_IMAGE_STAGES=Object.freeze','function imageStageRemaining(')+'return {imageStages,imageSpaceNextAfterQuota}')();
 assert.deepEqual(fn.imageStages({v:14,editFallback:true,refs:['x']}),['qwen-edit','qwen-edit-lightning']);
 assert.deepEqual(fn.imageStages({v:14,editFallback:true,refs:['x','y']}),['qwen-edit']);
 assert.deepEqual(fn.imageStages({v:14}),['qwen-edit']);
 assert.equal(fn.imageSpaceNextAfterQuota({v:14,stage:0,editFallback:true,refs:['x']},'qwen-edit'),2);
 assert.deepEqual(fn.imageStages({v:11,drawOrder:'krea-second'}),['zimage','krea','rio','glm','vexa']);
});
test('fallback uses original single owned attachment and actual Lightning schema',async()=>{
 const calls=[]; const fn=new Function('fetch','nativeAttachmentImage',slice(w,'const IM_IMAGE_STAGES=Object.freeze','function imageStageRemaining(')+slice(w,'async function submitAutomaticSpaceImage(','function rejectRetiredImageEdit(')+'return submitAutomaticSpaceImage')(async(url,opt)=>{calls.push([url,opt]);return Response.json(url.endsWith('/upload')?['/tmp/gradio/test/reference.png']:{event_id:'testFixture01'})},x=>x==='image/png');
 const id='11111111-1111-4111-8111-111111111111';const env={MEDIA:{get:async k=>{assert.equal(k,'owner/'+id);return {httpMetadata:{contentType:'image/png'},arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer}}}};
 await fn(env,{id:'owner'},{refs:[id],seed:42,p:'修改发型'},'qwen-edit-lightning');
 const payload=JSON.parse(calls[1][1].body).data;assert.equal(payload[0].path,'/tmp/gradio/test/reference.png');assert.deepEqual(payload.slice(1),['修改发型',42,false,1,4]);assert.ok(calls.every(([url])=>new URL(url).hostname==='akhaliq-qwen-image-edit-2511-lightning.hf.space'));
});
