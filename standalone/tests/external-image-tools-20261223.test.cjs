const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const c=fs.readFileSync('standalone/client.js','utf8'),w=fs.readFileSync('standalone/worker.js','utf8');
test('new standalone free image websites appear once as external tools without becoming shared model routes',()=>{
 const start=c.indexOf('const CURATED_FREE_TOOLS='),end=c.indexOf('// Favorites are independent',start);
 const catalog=new Function(c.slice(start,end)+';return EXTERNAL_FREE_TOOLS')();
 for(const expected of [{"provider":"Magic Hour","url":"https://magichour.ai/products/text-to-image","categories":["作图"],"access":"daily"},{"provider":"BestPhoto","url":"https://bestphoto.ai/free-tools/image-generation-z-turbo","categories":["作图"],"access":"daily"},{"provider":"Veida AI","url":"https://veida.ai/image/free-ai-image-generator-no-sign-up","categories":["作图","图生图","修图"],"access":"free"},{"provider":"A2E","url":"https://a2e.ai/z-image/","categories":["作图"],"access":"daily"}]) {
  const hits=catalog.filter(x=>x.url===expected.url);
  assert.equal(hits.length,1,expected.provider);
  assert.equal(hits[0].provider,expected.provider);
  assert.equal(hits[0].access,expected.access);
  assert.deepEqual(hits[0].categories,expected.categories);
  assert.equal(hits[0].verified,true);
  assert.ok(!w.includes(expected.url),'external directory only');
 }
 assert.match(catalog.find(x=>x.url==='https://magichour.ai/products/text-to-image').note,/个人非商业用途/);
 assert.match(c,/a\.href=item\.url;a\.target="_blank";a\.rel="noopener noreferrer"/);
});
