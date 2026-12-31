const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const file=process.env.LOCAL_CLIENT || require('node:path').join(__dirname,'../client.js');
const source=fs.readFileSync(file,'utf8'),body=source.slice(source.indexOf('async function renderLocalModels(){'),source.indexOf('function renderLocalHistory(){'));
class El{
 constructor(tag,cls='',text=''){Object.assign(this,{tag,cls,textContent:text,children:[],dataset:{},events:{},isConnected:true,value:'',open:true})}
 append(...nodes){this.children.push(...nodes)} replaceChildren(...nodes){for(const e of this.children)e.isConnected=false;this.children=nodes}
 setAttribute(){} getAttribute(){return 'false'} removeAttribute(){} querySelector(){return null}
 addEventListener(type,fn){this.events[type]=fn} 
}
function setup({unsupported=false,fail=false,stall=false,cached=false,quota=1000,priorReceipt=0}={}){
 const elements=new Map(),$=id=>elements.get(id)||elements.set(id,new El('div')).get(id),calls=[];
 const models=[{id:'first',name:'First',bytes:10,skills:['聊天']},{id:'second',name:'Second',bytes:20,skills:['聊天'],gguf:true}];
 const node=(...args)=>new El(...args),mark=()=>Object.assign(new El('span'),{classList:{add(){}}});
 const runner={run:async(key,input,opts={})=>{calls.push([key,input.action]);
  if(input.action==='status'&&key==='first'){if(fail)throw Error('status failed');if(stall)await new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>reject(new DOMException('aborted','AbortError')),{once:true}))}
  return {ready:input.action==='download'||cached&&key==='second',loaded:0,total:20};
 }};
 const render=new Function('$','node','getLocalRunner','localDevicePossible','navigator','S','LOCAL_CHAT_MODELS','modelBrandMark','skillIconMark','refreshChatModeUI','humanError','priorReceipt','confirm',`let localChoice='',localCatalogFilter='全部',localCatalogEpoch=0,localDownload=null,localStatusFlight=null,localStatusController=null,composerCatalogMode='local';const localModelStatus=new Map(),localVerifiedSessions=new Set(),localDownloadErrors=new Map();const prefs=new Map([["aigzt:gguf-received:second",String(priorReceipt)]]);function readModelPref(k){return prefs.get(k)};function writeModelPref(k,v){prefs.set(k,v)};function localQwenTracked(){return false};function localQwenRecoveryRequired(){return false};${body};return renderLocalModels;`)($,node,async()=>runner,()=>true,{storage:unsupported?{}:{getDirectory(){},async estimate(){return {quota,usage:0}}}},{busy:false},models,mark,mark,()=>{},e=>e.message,priorReceipt,()=>false);
 return {render,calls,buttons:()=> $('modelList').children.map(r=>r.children.at(-1).children[0])}
}
test('a failed cache status no longer disables first or other supported model downloads',async()=>{
 const h=setup({fail:true});const done=h.render();assert.deepEqual(h.buttons().map(x=>x.disabled),[false,false]);await done;assert.deepEqual(h.buttons().map(x=>x.disabled),[false,false]);
});
test('clicking later compatible model immediately cancels stalled earlier status and starts real download',async()=>{
 const h=setup({stall:true});const done=h.render();await new Promise(r=>setImmediate(r));await h.buttons()[1].events.click();await done;assert.ok(h.calls.some(x=>x.join(':')==='second:download'));
});
test('unavailable OPFS still blocks GGUF downloads without issuing them',async()=>{
 const h=setup({unsupported:true});await h.render();assert.equal(h.buttons()[1].disabled,true);await h.buttons()[1].events.click();assert.ok(!h.calls.some(x=>x[0]==='second'));
});

test('fresh cache check reuses previously downloaded model, never requests weights',async()=>{
 const h=setup({stall:true,cached:true});const done=h.render();await new Promise(r=>setImmediate(r));await h.buttons()[1].events.click();await done;assert.ok(h.calls.some(x=>x.join(':')==='second:status'));assert.ok(!h.calls.some(x=>x.join(':')==='second:download'));
});
test('insufficient storage is detected before requesting model weights',async()=>{
 const h=setup({stall:true,quota:1});const done=h.render();await new Promise(r=>setImmediate(r));await h.buttons()[1].events.click();await done;assert.ok(!h.calls.some(x=>x.join(':')==='second:download'));
});

test('lost previously downloaded prefix cannot silently trigger a new download',async()=>{
 const h=setup({priorReceipt:10});await h.render();await h.buttons()[1].events.click();assert.ok(!h.calls.some(x=>x.join(':')==='second:download'));
});
