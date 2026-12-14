const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8');
const route=Function(w.slice(w.indexOf('const IM_IMAGE_STAGES='),w.indexOf('function imageSpaceNextAfterQuota'))+';return imageStages;')();
test('new automatic text-to-image jobs skip only GLM Image and Agnes',()=>{
 const submit=w.slice(w.indexOf('async function submitKrea('),w.indexOf('async function failKreaJob'));
 const marker=submit.match(/autoImage\?\{drawOrder:"([^"]+)"/)?.[1];
 assert.deepEqual(route({v:11,drawOrder:marker}),['zimage','krea','rio']);
 assert.deepEqual(route({v:11,drawOrder:'no-glm-agnes'}),['zimage','krea','rio','vexa']);
 assert.ok(!submit.includes('agnesBackup:agnesVideoEnabled'));
});
test('historic jobs keep the same index and image editing is unchanged',()=>{
 assert.deepEqual(route({v:11,drawOrder:'krea-second',agnesBackup:true}),['zimage','krea','rio','glm','agnes-image','vexa']);
 assert.deepEqual(route({v:11}),['zimage','rio','glm','krea','vexa']);
 assert.deepEqual(route({v:14,agnesBackup:true,agnesFirst:true}),['agnes-image','qwen-edit']);
});
