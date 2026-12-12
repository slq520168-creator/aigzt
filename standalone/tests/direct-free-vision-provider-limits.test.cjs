const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const w=fs.readFileSync(path.join(__dirname,'../worker.js'),'utf8'),c=fs.readFileSync(path.join(__dirname,'../client.js'),'utf8');
const cut=(src,a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
test('only free direct vision loses the four-attachment cap; automatic and personal are unchanged',()=>{
 const {directFreeVisionLane,siteGeminiFreeRegion,siteGeminiRegion}=new Function(cut(w,'const SITE_GEMINI_MODEL','async function siteGeminiKey')+'return {directFreeVisionLane,siteGeminiFreeRegion,siteGeminiRegion}')();
 assert.equal(directFreeVisionLane('site-zai','glm-4.6v-flash','free'),true);
 assert.equal(directFreeVisionLane('site-gemini','gemini-3.5-flash-lite','free'),true);
 for(const mode of ['auto','personal','work'])assert.equal(directFreeVisionLane('site-gemini','gemini-3.5-flash-lite',mode),false);
 assert.equal(directFreeVisionLane('site-zai','glm-4.7-flash','free'),false);
 for(const country of ['KH','US','JP','SG'])assert.equal(siteGeminiFreeRegion({cf:{country}}),true);
 for(const country of ['GB','DE','CH','NO','CN','XX'])assert.equal(siteGeminiFreeRegion({cf:{country}}),false);
 assert.equal(siteGeminiRegion({cf:{country:'JP'}}),false);
 assert.equal(siteGeminiFreeRegion({headers:new Headers({'cf-ipcountry':'US'})}),false);
 assert.match(w,/if\(!freeDirectVision&&attachments.length>4\)/);assert.match(c,/if\(!directVision&&S.attachments.length\+files.length>4\)/);
});
test('Gemini only keeps the provider inline byte ceiling; output config is omitted for direct free vision',()=>{
 const {siteGeminiWireBody,freeVisionTransportBytes}=new Function('ATTACHMENT_UPLOAD_MAX',cut(w,'function geminiInlineParts','async function planNativeChatAttachments')+'return {siteGeminiWireBody,freeVisionTransportBytes}')(24000000);
 const files=Array.from({length:5},()=>({size:2500000}));
 assert.doesNotThrow(()=>freeVisionTransportBytes('site-gemini',files));
 assert.throws(()=>freeVisionTransportBytes('site-gemini',files.concat(files)),{status:413});
 assert.doesNotThrow(()=>freeVisionTransportBytes('site-zai',files));
 const body=siteGeminiWireBody([{role:'user',body:'测试'}],[],null);
 assert.equal('generationConfig' in body,false);
 assert.deepEqual(siteGeminiWireBody([{role:'user',body:'测试'}],[],800).generationConfig,{maxOutputTokens:800});
});
test('both free vision requests reach attachment reads before later model normalization',async()=>{
 // Execute the actual chat entry through the first storage read. Keep the later
 // lexical binding to catch any accidental read before initialization.
 const body=cut(w,'async function chat(req,env,user,','  if(!obj)throw Error("附件不存在或无权访问")')+' return {freeDirectVision, key, obj};\n }\n const model = null;\n}\nreturn chat;';
 const names=['requireUser','checkChatResourceMode','requireSiteGemini','requireSiteZai','readSiteGeminiState','assertSiteGeminiReady','personalLongChat','ATTACHMENT_TEXT_MAX','customModelId','effectiveReplyLevel','directFreeVisionLane'];
 const defaults=[()=>{},b=>b.chatMode,async()=>{},async()=>{},async()=>null,()=>{},()=>false,2000000,()=>false,()=> 'standard',(p,m,mode)=>mode==='free'&&(p==='site-gemini'&&m==='gemini-3.5-flash-lite'||p==='site-zai'&&m==='glm-4.6v-flash')];
 const chat=new Function(...names,body)(...defaults);
 const id='aaaaaaaa-aaaa-4aaa-baaa-aaaaaaaaaaaa',files=Array(5).fill(id),img={size:24};
 const env={MEDIA:{head:async()=>img}};
 for(const [provider,model] of [['site-gemini','gemini-3.5-flash-lite'],['site-zai','glm-4.6v-flash']]){
  assert.deepEqual(await chat(null,env,{id:'owner'},null,undefined,null,{provider,model,chatMode:'free',attachments:files}),{freeDirectVision:true,key:'owner/'+id,obj:img});
 }
 await assert.rejects(chat(null,env,{id:'owner'},null,undefined,null,{provider:'free',model:'free:auto',chatMode:'auto',attachments:files}),/一次最多四个附件/);
});
