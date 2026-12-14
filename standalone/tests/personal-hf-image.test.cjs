const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8'),c=fs.readFileSync('standalone/client.js','utf8');
function load(fetch){
 const a=w.indexOf('const HF_PERSONAL_IMAGE_BASE='), b=w.indexOf('const customModelId=',a);
 assert.ok(a>=0&&b>a,'pinned Space route');
 return Function('fetch','customModelError','transientImageUrl','downloadImage','imageDimensions',w.slice(a,b)+';return {hfPersonalImage,checkPersonalHfImageIdentity,callPersonalHfImage};')(fetch,(message,status,code)=>Object.assign(new Error(message),{status,code}),()=>'test-image',async()=>({a:new Uint8Array(5),mime:'image/png'}),()=>({width:1024,height:1024}));
}
test('valid free personal key must be verified before the one generation, and credentials never go to downloads',async()=>{
 const calls=[];
 const src='https://slq520-aigzt-image.hf.space';
 const api=load(async (url,opts)=>{
  calls.push([String(url),opts]);
  if(url==='https://huggingface.co/api/whoami-v2')return Response.json({type:'user',isPro:false,name:'fixture',orgs:[]});
  if(url===src+'/gradio_api/call/generate')return Response.json({event_id:'1234567890123456'});
  if(String(url).endsWith('/1234567890123456'))return new Response('event: heartbeat\ndata: null\n\nevent: complete\ndata: '+JSON.stringify([{url:src+'/gradio_api/file=/tmp/gradio/abc/image.png'},42])+'\n\n',{headers:{'content-type':'text/event-stream'}});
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
 assert.ok(!calls[3][1].headers?.['X-HF-Authorization']);
 assert.ok(calls.every(x=>x[1].redirect==='error'||x[1].redirect==='manual'));
});
test('Pro and unknown identities stop before any generation',async()=>{
 for(const identity of [{type:'user',isPro:true},{type:'user'},{type:'org',isPro:false},{type:'user',isPro:false,name:'fixture',orgs:[{}]}]){
  let n=0;const api=load(async()=>{n++;return Response.json(identity)});
  await assert.rejects(api.callPersonalHfImage({base_url:'https://slq520-aigzt-image.hf.space',protocol:'hf-space',model_id:'Tongyi-MAI/Z-Image-Turbo'},'hf_testing_key_123456789','test',12000),{code:'HF_IMAGE_FREE_ONLY'});
  assert.equal(n,1);
 }
});
test('Hugging Face binding and replies select the personal lane',()=>{
 assert.match(w,/resourceMode!=="personal".*?HF_IMAGE/);
 assert.match(c,/personalHfImageSelected/);
 assert.match(c,/outputImages:personalCloudImage\|\|personalHfImage/);
 assert.match(w,/AUTO_IMAGE_STAGES_V11_NO_VEXA=Object.freeze\(\["zimage","krea","rio"\]\)/);
});
test('quota rejection stops on this provider without retry or fallback',async()=>{
 const calls=[];
 const api=load(async(url,opts)=>{
  calls.push([String(url),opts]);
  if(url==='https://huggingface.co/api/whoami-v2')return Response.json({type:'user',isPro:false,name:'fixture',orgs:[]});
  return new Response('limited',{status:429});
 });
 await assert.rejects(api.callPersonalHfImage({base_url:'https://slq520-aigzt-image.hf.space',protocol:'hf-space',model_id:'Tongyi-MAI/Z-Image-Turbo'},'hf_testing_key_123456789','test',12000),{code:'HF_IMAGE_QUOTA'});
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
 const api=load(async (url,options)=>{requests++;assert.equal(options.headers.Authorization,'Bearer '+token);return Response.json({type:'user',isPro:false,name:'fixture',orgs:[]})});
 for(const wrong of ['hf_...abcd','hf_testing_ key_123456789','my-password-123456789']){
  await assert.rejects(api.checkPersonalHfImageIdentity(wrong),{code:'HF_IMAGE_TOKEN_FORMAT'});
 }
 assert.equal(requests,0);
 await api.checkPersonalHfImageIdentity(parse(base,'Bearer '+token));
 assert.equal(requests,1);
});
