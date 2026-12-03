const {readFileSync}=require("node:fs");
const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const {webcrypto}=require("node:crypto");

const worker=readFileSync("standalone/worker.js","utf8");
const client=readFileSync("standalone/client.js","utf8");
const provider=worker.slice(worker.indexOf("const AGNES_ORIGIN"),worker.indexOf("async function mediaChat"));
const owner="11111111-1111-4111-8111-111111111111";
const id="22222222-2222-4222-8222-222222222222";
const env={AGNES_FREE_API_KEY:"test",AGNES_FREE_ACCOUNT:"default-no-billing",BIGMODEL_FREE_VIDEO_API_KEY:"test"};

function run(overrides={}){
 const context=vm.createContext({URL,URLSearchParams,AbortSignal,Response,TextEncoder,FormData,Blob,crypto:webcrypto,detectImage:()=>"image/png",toB64:bytes=>Buffer.from(bytes).toString("base64"),
  response:body=>new Response(JSON.stringify(body)),fail:(message,status)=>new Response(message,{status}),
  nativeAttachmentImage:type=>type==="image/png",recordModelUsage:async()=>{},...overrides});
 return vm.runInContext(provider+"\n({prepareAutoMedia,autoMediaRequestBody,autoMediaStatus,autoMediaResultUrl,autoMediaInputImages,agnesVideoReference,agnesVideoError,fluxEditSubmit})",context);
}

test("Free media requires automatic mode, a dedicated no-billing account and owned reference images",async()=>{
 const {prepareAutoMedia}=run({fetch:async (url,options)=>{
  assert.equal(url,"https://huggingface.co/api/whoami-v2");
  assert.equal(options.redirect,"manual");
  return Response.json({type:"user",isPro:false});
 }});
 const freeEnv={HF_IMAGE_EDIT_TOKEN:"hf_01234567890123456789"};
 const body={chatMode:"auto",mode:"edit",requestId:id,imageIds:[id]};
 let key;
 const media={get:async path=>{key=path;return {size:100,httpMetadata:{contentType:"image/png"}}}};
 await assert.rejects(prepareAutoMedia({}, {id:owner},body,"edit"),{status:503});
 await assert.rejects(prepareAutoMedia(freeEnv,{id:owner},{...body,chatMode:"personal"},"edit"),{status:400});
 await assert.rejects(prepareAutoMedia(freeEnv,{id:owner},{...body,imageIds:[]},"edit"),{status:400});
 assert.equal((await prepareAutoMedia({...freeEnv,MEDIA:media},{id:owner},body,"edit")).version,4);
 assert.equal(key,owner+"/"+id);
});

test("Video submit is followed by polling the same Flash task and never falls back to a paid model",async()=>{
 const calls=[];
 const row={id,user_id:owner,status:"pending",created_at:Date.now(),checked_at:0};
 let input={version:2,kind:"video",phase:"new",ids:[],prompt:"A mountain at sunrise",requestId:id};
 const {autoMediaStatus}=run({
  dbRun:async (_db,sql,...args)=>{
   if(sql.includes("external_id=?")){input=JSON.parse(args[0]);row.status=args[1]}else row.status="recovering";
   return {meta:{changes:1}};
  },
  fetch:async (url,init)=>{
   calls.push([url,init]);
   return Response.json(init.method==="POST"?{id:"video-123",task_status:"PROCESSING"}:{task_status:"SUCCESS",video_result:[{url:"https://sfile.chatglm.cn/test/clip.mp4"}]});
  }
 });
 assert.equal((await (await autoMediaStatus(env,{id:owner},{...row},input)).json()).done,false);
 assert.deepEqual(JSON.parse(calls[0][1].body),{model:"cogvideox-flash",prompt:"A mountain at sunrise",request_id:id});
 assert.equal((await (await autoMediaStatus(env,{id:owner},{...row},input)).json()).video,"/api/chat/media-result/"+id);
 assert.equal(calls[0][0],"https://open.bigmodel.cn/api/paas/v4/videos/generations");
 assert.equal(calls[1][0],"https://open.bigmodel.cn/api/paas/v4/async-result/video-123");
 await autoMediaStatus(env,{id:owner},{...row},input);
 assert.equal(calls.length,2);
});

