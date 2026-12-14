const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const c=fs.readFileSync('standalone/client.js','utf8'),w=fs.readFileSync('standalone/worker.js','utf8');
test('two daily free generators appear as official external links, not automatic models',()=>{
 const sites=Function(c.slice(c.indexOf('const ORIGINAL_GENERATION_SITES='),c.indexOf('// Guest-access entries'))+';return ORIGINAL_GENERATION_SITES')();
 for(const [provider,url] of [['Dreamina','https://dreamina.capcut.com/tools/ai-image-generator'],['PicLumen','https://www.piclumen.com/ai-image-generator/']]){
  const selected=sites.filter(x=>x.provider===provider);
  assert.equal(selected.length,1,provider);
  assert.equal(selected[0].url,url);
  assert.equal(selected[0].access,'daily');
  assert.deepEqual(selected[0].categories,['作图']);
  assert.ok(selected[0].note.includes('免费'));
  assert.ok(!w.includes(url));
 }
});
