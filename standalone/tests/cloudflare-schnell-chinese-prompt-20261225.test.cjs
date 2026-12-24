const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8');
const fast='@cf/black-forest-labs/flux-1-schnell',base='https://api.cloudflare.com/client/v4/accounts/'+'a'.repeat(32)+'/ai/v1';
function fixtures(reply){const calls=[];const a=w.indexOf('async function translateCloudflareSchnellPrompt('),b=w.indexOf('async function callCloudflarePersonalImage(',a);assert.ok(a>=0&&b>a);const f=new Function('personalModelFetch','customModelEndpoint','customModelError','verifiedTokenUsage','CF_PERSONAL_FLUX',w.slice(a,b)+';return translateCloudflareSchnellPrompt')(
 async(url,init)=>{calls.push({url,auth:init.headers.authorization,payload:JSON.parse(init.body)});return new Response(JSON.stringify(reply),{status:200})},v=>v,(message,status,code)=>Object.assign(Error(message),{status,code}),()=>null,fast);return{f,calls}}
test('Schnell translates Chinese through the same account and returns only an English prompt',async()=>{
 const {f,calls}=fixtures({success:true,result:{translated_text:'A blue glass bottle on a white tabletop, realistic product photography.'}});
 const text='蓝色玻璃瓶放在白色桌面，真实商品摄影。';
 const r=await f({base_url:base,protocol:'openai',model_id:fast},'fixture-token',text,10000);
 assert.equal(r.text,'A blue glass bottle on a white tabletop, realistic product photography.');
 assert.deepEqual(calls,[{url:base.replace('/v1','/run/@cf/meta/m2m100-1.2b'),auth:'Bearer fixture-token',payload:{text,source_lang:'zh',target_lang:'en'}}]);
});
test('failed or unchanged translations do not generate an unrelated picture',async()=>{
 const {f}=fixtures({success:true,result:{translated_text:'蓝色玻璃瓶'}});
 await assert.rejects(f({base_url:base,protocol:'openai',model_id:fast},'fixture-token','蓝色玻璃瓶',10000),/翻译/);
});
test('translation only runs after personal free-plan verification; original conversation remains unchanged',()=>{
 assert.match(w,/freeCloudImageKey&&model===CF_PERSONAL_FLUX&&/);
 assert.match(w,/cloudPrompt=translated\.text/);
 assert.match(w,/callCloudflarePersonalImage\(customConnection,key,cloudPrompt,/);
});
