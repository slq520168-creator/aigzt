import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const c=await readFile(new URL('../client.js',import.meta.url),'utf8'),css=await readFile(new URL('../style.css',import.meta.url),'utf8');
test('local-mode reply follows growth during generation and stops when the reader scrolls up',()=>{
 const fn=c.slice(c.indexOf('function placeOpenedChatAtBottom('),c.indexOf('async function loadChat('));
 const listeners={},vp={hidden:false,clientHeight:400,scrollHeight:900,scrollTop:0,addEventListener(name,handler){listeners[name]=handler}},messages={};
 let observer,frames=[];const S={chatId:'local:1',busy:true,user:{id:'account'}};
 class RO{constructor(fn){observer=fn}observe(){}disconnect(){}}
 const api=new Function('$','S','ResizeObserver','requestAnimationFrame','localProfileKey', 'let chatOpenEpoch=1,selectedChatMode="local",cancelOpenedChatAnchor=null;'+fn+';return {placeOpenedChatAtBottom,setMode:v=>selectedChatMode=v};')(
  id=>id==='conversation'?vp:messages,S,RO,cb=>frames.push(cb),()=> 'account');
 api.placeOpenedChatAtBottom('local:1','account',1,true);
 assert.equal(vp.scrollTop,900);
 vp.scrollHeight=1500;observer();assert.equal(vp.scrollTop,1500);
 listeners.wheel({deltaY:-20});vp.scrollTop=350;vp.scrollHeight=1800;observer();assert.equal(vp.scrollTop,350);
});
test('local open, new message, and regenerated reply invoke current-turn bottom tracking',()=>{
 const open=c.slice(c.indexOf('async function openLocalChat(id)'),c.indexOf('function localModelAnswer'));
 const send=c.slice(c.indexOf('async function sendLocalChat('),c.indexOf('async function openLocalChatAfterRun('));
 assert.match(open,/placeOpenedChatAtBottom\(id,owner,epoch,true\)/);
 assert.match(send,/reply=appendMessage\("assistant","",m.name\);setPortraitState\(reply,"thinking"\);\s*placeOpenedChatAtBottom\(chat.id,owner,epoch,true\)/);
});
test('thinking state is visibly labeled and persisted, and request uses captured real setting',()=>{
 assert.match(c,/think.textContent=enabled\?"思考·开":"思考·关"/);
 assert.match(c,/writeModelPref\(localThinkingPreferenceKey\(\),localThinking\)/);
 assert.match(c,/const thinking=Boolean\(m.skills.includes\("思考"\)&&localThinking\)/);
 assert.match(c,/thinking,maxNewTokens:m.skills.includes\("聊天"\)\?\(thinking\|\|replyLevel/);
 assert.match(css,/#localThinkingMode\[aria-pressed="true"\]/);
});
