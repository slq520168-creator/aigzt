const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8'),c=fs.readFileSync('standalone/client.js','utf8');
const plan=Function(w.slice(w.indexOf('const IM_IMAGE_STAGES='),w.indexOf('function imageSpaceNextAfterQuota'))+';return {imageStages,retiredAutoImageStage};')();
test('both public drawing entry points use their original order without Vexa',()=>{
 const submit=w.slice(w.indexOf('async function submitKrea('),w.indexOf('async function failKreaJob'));
 const dirs=submit.match(/autoImage\?\{drawOrder:"([^"]+)"\}:\{drawOrder:"([^"]+)"\}/);
 assert.ok(dirs);
 assert.deepEqual(plan.imageStages({v:11,drawOrder:dirs[1]}),['zimage','krea','rio']);
 assert.deepEqual(plan.imageStages({v:11,drawOrder:dirs[2]}),['zimage','rio','glm','krea']);
 assert.deepEqual(plan.imageStages({v:11,drawOrder:'no-glm-agnes'}),['zimage','krea','rio','vexa']);
 assert.ok(plan.retiredAutoImageStage('vexa'));
 assert.match(w,/if\(stage==="vexa"\)return imageV4Move\(env,job,ref,ref.stage\+1\)/);
 assert.ok(!w.includes('async function imageVexaRender'));
 assert.ok(w.includes('url.hostname==="vexa-ai.pages.dev"'));
});
test('DeepAI only appears as an official external website in 作图',()=>{
 const start=c.indexOf('const ORIGINAL_GENERATION_SITES='),end=c.indexOf('// Guest-access entries',start);
 const entries=Function(c.slice(start,end)+';return ORIGINAL_GENERATION_SITES;')();
 const matches=entries.filter(x=>x.provider==='DeepAI');
 assert.equal(matches.length,1);
 assert.deepEqual(matches[0].categories,['作图']);
 assert.equal(matches[0].url,'https://deepai.org/machine-learning-model/text2img');
 assert.equal(matches[0].access,'free');
 assert.ok(!w.includes('https://api.deepai.org/api/text2img'));
});