test("Unconfirmed generation is never sent twice and untrusted output URLs are blocked",async()=>{
 const {autoMediaStatus,autoMediaResultUrl}=run({dbRun:async()=>({meta:{changes:1}}),fetch:async()=>assert.fail("must not resubmit")});
 const job={id,status:"recovering",created_at:Date.now(),checked_at:Date.now()-71000};
 const result=await (await autoMediaStatus(env,{id:owner},job,{kind:"video",version:2,phase:"new"})).json();
 assert.equal(result.failed,true);
 assert.match(result.error,/未重复提交/);
 for(const url of ["https://storage.googleapis.com/other/image.png","https://127.0.0.1/image.png","http://storage.googleapis.com/agnes-aigc/image.png"]){
  assert.throws(()=>autoMediaResultUrl(url,env,{version:2,kind:"video"}),/来源未通过验证/);
 }
});

test("BigModel reads a private reference as Base64 without exposing its file URL",async()=>{
 const {prepareAutoMedia,autoMediaRequestBody,autoMediaInputImages}=run();
 const body={chatMode:"auto",mode:"video",requestId:id,imageIds:[id]};
 await assert.rejects(prepareAutoMedia({AGNES_FREE_API_KEY:"test",AGNES_FREE_ACCOUNT:"default-no-billing"},{id:owner},body,"animate"),{status:503});
 const videoEnv={BIGMODEL_FREE_VIDEO_API_KEY:"test",MEDIA:{get:async key=>{
  assert.equal(key,owner+"/"+id);
  return {size:3,httpMetadata:{contentType:"image/png"},arrayBuffer:async()=>Uint8Array.of(1,2,3).buffer};
 }}};
 const ref=await prepareAutoMedia(videoEnv,{id:owner},body,"animate");
 const images=await autoMediaInputImages(videoEnv,{id:owner},ref);
 assert.equal(images[0],"AQID");
 assert.equal(autoMediaRequestBody(ref,images).image_url,"AQID");
});
test("Agnes video submits only Flash at 720P and resumes the same provider task",async()=>{
 const calls=[];
 const job={id,user_id:owner,status:"pending",created_at:Date.now(),checked_at:0};
 const account={AGNES_FREE_API_KEY:"test",AGNES_FREE_VIDEO_ACCOUNT:"default-no-billing"};
 let ref;
 const routes=run({
  dbRun:async(_db,sql,...args)=>{
   if(sql.includes("external_id=?")){ref=JSON.parse(args[0]);job.status=args[1]}
   return {meta:{changes:1}};
  },
  fetch:async(url,init)=>{
   calls.push([url,init]);
   return Response.json(init.method==="POST"?{video_id:"video-123"}:{status:"completed",url:"https://storage.googleapis.com/agnes-aigc/clip.mp4"});
  }
 });
 ref=await routes.prepareAutoMedia(account,{id:owner},{chatMode:"auto",mode:"video",requestId:id},"Water under a bridge");
 assert.equal(ref.version,3);
 assert.equal((await (await routes.autoMediaStatus(account,{id:owner},{...job},ref)).json()).done,false);
 assert.equal(calls[0][0],"https://apihub.agnes-ai.com/v1/videos");
 assert.deepEqual(JSON.parse(calls[0][1].body),{model:"agnes-video-2.5-flash",prompt:"Water under a bridge",seconds:"5",size:"720P",aspect_ratio:"16:9",mode:"text"});
 assert.equal((await (await routes.autoMediaStatus(account,{id:owner},{...job},ref)).json()).video,"/api/chat/media-result/"+id);
 assert.equal(calls[1][0],"https://apihub.agnes-ai.com/agnesapi?video_id=video-123&model_name=agnes-video-2.5-flash");
 await assert.rejects(routes.prepareAutoMedia(account,{id:owner},{chatMode:"auto",mode:"edit",requestId:id,imageIds:[id]},"Edit"),{status:503});
});
test("Agnes can open only the time-limited reference requested by the file owner",async()=>{
 const account={AGNES_FREE_API_KEY:"test",AGNES_FREE_VIDEO_ACCOUNT:"default-no-billing",KEY_ENCRYPTION_SECRET:"test",
  MEDIA:{get:async key=>{
   assert.equal(key,owner+"/"+id);
   return {size:3,httpMetadata:{contentType:"image/png"},body:"png"};
  }}
 };
 const routes=run();
 const ref=await routes.prepareAutoMedia(account,{id:owner},{chatMode:"auto",mode:"video",requestId:id,imageIds:[id]},"Move");
 const [source]=await routes.autoMediaInputImages(account,{id:owner},ref);
 const body=routes.autoMediaRequestBody(ref,[source]);
 assert.equal(body.mode,"keyframe");
 assert.equal(body.first_frame,source);
 const url=new URL(source);
 assert.equal((await routes.agnesVideoReference({method:"GET"},account,url,id)).status,200);
 url.searchParams.set("owner",id);
 assert.equal((await routes.agnesVideoReference({method:"GET"},account,url,id)).status,404);
});

