const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('standalone/index.html','utf8'),css=fs.readFileSync('standalone/style.css','utf8'),client=fs.readFileSync('standalone/client.js','utf8');
const render=client.slice(client.indexOf('async function renderLocalModels(){'),client.indexOf('function renderLocalHistory(){'));
test('all four modes share a single four-column top row',()=>{
 assert.match(css,/#modelDialog \.model-mode-tabs\{display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 const top=html.slice(html.indexOf('id="chatModeMenu"'),html.indexOf('id="modelHallActions"'));
 assert.deepEqual([...top.matchAll(/id="chat(Auto|Bound|Personal|Local)Choice"/g)].map(x=>x[1]),['Auto','Bound','Personal','Local']);
});
test('local capability controls stay above the only scrolling model list',()=>{
 assert.match(html,/id="localModelFilters"[\s\S]*id="modelSearchPanel"[\s\S]*id="modelScroll"/);
 assert.match(render,/\$\("localModelFilters"\)/);assert.doesNotMatch(render,/root\.append\(cats\)/);
 assert.match(client.slice(client.indexOf('function syncModelHallView(){'),client.indexOf('function renderHallProviders(')),/\$\("localModelFilters"\)\.hidden=true/);
});
test('local cards reuse the same model row and compact metadata with live controls',()=>{
 assert.match(render,/node\("article","model-row local-model-row"/);
 assert.match(render,/node\("div","model-info"\)/);assert.match(render,/node\("strong","model-name",m.name\)/);
 assert.match(render,/node\("div","model-compact-line"\)/);assert.match(render,/node\("button","model-action","下载"\)/);
 assert.match(render,/action:"download"/);assert.match(render,/action:"remove"/);assert.match(render,/onProgress/);
 assert.match(render,/delete root\.dataset\.renderSignature/);
});
test('local search matches only real local model names and capabilities',()=>{
 assert.match(render,/\$\("modelSearchToggle"\)\.disabled=false/);
 assert.match(render,/\$\("modelSearch"\)\.value/);assert.match(render,/m\.skills\.includes\(localCatalogFilter\)/);
});
