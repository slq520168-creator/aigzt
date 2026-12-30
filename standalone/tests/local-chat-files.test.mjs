import test from 'node:test';
import assert from 'node:assert/strict';
import {supportsLocalTextFile,readLocalTextFile} from '../local-models/chat-files.mjs';
test('local text and source files are read without network',async()=>{
 const f=new File(['function sum(a,b){return a+b}'],'program.js',{type:'text/javascript'});
 assert.equal(supportsLocalTextFile(f),true);
 assert.equal(await readLocalTextFile(f),'function sum(a,b){return a+b}');
 const csv=new File(['姓名,数量\n小李,2'],'data.csv',{type:'application/octet-stream'});
 assert.equal(await readLocalTextFile(csv),'姓名,数量\n小李,2');
});
test('binary documents, invalid UTF-8 and oversized files are rejected, never silently forwarded',async()=>{
 await assert.rejects(readLocalTextFile(new File(['%PDF-1.7'],'a.pdf',{type:'application/pdf'})));
 await assert.rejects(readLocalTextFile(new File([new Uint8Array([255,0])],'a.txt',{type:'text/plain'})));
 await assert.rejects(readLocalTextFile(new File([new Uint8Array(1024*1024+1)],'a.txt',{type:'text/plain'})));
});
