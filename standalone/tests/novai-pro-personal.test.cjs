const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync(require.resolve('../worker.js'),'utf8');
const c=fs.readFileSync(require.resolve('../client.js'),'utf8');
const part=(src,a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+a.length));
const model='glm-4.6v-flash',textModel='glm-4.7-flash';
const helper=part(w,'function novaiProVisionModel','const screenshotGuidance');
const [guard,publishedFree]=new Function('workError',part(w,'const NOVAI_PRO_FREE_CHAT_IDS','async function rememberSuccessfulModel')+';return [requirePersonalChatConnection,providerModelIsFree]')((message,status)=>Object.assign(Error(message),{status}));
const photo={type:'image/png',inline:'data:image/png;base64,YQ==',size:1};
test('only the documented personal NovAI vision model accepts images; PDFs remain unsupported',async()=>{
 const allowed=new Function(part(c,'function modelAcceptsNativeImage','function dedicatedFreeVisionTurn')+';return modelAcceptsNativeImage')();
 assert.equal(allowed('novai_pro',model),true);
 assert.equal(allowed('novai_pro',textModel),false);
 assert.equal(allowed('novai',model),false);
 const plan=new Function('ATTACHMENT_UPLOAD_MAX',helper+part(w,'function personalGoogleVisionModel','// History keeps owner-private file references')+';return planNativeChatAttachments')(24000000);
 assert.equal((await plan({},'novai_pro',model,[photo])).parts[0].image_url.url,photo.inline);
 await assert.rejects(plan({},'novai_pro',textModel,[photo]),{code:'ATTACHMENT_UNSUPPORTED'});
 await assert.rejects(plan({},'novai_pro',model,[{type:'application/pdf',size:1}]),{code:'ATTACHMENT_UNSUPPORTED'});
});
test('personal NovAI text and vision stream once, with the selected model and bound key; no automatic request',async()=>{
 const requests=[];
 const deps={requireModelId:()=>{},HOSTS:{novai_pro:{host:'aiapi-pro.com',path:'/v1/chat/completions'}},providerModelIsFree:publishedFree,chatProviderHistory:x=>x,SITE_GEMINI_MODEL:'unused',
 fetch:async(url,init)=>{requests.push({url,headers:init.headers,body:JSON.parse(init.body)});return new Response('data: '+JSON.stringify({choices:[{delta:{content:'测试回复'},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}})},
 replyWasLimited:()=>false,verifiedTokenUsage:()=>null,measuredUsageBilling:()=>null,confirmedWebSearch:()=>false,CHAT_REPLY_CHARS:250000};
 const fn=new Function(...Object.keys(deps),helper+part(w,'async function readChatCompletionStream','// Storage uploads retain bounded protection')+';return callExternal')(...Object.values(deps));
 const history=[{role:'user',content:'看看图片'}],img={type:'image_url',image_url:{url:photo.inline}},pieces=[];
 const call=(id,input,personalChat)=>fn('novai_pro',id,'test-personal-key',history,false,1000,100,x=>pieces.push(x),false,false,input,1500,false,{personalChat});
 assert.equal((await call(model,[img],true)).content,'测试回复');
 assert.equal((await call(textModel,[],true)).content,'测试回复');
 await assert.rejects(call(model,[img],false),{code:'ATTACHMENT_UNSUPPORTED'});
 assert.equal(requests.length,2);
 assert.deepEqual(requests.map(r=>r.body.model),[model,textModel]);
 assert.deepEqual(pieces,['测试回复','测试回复']);
 for(const req of requests){assert.equal(req.url,'https://aiapi-pro.com/v1/chat/completions');assert.equal(req.headers.authorization,'Bearer test-personal-key');assert.equal(req.body.stream,true)}
 assert.deepEqual(requests[0].body.messages[0].content,[{type:'text',text:'看看图片'},img]);
 assert.equal(requests[1].body.messages[0].content,'看看图片');
});

test('personal dispatch requires verified NovAI credentials, but never paid consent for its allowlisted free chat models',()=>{
 assert.match(w,/if\(resourceMode==="personal"\)requirePersonalChatConnection\(provider,model,connected\);/);
 for(const id of [model,textModel,'glm-4.1v-thinking-flash'])assert.doesNotThrow(()=>guard('novai_pro',id,{verified:true,consent:false}));
 assert.throws(()=>guard('novai_pro',model,{verified:false,consent:false}),{code:'AUTH'});
 for(const [p,id] of [['novai_pro','glm-5'],['novai_pro','cogview-3-flash'],['novai',model],['doubao','doubao-seed-2-1-turbo-260628']])assert.throws(()=>guard(p,id,{verified:true,consent:false}),{code:'CONSENT_REQUIRED'});
});
