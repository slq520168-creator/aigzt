const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const w=fs.readFileSync(path.join(__dirname,'../worker.js'),'utf8'),c=fs.readFileSync(path.join(__dirname,'../client.js'),'utf8');
const cut=(src,a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
test('Gemini free region is based on verified Cloudflare country metadata',()=>{
 const {siteGeminiFreeRegion,siteGeminiRegion}=new Function(cut(w,'const SITE_GEMINI_MODEL','async function siteGeminiKey')+'return {siteGeminiFreeRegion,siteGeminiRegion}')();
 for(const country of ['KH','US','JP','SG'])assert.equal(siteGeminiFreeRegion({cf:{country}}),true);
 for(const country of ['GB','DE','CH','NO','CN','XX'])assert.equal(siteGeminiFreeRegion({cf:{country}}),false);
 assert.equal(siteGeminiRegion({cf:{country:'JP'}}),false);
 assert.equal(siteGeminiFreeRegion({headers:new Headers({'cf-ipcountry':'US'})}),false);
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
test('every normal chat mode reaches attachment reads with five original files',async()=>{
 // Execute the actual chat entry through the first storage read. Keep the later
 // lexical binding to catch any accidental read before initialization.
 const body=cut(w,'async function chat(req,env,user,','  if(!obj)throw Error("附件不存在或无权访问")')+' return {key, obj};\n }\n const model = null;\n}\nreturn chat;';
 const names=['requireUser','checkChatResourceMode','requireSiteGemini','requireSiteZai','readSiteGeminiState','assertSiteGeminiReady','personalLongChat','ATTACHMENT_TEXT_MAX','customModelId','effectiveReplyLevel'];
 const defaults=[()=>{},b=>b.chatMode,async()=>{},async()=>{},async()=>null,()=>{},()=>false,2000000,()=>false,()=> 'standard'];
 const chat=new Function(...names,body)(...defaults);
 const id='aaaaaaaa-aaaa-4aaa-baaa-aaaaaaaaaaaa',files=Array.from({length:5},(_,i)=>id.slice(0,-1)+i),img={size:24};
 const env={MEDIA:{head:async()=>img}};
 for(const [provider,model,chatMode] of [['site-gemini','gemini-3.5-flash-lite','free'],['site-zai','glm-4.6v-flash','free'],['free','free:auto','auto'],['openai','gpt-4.1-mini','personal']]){
  assert.deepEqual(await chat(null,env,{id:'owner'},null,undefined,null,{provider,model,chatMode,attachments:files}),{key:'owner/'+files[0],obj:img});
 }
});
