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
