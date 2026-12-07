const test=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {join}=require("node:path");
const vm=require("node:vm");
const read=path=>readFileSync(join(__dirname,"..",path),"utf8");
const client=read("client.js"), html=read("index.html"), css=read("style.css");
const part=(start,end)=>client.slice(client.indexOf(start),client.indexOf(end));
function fixture(){
 const order=[],attrs=new Set(),create=id=>({id,open:false,hidden:false,style:{},classList:{contains:c=>c==="workspace-view"},show(){this.open=true},showModal(){this.open=true;order.push(this.id)},close(){this.open=false},querySelectorAll:()=>[],replaceChildren(){},removeAttribute(){},focus(){focus=this.id}}),ids=["settingsDialog","filesDialog","imageViewer","actionsDialog","ivImage","ivThumbs","ivDocument"];
 const nodes=Object.fromEntries(ids.map(id=>[id,create(id)]));let focus=null;
 const classes={add:x=>attrs.add(x),remove:x=>attrs.delete(x)};
 const pending=[],stack=[null];let pos=0,context;
 const history={get state(){return stack[pos]},pushState(s){stack.splice(++pos,Infinity,s)},replaceState(s){stack[pos]=s},go(delta){pos+=delta;context.onLayerPop({state:stack[pos]})}};
 const document={querySelectorAll(selector){assert.equal(selector,"dialog[open]:not(#imageViewer)");return Object.values(nodes).filter(x=>x.open&&x.id!=="imageViewer")},documentElement:{classList:classes},body:{classList:classes}};
 const openLayer=part("function ivOpenLayer()","function ivShow(");
 context={document,history,$:id=>nodes[id],queueMicrotask:f=>pending.push(f),requestAnimationFrame:f=>f(),S:{user:{id:"owner"}},closeMenu(){},positionSettingsViewport(){},restoreWorkspaceRoute(){},ivReleaseDocument(){},iv:{},order,attrs};
 vm.createContext(context);vm.runInContext(part("const drawerPageOrder=[];","function positionSettingsViewport()")+part("function show(id){","function goBack()")+openLayer,context);
 const run=code=>vm.runInContext(code,context);
 return {nodes,history,run,order,attrs,flush(){while(pending.length)pending.shift()()},get focus(){return focus}};
}
test("uploaded files use one native top-layer preview with reachable in-app Back",()=>{
 assert.match(html,/<dialog id="imageViewer"[^>]*aria-label="文件预览">/);
 assert.match(css,/\.image-viewer:not\(\[open\]\)\{display:none\}/);
 const f=fixture();f.run('show("settingsDialog")');f.flush();
 f.run('filesBackPage="settingsDialog";hide("settingsDialog");show("filesDialog")');f.flush();
 f.run('iv.origin=$("filesDialog");ivOpenLayer();queueLayerSync()');f.flush();
 assert.deepEqual(Array.from(f.history.state.aigztLayers),["settingsDialog","filesDialog","@viewer"]);
 assert.equal(f.order.at(-1),"imageViewer");
 f.run('backDialog("imageViewer")');f.flush();
 assert.equal(f.nodes.imageViewer.open,false);assert.equal(f.nodes.filesDialog.open,true);assert.equal(f.focus,"filesDialog");
 assert.equal(f.attrs.has("image-viewing"),false);
 assert.deepEqual(Array.from(f.history.state.aigztLayers),["settingsDialog","filesDialog"]);
 f.run('backDialog("filesDialog")');f.flush();assert.equal(f.nodes.settingsDialog.open,true);
});
test("browser Back closes only the file preview and preserves the file list",()=>{
 const f=fixture();f.run('show("filesDialog")');f.flush();f.run('ivOpenLayer();queueLayerSync()');f.flush();
 f.history.go(-1);f.flush();
 assert.equal(f.nodes.imageViewer.open,false);assert.equal(f.nodes.filesDialog.open,true);
 assert.deepEqual(Array.from(f.history.state.aigztLayers),["filesDialog"]);
});
test("explicit private downloads cannot be served as inline image navigation",()=>{
 const worker=read("worker.js"),source=worker.slice(worker.indexOf("async function readFile("),worker.indexOf("const AGNES_ORIGIN"));
 const readFile=vm.runInNewContext(source+"\nreadFile",{requireUser(user){assert.equal(user.id,"owner")},Response});
 let opened;
 const env={MEDIA:{get(key){opened=key;return {body:"image",httpMetadata:{contentType:"image/png"}}}}};
 return (async()=>{const preview=await readFile(env,{id:"owner"},"file");const download=await readFile(env,{id:"owner"},"file",false,true);
 assert.equal(opened,"owner/file");assert.equal(preview.headers.get("content-disposition"),"inline");assert.equal(download.headers.get("content-disposition"),"attachment");
 assert.match(client,/it\.privateFile\?it\.src\+"\?download=1":it\.src/);
 })();
});

test("opening a saved chat follows late reply pictures, without overriding manual scrolling",()=>{
 const handlers=new Map(),events=[];
 const viewport={scrollTop:0,scrollHeight:700,clientHeight:400,hidden:false,addEventListener(k,fn){handlers.set(k,fn)}};
 const messages={};let frame,resize,disconnected=0;
 class ResizeObserver{constructor(cb){resize=cb}observe(el){events.push(el)}disconnect(){disconnected++}}
 const context=vm.createContext({$:id=>id==="conversation"?viewport:messages,S:{user:{id:"owner"},chatId:"one"},chatOpenEpoch:2,cancelOpenedChatAnchor:null,AbortController,ResizeObserver,requestAnimationFrame:f=>{frame=f}});
 const open=()=>vm.runInContext('placeOpenedChatAtBottom("one","owner",2)',context);
 vm.runInContext(part("function placeOpenedChatAtBottom(","async function loadChat("),context);
 open();assert.equal(viewport.scrollTop,700);
 assert.deepEqual(events,[messages,viewport]);
 viewport.scrollHeight=850;frame();assert.equal(viewport.scrollTop,850);
 // A cached image arrives after the first animation frame, then decoding gives it real height.
 viewport.scrollHeight=900;resize();assert.equal(viewport.scrollTop,900);
 viewport.scrollHeight=1250;resize();assert.equal(viewport.scrollTop,1250);
 open();viewport.scrollTop=300;viewport.scrollHeight=1400;frame();assert.equal(viewport.scrollTop,300);
 viewport.scrollHeight=1600;resize();assert.equal(viewport.scrollTop,300);
 open();handlers.get("wheel")({deltaY:-15});viewport.scrollHeight=1750;resize();assert.equal(viewport.scrollTop,1600);
 open();context.chatOpenEpoch=3;viewport.scrollHeight=1900;resize();assert.equal(viewport.scrollTop,1750);
 assert.equal(disconnected,4);
 assert.match(client,/if\(!messageId\)placeOpenedChatAtBottom\(id,owner,epoch\)/);
 assert.match(client,/loadChat\(item\.chat_id,\{messageId:item\.message_id\}\)/);
});
