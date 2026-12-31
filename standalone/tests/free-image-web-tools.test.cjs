const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const c=fs.readFileSync('standalone/client.js','utf8'),w=fs.readFileSync('standalone/worker.js','utf8');
const block=c.slice(c.indexOf('const ORIGINAL_GENERATION_SITES=['),c.indexOf('// Guest-access entries'));
test('exactly three new website tool entries remain ordinary links in original 作图 category',()=>{
 for(const [name,url] of [['Hoodgen','https://hoodgen.com/tools/free-ai-image-generator'],['FreeImgGen','https://freeimggen.com/zh-hans/'],['PictoFlux','https://pictoflux.com/']]){
  const rows=block.split('\n').filter(l=>l.includes('provider:"'+name+'"'));
  assert.equal(rows.length,1);assert.ok(rows[0].includes('category:"作图"'));assert.ok(rows[0].includes('url:"'+url+'"'));assert.ok(rows[0].includes('guest:true'));assert.doesNotMatch(w,new RegExp(name,'i'));
 }
 assert.match(block,/Hoodgen.*实测768×768/);
 assert.match(block,/FreeImgGen.*尚未出图/);
 assert.match(block,/PictoFlux.*人机验证/);
 assert.doesNotMatch(block,/midgenai/i);
});

test('PixGenia is one verified daily free website drawing link and never a model route',()=>{
 const rows=block.split('\n').filter(l=>l.includes('provider:"PixGenia"'));
 assert.equal(rows.length,1);
 const row=rows[0];
 assert.ok(row.includes('url:"https://pixgenia.com/"'));
 assert.ok(row.includes('categories:["作图"]'));
 assert.ok(row.includes('access:"daily"')&&row.includes('guest:true'));
 assert.ok(row.includes('1280×720')&&row.includes('1张'));
 assert.ok(row.includes('https://pixgenia.com/legal/terms'));
 assert.equal(/pixgenia/i.test(w),false);
});
