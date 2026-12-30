const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('standalone/index.html','utf8'),css=fs.readFileSync('standalone/style.css','utf8'),client=fs.readFileSync('standalone/client.js','utf8');
test('Free tool search has one magnifier and a native-icon-free input',()=>{
 const board=html.slice(html.indexOf('id="freeToolsBoard"'),html.indexOf('id="freeToolsList"'));
 assert.equal((board.match(/data-icon="search"/g)||[]).length,1);
 assert.match(board,/id="freeToolsSearchToggle"[^>]*aria-expanded="false"/);
 assert.match(board,/id="freeToolsSearchPanel"[^>]*hidden/);
 assert.match(board,/id="freeToolsSearch" type="text" inputmode="search" enterkeyhint="search" role="searchbox"/);
 assert.match(css,/#freeToolsSearch\{[^}]*border-radius:8px/);
 assert.match(client,/wireCatalogSearch\("freeToolsSearchToggle","freeToolsSearchPanel","freeToolsSearch"\)/);
});
test('Prexzy official documentation is searchable in image/API categories, explicitly unavailable',()=>{
 const begin=client.indexOf('const CURATED_FREE_TOOLS='),end=client.indexOf('// Favorites are independent',begin);
 const catalog=new Function(client.slice(begin,end)+';return EXTERNAL_FREE_TOOLS;')();
 const matches=catalog.filter(t=>t.provider==='Prexzy');
 assert.equal(matches.length,1);
 const item=matches[0];
 assert.equal(item.url,'https://docs.prexzyapis.com/');
 assert.ok(item.categories.includes('作图')&&item.categories.includes('免费API'));
 assert.ok(item.features.includes('暂不可用'));
 assert.equal(item.access,'api');
});
