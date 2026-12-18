const { readFileSync }=require('node:fs');
const { join }=require('node:path');
const vm=require('node:vm');
const { test }=require('node:test');
const assert=require('node:assert/strict');
const html=readFileSync(join(__dirname,'../index.html'),'utf8');
const js=readFileSync(join(__dirname,'../client.js'),'utf8');

test('all modes share one model hall and searches start collapsed',()=>{
 const hall=html.match(/<dialog id="modelDialog"[\s\S]*?<\/dialog>/)[0];
 let prev=-1;
 for(const id of ['chatModeMenu','modelSearchToggle','sourceChips','modelHallSelects','modelSearchPanel','modelScroll','modelList']){
  assert.equal(hall.split('id="'+id+'"').length,2);
  const at=hall.indexOf('id="'+id+'"');
  assert.ok(at>prev,id);prev=at;
 }
 for(const search of ['modelSearch','freeToolsSearch']){
  assert.match(html,new RegExp('id="'+search+'Panel"[^>]+ hidden>'));
  assert.match(js,new RegExp('wireCatalogSearch\\("'+search+'Toggle","'+search+'Panel","'+search+'"\\)'));
 }
});

test('a bound account is not evidence that a model has responded',()=>{
 const start=js.indexOf('function hallModelStatusLabel(');
 const fn=vm.runInNewContext('('+js.slice(start,js.indexOf('\nfunction modelDetail(',start))+')');
 const ok={health:{recentFailure:false}};
 assert.equal(fn({linked:true,usedAt:0,label:'已连接'},ok,null),'已绑定 · 未验证模型');
 assert.equal(fn({linked:true,usedAt:100,label:'已连接'},ok,null),'已连接');
 assert.equal(fn({linked:true,usedAt:100,label:'已连接'},{health:{recentFailure:true}},null),'近期异常');
 assert.equal(fn({linked:true,usedAt:100,label:'已连接'},ok,{code:429}),'不可用');
});

test('the three named brand marks resolve from bundled sources',()=>{
 for(const name of ['site-aion','meta','liquidai']){
  assert.match(js,new RegExp('(?:^|\\n) +"?'+name+'"?:"data:image/[^"]+"'));
 }
 assert.match(js,/HALL_BRAND_HOSTS\[u\.hostname\]/);
});
