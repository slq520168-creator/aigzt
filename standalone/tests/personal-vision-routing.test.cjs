const assert=require('node:assert/strict'),fs=require('node:fs'),{test}=require('node:test');
const w=fs.readFileSync(require.resolve('../worker.js'),'utf8'), c=fs.readFileSync(require.resolve('../client.js'),'utf8');
const chunk=(src,a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+a.length));
const gemma='gemma-4-26b-a4b-it';
const parts=['YQ==','Yg=='].map(data=>({type:'image_url',image_url:{url:'data:image/png;base64,'+data}}));
test('personal picker recognizes the existing Gemma model but not an arbitrary Google ID',()=>{
 const supports=new Function(chunk(c,'function modelAcceptsNativeImage','function arrangeModelsByCapability')+';return modelAcceptsNativeImage')();
 assert.equal(supports('gemini',gemma),true);
 assert.equal(supports('gemini','gemma-2-9b-it'),false);
});
test('personal Google sends original images in order as inline data, preserves context and never tries a platform key',async()=>{
 const seen=[];
 const wiring=chunk(w,'function personalGoogleVisionModel','async function planNativeChatAttachments');
 const external=chunk(w,'async function callExternal(','// Storage uploads retain bounded protection');
 const deps={requireModelId:()=>{},HOSTS:{gemini:{host:'generativelanguage.googleapis.com'}},SITE_GEMINI_MODEL:'gemini-3.5-flash-lite',providerModelIsFree:()=>true,chatProviderHistory:x=>x,fetch:async(url,init)=>{seen.push({url,headers:init.headers,body:JSON.parse(init.body)});return Response.json({candidates:[{content:{parts:[{text:'fixture answer'}]}}]})},replyMedia:x=>({content:x[0].text,images:[]}),verifiedTokenUsage:()=>null,measuredUsageBilling:()=>null,confirmedWebSearch:()=>false,replyWasLimited:()=>false,truncate:x=>x,CHAT_REPLY_CHARS:250000,utf:x=>new TextEncoder().encode(x)};
 const call=new Function(...Object.keys(deps),wiring+external+';return callExternal')(...Object.values(deps));
 const history=[{role:'system',content:'识图要求'},{role:'user',content:'前一问'},{role:'assistant',content:'前一答'},{role:'user',content:'比较两张图'}];
 const result=await call('gemini',gemma,'personal-test-key',history,true,15000,750,null,false,false,parts,2000,false,{personalChat:true});
 assert.equal(result.content,'fixture answer');
 assert.equal(seen.length,1);
 assert.equal(seen[0].url,'https://generativelanguage.googleapis.com/v1beta/models/'+gemma+':generateContent');
 assert.equal(seen[0].headers['x-goog-api-key'],'personal-test-key');
 assert.deepEqual(seen[0].body.systemInstruction,{parts:[{text:'识图要求'}]});
 assert.deepEqual(seen[0].body.contents,[{role:'user',parts:[{text:'前一问'}]},{role:'model',parts:[{text:'前一答'}]},{role:'user',parts:[{text:'比较两张图'},...['YQ==','Yg=='].map(data=>({inlineData:{mimeType:'image/png',data}}))]}]);
 assert.equal(seen[0].body.generationConfig,undefined);
});
test('backend admits personal Gemma photos but does not relabel PDF or a text-only Google model',async()=>{
 const deps={ATTACHMENT_UPLOAD_MAX:24000000,attachmentImageEncoding:()=> 'image/png',nativeAttachmentImage:()=>true,toB64:()=> 'YQ=='};
 const fn=new Function(...Object.keys(deps),chunk(w,'function personalGoogleVisionModel','// History keeps owner-private file references')+';return planNativeChatAttachments')(...Object.values(deps));
 const env={MEDIA:{get:async()=>({size:1,arrayBuffer:async()=>Uint8Array.of(97).buffer})}};
 const files=[{type:'image/png',size:1,key:'fake'}];
 assert.equal((await fn(env,'gemini',gemma,files)).provider,'gemini');
 await assert.rejects(fn(env,'gemini','gemma-2-9b-it',files),{code:'ATTACHMENT_UNSUPPORTED'});
 await assert.rejects(fn(env,'gemini',gemma,[{type:'application/pdf',size:1,key:'fake'}]),{code:'ATTACHMENT_UNSUPPORTED'});
});

test('Ark Turbo supports image attachments through the personal route only',async()=>{
 const ark='doubao-seed-2-1-turbo-260628';
 const supports=new Function(chunk(c,'function modelAcceptsNativeImage','function arrangeModelsByCapability')+';return modelAcceptsNativeImage')();
 assert.equal(supports('doubao',ark),true);
 assert.equal(supports('doubao','ordinary-text-model'),false);
 const deps={ATTACHMENT_UPLOAD_MAX:24000000,attachmentImageEncoding:()=> 'image/png',nativeAttachmentImage:()=>true,toB64:()=> 'YQ=='};
 const fn=new Function(...Object.keys(deps),chunk(w,'function personalGoogleVisionModel','// History keeps owner-private file references')+';return planNativeChatAttachments')(...Object.values(deps));
 const env={MEDIA:{get:async()=>({size:1,arrayBuffer:async()=>Uint8Array.of(97).buffer})}};
 const files=[{type:'image/png',size:1,key:'fake'}];
 assert.equal((await fn(env,'doubao',ark,files)).provider,'doubao');
 await assert.rejects(fn(env,'doubao','ordinary-text-model',files),{code:'ATTACHMENT_UNSUPPORTED'});
 await assert.rejects(fn(env,'doubao',ark,[{type:'application/pdf',size:1,key:'fake'}]),{code:'ATTACHMENT_UNSUPPORTED'});
});
test('personal picker starts on connected models and retains last seen xKiro catalog for the same binding',()=>{
 assert.match(c,/selectSource\(scope==="personal"\?"connected"/);
 const baseUrl='https://api.xkiro.com/v1',provider='custom-example';
 const item={provider,baseUrl,model:'x/first',updatedAt:1,catalog:[{id:'x/first'},{id:'x/second',inputImages:true}]};
 const S={savedProviders:{},connected:{}};
 const remember=new Function('S',chunk(c,'function rememberCustomConnection','function closeCustomModelEditor')+';return rememberCustomConnection')(S);
 remember(S.savedProviders,item);
 remember(S.savedProviders,{...item,catalog:[]});
 assert.deepEqual(S.connected[provider].map(x=>x.id),['x/first','x/second']);
 assert.equal(S.connected[provider][1].inputImages,true);
 remember(S.savedProviders,{...item,updatedAt:2,catalog:[]});
 assert.deepEqual(S.connected[provider].map(x=>x.id),['x/first']);
});
