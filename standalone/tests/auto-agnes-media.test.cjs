const {readFileSync}=require("node:fs");
const {webcrypto}=require("node:crypto");
const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");

const worker=readFileSync("standalone/worker.js","utf8");
const client=readFileSync("standalone/client.js","utf8");
const provider=worker.slice(worker.indexOf("const AGNES_ORIGIN"),worker.indexOf("async function mediaChat"));
const owner="11111111-1111-4111-8111-111111111111";
const id="22222222-2222-4222-8222-222222222222";
const env={AGNES_FREE_API_KEY:"test",AGNES_FREE_ACCOUNT:"default-no-billing",KEY_ENCRYPTION_SECRET:"test"};

function run(overrides={}){
 const context=vm.createContext({URL,URLSearchParams,AbortSignal,Response,TextEncoder,crypto:webcrypto,
  response:body=>new Response(JSON.stringify(body)),fail:(message,status)=>new Response(message,{status}),
  nativeAttachmentImage:type=>type==="image/png",recordModelUsage:async()=>{},...overrides});
 return vm.runInContext(provider+"\n({prepareAgnesMedia,agnesRequestBody,agnesMediaStatus,agnesResultUrl,agnesReferenceSignature,agnesVideoReference})",context);
}

test("Free media requires automatic mode, a dedicated no-billing account and owned reference images",async()=>{
 const {prepareAgnesMedia}=run();
 const body={chatMode:"auto",mode:"edit",requestId:id,imageIds:[id]};
 let key;
 const media={get:async path=>{key=path;return {size:100,httpMetadata:{contentType:"image/png"}}}};
 await assert.rejects(prepareAgnesMedia({}, {id:owner},body,"edit"),{status:503});
 await assert.rejects(prepareAgnesMedia(env,{id:owner},{...body,chatMode:"personal"},"edit"),{status:400});
 await assert.rejects(prepareAgnesMedia(env,{id:owner},{...body,imageIds:[]},"edit"),{status:400});
 await prepareAgnesMedia({...env,MEDIA:media},{id:owner},body,"edit");
 assert.equal(key,owner+"/"+id);
});

test("Video submit is followed by polling the same Flash task and never falls back to a paid model",async()=>{
 const calls=[];
 const row={id,user_id:owner,status:"pending",created_at:Date.now(),checked_at:0};
 let input={kind:"video",phase:"new",ids:[],prompt:"A mountain at sunrise"};
 const {agnesMediaStatus}=run({
  dbRun:async (_db,sql,...args)=>{
   if(sql.includes("external_id=?")){input=JSON.parse(args[0]);row.status=args[1]}else row.status="recovering";
   return {meta:{changes:1}};
  },
  fetch:async (url,init)=>{
   calls.push([url,init]);
   return Response.json(init.method==="POST"?{video_id:"video-123"}:{status:"completed",url:"https://storage.googleapis.com/agnes-aigc/clip.mp4"});
  }
 });
 assert.equal((await (await agnesMediaStatus(env,{id:owner},{...row},input)).json()).done,false);
 assert.deepEqual(JSON.parse(calls[0][1].body),{model:"agnes-video-2.5-flash",prompt:"A mountain at sunrise",seconds:"5",size:"720P",aspect_ratio:"16:9",mode:"text"});
 assert.equal((await (await agnesMediaStatus(env,{id:owner},{...row},input)).json()).video,"/api/chat/media-result/"+id);
 assert.match(calls[1][0],/video_id=video-123&model_name=agnes-video-2.5-flash$/);
 await agnesMediaStatus(env,{id:owner},{...row},input);
 assert.equal(calls.length,2);
});

test("Unconfirmed generation is never sent twice and untrusted output URLs are blocked",async()=>{
 const {agnesMediaStatus,agnesResultUrl}=run({dbRun:async()=>({meta:{changes:1}}),fetch:async()=>assert.fail("must not resubmit")});
 const job={id,status:"recovering",created_at:Date.now(),checked_at:Date.now()-71000};
 const result=await (await agnesMediaStatus(env,{id:owner},job,{kind:"edit",phase:"new"})).json();
 assert.equal(result.failed,true);
 assert.match(result.error,/未重复提交/);
 for(const url of ["https://storage.googleapis.com/other/image.png","https://127.0.0.1/image.png","http://storage.googleapis.com/agnes-aigc/image.png"]){
  assert.throws(()=>agnesResultUrl(url,env),/来源未通过验证/);
 }
});

test("Video reference preview requires a valid unexpired signature for the exact owner and file",async()=>{
 const {agnesReferenceSignature,agnesVideoReference}=run();
 const expires=Date.now()+60000,sig=await agnesReferenceSignature(env,owner,id,expires);
 const url=new URL("https://aigzt.youxuansi.online/api/chat/media-reference/"+id);
 url.search=new URLSearchParams({owner,expires:String(expires),sig});
 const storage={get:async key=>{assert.equal(key,owner+"/"+id);return {body:"png",size:3,httpMetadata:{contentType:"image/png"}}}};
 assert.equal((await agnesVideoReference({method:"GET"},{...env,MEDIA:storage},url,id)).status,200);
 url.searchParams.set("owner",id);
 assert.equal((await agnesVideoReference({method:"GET"},{...env,MEDIA:storage},url,id)).status,404);
});

test("Composer sends automatic media to the existing media route and keeps analysis on chat",()=>{
 assert.match(client,/selectedChatMode==="auto"&&!forceFreeOnce&&!forceText&&voiceTurn===null/);
 assert.match(client,/requestedVideo\?"video":requestedEdit\?"edit":null/);
 assert.match(client,/if\(attachments\.length\)return \{mode:"text"\}/);
 assert.match(client,/api\("\/api\/chat\/media",submittedPayload/);
 assert.match(client,/renderDeviceMedia\(bubble,blob,"video"\)/);
});
