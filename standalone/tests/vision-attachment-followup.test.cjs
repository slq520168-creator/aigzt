const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync("standalone/worker.js","utf8");
const lane=source.slice(source.indexOf("function deepVisionModel("),source.indexOf("const visionRoutePerformance="));
const storage=source.slice(source.indexOf("const TEMP_ATTACHMENT_PREFIX"),source.indexOf("async function listUploadedFiles"));
const {history:plan,strip}=new Function("ATTACHMENT_UPLOAD_MAX","toB64",storage+lane+";return {history:typeof planChatImageFollowup==='function'?planChatImageFollowup:async()=>null,strip:typeof imageAttachmentModelText==='function'?imageAttachmentModelText:(text)=>text}")(24000000,x=>Buffer.from(x).toString("base64"));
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

const retryBranch=source.split("\n").find(line=>line.includes("!deepCtx&&!emitted&&")&&line.includes("e.safeRetry=true"));
assert.ok(retryBranch,"chat failure retry branch must exist");
const classify=new Function("e","provider","nativePlan","emitted","deepCtx",retryBranch+";return e.safeRetry===true");
test("auto vision can explicitly retry pre-output transport failures, but no other mode or partial reply changes",()=>{
 for(const code of ["UPSTREAM_NETWORK","UPSTREAM_ERROR"]){
  assert.equal(classify({code},"free",{visionOnly:true},false,null),true);
  assert.equal(classify({code},"free",{visionOnly:true},true,null),false);
  assert.equal(classify({code},"free",null,false,null),false);
  assert.equal(classify({code},"free",{visionOnly:false},false,null),false);
  assert.equal(classify({code},"openrouter",{visionOnly:true},false,null),false);
  assert.equal(classify({code},"openai",{visionOnly:true},false,null),false);
 }
});
test("explicit retry of an interrupted auto vision request reuses the original receipt, message and attachments",async()=>{
 const create=new Function(source.replace("__HTML__",'""').replace("__CSS__",'""').replace("__CLIENT__",'""').replace("__LOCAL_MODEL_ASSETS__","{}").replace("export default {","const worker={")+"\nreturn reservedSubmission");
 const reserve=create();
 let receipt=null,insertions=0,attempts=0;
 const env={DB:{async batch(){return []},prepare(sql){return {bind(...args){return {
  async first(){return receipt},
  async run(){
   if(sql.includes("INSERT INTO imai_request_receipts")){insertions++;receipt={fingerprint:args[2],state:"pending",result_json:null,created_at:args[3]};}
   if(sql.includes("SET state='pending'")){assert.equal(receipt.state,"retryable");receipt.state="pending";}
   if(sql.includes("SET state='retryable'")){receipt.state="retryable";receipt.result_json=args[0];}
   if(sql.includes("SET state='complete'")){receipt.state="complete";receipt.result_json=args[0];}
   return {meta:{changes:1}};
  }
 }}}}}};
 const user={id:"owner"},savedTurn={chatId:"prior-chat",userMessageId:"image-message"};
 const body={provider:"free",model:"free:auto",chatMode:"auto",requestId:"abcdef00-aaaa-4aaa-aaaa-aaaaaaaaaaa1",attachments:[first,second],message:"比较两张图"};
 const request=(b=body)=>new Request("https://example.test/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(b)});
 await assert.rejects(reserve(request(),env,user,"chat",async (mark,saved,payload)=>{
  attempts++;assert.equal(saved,null);assert.deepEqual(payload.attachments,body.attachments);mark();
  const e=Object.assign(Error("服务商回复中断"),{code:"UPSTREAM_NETWORK",savedTurn});
  classify(e,"free",{visionOnly:true},false,null);
  throw e;
 }),{code:"SAVED_RETRYABLE"});
 assert.equal(attempts,1);
 await assert.rejects(reserve(request({...body,attachments:[first]}),env,user,"chat",async()=>{throw Error("must not submit changed inputs")}),{code:"REQUEST_CONFLICT"});
 const result=await reserve(request(),env,user,"chat",async (_mark,saved,payload)=>{attempts++;assert.deepEqual(saved,savedTurn);assert.deepEqual(payload.attachments,body.attachments);return {...saved,ok:true,reply:"fixture"}});
 assert.equal(result.userMessageId,savedTurn.userMessageId);
 const replay=await reserve(request(),env,user,"chat",async()=>{throw Error("must not submit a completed request")});
 assert.equal(replay.replayed,true);assert.equal(attempts,2);assert.equal(insertions,1);
});

test("a temporary upload remains reusable by recognition before R2 removes it",async()=>{
 const {env,reads,objs}=fixture(),id="22222222-1234-8567-8123-bbbbbbbbbbbb",key="temporary-attachments/v1/owner/"+id;
 const history=[{...prior,body:"请看图\n"+link(id)},reply,current];
 objs.set(key,png);
 const result=await plan(env,{id:"owner"},"openai",model,"personal",history,"now","这张图是什么？");
 assert.equal(result.parts[0].image_url.url,"data:image/png;base64,"+png.toString("base64"));
 assert.deepEqual(reads,[["head",key],["get",key]]);
 objs.delete(key);
 await assert.rejects(plan(env,{id:"owner"},"openai",model,"personal",history,"now","这张图是什么？"),/从设备重新上传/);
});
