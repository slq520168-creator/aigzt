const {readFileSync}=require("node:fs");
const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");

const worker=readFileSync("standalone/worker.js","utf8");
const client=readFileSync("standalone/client.js","utf8");
const provider=worker.slice(worker.indexOf("const AGNES_ORIGIN"),worker.indexOf("async function mediaChat"));
const owner="11111111-1111-4111-8111-111111111111";
const id="22222222-2222-4222-8222-222222222222";
const env={AGNES_FREE_API_KEY:"test",AGNES_FREE_ACCOUNT:"default-no-billing",BIGMODEL_FREE_VIDEO_API_KEY:"test"};

function run(overrides={}){
 const context=vm.createContext({URL,AbortSignal,Response,detectImage:()=>"image/png",toB64:bytes=>Buffer.from(bytes).toString("base64"),
  response:body=>new Response(JSON.stringify(body)),fail:(message,status)=>new Response(message,{status}),
  nativeAttachmentImage:type=>type==="image/png",recordModelUsage:async()=>{},...overrides});
 return vm.runInContext(provider+"\n({prepareAutoMedia,autoMediaRequestBody,autoMediaStatus,autoMediaResultUrl,autoMediaInputImages})",context);
}

test("Free media requires automatic mode, a dedicated no-billing account and owned reference images",async()=>{
 const {prepareAutoMedia}=run();
 const body={chatMode:"auto",mode:"edit",requestId:id,imageIds:[id]};
 let key;
 const media={get:async path=>{key=path;return {size:100,httpMetadata:{contentType:"image/png"}}}};
 await assert.rejects(prepareAutoMedia({}, {id:owner},body,"edit"),{status:503});
 await assert.rejects(prepareAutoMedia(env,{id:owner},{...body,chatMode:"personal"},"edit"),{status:400});
 await assert.rejects(prepareAutoMedia(env,{id:owner},{...body,imageIds:[]},"edit"),{status:400});
 await prepareAutoMedia({...env,MEDIA:media},{id:owner},body,"edit");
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
 const result=await (await autoMediaStatus(env,{id:owner},job,{kind:"edit",phase:"new"})).json();
 assert.equal(result.failed,true);
 assert.match(result.error,/未重复提交/);
 for(const url of ["https://storage.googleapis.com/other/image.png","https://127.0.0.1/image.png","http://storage.googleapis.com/agnes-aigc/image.png"]){
  assert.throws(()=>autoMediaResultUrl(url,env,{version:2,kind:"video"}),/来源未通过验证/);
 }
});

test("Video only uses the BigModel key and reads a private reference as Base64",async()=>{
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
 assert.doesNotMatch(worker,/api\/chat\/media-reference/);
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
