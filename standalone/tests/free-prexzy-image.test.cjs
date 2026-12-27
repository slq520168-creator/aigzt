const test=require("node:test"),a=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),w=fs.readFileSync("standalone/worker.js","utf8"),h=fs.readFileSync("standalone/index.html","utf8");
const cut=(s,from,to)=>s.slice(s.indexOf(from),s.indexOf(to,s.indexOf(from)));
const env={AIGZT_ADMIN_OWNER_ID:"owner"};
const allow=new Function(cut(w,"function prexzyAllowed(","function prexzyBody(")+";return prexzyAllowed")();
const payload={chatMode:"free",imageProvider:"prexzy",mode:"image",requestId:"11cd97bd-1bdd-4bb3-8f60-53f1e2b94baa",prompt:"蓝色茶杯",shape:"square",prexzyPublicConsent:"prexzy-public-v1"};
function media(writes){
 const DB={prepare:sql=>({bind:(...args)=>({sql,args})}),batch:async rows=>{writes.push(...rows)}};
 const fn=new Function("requireUser","parseJSON","MEDIA_UUID","prexzyAllowed","grexAllowed","anomanAllowed","lightcanvasAllowed","cloudinaryImageAllowed","KREA_STYLES","imageStyledPrompt","rejectRetiredImageEdit","PREXZY_IMAGE_DISPLAY","PREXZY_IMAGE_KIND",cut(w,"async function mediaChat(","\n\nconst KREA=")+";return mediaChat")(u=>{if(!u?.id)throw Object.assign(Error("unauthenticated"),{status:401})},r=>r,/^[\da-f-]{36}$/i,allow,()=>false,()=>false,()=>false,()=>false,{none:""},p=>p,()=>{},"Prexzy · GenImage","image-prexzy-free");
 return (body,user)=>fn(body,{...env,DB},user);
}
test("free Prexzy accepts explicit signed-in normal user and records a distinct free-mode job, no other provider/automatic route",async()=>{
 const writes=[],run=media(writes),user={id:"member"};
 a.equal(allow(env,user,"free"),true);
 a.equal(allow(env,user,"personal"),false);
 a.equal(allow(env,{id:"owner"},"auto"),false);
 const job=await run(payload,user);
 a.equal(job.pending,true);a.equal(job.model,"Prexzy · GenImage");
 const inserted=writes.find(x=>x.sql.startsWith("INSERT INTO image_jobs"));
 a.equal(inserted.args[1],user.id);a.equal(inserted.args.at(-1),"image-prexzy-free");
 a.deepEqual(JSON.parse(inserted.args[2]),{v:18,phase:"new",chatMode:"free",p:payload.prompt,s:"square"});
});
test("public Prexzy rejects missing consent, unauthorized mode, reference images and paid fallback",async()=>{
 const writes=[],run=media(writes);
 for(const changes of [{prexzyPublicConsent:undefined},{chatMode:"auto"},{chatMode:"personal"},{imageProvider:"free"},{mode:"edit"},{imageIds:["x"]},{allowPaid:true},{apiKey:"key"}])await a.rejects(run({...payload,...changes},{id:"member"}),{status:403});
 await a.rejects(run(payload,null),{status:401});a.equal(writes.length,0);
});
test("existing plus menu exposes only free-mode 作图2, and explicitly sends Prexzy media in free mode",()=>{
 a.ok(/id="prexzyImage"[^>]*>[\s\S]{0,200}<span>作图2<\/span>/.test(h),"作图2 label");
 a.ok(c.includes('$("prexzyImage").hidden=selectedChatMode!=="free"||!S.user?.id'),"free-only menu");
 a.ok(c.includes('const freePrexzy=selectedChatMode==="free"'),"separate explicit routing");
 a.ok(c.includes('chatMode:freePrexzy?"free":"personal"'),"free job attribution");
 a.ok(c.includes('prexzyPublicConsent:"prexzy-public-v1"'),"explicit consent payload");
});
test("a normal member can retrieve its free Prexzy generation and receipt stays in free usage",async()=>{
 const url="https://prexzyapis.com/assets/generated/genimage/genimage-d430da7e-ed91-4906-9816-cc7821f3b0b8.png",bytes=new Uint8Array(1024),calls=[],receipts=[];
 const src=cut(w,"const PREXZY_IMAGE_DISPLAY=","const GREX_IMAGE_DISPLAY=");
 const run=new Function("fetch","downloadImage","imageDimensions","dbRun","failKreaJob","response","rememberEdit","recordModelUsage","transientImageUrl",src+";return prexzyStatus")(
  async (u,o)=>{calls.push(u);if(calls.length===1){a.deepEqual(JSON.parse(o.body),{prompt:payload.prompt,width:1024,height:1024});return new Response(JSON.stringify({status:true,statusCode:200,service:"GenImage",prompt:payload.prompt,image_url:url}))}return new Response(bytes)},
  async()=>({a:bytes,mime:"image/png"}),()=>({width:1024,height:1024}),async()=>({meta:{changes:1}}),async()=>{throw Error("unexpected failure")},x=>x,async()=>{},async(...args)=>{receipts.push(args)},()=>"blob:real-fixture");
 const member={id:"member"},ref={v:18,phase:"new",chatMode:"free",p:payload.prompt,s:"square"};
 const job={id:"job",user_id:member.id,created_at:Date.now(),status:"pending",checked_at:0,external_id:JSON.stringify(ref)};
 const out=await run(env,member,job,ref);
 a.equal(out.image,"blob:real-fixture");a.equal(out.model,"Prexzy · GenImage");a.deepEqual(calls,["https://prexzyapis.com/ai/genimage",url]);a.equal(receipts[0][2],"site-prexzy-image");a.equal(receipts[0][8],"free");
 const mode=new Function("isPersonalFreeChoice",cut(w,"function modelUsageMode(","\n")+ ";return modelUsageMode")(()=>false);
 a.equal(mode("site-prexzy-image","GenImage","free"),"free");
});
