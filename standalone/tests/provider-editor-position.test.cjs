const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const js=fs.readFileSync(require.resolve('../client.js'),'utf8');
const section=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)+a.length));

test('tap synchronously focuses the requested field, then scrolls only the hall and repositions for the keyboard',()=>{
 let active=null,top=640;
 const hall={open:true},scroller={scrollTop:0,getBoundingClientRect:()=>({top:100,bottom:800}),contains:el=>el===field};
 const viewport={height:844,offsetTop:0};
 const field={isConnected:true,getClientRects:()=>[1],getBoundingClientRect:()=>({top:top-scroller.scrollTop,bottom:top-scroller.scrollTop+40}),focus:o=>{assert.equal(o.preventScroll,true);active=field},matches:()=>true,closest:()=>hall};
 const doc={get activeElement(){return active}};
 const $=id=>id==="modelDialog"?hall:scroller;
 const f=new Function('$','window','document',section('function revealModelHallField','let refreshManusDirectoryRow')+'; return {revealModelHallField,keepModelHallFieldVisible}')($,{visualViewport:viewport},doc);
 f.revealModelHallField(field,true);
 assert.equal(active,field);
 assert.equal(scroller.scrollTop,210);
 viewport.height=340;
 f.keepModelHallFieldVisible();
 assert.ok(field.getBoundingClientRect().bottom<340);
 const after=scroller.scrollTop;
 active=null;
 f.keepModelHallFieldVisible();
 assert.equal(scroller.scrollTop,after);
});

test('connection badges stop loading upon failure without rebuilding the key editor for Manus status changes',()=>{
 const S={user:{id:'test'},connectionsLoaded:false,connectionsLoading:true};
 const badge=new Function('S',section('function providerConnectionState','const HUGGING_FACE_TOKEN_URL')+';let connectionsReadFailed=false;return {status:providerConnectionState,fail(){connectionsReadFailed=true}}')(S);
 assert.equal(badge.status(null),'读取中…');
 badge.fail();S.connectionsLoading=false;
 assert.equal(badge.status(null),'读取失败');
 S.connectionsLoaded=true;assert.equal(badge.status({verified:true}),'已连接');assert.equal(badge.status(null),'未连接');
 const directory=section('function renderProviderDirectory','function connected(');
 assert.doesNotMatch(directory.match(/const signature=[^\n]*/)[0],/chatTools|connectionsLoading/);
 assert.match(directory,/refreshManusDirectoryRow\?\.\(\)/);
 const fetch=section('async function refreshChatToolList','async function openChatTools');
 assert.match(fetch,/connectorReadFailed=true/);
 assert.match(fetch,/delete t.flights\[panel\];refreshRow\(\)/);
 assert.match(section('function appendManusAccount','\/\* Repository discovery'),/读取失败/);
});

test('Hugging Face "管理" focuses its password field and settled missing quota never shows a spinner',()=>{
 assert.match(section('function openPersonalHfImageEditor','function openCustomModelEditor'),/revealModelHallField\(key,true\)/);
 assert.match(section('function renderZeroGpuQuota','async function loadZeroGpuQuota'),/state\.flight\?"读取 ZeroGPU 额度…":"ZeroGPU 额度暂不可查"/);
 const render=section('function renderModels()','const domesticCatalogRequested');
 assert.ok([...render.matchAll(/dialog.scrollTop=previousTop/g)].every(m=>render.slice(m.index-16,m.index)==='if(!list.hidden)'));
});
