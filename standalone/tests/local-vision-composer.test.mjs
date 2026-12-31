import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const client=fs.readFileSync(new URL('../client.js',import.meta.url),'utf8');
const section=(a,b)=>client.slice(client.indexOf(a),client.indexOf(b,client.indexOf(a)));
function element(tag,cls='',text=''){
 const el={tag,cls,text,children:[],events:{},classList:{add(c){el.cls+=' '+c}},append(...children){el.children.push(...children)},replaceChildren(){el.children=[]},setAttribute(){},addEventListener(k,v){el.events[k]=v},replaceWith(){},complete:false};
 return el;
}
test('local album attachment uses a real blob object URL and releases it on removal',async()=>{
 const root=element('div'),urls=new Set(),file=new Blob([new Uint8Array([137,80,78,71])],{type:'image/png'}),S={attachments:[{id:'1',name:'test.png',type:file.type,localFile:file}]};
 const ctx={S,selectedChatMode:'local',Blob,URL,localComposerPreviewUrls:urls,$:()=>root,node:element,iconSlot:()=>element('i'),renderIcons(){},referenceMediaPreviewRatio:()=> '1:1'};
 vm.createContext(ctx);
 vm.runInContext(section('function renderAttachments(){','function attachmentImageEncoding(')+'\nrenderAttachments()',ctx);
 const image=root.children[0].children[0];assert.equal(image.tag,'img');assert.match(image.src,/^blob:/);assert.equal(await (await fetch(image.src)).blob().then(x=>x.size),4);assert.equal(urls.size,1);
 root.children[0].children[1].events.click();assert.equal(root.children.length,0);assert.equal(urls.size,0);await assert.rejects(fetch(image.src));
});
test('cloud attachment preview remains original same-origin file URL',()=>{
 const root=element('div'),S={attachments:[{id:'1',name:'test.png',type:'image/png',url:'/api/files/11111111-1111-1111-1111-111111111111'}]};
 const ctx={S,selectedChatMode:'auto',Blob,URL,localComposerPreviewUrls:new Set(),$:()=>root,node:element,iconSlot:()=>element('i'),renderIcons(){},referenceMediaPreviewRatio:()=> '1:1'};
 vm.runInNewContext(section('function renderAttachments(){','function attachmentImageEncoding(')+'\nrenderAttachments()',ctx);
 assert.equal(root.children[0].children[0].src,S.attachments[0].url);
});
test('vision defaults to detailed image description even with empty input; Chinese-capable engine receives Chinese',()=>{
 const send=section('async function sendLocalChat(','async function openLocalChatAfterRun(');
 assert.match(send,/m\.vision&&inputFile\?"详细描述图片"/);assert.match(send,/replyLevel==="long"\?768:replyLevel==="short"\?256:512/);assert.match(send,/请用中文回答/);assert.match(send,/Describe this image in detail/);
 const selector=section('async function selectLocalVisionTranslator(','function localThinkingPreferenceKey');
 assert.match(send,/selectLocalVisionTranslator\(signal\)/);assert.match(selector,/runner\.run\(key,\{action:"status"\}/);assert.match(send,/if\(translator\)/);assert.doesNotMatch(send,/action:"download"/);assert.match(send,/usedModel=m\.name\+" \+ "\+translator\.name\+"（翻译）"/);
});
test('local portrait uses real generation states and final toolbar contains persisted model name',()=>{
 const send=section('async function sendLocalChat(','async function openLocalChatAfterRun(');
 assert.match(send,/setPortraitState\(reply,"thinking"\)/);assert.match(send,/p\.phase==="delta".*setPortraitState\(reply,"speaking"\)/);assert.match(send,/finally\{if\(reply\?\.isConnected\)setPortraitState\(reply,"finished"\)/);
 const actions=section('function appendLocalMessageActions(','function switchChatMode(');
 assert.match(actions,/node\("small","image-model-caption local-reply-model",row\.dataset\.usedModel\)/);
 assert.match(send,/model:usedModel/);
});
test('clean existing local SmolVLM replies only of the two exact former site-added suffixes',()=>{
 const source=section('function localModelAnswer(','function appendLocalRecord(');
 const clean=vm.runInNewContext(source+'\nlocalModelAnswer');
 const note='（SmolVLM 主要输出英文；选择 Qwen3-VL 2B 中文识图，或下载 Qwen3 0.6B 用于本机翻译。）';
 const rec={role:'assistant',model:'SmolVLM 256M',content:'A blue cup.\n\n'+note};
 assert.equal(clean(rec),'A blue cup.');
 assert.equal(clean({...rec,role:'user'}),rec.content);
 assert.equal(clean({...rec,model:'Qwen3-VL 2B'}),rec.content);
 assert.equal(clean({...rec,content:'A blue cup.\n\n'+note+' extra'}),'A blue cup.\n\n'+note+' extra');
 const send=section('async function sendLocalChat(','async function openLocalChatAfterRun(');
 assert.doesNotMatch(send,/SmolVLM 主要输出英文|本机翻译未成功/);
 assert.match(send,/catch\(e\)\{signal.throwIfAborted\(\);output=original\}/);
});
