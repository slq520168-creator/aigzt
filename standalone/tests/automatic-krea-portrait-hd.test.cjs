const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(new URL("../worker.js","file://"+__filename),"utf8");
const f=src.match(/^function imageGradioArgs\([\s\S]*?^\}/m)?.[0];
const exclusions=src.match(/^function imagePromptWithExclusions\([\s\S]*?^\}/m)?.[0];
assert.ok(f);
function args(...values){
 const ctx={imageQualityShape:()=>[832,1216],imageQualityPrompt:p=>p};
 vm.runInNewContext(exclusions+"\n"+f,ctx);return Array.from(ctx.imageGradioArgs(...values));
}
test("only newly marked Krea ordinary portraits use tested native HD settings",()=>{
 assert.deepEqual(args("krea","prompt","portrait","none",17532,11,true),["prompt","","Turbo",8,0,1024,1504,17532,false]);
 assert.deepEqual(args("krea","prompt","portrait","none",17532,11),["prompt","","Turbo",8,0,832,1216,17532,false]);
 assert.deepEqual(args("krea","prompt","portrait","none",17532,10,true).slice(5,7),[832,1216]);
 assert.deepEqual(args("krea","prompt","portrait916","none",17532,11,true).slice(5,7),[832,1216]);
 assert.deepEqual(args("glm","prompt","portrait","none",17532,11,true).slice(4),[832,1216,20,1.5]);
});
test("persist the opt-in on new automatic jobs and pass it to the original Gradio submit",()=>{
 assert.match(src,/autoImage\?\{drawOrder:"krea-second"\}:\{\}\),kreaPortraitHd:autoImage\|\|undefined/);
 assert.match(src,/submitGradioImage\(env,stage,ref\.p,ref\.s,ref\.t,ref\.v,ref\.kreaPortraitHd===true,ref\.n\)/);
});
test("the prompt card is saved with both parts and its constraints reach the free route body",async()=>{
 const writes=[],env={DB:{}};
 const block=src.slice(src.indexOf("async function submitKrea("),src.indexOf("async function failKreaJob("));
 const submit=new Function("requireUser","parseJSON","truncate","rejectRetiredImageEdit","KREA_SHAPES","KREA_STYLES","dbRun",block+";return submitKrea")(
  ()=>{},r=>r.json(),(s,n)=>s.slice(0,n),()=>{},{portrait:[]},{none:""},async(_db,_sql,...v)=>writes.push(v));
 const positive="暖光下的圆形蓝杯，白墙，正面近景",negative="状态栏、按钮、字幕、水印";
 const req=new Request("https://fixture.invalid",{method:"POST",body:JSON.stringify({prompt:"正向提示词："+positive+"\n负面提示词："+negative,imageProvider:"free"})});
 await submit(req,env,{id:"fixture"},()=>{},true);
 const ref=JSON.parse(writes[1][2]);
 assert.deepEqual([ref.p,ref.n,ref.t,ref.card],[positive,negative,"none",true]);
 const [framed,native,model,steps,guidance]=args("krea",ref.p,ref.s,ref.t,ref.seed,ref.v,true,ref.n);
 assert.deepEqual([framed,native,model,steps,guidance],["原生画面铺满整个画幅。顶部和四周的背景连续，边缘干净，画面内无文字。\n"+positive,"","Turbo",8,0]);
 assert.equal(args("glm",ref.p,ref.s,ref.t,ref.seed,ref.v,true,ref.n)[0],framed);
});
test("single-prompt rendering keeps subject details and avoids echoing screenshot words",()=>{
 const positive="亮黄色大圆领褶皱短上衣，画面左侧手竖起拇指，右臂向外伸出，头顶留白，灰墙背景";
 const request=args("krea",positive,"portrait","none",17,11,true,"顶部状态栏、快手水印、按钮、顶部文字、模糊")[0];
 assert.ok(request.includes(positive));
 assert.doesNotMatch(request,/状态栏|快手|水印|按钮|顶部文字/);
 assert.match(request,/顶部和四周的背景连续/);
 assert.match(request,/避免出现：模糊$/);
 assert.match(args("krea","应用界面截图，正文有产品名","portrait","none",17,11,true,"乱码")[0],/^应用界面截图，正文有产品名/);
});