test("Old unfinished videos never invoke Agnes or any paid video model",async()=>{
 const {autoMediaStatus}=run({dbRun:async()=>({meta:{changes:1}}),fetch:async()=>assert.fail("retired video provider called")});
 const job={id,status:"pending",created_at:Date.now(),checked_at:0};
 const r=await (await autoMediaStatus(env,{id:owner},job,{version:1,kind:"video",phase:"poll"})).json();
 assert.equal(r.failed,true);
});

test("Composer sends automatic media to the existing media route and keeps analysis on chat",()=>{
 assert.match(client,/selectedChatMode==="auto"&&!forceFreeOnce&&!forceText&&voiceTurn===null/);
 assert.match(client,/requestedVideo\?"video":requestedEdit\?"edit":null/);
 assert.match(client,/if\(attachments\.length\)return \{mode:"text"\}/);
 assert.match(client,/api\("\/api\/chat\/media",submittedPayload/);
 assert.match(client,/renderDeviceMedia\(bubble,blob,"video"\)/);
});


test("Agnes video errors preserve the HTTP status and classify billing without exposing the upstream body",async()=>{
 const {agnesVideoError}=run();
 const billing=await agnesVideoError(Response.json({error:{message:"insufficient balance; internal request details"}},{status:400}));
 assert.match(billing.message,/余额不足.*HTTP 400/);
 assert.doesNotMatch(billing.message,/internal request details/);
 const badRequest=await agnesVideoError(new Response(null,{status:400}));
 assert.match(badRequest.message,/参数.*HTTP 400/);
});

test("A paid account cannot start a free-edit task",async()=>{
 const {prepareAutoMedia}=run({fetch:async()=>Response.json({type:"user",isPro:true})});
 await assert.rejects(prepareAutoMedia({HF_IMAGE_EDIT_TOKEN:"hf_01234567890123456789"},{id:owner},{chatMode:"auto",mode:"edit",requestId:id,imageIds:[id]},"Edit"),{status:403});
});

test("Open FLUX submits the owned reference through the official Space",async()=>{
 const calls=[];
 const fluxKey="hf_01234567890123456789";
 const fluxEnv={MEDIA:{get:async key=>{
  assert.equal(key,owner+"/"+id);
  return {size:3,httpMetadata:{contentType:"image/png"},arrayBuffer:async()=>Uint8Array.of(1,2,3).buffer};
 }}};
 const {fluxEditSubmit,autoMediaResultUrl}=run({fetch:async (url,req)=>{
  calls.push([url,req]);
  return Response.json(calls.length===1?["/tmp/gradio/testfixture/photo.png"]:{event_id:"flux-checked-42"});
 }});
 const flux={kind:"edit",version:4,ids:[id],prompt:"Make the hull green"};
 assert.equal(await fluxEditSubmit(fluxEnv,{id:owner},flux,fluxKey),"flux-checked-42");
 assert.equal(calls[0][1].headers.authorization,"Bearer "+fluxKey);
 assert.equal(calls[0][1].redirect,"manual");
 assert.equal(calls[0][0],"https://black-forest-labs-flux-2-klein-4b.hf.space/gradio_api/upload");
 const result=JSON.parse(calls[1][1].body).data;
 assert.equal(result[1][0].image.path,"/tmp/gradio/testfixture/photo.png");
 assert.equal(result[2],"Distilled (4 steps)");
 assert.equal(autoMediaResultUrl("https://black-forest-labs-flux-2-klein-4b.hf.space/gradio_api/file=/tmp/gradio/example/result.png",fluxEnv,flux),"https://black-forest-labs-flux-2-klein-4b.hf.space/gradio_api/file=/tmp/gradio/example/result.png");
 assert.throws(()=>autoMediaResultUrl("https://untrusted.test/gradio_api/file=/tmp/gradio/example/result.png",fluxEnv,flux),/来源未通过验证/);
});
