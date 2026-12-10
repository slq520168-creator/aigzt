import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const worker=readFileSync(new URL("../worker.js",import.meta.url),"utf8");
const client=readFileSync(new URL("../client.js",import.meta.url),"utf8");
const jpeg="/9j/AAAA", png="iVBORw0KGgoAAA==";
const row=model_id=>({protocol:"openai",base_url:"https://api.cloudflare.com/client/v4/accounts/"+"a".repeat(32)+"/ai/v1",model_id});
const fast="@cf/black-forest-labs/flux-1-schnell", hd="@cf/leonardo/lucid-origin", fine="@cf/black-forest-labs/flux-2-dev";
async function run(model,image,size){
 const start=worker.indexOf("const CF_PERSONAL_FLUX=");
 const end=worker.indexOf("async function listCustomModels(");
 const code=worker.slice(start,end), marker=code.indexOf("async function personalModelFetch("), fn=code.indexOf("async function callCloudflarePersonalImage(");
 const calls=[];
 const api=vm.runInNewContext(code.slice(0,marker)+code.slice(fn)+";({callCloudflarePersonalImage,cfPersonalImage})",{FormData,Response,AbortSignal,TextDecoder,customModelEndpoint:v=>v,customModelError:message=>Error(message),verifiedTokenUsage:()=>null,personalModelFetch:async(url,init)=>{calls.push({url,...init});const bytes=new TextEncoder().encode(JSON.stringify({success:true,result:{image}}));return {ok:true,body:new ReadableStream({start(c){c.enqueue(bytes);c.close()}})}}});
 const result=await api.callCloudflarePersonalImage(row(model),"dummy-token","exact user prompt",20000,size);
 return {result,calls};
}
test("Schnell preserves the established request and bytes",async()=>{
 const {result,calls}=await run(fast,jpeg);
 assert.equal(result.images[0],"data:image/jpeg;base64,"+jpeg);
 assert.deepEqual(JSON.parse(calls[0].body),{prompt:"exact user prompt",steps:4});
});
test("Lucid Origin uses its native JSON parameters and returns unmodified PNG",async()=>{
 const {result,calls}=await run(hd,png);
 assert.equal(calls.length,1);assert.ok(calls[0].url.endsWith("/run/"+hd));
 assert.deepEqual(JSON.parse(calls[0].body),{prompt:"exact user prompt",width:1024,height:1024,steps:28});
 assert.equal(result.images[0],"data:image/png;base64,"+png);
});
test("FLUX.2 Dev uses multipart and does not fall back",async()=>{
 const {result,calls}=await run(fine,jpeg);
 assert.equal(calls.length,1);assert.ok(calls[0].url.endsWith("/run/"+fine));
 assert.equal(calls[0].headers["content-type"],undefined);
 assert.deepEqual(Object.fromEntries(calls[0].body),{prompt:"exact user prompt",width:"1024",height:"1024",steps:"25"});
 assert.equal(result.actualModel,fine);
});
test("premium Cloudflare models require request-specific consent under existing personal gate",()=>{
 assert.match(worker,/customRoute&&\(body\.chatMode!=="personal"/);
 assert.match(worker,/body\.cloudImageConsent!==cloudflareImageConsent\(model,body\.cloudImageSize\)/);
 assert.match(client,/cloudImageConsent:requestModel\+/);
});

test("maximum native dimensions are sent only on the explicitly requested premium model",async()=>{
 const {calls}=await run(fine,jpeg,"max");
 assert.deepEqual(Object.fromEntries(calls[0].body),{prompt:"exact user prompt",width:"1920",height:"1920",steps:"25"});
 const lucid=(await run(hd,png,"max")).calls[0];
 assert.deepEqual(JSON.parse(lucid.body),{prompt:"exact user prompt",width:2500,height:2500,steps:28});
 await assert.rejects(run(fast,jpeg,"max"));
});
