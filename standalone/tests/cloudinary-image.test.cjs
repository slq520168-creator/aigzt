const test=require("node:test"),a=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8");
const cut=(start,end)=>{const i=w.indexOf(start),j=w.indexOf(end,i+start.length);a.ok(i>=0&&j>i,"Cloudinary implementation missing");return w.slice(i,j)};
const config={CLOUDINARY_API_KEY:"123456789",CLOUDINARY_API_SECRET:"example-secret",CLOUDINARY_CLOUD_NAME:"test-cloud",CLOUDINARY_IMAGE_FREE_ONLY:"1",CLOUDINARY_IMAGE_PUBLIC:"1",AIGZT_ADMIN_OWNER_ID:"owner"};
function helpers(fetch=()=>{throw Error("unexpected request")}) {
 return new Function("fetch","response","fail",cut("const CLOUDINARY_MODELS=","async function mediaChat(")+";return {cloudinaryImageAllowed,cloudinaryImageRequest,cloudinaryAssetUrl,cloudinaryQuotaData,cloudinaryGenerationResult};")(fetch);
}
test("Cloudinary is explicit, free-plan guarded and isolated from all other modes",()=>{
 const {cloudinaryImageAllowed}=helpers();
 a.equal(cloudinaryImageAllowed(config,{id:"other"}),true);
 a.equal(cloudinaryImageAllowed({...config,CLOUDINARY_IMAGE_FREE_ONLY:"0"},{id:"other"}),false);
 a.equal(cloudinaryImageAllowed({...config,CLOUDINARY_IMAGE_PUBLIC:"0"},{id:"other"}),false);
 a.equal(cloudinaryImageAllowed({...config,CLOUDINARY_IMAGE_PUBLIC:"0"},{id:"owner"}),true);
 a.equal(cloudinaryImageAllowed(config,null),false);
 a.match(w,/cloudinary&&\(b\.chatMode!=="personal"/);
 a.match(c,/imageProvider:autoMedia==="edit"&&imageProvider==="cloudinary"\?"cloudinary":undefined/);
});
test("Cloudinary submits one asynchronous temporary generation or edit, with pinned model",async()=>{
 const calls=[];
 const {cloudinaryImageRequest}=helpers(async(url,options)=>{calls.push({url,options});return Response.json({data:{task_id:"a".repeat(128),status:"pending"}},{status:202})});
 const refs=["https://aigzt.youxuansi.online/api/chat/cloudinary-reference/a?sig=ok"];
 for (const [edit,images] of [[false,[]],[true,refs]]) {
  const v=await cloudinaryImageRequest(config,{p:"中文描述",edit,s:"square"},images);
  a.equal(v.data.status,"pending");
 }
 a.equal(calls.length,2);
 a.match(calls[0].url,/\/v2\/generate\/test-cloud\/text_to_image$/);
 a.match(calls[1].url,/\/v2\/generate\/test-cloud\/image_to_image$/);
 for(const {url,options} of calls){
  a.equal(new URL(url).username,"");a.equal(options.headers.Authorization,"Basic "+btoa("123456789:example-secret"));
  const d=JSON.parse(options.body);a.equal(d.async,true);a.deepEqual(d.target,{target_type:"temporary"});
  a.deepEqual(d.image_size,{aspect_ratio:"1:1",resolution:"1K"});
  a.equal(d.prompt,"中文描述");
 }
 a.equal(JSON.parse(calls[0].options.body).model.id,"nano-banana-2-lite");
 a.deepEqual(JSON.parse(calls[1].options.body).reference_images,[{source_type:"url",url:refs[0]}]);
 a.equal(JSON.parse(calls[1].options.body).model.id,"nano-banana-2-lite-edit");
});
test("only same-cloud official temporary files and valid quota metadata are accepted",()=>{
 const {cloudinaryAssetUrl,cloudinaryQuotaData,cloudinaryGenerationResult}=helpers();
 const url="https://upload-us-east-1.cloudinary.com/v2/test-cloud/uploads/a123/stream";
 a.equal(cloudinaryAssetUrl(config,url),url);
 for(const bad of [url.replace("test-cloud","another"),url.replace("cloudinary.com","evil.example"),"http://"+url.slice(8)])
  a.throws(()=>cloudinaryAssetUrl(config,bad));
 const data={data:{status:"completed",result:{assets:[{storage:{storage_type:"temporary",secure_url:url}}]}},limits:{addons_quota:[{type:"image_generation",limit:50,remaining:45,used_by_request:1}]}};
 a.equal(cloudinaryGenerationResult(config,data),url);
 a.deepEqual(cloudinaryQuotaData(data,100),{at:100,source:"cloudinary-api",fields:[{label:"每月生图积分",limit:50,remaining:45,resetAt:null}]});
 a.equal(cloudinaryQuotaData({limits:{addons_quota:[{type:"image_generation",limit:50,remaining:51}]}},100),null);
});
test("the durable job route never re-submits after an uncertain acceptance",()=>{
 a.match(w,/if\(ref\.v===15\)return cloudinaryJobStatus/);
 a.match(w,/CLOUDINARY_SUBMISSION_UNKNOWN/);
 a.match(w,/status='recovering',checked_at=.*status='pending' AND checked_at=/);
 a.match(w,/if\(ref\.v===15\)return response\(\{ok:true,done:true,image:await cloudinaryDownload/);
 a.match(w,/quotaKeyScope\(null,await sha\(String\(env\.CLOUDINARY_API_KEY\)/);
});
