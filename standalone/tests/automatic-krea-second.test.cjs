const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(new URL("../worker.js","file://"+__filename),"utf8");
function route(){
 const lines=src.split("\n").filter(x=>/^\s*const (?:IM_IMAGE_STAGES(?:_FAST|_QUICK)?|IMAGE_STAGES_V10|IMAGE_STAGES_V11(?:_KREA_SECOND)?|RETIRED_BATCH[12]_STAGES|AUTO_EDIT_STAGES)=/.test(x));
 const fn=src.match(/^function imageStages\([\s\S]*?^\}/m)?.[0];assert.ok(fn);
 return vm.runInNewContext(lines.join("\n")+"\n"+fn+"\n(ref)=>Array.from(imageStages(ref)).join(',')");
}
test("new automatic jobs start at Z-Image and fall through to independent Krea-2 second",()=>{
 assert.equal(route()({v:11,drawOrder:"krea-second"}),"zimage,krea,rio,glm,vexa");
 assert.match(src,/const ref=\{v:11,stage:0,[^\n]*\.\.\.\(autoImage\?\{drawOrder:"krea-second"\}:\{\}\)/);
});
test("older or non-automatic jobs keep the exact stage mapping and old outputs",()=>{
 const get=route();
 assert.equal(get({v:11}),"zimage,rio,glm,krea,vexa");
 assert.equal(get({v:11,autoModelExpansion:true}),"zimage,flux-schnell,rio,glm,krea,vexa");
 assert.equal(get({v:11,autoModelExpansion:2}),"zimage,klein-4b,flux-schnell,rio,glm,krea,vexa");
 assert.equal(get({v:14}),"qwen-edit");
});
test("image retry still commits the next stage and carries the order marker forward",()=>{
 assert.match(src,/const next=\{\.\.\.ref,failures,stage:nextStage,/);
 assert.match(src,/function imageRefV4\(ref\)\{return JSON\.stringify\(ref\)\}/);
 assert.match(src,/if\(state\.status==="failed"\)\{[\s\S]{0,400}:ref\.stage\+1/);
});
