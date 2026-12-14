const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const c=fs.readFileSync('standalone/client.js','utf8'),w=fs.readFileSync('standalone/worker.js','utf8');
test('new official art sites are searchable external listings only',()=>{
 const sites=Function(c.slice(c.indexOf('const ORIGINAL_GENERATION_SITES='),c.indexOf('// Guest-access entries'))+';return ORIGINAL_GENERATION_SITES')();
 for(const [provider,url] of [['Google Flow','https://flow.google.com/'],['Krea','https://www.krea.ai/image']]){
  const matches=sites.filter(x=>x.provider===provider);
  assert.equal(matches.length,1,provider);
  assert.equal(matches[0].url,url);
  assert.equal(matches[0].category,'作图');
  assert.deepEqual(matches[0].categories,['作图']);
  assert.equal(matches[0].access,'daily');
  assert.ok(!w.includes(url));
 }
 assert.match(sites.find(x=>x.provider==='Krea').note,/不含商用授权/);
});
test('existing Firefly entry uses its permanent free plan, not an upsell trial',()=>{
 const entries=[...c.matchAll(/\{[^{}\n]*"url":"https:\/\/firefly\.adobe\.com\/"[^{}\n]*\}/g)];
 assert.equal(entries.length,1);
 const row=JSON.parse(entries[0][0]);
 assert.equal(row.access,'daily');
 assert.equal(row.category,'作图');
 assert.match(row.note,/免费档/);
});
