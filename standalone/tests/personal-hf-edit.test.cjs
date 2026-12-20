const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync(require.resolve('../worker.js'),'utf8'),c=fs.readFileSync(require.resolve('../client.js'),'utf8');
function part(src,a,b){const i=src.indexOf(a),j=src.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return src.slice(i,j)}
const row={protocol:'hf-space',base_url:'https://slq520-aigzt-image.hf.space',model_id:'Tongyi-MAI/Z-Image-Turbo',updated_at:712};
const body={chatMode:'personal',personalMedia:'edit',hfEditConsent:'qwen-2511-v1',hfEditRevision:712};
const model='Qwen-Image-Edit-2511';
function runtime(fetch){
 const deps={fetch,requireUser:()=>{},ensureCustomModelSchema:async()=>{},revealKey:async(_,uid,provider)=>provider,requireIndependentModelKey:(_,key)=>key,attachmentObjectKey:(u,id)=>u+'/'+id,nativeAttachmentImage:m=>m==='image/png',
 downloadImage:async r=>({a:await r.text(),mime:'image/png'}),imageDimensions:()=>true,transientImageUrl:a=>a};
 return new Function(...Object.keys(deps),[
 part(w,'const HF_PERSONAL_IMAGE_BASE=','const customModelId='),
 part(w,'const customModelError=','async function bindPersonalGradio'),
 part(w,'function personalGradioOutput','function customModelEndpoint'),
 part(w,'function validGradioEditPath','\n'),
 'return {callPersonalHfImage,personalHfEditConnection,callPersonalGradio,readZeroGpuAccount,personalZeroGpuQuota,officialZeroGpuQuota}'].join('\n'))(...Object.values(deps));
}
test('only a personal edit intent with reference or matching retry can opt in',()=>{
 const use=new Function('PERSONAL_HF_IMAGE_MODEL',part(c,'function usePersonalHfEdit','function personalReplyDrawProvider')+'return usePersonalHfEdit')(row.model_id);
 const binding={model:row.model_id,personalHfImage:true,verified:true,updatedAt:712},refs=[{type:'image/png'}];
 assert.ok(use('personal',binding,null,true,refs,false));
 for(const mode of ['auto','free','work'])assert.equal(use(mode,binding,null,true,refs,false),false);
 assert.equal(use('personal',binding,null,true,[],false),false);
 assert.equal(use('personal',binding,null,false,refs,false),false);
 assert.equal(use('personal',binding,null,true,refs,true),false);
 assert.ok(use('personal',binding,body));
 assert.equal(use('personal',{...binding,updatedAt:713},body),false);
});
test('server fixes destination, refuses changes of mode, model, consent and binding',()=>{
 const f=runtime().personalHfEditConnection;
 assert.equal(f(row,{},row.model_id),null);
 assert.equal(f(row,{...body,base_url:'https://invalid.test'},model).base_url,'https://qwen-qwen-image-edit-2511.hf.space/gradio_api/call/infer');
 for(const diff of [{chatMode:'free'},{chatMode:'auto'},{chatMode:'work'},{deepWork:{}},{apiKey:'x'},{allowPaid:true},{freeFallback:true},{hfEditRevision:713},{hfEditConsent:'wrong'}])
 assert.throws(()=>f(row,{...body,...diff},model),{code:'HF_IMAGE_MODE'});
 assert.throws(()=>f(row,body,'other'),{code:'HF_IMAGE_MODE'});
 assert.throws(()=>f(null,body,model),{code:'HF_IMAGE_MODE'});
});
test('Qwen personal upload, one submit, gallery, quota rejection and failed preflight',async()=>{
 let fail=false,uploadFail=false,submits=0,attempts=0;
 const r=runtime(async(url,opt)=>{
  if(url.includes('whoami-v2'))return Response.json({isPro:false});
  assert.equal(new URL(url).origin,'https://qwen-qwen-image-edit-2511.hf.space');
  assert.equal(opt.headers['X-HF-Authorization'],'Bearer own');
  if(url.endsWith('/upload'))return uploadFail?new Response(null,{status:403}):Response.json(['/tmp/gradio/abc/ref.png']);
  if(url.endsWith('/infer')){
   submits++;
   const [gallery,...args]=JSON.parse(opt.body).data;
   assert.equal(gallery[0].image.path,'/tmp/gradio/abc/ref.png');
   assert.deepEqual(args,['调整背景',0,true,4,28,256,256,false]);
   return Response.json({event_id:'12345678'});
  }
  if(url.endsWith('/12345678'))return new Response(fail?'event: error\ndata: You have exceeded your ZeroGPU quota\n\n':'event: complete\ndata: [[{"image":{"path":"/tmp/gradio/out.png"}}]]\n\n');
  assert.ok(url.endsWith('/file=/tmp/gradio/out.png'));return new Response('output');
 });
 const env={MEDIA:{get:async key=>{assert.equal(key,'me/ref');return {size:1,httpMetadata:{contentType:'image/png'},arrayBuffer:async()=>new ArrayBuffer(1)}}}};
 const run=()=>r.callPersonalGradio(env,{id:'me'},r.personalHfEditConnection(row,body,model),'own','调整背景',['ref'],10000,'3:4',true,()=>attempts++);
 assert.deepEqual((await run()).images,['output']);
 fail=true;await assert.rejects(run(),{code:'HF_IMAGE_QUOTA'});
 uploadFail=true;await assert.rejects(run(),{code:'HF_IMAGE_AUTH'});
 env.HF_IMAGE_EDIT_TOKEN='own';await assert.rejects(run(),{code:'MODEL_RESOURCE_ISOLATION'});
 assert.equal(submits,2);assert.equal(attempts,2);
});
test('official seconds refresh after use, no invented balance on invalid authorization',async()=>{
 let current=82.02;
 const r=runtime(async()=>current===null?new Response(null,{status:401}):Response.json({base:300,current}));
 const read=()=>r.readZeroGpuAccount('u1',['own'],true,99);
 const q=(await read()).quota;
 assert.equal(q.percent,27);assert.equal(q.used.toFixed(2),'217.98');
 const format=new Function(part(c,'function gpuQuotaSeconds','function zeroGpuDate')+'return gpuQuotaSeconds')();
 assert.equal(format(q.remaining),'1分22.02秒');assert.equal(format(59.999),'1分0秒');
 current=0;assert.equal((await read()).quota.remaining,0);
 current=null;assert.equal((await read()).quota,null);
});
test('personal text to image uses the original Space and records exactly one submission',async()=>{
 let count=0;
 const r=runtime(async(url,opt)=>{
  if(url.includes('whoami-v2'))return Response.json({isPro:false});
  assert.ok(url.startsWith(row.base_url+'/'));
  if(url.endsWith('/generate')){
   assert.equal(opt.headers['X-HF-Authorization'],'Bearer own');
   assert.deepEqual(JSON.parse(opt.body).data,['风景','3:4',-1]);
   return Response.json({event_id:'12345678'});
  }
  if(url.includes('session_hash='))return new Response('data: '+JSON.stringify({msg:'process_completed',event_id:'12345678',success:true,output:{data:[{path:'/tmp/gradio/a.png'}]}})+'\n\n');
  return new Response('image');
 });
 const out=await r.callPersonalHfImage(row,'own','风景',10000,'3:4',()=>count++);
 assert.deepEqual(out.images,['image']);assert.equal(count,1);
});
test('one HF account linked to both operations has one balance and no website lookup',async()=>{
 const rows=[{...row,provider:'text'},{protocol:'hf-gradio-edit',provider:JSON.stringify({key:'edit'})}];
 const env={DB:{prepare:()=>({bind:()=>({all:async()=>({results:rows})})})},HF_IMAGE_EDIT_TOKEN:'site'};
 let reads=0;
 const r=runtime(async(url,opt)=>{
  assert.notEqual(opt.headers.get('authorization'),'Bearer site');
  if(url.includes('whoami-v2'))return Response.json({id:'account',name:'personal'});
  reads++;return Response.json({current:82.02,base:300});
 });
 const data=await r.personalZeroGpuQuota(env,{id:'user'},'text');
 assert.equal(data.accounts.length,1);assert.equal(data.accounts[0].providers.length,2);
 assert.equal(data.accounts[0].quota.remaining,82.02);assert.equal(reads,1);
});
