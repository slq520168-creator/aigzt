import test from 'node:test';
import assert from 'node:assert/strict';
import {compareText,toClipboardText} from '../local-models/local-text-diff.mjs';
test('diff reconstructs both sides, preserves Chinese and encodes only text',()=>{
 const before='脚本开始\r\n本机处理\r\n删去这行',after='脚本开始\n本机处理\n<img src=x>\n字幕结束';
 const r=compareText(before,after);
 assert.equal(r.added,2);assert.equal(r.removed,1);
 assert.equal(r.rows.filter(x=>x.kind!=='added').map(x=>x.text).join('\n'),before.replaceAll('\r\n','\n'));
 assert.equal(r.rows.filter(x=>x.kind!=='removed').map(x=>x.text).join('\n'),after);
 assert.match(toClipboardText(r.rows),/\+<img src=x>/);
});
test('blank and ignore-space handling',()=>{
 assert.equal(compareText('x y\t z','xyz',{ignoreWhitespace:true}).rows[0].kind,'same');
 assert.equal(compareText('','a\n').added,2);
 assert.equal(compareText('','').rows.length,0);
 assert.equal(compareText('x\n','x').removed,1);
});
test('deterministic random small cases reconstruct using old/new line numbers',()=>{
 let state=53;
 const pick=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state%n;};
 for(let i=0;i<200;i++){
  const a=Array.from({length:pick(18)},()=>String(pick(7)));
  const b=Array.from({length:pick(18)},()=>String(pick(7)));
  const r=compareText(a.join('\n'),b.join('\n'));
  for(const row of r.rows){
   if(row.before!==null)assert.equal(row.text,a[row.before-1]);
   if(row.after!==null)assert.equal(row.text,b[row.after-1]);
  }
  assert.deepEqual(r.rows.filter(row=>row.before!==null).map(row=>row.text),a);
  assert.deepEqual(r.rows.filter(row=>row.after!==null).map(row=>row.text),b);
 }
});
test('many unchanged lines with sparse edits avoids quadratic memory',()=>{
 const a=Array.from({length:15000},(_,i)=>'行 '+i), b=a.slice();
 b.splice(9000,1,'编辑'); b.splice(2500,0,'新增');
 const result=compareText(a.join('\n'),b.join('\n'));
 assert.equal(result.added,2);assert.equal(result.removed,1);
});
