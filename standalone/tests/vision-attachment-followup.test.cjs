const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync("standalone/worker.js","utf8");
const lane=source.slice(source.indexOf("function deepVisionModel("),source.indexOf("const visionRoutePerformance="));
const {history:plan,strip}=new Function("toB64",lane+";return {history:typeof planChatImageFollowup==='function'?planChatImageFollowup:async()=>null,strip:typeof imageAttachmentModelText==='function'?imageAttachmentModelText:(text)=>text}")(x=>Buffer.from(x).toString("base64"));
const first="11111111-1234-4567-8123-aaaaaaaaaaaa",second="22222222-1234-4567-8123-bbbbbbbbbbbb";
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ipioAAAAASUVORK5CYII=","base64");
const jpg=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==","base64");
const link=(id,name="photo.png")=>"[文件："+name+"](/api/files/"+id+")";
const model="gpt-4.1-mini";
const prior={role:"user",id:"prior",model,body:"请看图\n"+link(first)+"\n"+link(second)};
const reply={role:"assistant",usage_json:'{"resourceMode":"personal"}'};
const current={role:"user",id:"now",model,body:"第二张图是什么？"};
function fixture(){
 const reads=[];
 const objs=new Map([["owner/"+first,png],["owner/"+second,jpg]]);
 const media=(key,op)=>{reads.push([op,key]);const b=objs.get(key);return b&&{size:b.length,httpMetadata:{contentType:"image/jpeg"},arrayBuffer:async()=>Uint8Array.from(b).buffer}};
 return {reads,objs,env:{MEDIA:{head:async key=>media(key,"head"),get:async key=>media(key,"get")}}};
}
test("saved image references survive a follow-up as two original image parts, not URLs",async()=>{
 const {env,reads}=fixture();
 const result=await plan(env,{id:"owner"},"openai",model,"personal",[prior,reply,current],"now",current.body);
 assert.deepEqual(result?.parts.map(x=>x.image_url.url),[png,jpg].map(x=>"data:image/png;base64,"+x.toString("base64")));
 assert.deepEqual(reads,[["head","owner/"+first],["head","owner/"+second],["get","owner/"+first],["get","owner/"+second]]);
 assert.equal(result.text,"请看图");
});
test("text-only, cross-mode, site Gemini and unrelated follow-ups never read historical images",async()=>{
 const {env,reads}=fixture();
 for(const [provider,id,mode,question,history] of [
  ["openai",model,"personal","今天天气如何？",[prior,reply,current]],
  ["openai",model,"free",current.body,[prior,reply,current]],
  ["site-gemini",model,"free",current.body,[prior,reply,current]],
  ["openai","gpt-3.5-turbo","personal",current.body,[{...prior,model:"gpt-3.5-turbo"},reply,current]],
 ])assert.equal(await plan(env,{id:"owner"},provider,id,mode,history,"now",question),null);
 assert.deepEqual(reads,[]);
});
test("missing owner-scoped image fails without sending a partial or other-account result",async()=>{
 const {env,reads,objs}=fixture();objs.set("elsewhere/"+second,objs.get("owner/"+second));objs.delete("owner/"+second);
 await assert.rejects(plan(env,{id:"owner"},"openai",model,"personal",[prior,reply,current],"now",current.body),/附件不存在/);
 assert.deepEqual(reads,[["head","owner/"+first],["head","owner/"+second]]);
});
test("provider-only text removes confirmed image reference lines; keeps typed text and PDF links",()=>{
 const pdf=link(second,"sample.pdf");
 assert.equal(strip("请描述图片\n"+link(first)+"\n"+pdf,new Set([first])),"请描述图片\n"+pdf);
 assert.equal(strip("原有文字没有变化",new Set()),"原有文字没有变化");
});
