const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8'),c=fs.readFileSync('standalone/client.js','utf8');
const streamPath='/gradio_api/queue/data?session_hash=1234567890123456';
const queueEvent=message=>'data: '+JSON.stringify(message)+'\n\n';
const completed=(success,output,event_id='1234567890123456')=>queueEvent({msg:'process_completed',event_id,success,output});
function load(fetch){
 const a=w.indexOf('const HF_PERSONAL_IMAGE_BASE='), b=w.indexOf('const customModelId=',a);
 assert.ok(a>=0&&b>a,'pinned Space route');
 return Function('fetch','customModelError','transientImageUrl','downloadImage','imageDimensions',w.slice(a,b)+';return {hfPersonalImage,checkPersonalHfImageIdentity,callPersonalHfImage,validatePersonalHfImageToken};')(fetch,(message,status,code)=>Object.assign(new Error(message),{status,code}),()=>'test-image',async()=>({a:new Uint8Array(5),mime:'image/png'}),()=>({width:1024,height:1024}));
}
test('valid free personal key must be verified before the one generation, and credentials never go to downloads',async()=>{
 const calls=[];
 const src='https://slq520-aigzt-image.hf.space';
 const api=load(async (url,opts)=>{
  calls.push([String(url),opts]);
  if(url==='https://huggingface.co/api/whoami-v2')return Response.json({type:'user',isPro:false,name:'fixture',orgs:[{name:'fixture-team'}]});
  if(url===src+'/gradio_api/call/generate')return Response.json({event_id:'1234567890123456'});
  if(String(url).endsWith(streamPath))return new Response(queueEvent({msg:'heartbeat',event_id:null})+completed(true,{data:[{url:src+'/gradio_api/file=/tmp/gradio/abc/image.png'},42]}),{headers:{'content-type':'text/event-stream'}});
  return new Response('image');
 });
 const row={base_url:src,protocol:'hf-space',model_id:'Tongyi-MAI/Z-Image-Turbo'};
 assert.equal(api.hfPersonalImage(row),true);
 assert.equal(api.hfPersonalImage({...row,base_url:'https://another.hf.space'}),false);
 const res=await api.callPersonalHfImage(row,'hf_testing_key_123456789','原始提示词',12000,'9:16');
 assert.deepEqual(res.images,['test-image']);
 assert.equal(calls.length,4);
 assert.equal(calls[1][1].headers['X-HF-Authorization'],'Bearer hf_testing_key_123456789');
 assert.deepEqual(JSON.parse(calls[1][1].body),{data:['原始提示词','9:16',-1]});
 assert.equal(calls[2][1].headers['X-HF-Authorization'],'Bearer hf_testing_key_123456789');
 assert.ok(!calls[3][1].headers?.['X-HF-Authorization']);
 assert.ok(calls.every(x=>x[1].redirect==="manual"));
});
test('Pro and unknown identities stop before any generation',async()=>{
 for(const identity of [{type:'user',isPro:true},{type:'user'},{type:'org',isPro:false}]){
  let n=0;const api=load(async()=>{n++;return Response.json(identity)});
  await assert.rejects(api.callPersonalHfImage({base_url:'https://slq520-aigzt-image.hf.space',protocol:'hf-space',model_id:'Tongyi-MAI/Z-Image-Turbo'},'hf_testing_key_123456789','test',12000),{code:'HF_IMAGE_FREE_ONLY'});
  assert.equal(n,1);
 }
});
test('Hugging Face binding and replies select the personal lane',()=>{
 assert.match(w,/resourceMode!=="personal".*?HF_IMAGE/);
 assert.match(c,/personalHfImageSelected/);
 assert.match(c,/outputImages:!videoTurn&&\(personalCloudImage\|\|personalHfImage/);
 assert.match(w,/AUTO_IMAGE_STAGES_V11_NO_VEXA=Object.freeze\(\["zimage","krea","rio"\]\)/);
});
test('bare 429 is rate limiting, not proof of exhausted quota, and does not resubmit',async()=>{
 const calls=[];
 const api=load(async(url,opts)=>{
  calls.push([String(url),opts]);
  if(url==='https://huggingface.co/api/whoami-v2')return Response.json({type:'user',isPro:false,name:'fixture',orgs:[]});
  return new Response('limited',{status:429});
 });
 await assert.rejects(api.callPersonalHfImage({base_url:'https://slq520-aigzt-image.hf.space',protocol:'hf-space',model_id:'Tongyi-MAI/Z-Image-Turbo'},'hf_testing_key_123456789','test',12000),{code:'HF_IMAGE_RATE'});
 assert.equal(calls.length,2);
});
test('binding accepts copied Bearer values and invisible clipboard edges, not interior corruption',async()=>{
 const a=w.indexOf('function customCredentialInput('),b=w.indexOf('async function fixedProviderDraftAction',a);
 const parse=Function('customModelError','HF_PERSONAL_IMAGE_BASE',w.slice(a,b)+';return customCredentialInput')((message,status,code)=>Object.assign(new Error(message),{status,code}),'https://slq520-aigzt-image.hf.space');
 const base='https://slq520-aigzt-image.hf.space';
 const token='hf_testing_key_123456789';
 assert.equal(parse(base,'\u200bBearer '+token+'\u2060\n'),token);
 assert.equal(parse(base,''),'');
 let requests=0;
 const api=load(async (url,options)=>{requests++;assert.equal(new Headers(options.headers).get('Authorization'),'Bearer '+token);return Response.json({type:'user',isPro:false,name:'fixture',orgs:[]})});
 for(const wrong of ['hf_test\r\ninvalid','hf_test\x00invalid']){
  await assert.rejects(api.checkPersonalHfImageIdentity(wrong),{code:'HF_IMAGE_TOKEN_TRANSPORT'});
 }
 await assert.rejects(api.checkPersonalHfImageIdentity(''),{code:'HF_IMAGE_TOKEN_EMPTY'});
 assert.equal(requests,0);
 await api.checkPersonalHfImageIdentity(parse(base,'Bearer '+token));
 assert.equal(requests,1);
});
test('official auth alone controls binding, which encrypts and reloads without starting a generation',async()=>{
 const token='fixture+/=';
 const base='https://slq520-aigzt-image.hf.space';
 let authCalls=0;
 const api=load(async(url,options)=>{
  authCalls++;
  assert.equal(url,'https://huggingface.co/api/whoami-v2');
  assert.equal(new Headers(options.headers).get('Authorization'),'Bearer '+token);
  return Response.json({orgs:[{name:'fixture-team'}]}); // Auth does not depend on plan, org, name or type.
 });
 const take=(a,b)=>w.slice(w.indexOf(a),w.indexOf(b,w.indexOf(a)));
 const vault=Function(take('function toB64(', '// Resource boundary:')+'return {protectKey,revealKey}')();
 const normalize=Function('customModelError','HF_PERSONAL_IMAGE_BASE',take('function customCredentialInput(', 'async function fixedProviderDraftAction')+'return customCredentialInput')(Error,base);
 let saved;
 const err=(msg,status,code)=>Object.assign(new Error(msg),{status,code});
 const action=Function('parseJSON','customModelError','customModelEndpoint','customCredentialInput','requireIndependentModelKey','hfPersonalImage','checkPersonalHfImageIdentity','validatePersonalHfImageToken','protectKey','ensureCustomModelSchema','dbRun','cfPersonalImage','personalGradioKind',
  take('const exposeCustomModel=', '\n')+'\n'+take('async function customModelAction(', '\n const sourceProvider=')+
  take('\n const sourceProvider=', '\n if(b.action==="image-plan")')+'\n};return {customModelAction,exposeCustomModel};')(
  req=>req.json(),err,()=>base,normalize,(_env,k)=>k,api.hfPersonalImage,api.checkPersonalHfImageIdentity,api.validatePersonalHfImageToken,vault.protectKey,async()=>{},async(_db,sql,...p)=>{
   assert.match(sql,/^INSERT INTO personal_custom_models/);
   const [name,base_url,protocol,model_id,iv,ciphertext,updated_at,user_id,provider]=p;
   saved={name,base_url,protocol,model_id,iv,ciphertext,updated_at,user_id,provider};
   return {meta:{changes:1}};
  },()=>false,()=>false);
 const env={DB:{},KEY_ENCRYPTION_SECRET:Buffer.alloc(32,42).toString('base64')},user={id:'fixture-user'};
 const body={action:'save',owner:user.id,protocol:'hf-space',model:'Tongyi-MAI/Z-Image-Turbo',baseUrl:base,capability:'image',confirmTest:true,apiKey:token};
 const result=await action.customModelAction(new Request('https://local.test/api/connections/custom',{method:'POST',body:JSON.stringify(body)}),env,user);
 assert.equal(authCalls,1);
 assert.equal(saved.user_id,user.id);
 assert.equal(await vault.revealKey(env,user.id,saved.provider,saved.iv,saved.ciphertext),token);
 assert.notEqual(saved.ciphertext,token);
 await assert.rejects(vault.revealKey(env,'another-user',saved.provider,saved.iv,saved.ciphertext));
 const refreshed=action.exposeCustomModel({...saved});
 assert.equal(refreshed.personalHfImage,true);
 assert.equal(refreshed.verified,true);
 assert.deepEqual(result.connection,refreshed);
 assert.ok(!('ciphertext' in refreshed)&&!('iv' in refreshed)&&!('apiKey' in refreshed));
});
test('Workers without fetch_redirect_error send official auth and never follow credential-bearing redirects',async()=>{
 const calls=[];
 const api=load(async(url,opts)=>{
  if(opts.redirect==='error')throw new TypeError('unsupported redirect mode');
  calls.push({url,redirect:opts.redirect});
  assert.equal(opts.redirect,'manual');
  return new Response(null,{status:302,headers:{location:'https://example.invalid/never-follow'}});
 });
 await assert.rejects(api.checkPersonalHfImageIdentity('fixture-only'),{code:'HF_IMAGE_AUTH_UNAVAILABLE'});
 assert.deepEqual(calls,[{url:'https://huggingface.co/api/whoami-v2',redirect:'manual'}]);
});
test('bound Hugging Face is used only by an explicit personal reply action',()=>{
 const a=c.indexOf('function personalReplyDrawProvider('),b=c.indexOf('const PERSONAL_PROVIDER_ENTRY=',a);
 assert.ok(a>=0&&b>a);
 const model='Tongyi-MAI/Z-Image-Turbo';
 const fixture={selectedChatMode:'personal',savedProviders:{unverified:{personalHfImage:true,model},chat:{verified:true,model},privateImage:{verified:true,personalHfImage:true,model}}};
 const resolve=Function('S','PERSONAL_HF_IMAGE_MODEL',c.slice(a,b)+';return personalReplyDrawProvider')(fixture,model);
 assert.equal(resolve('personal',false),'');
 assert.equal(resolve('auto',true),'');
 assert.equal(resolve('free',true),'');
 assert.equal(resolve('personal',true),'privateImage');
 assert.equal(resolve('personal',true,'chat'),'');
 assert.equal(resolve('personal',true,'privateImage'),'privateImage');
 assert.match(c,/function drawFromReply[\s\S]{0,550}messageDraft\(text,true,"image",null,true\)/);
 assert.match(w,/customHfImage&&\(body\.hfReplyDraw!==true\|\|resourceMode!=="personal"/);
 assert.doesNotMatch(c,/立即作图/);
 assert.ok(c.includes('hfRatio.dataset.owner=owner;$("personalDrawSettingsInputs").append(hfRatio)'));
 assert.ok(c.includes("hfRatio.after(hfStyle)"));
});
test('reply button routes one turn, ordinary chat never opts in, and camera presets are optional',()=>{
 const cut=(source,start,end)=>{
  const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
  assert.ok(a>=0&&b>a);
  return source.slice(a,b);
 };
 let mode='personal',draftCalls=[],missing=false;
 const code=cut(c,'function drawFromReply(','function messageDraft(');
 const run=Function('S','state','messageDraft','personalReplyDrawProvider','flashError','openKeyPanel','const chatOpenLoading=false;'+code.replace('selectedChatMode===','state.mode===')+';return drawFromReply')(
  {},{get mode(){return mode}},(...args)=>draftCalls.push(args),()=>!missing&&'private',()=>{},()=>{}
 );
 run({isConnected:true},'a picture');
 assert.deepEqual(draftCalls.pop(),['a picture',true,'image',null,true]);
 mode='auto';run({isConnected:true},'a picture');
 assert.deepEqual(draftCalls.pop(),['a picture',true,'image']);
 mode='personal';missing=true;run({isConnected:true},'a picture');assert.equal(draftCalls.length,0);
 assert.ok(c.includes('if(personalHfTurn){requestProvider=hfProvider;requestModel=PERSONAL_HF_IMAGE_MODEL}'));
 assert.ok(c.includes('!personalDrawTurn&&!submittedPayload?.agent'));
 assert.ok(w.includes('if(!customHfImage&&!handoff'));
 const map=w.match(/const KREA_STYLES=Object.freeze\(\{[\s\S]*?\n\}\);/)[0];
 const style=Function(map+cut(w,'function personalReplyImagePrompt(','async function callPersonalHfImage(')+';return personalReplyImagePrompt')();
 assert.equal(style('原始提示词','none'),'原始提示词');
 assert.equal(style('原始提示词','toString'),'原始提示词');
 assert.match(style('原始提示词','studio-portrait'),/^原始提示词\n\n画面风格：studio portrait photography/);
});

test('personal generation reads relative Gradio FileData and canonical local paths, without sending credentials to the file',async()=>{
 const src='https://slq520-aigzt-image.hf.space', path='/tmp/gradio/abc/output.png', file='/gradio_api/file='+path;
 for(const [output,accept] of [[{url:file},true],[{path},true],[{url:'https://external.example'+file,path},true],[{url:'https://external.example'+file},false],[{path:'/tmp/gradio/abc/../output.png'},false],[{url:file+'?unexpected=1'},false]]){
  let submissions=0, downloads=0;
  const api=load(async(url,opts)=>{
   if(url==='https://huggingface.co/api/whoami-v2')return Response.json({type:'user',isPro:false});
   if(url===src+'/gradio_api/call/generate'){submissions++;return Response.json({event_id:'1234567890123456'})}
   if(String(url).endsWith(streamPath))return new Response(completed(true,{data:[output,42]}));
   downloads++;assert.equal(url,src+file);assert.equal(opts.headers['X-HF-Authorization'],undefined);return new Response('image');
  });
  const task=api.callPersonalHfImage({base_url:src,protocol:'hf-space',model_id:'Tongyi-MAI/Z-Image-Turbo'},'fixture', 'test',12000);
  if(accept)assert.deepEqual((await task).images,['test-image']);else await assert.rejects(task,{code:'HF_IMAGE_FILE'});
  assert.equal(submissions,1);assert.equal(downloads,Number(accept));
 }
});
test('a result download failure never schedules a second generation',async()=>{
 const src='https://slq520-aigzt-image.hf.space';let submissions=0;
 const api=load(async(url)=>{
  if(url==='https://huggingface.co/api/whoami-v2')return Response.json({type:'user',isPro:false});
  if(url===src+'/gradio_api/call/generate'){submissions++;return Response.json({event_id:'1234567890123456'})}
  if(String(url).endsWith(streamPath))return new Response(completed(true,{data:[{path:'/tmp/gradio/abc/image.png'},42]}));
  return new Response('expired',{status:404});
 });
 await assert.rejects(api.callPersonalHfImage({base_url:src,protocol:'hf-space',model_id:'Tongyi-MAI/Z-Image-Turbo'},'fixture','test',12000),{code:'HF_IMAGE_DOWNLOAD'});
 assert.equal(submissions,1);
});

test('opaque Gradio errors and explicit ZeroGPU quota responses are distinguished without retrying',async()=>{
 const base='https://slq520-aigzt-image.hf.space';
 const row={base_url:base,protocol:'hf-space',model_id:'Tongyi-MAI/Z-Image-Turbo'};
 for(const [stream,code] of [
  [completed(false,{}).replace(/\n/g,'\r\n'),'HF_IMAGE_RUN'],
  [completed(false,{error:'You have exceeded your GPU quota'}),'HF_IMAGE_QUOTA'],
  [completed(true,{data:[null,42]}),'HF_IMAGE_RUN'],
  [queueEvent({msg:'heartbeat',event_id:null}),'HF_IMAGE_UNCERTAIN'],
  [completed(true,{data:[{path:'/tmp/gradio/abc/image.png'}]},'another-event-id')+queueEvent({msg:'close_stream',event_id:null}),'HF_IMAGE_UNCERTAIN']
 ]){
  let calls=0;
  const api=load(async(url)=>{
   calls++;if(calls===1)return Response.json({type:'user',isPro:false});
   if(calls===2)return Response.json({event_id:'1234567890123456'});
   assert.equal(url,base+streamPath);
   return new Response(stream);
  });
  await assert.rejects(api.callPersonalHfImage(row,'fixture','test',12000),{code});
  assert.equal(calls,3);
 }
});
