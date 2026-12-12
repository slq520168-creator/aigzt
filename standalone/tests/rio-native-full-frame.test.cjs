const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(new URL("../worker.js","file://"+__filename),"utf8");
function def(name){
 const match=src.match(new RegExp("^function "+name+"\\([\\s\\S]*?^\\}","m"));
 assert.ok(match,"Missing production function "+name);return match[0];
}
function line(name){const match=src.match(new RegExp("^const "+name+"=[^\\n]+","m"));assert.ok(match,name);return match[0]}
function setup(){
 const ctx={};const style=/const KREA_STYLES=Object\.freeze\(\{[\s\S]*?\n\}\);/.exec(src)?.[0];assert.ok(style);
 vm.runInNewContext([line("KREA_SHAPES"),line("IMAGE_HD_SHAPES"),line("IMAGE_HD_COMPAT"),style,...["imageShape","imageQualityShape","imageStyledPrompt","imageQualityPrompt","imagePromptWithExclusions","rioImageParameters"].map(def)].join("\n"),ctx);
 return ctx;
}
const ref={s:"portrait",t:"portrait-master",v:11,p:"年轻女性站在住宅街边，穿白色西装，整体画面清楚。",seed:17532};
test("Rio sends 15 steps, CFG 1.5 and native HD for new ordinary portrait jobs",()=>{
 const ctx=setup(),p=ctx.rioImageParameters(ref);
 assert.equal(p.model,"Krea-2-Turbo");assert.equal(p.steps,15);assert.equal(p.cfg,1.5);assert.equal(p.width,1024);assert.equal(p.height,1504);
 assert.equal(p.seed,17532);assert.equal(p.sampler,"euler");assert.equal(p.scheduler,"simple");
 assert.equal(p.zero_gpu_duration,80);assert.equal(p.async_execution,true);
 assert.match(p.prompt,/head to toe/);assert.ok(p.prompt.includes(ref.p));
});
test("a recognition card keeps its photo composition and carries exclusions through Rio",()=>{
 const p="人物站在灰墙前，保持照片里的全身构图";
 const params=setup().rioImageParameters({...ref,p,t:"none",card:true,n:"状态栏、字幕"});
 assert.equal(params.prompt,"原生画面铺满整个画幅。顶部和四周的背景连续，边缘干净，画面内无文字。\n"+p);
 assert.equal(params.cfg,1.5);
});
test("Rio preserves explicit closeups, non-human subjects, and original descriptions",()=>{
 const ctx=setup();
 for(const p of ["花盆和白墙，桌上放一本书","年轻女性面部特写","女性不要全身照，只画局部"]){
  assert.doesNotMatch(ctx.rioImageParameters({...ref,p}).prompt,/head to toe/);
 }
 assert.match(ctx.rioImageParameters({...ref,p:"人物全身入镜，近景背景是一棵树。"}).prompt,/head to toe/);
 assert.match(ctx.rioImageParameters({...ref,p:"年轻女性站在街边，不要特写。"}).prompt,/head to toe/);
 const p="女性在街边，".repeat(400)+"保留最后一句";
 assert.ok(ctx.rioImageParameters({...ref,p}).prompt.includes(p));
});
test("legacy Rio and other providers preserve dimensions, routes and original submit call",()=>{
 const ctx=setup(),legacy=ctx.rioImageParameters({...ref,v:10});
 assert.equal(legacy.steps,8);assert.equal(legacy.cfg,1);assert.equal(legacy.width,832);assert.equal(legacy.height,1216);
 assert.equal(ctx.imageQualityShape("portrait","glm",11).join(","),"832,1216");
 assert.equal(ctx.imageQualityShape("portrait","zimage",11).join(","),"1024,1536");
 assert.match(src,/const IMAGE_STAGES_V11=Object\.freeze\(\["zimage","rio","glm","krea","vexa"\]\)/);
 assert.match(src,/imageRioSubmit\(env,"run",\[JSON\.stringify\(rioImageParameters\(ref\)\)\]\)/);
 assert.match(src,/const image=transientImageUrl\(a,mime\)/);
});
