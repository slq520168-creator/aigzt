const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
test('Google Flow keeps one external card discoverable in image and video categories',()=>{
 const client=fs.readFileSync('standalone/client.js','utf8');
 const worker=fs.readFileSync('standalone/worker.js','utf8');
 const catalog=(function anonymous(source
) {
const begin=source.indexOf("const CURATED_FREE_TOOLS="),end=source.indexOf("// Favorites are independent",begin);return new Function(source.slice(begin,end)+";return EXTERNAL_FREE_TOOLS.filter(t=>!['视频','动图','贴纸'].includes(t.category)||VERIFIED_CREATION_LINKS.has(t.url));")();
})(client);
 const flow=catalog.filter(item=>item.provider==='Google Flow');
 assert.equal(flow.length,1);
 assert.equal(flow[0].url,'https://flow.google.com/');
 assert.deepEqual(flow[0].categories,['作图','视频']);
 assert.ok(flow[0].features.includes('图生视频'));
 assert.equal(flow[0].access,'daily');
 assert.match(flow[0].note,/网页积分.*不是本站 API 额度/);
 assert.ok(!worker.includes(flow[0].url));
});
