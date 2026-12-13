const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../worker.js'),'utf8');
function filter(){
 const start=source.indexOf('function automaticTextContext('),end=source.indexOf('function ordinaryTaskHistory(',start);
 assert.ok(start>=0&&end>start);
 return new Function(source.slice(start,end)+';return automaticTextContext')();
}
test('a bare previous refusal is omitted from automatic chat context, not from history',()=>{
 const current={id:'two',role:'user',body:'人物特写 背景吴哥窟'},old={id:'one',role:'user',body:current.body};
 const refusal={id:'ref',role:'assistant',body:'I’m sorry, but I can’t help with that.'};
 const history=[old,refusal,current];
 assert.deepEqual(filter()(history,'人物特写 背景吴哥窟'),[old,current]);
 assert.deepEqual(history,[old,refusal,current]);
});
test('explicit discussions, substantive answers, policy outcomes and quoted text remain intact',()=>{
 const unchanged=[
  {role:'assistant',body:"I can't help with that. I can explain legal alternatives."},
  {role:'assistant',body:'所选模型的内容安全规则限制了本次回复。'},
  {role:'user',body:"I'm sorry, but I can't help with that."},
  {role:'assistant',body:'参观吴哥窟通常需要门票。'}];
 assert.deepEqual(filter()(unchanged,'还有呢'),unchanged);
 const refusal={role:'assistant',body:"I cannot help with that."},raw=[refusal,{role:'user',body:'你刚才为什么拒答？'}];
 assert.deepEqual(filter()(raw,'你刚才为什么拒答？'),raw);
 assert.match(source,/resourceMode==="auto"&&!visualTask&&!continuation\)messages=automaticTextContext\(messages,typed\)/);
});
