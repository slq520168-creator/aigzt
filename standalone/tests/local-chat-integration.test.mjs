import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('index.html'), client=read('client.js');
test('the existing composer menu has exactly four modes in requested order',()=>{
 const menu=html.split('id="composerModeMenu"')[1].split('</div>')[0];
 assert.deepEqual([...menu.matchAll(/data-chat-mode="([^"]+)"/g)].map(x=>x[1]),['auto','free','personal','local']);
});
test('local mode diverts send and attachment operations before every cloud path',()=>{
 const send=client.split('async function sendMessage(')[1].split('\n const videoFile=')[0];
 assert.match(send,/selectedChatMode==="local".*sendLocalChat/);
 const attach=client.split('async function uploadSelected(files){')[1].split('if(!S.user)')[0];
 assert.match(attach,/selectedChatMode==="local".*attachLocalChatFiles/);
});
test('local history and model hall reuse existing entry points',()=>{
 assert.match(client,/function renderHistory\(\)\{\s*if\(selectedChatMode==="local"\)\{renderLocalHistory\(\);return\}/);
 assert.match(client,/function renderModels\(\)\{\s*if\(\(composerCatalogMode\|\|selectedChatMode\)==="local"\)\{.*renderLocalModels/s);
});
