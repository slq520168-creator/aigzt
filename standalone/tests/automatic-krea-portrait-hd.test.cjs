const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(new URL("../worker.js","file://"+__filename),"utf8");
const f=src.match(/^function imageGradioArgs\([\s\S]*?^\}/m)?.[0];
assert.ok(f);
function args(...values){
 const ctx={imageQualityShape:()=>[832,1216],imageQualityPrompt:p=>p};
 vm.runInNewContext(f,ctx);return Array.from(ctx.imageGradioArgs(...values));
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
 assert.match(src,/submitGradioImage\(env,stage,ref\.p,ref\.s,ref\.t,ref\.v,ref\.kreaPortraitHd===true\)/);
});
