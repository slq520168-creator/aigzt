import assert from 'node:assert/strict';
import test from 'node:test';
import {pageSelection} from '../local-models/pdf-page-ranges.mjs';
test('parse ranges and retain user order without repeating pages',()=>{
 assert.deepEqual(pageSelection('4,2-3，3',5),[3,1,2]);
 assert.deepEqual(pageSelection('',3),[0,1,2]);
 for (const v of ['0','5-2','1,9','1;2','-1'])assert.throws(()=>pageSelection(v,5));
});
