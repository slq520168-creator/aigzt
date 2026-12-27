const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const worker=fs.readFileSync(require.resolve('../worker.js'),'utf8');
const client=fs.readFileSync(require.resolve('../client.js'),'utf8');
const origin='https://qwen-qwen-image-edit-2511.hf.space',endpoint=origin+'/gradio_api/call/infer';
const privateToken='fixture-private-key',refs=['ref-a','ref-b'],fixtureImage='/tmp/gradio/id/edit.png',fixtureVideo='/tmp/gradio/id/video.mp4';
const preset=['$gallery','$prompt',0,true,4,28,256,256,false];
const owner={id:'account-owner'},fail=(message,status,code)=>Object.assign(Error(message),{status,code});
function harness({kind='edit',result,status=200,replica='',downloadStatus=200,streamReplica=replica}={}){
 const seen=[],writes=[],network=[],saved=[];
 const route=origin+(replica?'/--replicas/'+replica:''),replicaHeaders=replica?{'x-proxied-replica':replica}:{},streamHeaders=streamReplica?{'x-proxied-replica':streamReplica}:{};
 const pinnedEndpoint=route+'/gradio_api/call/infer';
 const video=new Uint8Array(36);video.set(Buffer.from('ftyp'),4);
 const resultFile=kind==='video'?fixtureVideo:fixtureImage;
 const userR2={async get(key){seen.push(key);return {size:3,httpMetadata:{contentType:'image/png'},arrayBuffer:async()=>new Uint8Array([2,3,4]).buffer}},async put(key,body,opts){writes.push({key,opts,bytes:Buffer.from(await new Response(body).arrayBuffer())})}};
 const deps={
  fetch:async(url,init)=>{
   network.push({url,init});
   assert.equal(init.redirect,'manual');
   if(url===origin+'/gradio_api/info')return Response.json({named_endpoints:{'/infer':{parameters:preset.map(()=>({}))}}});
   if(url===origin+'/gradio_api/upload')return Response.json(init.body.getAll('files').map((_,n)=>'/tmp/gradio/input/ref-'+n+'.png'),{headers:replicaHeaders});
   if(url===pinnedEndpoint)return Response.json({event_id:'task_f8f9a3'},{status,headers:replicaHeaders});
   if(url===pinnedEndpoint+'/task_f8f9a3'){
    const text='event: heartbeat\r\ndata: null\r\n\r\nevent: complete\r\ndata: '+JSON.stringify(result||[{[kind==='video'?'video':'image']:{path:resultFile}}])+'\r\n\r\n';
    return new Response(new ReadableStream({start(c){const e=new TextEncoder();for(let n=0;n<text.length;n+=21)c.enqueue(e.encode(text.slice(n,n+21)));c.close()}}),{headers:streamHeaders});
   }
   if(url===route+'/gradio_api/file='+resultFile)return new Response(kind==='video'?video:'image fixture',{status:downloadStatus});
   throw Error('Unexpected destination '+url);
  },
  customModelError:fail,requireIndependentModelKey:(_env,key)=>key,validatePersonalHfImageToken:key=>{assert.ok(key)},
  checkPersonalHfImageIdentity:async key=>{seen.push('identity');assert.equal(key,privateToken);return {id:'fixture'}},
  validGradioEditPath:s=>typeof s==='string'&&/^\/tmp\/gradio\/[a-z0-9/_.-]+$/i.test(s)&&!s.includes('..'),
  nativeAttachmentImage:m=>m==='image/png',attachmentObjectKey:(u,id)=>u+'/'+id,
  personalHfImageError:(s,step)=>fail(step,s,'HF_IMAGE_'+step),downloadImage:async()=>({a:new Uint8Array([5]),mime:'image/png'}),
  imageDimensions:()=>({width:256,height:256}),transientImageUrl:()=> 'data:image/png;base64,fixture',
  validModelIdentifier:k=>!!k,exposeCustomModel:r=>({model:r.model_id,protocol:r.protocol}),
  protectKey:async(_e,id,_p,plain)=>{assert.equal(id,owner.id);saved.push(JSON.parse(plain));return {iv:'test-iv',ciphertext:'opaque'}},
  ensureCustomModelSchema:async()=>{},dbRun:async(_db,_sql,...args)=>{assert.ok(args.includes('opaque'));assert.ok(!args.includes(privateToken));return {meta:{changes:1}}}
 };
 const block=worker.slice(worker.indexOf('const PERSONAL_GRADIO_PROTOCOLS='),worker.indexOf('function customModelEndpoint('));
 const api=Function(...Object.keys(deps),block+'\nreturn {personalGradioEndpoint,personalGradioArgs,personalGradioData,personalGradioOutput,bindPersonalGradio,callPersonalGradio};')(...Object.values(deps));
 const row={base_url:endpoint,protocol:'hf-gradio-'+kind,model_id:'custom/image-model'};
 const env={MEDIA:userR2};
 return {api,env,row,seen,writes,network,saved,run:(args,ids=[])=>api.callPersonalGradio(env,owner,row,JSON.stringify({key:privateToken,args}),'原动作保留',ids,9000,ids.length?'3:4':'9:16')};
}
test('binding checks identity and the official signature without uploading or generating',async()=>{
 const h=harness();
 const result=await h.api.bindPersonalGradio(h.env,owner,{action:'save',baseUrl:endpoint,protocol:h.row.protocol,apiKey:privateToken,model:h.row.model_id,name:'本人账号',mediaArgs:preset},null,'');
 assert.equal(result.connection.model,h.row.model_id);
 assert.deepEqual(h.network.map(x=>x.url),[origin+'/gradio_api/info']);
 assert.equal(h.saved[0].key,privateToken);
 assert.ok(!JSON.stringify(result).includes(privateToken));
});
test('Qwen forwards both original references with only the personal token, submits once and returns image bytes',async()=>{
 const h=harness(),reply=await h.run(preset,refs);
 assert.deepEqual(h.seen,['identity',...refs.map(x=>owner.id+'/'+x)]);
 assert.deepEqual(reply.images,['data:image/png;base64,fixture']);
 assert.equal(reply.actualModel,h.row.model_id);
 assert.equal(h.network.length,4);
 assert.ok(h.network.every(x=>x.init.headers['X-HF-Authorization']==='Bearer '+privateToken));
 const payload=JSON.parse(h.network.find(x=>x.url===endpoint).init.body).data;
 assert.equal(payload[1],'原动作保留');
 assert.deepEqual(payload[0].map(x=>x.image.path),['/tmp/gradio/input/ref-0.png','/tmp/gradio/input/ref-1.png']);
 assert.equal(payload[0][0].image.meta._type,'gradio.FileData');
});
test('personal text-to-image and video use the selected Space and video is stored under the account owner',async()=>{
 const image=harness({kind:'image'});assert.equal((await image.run(['$prompt','$ratio'])).images.length,1);
 const video=harness({kind:'video'}),result=await video.run(['$prompt','$reference'],[refs[0]]);
 const id=result.content.match(/^\[\[aigzt:video:([a-f0-9-]+)\]\]$/)[1];
 assert.equal(video.writes[0].key,owner.id+'/'+id);
 assert.equal(video.writes[0].opts.httpMetadata.contentType,'video/mp4');
 assert.equal(video.writes[0].bytes.subarray(4,8).toString(),'ftyp');
});
test('no public key, external output URL, or retry on provider refusal',async()=>{
 const h=harness({status:429});
 h.env.HF_IMAGE_EDIT_TOKEN=privateToken;
 await assert.rejects(h.run(preset,refs),{code:'MODEL_RESOURCE_ISOLATION'});assert.equal(h.network.length,0);
 delete h.env.HF_IMAGE_EDIT_TOKEN;
 await assert.rejects(h.run(preset,refs),{status:429});
 assert.equal(h.network.filter(x=>x.url===endpoint).length,1);
 const bad=harness({result:[{url:'https://other-host.invalid/gradio_api/file=/tmp/gradio/123.png'}]});
 await assert.rejects(bad.run(preset,refs),{code:'MEDIA_PROTOCOL'});
 assert.equal(bad.network.length,3);
});
test('unsupported reference shape and untrusted destination fail before any request',async()=>{
 const h=harness();
 await assert.rejects(h.run(['$prompt','$reference'],refs));
 assert.equal(h.seen.length+h.network.length,0);
 for(const base of ['https://127.0.0.1/gradio_api/call/foo','https://test-space.hf.space.invalid/gradio_api/call/foo','https://a:b@test-space.hf.space/gradio_api/call/foo','https://test-space.hf.space/gradio_api/call/foo?a=b'])assert.throws(()=>h.api.personalGradioEndpoint(base));
 assert.match(worker,/personalMedia&&\(resourceMode!=="personal"/);
 assert.match(client,/if\(hfRequested&&!personalDrawTurn&&!siteDraw\)/);
});


test('replica prefix from HF pins upload submission, event stream and file download',async()=>{
 const replica='fs8xt',route=origin+'/--replicas/'+replica;
 const h=harness({replica,result:[{image:{url:route+'/gradio_api/file='+fixtureImage,path:fixtureImage}}]});
 assert.equal((await h.run(preset,[refs[0]])).images.length,1);
 assert.deepEqual(h.network.map(x=>x.url),[origin+'/gradio_api/upload',route+'/gradio_api/call/infer',route+'/gradio_api/call/infer/task_f8f9a3',route+'/gradio_api/file='+fixtureImage]);
});
test('a path-only response uses the actual task node, and download denial never re-submits',async()=>{
 const h=harness({kind:'video',replica:'node-7',downloadStatus:403});
 await assert.rejects(h.run(['$prompt','$reference'],[refs[0]]),{code:'MEDIA_DOWNLOAD'});
 assert.equal(h.network.filter(x=>x.init.method==='POST'&&x.url.endsWith('/infer')).length,1);
 assert.equal(h.writes.length,0);
});
test('reject mismatched upstream replica and arbitrary output route without re-submission',async()=>{
 const h=harness({replica:'node-1',streamReplica:'node-2'});
 await assert.rejects(h.run(preset,[refs[0]]),{code:'MEDIA_UNCERTAIN'});
 assert.equal(h.network.length,3);
 const u=origin+'/--replicas/unknown/gradio_api/file='+fixtureImage;
 const check=h.api.personalGradioOutput;
 assert.equal(check([{url:u}],origin,false,'node-1'),null);
 assert.equal(check([{url:origin+'/--replicas/fs8xt/gradio_api/file=/tmp/gradio/id/video.mp4'}],origin,true),origin+'/--replicas/fs8xt/gradio_api/file=/tmp/gradio/id/video.mp4');
 assert.equal(check([{url:origin+'/--replicas/fs8xt/gradio_api/file=/tmp/gradio/../private.png'}],origin,false),null);
});
