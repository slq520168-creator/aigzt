"use strict";
const S={
 user:null,quota:null,chats:[],chatId:null,model:"free:auto",
 modelTitle:"免费自动",provider:"free",keys:{},connected:{},selectedFree:true,connectionsLoaded:false,connectionsLoading:false,
 allowPaid:false,savedProviders:{},freeToolsMode:false,freeToolsCategory:"全部",projectsExpanded:false,freeModels:[{id:"free:auto",name:"免费自动",provider:"free",type:"text",free:true}],freePoolRoutes:[],remoteModels:[],freeTierModels:[],sharedFreeModels:[],loadedCatalog:false,
 modelPage:0,source:"all",filter:"all",query:"",busy:false,code:false,
 authRegister:false,authRecovery:false,authChallenge:"",createMode:"image",drawBatch:null,composerMode:"text",creativeMode:null,attachments:[],projects:[],activeProjectId:null,actionChatId:null,editProjectId:null,archivedView:false,memoryEnabled:true,notes:[],currentTheme:"rainbow"
};
const $=id=>document.getElementById(id);
const els=id=>document.querySelectorAll(id);
const fmtDate=ms=>new Date(ms).toLocaleDateString("zh-CN",{timeZone:"Asia/Shanghai",month:"2-digit",day:"2-digit"});
const humanError=e=>e instanceof Error?e.message:String(e);
function node(tag,cls,text){
 const e=document.createElement(tag);
 if(cls)e.className=cls;if(text!=null)e.textContent=String(text);
 return e;
}
const ICONS={plug:'<path d="M12 22v-5M9 7V3m6 4V3M7 7h10v5a5 5 0 0 1-10 0V7Zm-2 0h14"/>',
 'briefcase':'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 13h20M10 13v2h4v-2"/>',
 'folder-plus':'<path d="M20 20H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4l2 2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2Z M12 10v6m-3-3h6"/>',
 dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="7.5" cy="7.5" r="0.9"/><circle cx="16.5" cy="7.5" r="0.9"/><circle cx="12" cy="12" r="0.9"/><circle cx="7.5" cy="16.5" r="0.9"/><circle cx="16.5" cy="16.5" r="0.9"/>',
 menu:'<path d="M4 6h16M4 12h10M4 18h16"/>',
 "arrow-left":'<path d="M19 12H5m7 7-7-7 7-7"/>',
 'panel-left':'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
 layers:'<path d="m12 2 9 5-9 5-9-5 9-5Zm-9 10 9 5 9-5M3 17l9 5 9-5"/>',
 zap:'<path d="m13 2-3 8h8l-7 12 2-9H5l8-11Z"/>',
 'list-checks':'<path d="m3 7 2 2 3-3M3 15l2 2 3-3M12 8h9M12 16h9"/>',
 x:'<path d="M18 6 6 18M6 6l12 12"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 'square-pen':'<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M16 3a2.83 2.83 0 1 1 4 4l-9 9-4 1 1-4Z"/>',
 search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
 'audio-lines':'<path d="M2 10v4m4-8v12m4-15v18m4-13v8m4-11v14m4-11v6"/>',
 'copy':'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
 'message-circle':'<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>',
 compass:'<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z"/>',
 paperclip:'<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 1 1 5.66 5.66L9.4 17.41a2 2 0 0 1-2.83-2.83l8.48-8.49"/>',
 link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
 'circle-user':'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="9" r="3"/><path d="M6 19a6 6 0 0 1 12 0"/>',
 settings:'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.51a2 2 0 0 1 1-1.72l.15-.1a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
 folder:'<path d="M20 20H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.7.9l1 1.2a2 2 0 0 0 1.5.9H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2Z"/>',
 'folder-open':'<path d="M2 18V6a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.7.9l1 1.2a2 2 0 0 0 1.5.9H20a2 2 0 0 1 2 2v1"/><path d="M4 20h14.3a2 2 0 0 0 1.9-1.4L22 12a1 1 0 0 0-1-1H7a2 2 0 0 0-1.9 1.4L2.8 19a1 1 0 0 0 1.2 1Z"/>',
 languages:'<path d="M2 5h12M7 2h1M4 14l6-6 2-3M5 8l6 6"/><path d="m22 22-5-10-5 10M14 18h6"/>',
 scan:'<path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/><rect x="8" y="8" width="8" height="8" rx="1"/><circle cx="12" cy="12" r="1"/>',
 film:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4"/><path d="m10 8 5 4-5 4z"/>',
 clapperboard:'<rect x="3" y="10" width="18" height="11" rx="2"/><path d="M3 10V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4M7 4l4 6M15 4l4 6"/><path d="m10 13 5 3-5 3z"/>',
 'chevron-down':'<path d="m6 9 6 6 6-6"/>',
 'chevron-right':'<path d="m9 18 6-6-6-6"/>',
 star:'<path d="m12 3 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.5 6.3-.9L12 3Z"/>',
 history:'<path d="M3 12a9 9 0 1 1 9 9 9.75 9.75 0 0 1-6.74-2.74L3 15"/><path d="M3 21v-6h6"/><path d="M12 7v5l4 2"/>',
 database:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0"/>',
 ellipsis:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 palette:'<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8" cy="7" r="1"/><circle cx="6.5" cy="12" r="1"/><path d="M12 22a10 10 0 1 1 10-10c0 2-1 3-3 3h-3a2 2 0 0 0-2 2 2 2 0 0 1-2 5"/>',
 camera:'<path d="M14 4h-4l-2 3H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-4z"/><circle cx="12" cy="13" r="3"/>',
 'stop-output':'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
 blocks:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/>',
 'arrow-up':'<path d="m12 19 0-14m-7 7 7-7 7 7"/>',
 'continue-write':'<path d="M3 5h18M3 10h18M3 15h7M13 18h8m-4-4 4 4-4 4"/>',
 mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-5 0h10"/>',
 'sliders-horizontal':'<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
 'brain-circuit':'<path d="M9 18a4 4 0 0 1-4-4 4 4 0 0 1 .3-1.5A4 4 0 0 1 7 5a4 4 0 0 1 5-1 4 4 0 0 1 5 1 4 4 0 0 1 1.7 7.5A4 4 0 0 1 15 18v2a2 2 0 0 1-4 0v-2"/><path d="M9 9v3m6-3v3"/>',
 video:'<rect x="2" y="5" width="15" height="14" rx="2"/><path d="m17 10 5-3v10l-5-3"/>',
 'code-2':'<path d="m8 17-5-5 5-5m8 10 5-5-5-5m-4-8-4 20"/>',
 pin:'<path d="m16 3 5 5-4 1-3 6-2 2-5-5 2-2 6-3zM5 19l6-6"/>',
 archive:'<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8M10 12h4"/>',
 trash:'<path d="M3 6h18m-2 0-.9 14H5.9L5 6m3 0V4h8v2m-6 4v7m4-7v7"/>',
 bookmark:'<path d="M5 4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v18l-7-5-7 5z"/>',
 'refresh-cw':'<path d="M20 11a8 8 0 0 0-14.5-4.5L3 9m0-6v6h6M4 13a8 8 0 0 0 14.5 4.5L21 15m0 6v-6h-6"/>',
 'thumbs-up':'<path d="M7 10v12H3V10zM7 10l5-8a2 2 0 0 1 2 2v5h6a2 2 0 0 1 2 2l-2 9a2 2 0 0 1-2 2H7"/>',
 'thumbs-down':'<path d="M7 14V2H3v12zM7 14l5 8a2 2 0 0 0 2-2v-5h6a2 2 0 0 0 2-2l-2-9a2 2 0 0 0-2-2H7"/>',
 'volume-2':'<path d="M11 5 6 9H3v6h3l5 4V5ZM15 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>',
 share:'<path d="M12 16V3m-5 5 5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M5 17v4h14v-4"/>',
 'file-text':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
 'log-out':'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'
};
/* Local two-tone professional vector icons, rendered consistently on all pages. */
const ICON_GRADIENTS={blue:["#4e78e6","#32b2c8"],teal:["#2498bd","#30c1a1"],violet:["#7662dc","#b374d9"],rose:["#b86dd8","#e47d9f"],amber:["#eaa143","#ee775c"],slate:["#6481bf","#619fc9"]};
const ICON_TONES={
 menu:"blue","panel-left":"blue",layers:"violet",zap:"amber","list-checks":"violet",x:"slate",plus:"teal",
 "square-pen":"blue",search:"teal","message-circle":"teal",compass:"teal",paperclip:"blue",link:"teal",
 "circle-user":"violet",settings:"slate",folder:"amber",languages:"blue",scan:"teal",star:"amber",film:"violet",clapperboard:"rose","chevron-down":"slate",ellipsis:"slate",
 palette:"rose",camera:"blue",image:"rose",blocks:"violet","arrow-up":"teal",mic:"teal",
 "brain-circuit":"violet",video:"rose","code-2":"blue","sliders-horizontal":"violet",pin:"amber",archive:"slate",trash:"rose",
 bookmark:"violet","refresh-cw":"blue","thumbs-up":"teal","thumbs-down":"rose","volume-2":"blue",share:"teal",download:"blue","file-text":"slate",info:"slate","log-out":"rose"
};
// Distinct two-tone colors for message actions.
const MESSAGE_ICON_COLORS=Object.freeze({
 copy:["#3565db","#537de9"],"square-pen":["#a56b17","#dd9b2c"],
 languages:["#168349","#31b469"],share:["#087f9e","#28b3ce"],
 download:["#b65b18","#e99a36"],bookmark:["#8051ce","#a978e5"],
 "refresh-cw":["#be466a","#e7808d"],ellipsis:["#4d50bb","#777cda"],
 "thumbs-up":["#168349","#31b469"],"thumbs-down":["#be466a","#e7808d"],
 "volume-2":["#087f9e","#28b3ce"],"file-text":["#3565db","#537de9"],
 layers:["#8051ce","#a978e5"],"arrow-up":["#168349","#31b469"],"continue-write":["#168349","#31b469"]
});
let iconGradientSerial=0;
function renderIcons(scope=document){
 const icons=[...scope.querySelectorAll("[data-icon]")];
 if(scope.matches?.("[data-icon]"))icons.unshift(scope);
 for(const el of icons){
  const name=el.dataset.icon,path=ICONS[name]||ICONS.info;
  if(el.closest(".model-mode-button,.composer-model-switch")){el.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';continue;}
  const [from,to]=(el.closest(".message-copy-btn")&&MESSAGE_ICON_COLORS[name])||ICON_GRADIENTS[ICON_TONES[name]||"blue"];
  const id="aigzt-icon-"+(++iconGradientSerial);
  el.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="url(#'+id+')" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="'+from+'"/><stop offset="100%" stop-color="'+to+'"/></linearGradient></defs>'+path+'</svg>';
 }
}
function iconSlot(name){const e=node("span","ui-icon");e.dataset.icon=name;return e;}
function iconButton(icon,text,onClick){
 const b=node("button","action-row"),el=iconSlot(icon);b.type="button";
 b.append(el,node("span","",text));b.addEventListener("click",onClick);renderIcons(b);return b;
}

const drawerPageOrder=[];
let filesBackPage=null;
// Dialogs and the media viewer use same-document history. Existing drawer gestures
// and the workspace route remain independent; no synthetic double-back trap.
const layerSession=String(Date.now())+":"+Math.random();
let layerSyncQueued=false,layerPopPending=false,layerRestoring=false;
const layerScroll=new WeakMap();
function layerPath(){
 const path=[];
 const open=[...drawerPageOrder.filter(el=>el.open&&!el.hidden),...Array.from(document.querySelectorAll("dialog[open]:not(#imageViewer)")).filter(el=>!drawerPageOrder.includes(el)&&!el.hidden)];
 for(const el of open){const parent=el.id==="filesDialog"?filesBackPage:null;if(parent&&!path.includes(parent))path.push(parent);if(!path.includes(el.id))path.push(el.id);}
 if($("imageViewer").open)path.push("@viewer");
 return path;
}
function historyLayerPath(state){return state?.aigztLayerSession===layerSession&&Array.isArray(state.aigztLayers)?state.aigztLayers:[];}
function sameLayerPath(a,b){return a.length===b.length&&a.every((id,i)=>id===b[i]);}
function layerHistoryAction(before,after){return sameLayerPath(before,after)?"none":after.length<before.length?"back":after.length>before.length?"push":"replace";}
function layerState(path){return {...history.state,aigztLayerSession:layerSession,aigztLayers:path};}
function queueLayerSync(){
 if(layerRestoring||layerSyncQueued||layerPopPending)return;
 layerSyncQueued=true;queueMicrotask(()=>{layerSyncQueued=false;if(layerRestoring||layerPopPending)return;const before=historyLayerPath(history.state),after=layerPath(),action=layerHistoryAction(before,after);
  if(action==="none")return;
  if(action==="back"){layerPopPending=true;history.go(after.length-before.length);return;}
  if(action==="replace"){history.replaceState(layerState(after),"");return;}
  if(before.length&&!sameLayerPath(before,after.slice(0,before.length)))history.replaceState(layerState(after.slice(0,before.length)),"");
  for(let i=before.length+1;i<=after.length;i++)history.pushState(layerState(after.slice(0,i)),"");
 });
}
function closeTopLayer(){if($("imageViewer").open){ivClose();return}const top=activeBackDialog();if(top)backDialog(top.id);}
function onLayerPop(event){
 const programmatic=layerPopPending;layerPopPending=false;layerRestoring=true;
 try{const target=historyLayerPath(event.state),before=layerPath();
  if(!programmatic&&target.length>before.length){layerPopPending=true;history.go(before.length-target.length);return;}
  if(!programmatic)for(let i=0;i<before.length+2;i++){const current=layerPath();if(current.length<=target.length)break;closeTopLayer();if(sameLayerPath(current,layerPath()))break;}
  restoreWorkspaceRoute();
  const actual=layerPath();
  if(actual.length===target.length&&!sameLayerPath(target,actual))history.replaceState(layerState(actual),"");
 }finally{layerRestoring=false;}
 if(programmatic)queueLayerSync();
}
function rememberLayerScroll(el){if(!el)return;const owner=S.user?.id||null;const scroll=Array.from(el.querySelectorAll(".page-content,.settings-scroll,#modelScroll,#sourceChips,.voice-transcript,.chat-tools-body")).map(e=>({el:e,top:e.scrollTop,left:e.scrollLeft}));layerScroll.set(el,{owner,scroll});}
function restoreLayerScroll(el){const saved=layerScroll.get(el);if(!saved||saved.owner!==(S.user?.id||null))return;requestAnimationFrame(()=>{if(!el.open||saved.owner!==(S.user?.id||null))return;for(const item of saved.scroll)if(item.el.isConnected){item.el.scrollTop=item.top;item.el.scrollLeft=item.left;}});}

function positionSettingsViewport(){
 const page=$("settingsDialog");
 if(!page?.open)return;
 const viewport=window.visualViewport;
 const top=Math.max(0,Math.floor(viewport?.offsetTop||0)),height=Math.floor(viewport?.height||window.innerHeight);
 if(height<1)return;
 for(const [prop,value] of [["--settings-visible-top",top],["--settings-visible-height",height]]){
  if(page.style.getPropertyValue(prop)!==value+"px")page.style.setProperty(prop,value+"px");
 }
}
function show(id){
 const el=$(id);if(!el||el.open)return;
 if(el.classList.contains("workspace-view")||el.classList.contains("context-popover")){
  // Settings owns its visible page. Workspace children opened from it must
  // also go above it, rather than painting behind the native dialog.
  if(id==="settingsDialog"||$("settingsDialog").open)el.showModal();else el.show();
  if(id==="settingsDialog")positionSettingsViewport();
  closeMenu();
 }else el.showModal();
 for(let i=drawerPageOrder.length-1;i>=0;i--)if(!drawerPageOrder[i].open||drawerPageOrder[i]===el)drawerPageOrder.splice(i,1);
 drawerPageOrder.push(el);queueLayerSync();
 if(id==="searchDialog")queueChatSearch();
}
function hide(id){const el=$(id);if(el.open){rememberLayerScroll(el);el.close();queueLayerSync();}}
function activeBackDialog(){
 if($("actionsDialog").open&&historyActionAnchor)return $("actionsDialog");
 const open=drawerPageOrder.filter(el=>el.open&&!el.hidden);
 return open[open.length-1]||Array.from(document.querySelectorAll("dialog[open]:not(#imageViewer)")).at(-1)||null;
}
function backDialog(id){
 if(id==="imageViewer"){ivClose();return}
 if(id==="authDialog")pendingHomeBrand=null;
 if(id==="actionsDialog"){closeHistoryActions();return}
 if(id==="chatToolsPanel"){closeChatToolsPanel();return}
 const parent=id==="filesDialog"?filesBackPage:null;
 if(id==="filesDialog")filesBackPage=null;
 hide(id);
 if(parent){show(parent);restoreLayerScroll($(parent));}
}
function goBack(){
 if($("imageViewer").open){ivClose();return}
 const page=activeBackDialog();if(page){backDialog(page.id);return}
 if($("shell").classList.contains("menu-open")){closeMenu();return}
 if(S.freeToolsMode){returnWorkspace();return}
 openMenu();
}
function desktopLayout(){return window.matchMedia("(min-width:901px)").matches}
function sidebarIsVisible(){return desktopLayout()?!$("shell").classList.contains("desktop-sidebar-collapsed"):$("shell").classList.contains("menu-open")}
function syncSidebarButton(){
 const visible=sidebarIsVisible(),button=$("menuBtn");
 button.setAttribute("aria-expanded",String(visible));
 button.setAttribute("aria-label",visible?"收起侧栏":"打开侧栏");
 button.title=visible?"收起侧栏":"打开侧栏";
}
function toggleSidebar(){
 if(desktopLayout()){
  if(historyActionAnchor)closeHistoryActions();
  $("shell").classList.toggle("desktop-sidebar-collapsed");
  syncSidebarButton();return;
 }
 if(sidebarIsVisible())closeMenu();else openMenu();
}
function closeMenu(){
 if(historyActionAnchor)closeHistoryActions();
 $("shell").classList.remove("menu-open");
 $("sideShade").hidden=true;
 syncSidebarButton();
}
function openMenu(){
 if(desktopLayout()){
  $("shell").classList.remove("desktop-sidebar-collapsed","menu-open");
  $("sideShade").hidden=true;syncSidebarButton();return;
 }
 if($("shell").classList.contains("menu-open"))return;
 closeMessageMore();
 // The composer must release the iOS keyboard before the independent drawer opens.
 const focused=document.activeElement;
 if(focused?.closest?.("#composerArea")&&focused.matches?.("input,textarea,[contenteditable]")){focused.blur();syncMobileHeight()}
 closeChatToolsPanel();
 $("shell").classList.add("menu-open");
 $("sideShade").hidden=false;
 syncSidebarButton();
}
const DESKTOP_SIDEBAR_WIDTH_KEY="aigzt:desktop-sidebar-width";
function desktopSidebarWidth(value,viewportWidth){
 const maximum=Math.max(220,Math.min(420,viewportWidth-540));
 return Math.max(220,Math.min(maximum,Math.round(Number(value)||260)));
}
function wireDesktopResize(){
 const handle=$("desktopSidebarResize"),shell=$("shell"),sidebar=$("sidebar");
 if(!handle)return;
 let preferred=260,drag=null;
 try{preferred=Number(localStorage.getItem(DESKTOP_SIDEBAR_WIDTH_KEY))||260}catch{}
 preferred=Math.max(220,Math.min(420,Math.round(preferred)));
 function apply(value,remember=false){
  const width=desktopSidebarWidth(value,window.innerWidth);
  shell.style.setProperty("--desktop-sidebar-width",width+"px");
  handle.setAttribute("aria-valuenow",String(width));
  handle.setAttribute("aria-valuemax",String(desktopSidebarWidth(420,window.innerWidth)));
  handle.setAttribute("aria-valuetext",width+" 像素");
  if(remember){preferred=width;try{localStorage.setItem(DESKTOP_SIDEBAR_WIDTH_KEY,String(width))}catch{}}
  return width;
 }
 function finish(event,remember){
  if(!drag||event.pointerId!==drag.id)return;
  const current=sidebar.getBoundingClientRect().width;
  drag=null;shell.classList.remove("desktop-sidebar-resizing");
  if(remember)apply(current,true);else apply(preferred);
  if(handle.hasPointerCapture?.(event.pointerId))handle.releasePointerCapture(event.pointerId);
 }
 handle.addEventListener("pointerdown",event=>{
  if(!desktopLayout()||!sidebarIsVisible()||event.button!==0)return;
  if(historyActionAnchor)closeHistoryActions();
  drag={id:event.pointerId,x:event.clientX,width:sidebar.getBoundingClientRect().width};
  handle.setPointerCapture(event.pointerId);shell.classList.add("desktop-sidebar-resizing");event.preventDefault();
 });
 handle.addEventListener("pointermove",event=>{
  if(drag&&drag.id===event.pointerId)apply(drag.width+event.clientX-drag.x);
 });
 handle.addEventListener("pointerup",event=>finish(event,true));
 handle.addEventListener("pointercancel",event=>finish(event,false));
 handle.addEventListener("lostpointercapture",event=>finish(event,false));
 handle.addEventListener("keydown",event=>{
  if(!desktopLayout()||!sidebarIsVisible())return;
  const width=sidebar.getBoundingClientRect().width;
  const value={ArrowLeft:width-16,ArrowRight:width+16,Home:220,End:420}[event.key];
  if(value===undefined)return;
  event.preventDefault();apply(value,true);
 });
 handle.addEventListener("dblclick",()=>apply(260,true));
 window.addEventListener("resize",()=>{
  if(drag&&!desktopLayout()){drag=null;shell.classList.remove("desktop-sidebar-resizing")}
  if(!drag&&desktopLayout())apply(preferred);
 },{passive:true});
 if(desktopLayout())apply(preferred);
}
function wireDrawerGestures(){
 let gesture=null;
 const isMobile=()=>window.matchMedia("(max-width:900px)").matches;
 const edgeWidth=24,minDistance=75,drawerEdgeWidth=52,drawerOpenDistance=28,drawerAxisRatio=1.35;
 const excluded="input,textarea,select,[contenteditable='true'],[role='slider'],.chat-table-scroll,table,pre,code,img,video,canvas,.iv-stage,.iv-thumbs,.source-chips,.model-region-links,.work-progress,.free-tool-filters,.tool-tray,.attachment-preview,#composerQuickModels,#personalDrawSettingsPanel";
 function blockedTarget(target,replyEdge=false){
  if(!(target instanceof Element))return false;
  // A full-width reply can cover the whole left edge; only non-interactive text can start there.
  // A photo or a folded user message can fill the entire edge. Keep tap/zoom intact;
  // permit only an intentional single-finger edge swipe on the chat image itself.
  const chatPhoto=replyEdge&&target.closest(".chat-generated-image,.chat-upload-image");
  const selector=replyEdge?excluded.replace(".chat-table-scroll,table,pre,code,","").replace(chatPhoto?"img,":"\u0000",""):excluded;
  if(target.closest(selector))return true;
  // Only known horizontal surfaces need layout checks. Do not force layout through every ancestor.
  const horizontal=target.closest(".chat-table-scroll,.usage-table-wrap,pre,.bubble,.sidebar-chat-scroll");
  if(horizontal&&horizontal.scrollWidth>horizontal.clientWidth+2&&/^(auto|scroll|overlay)$/.test(window.getComputedStyle(horizontal).overflowX))return true;
  return false;
 }
 function activePage(){return activeBackDialog()}
 document.addEventListener("touchstart",event=>{
  gesture=null;
  if(!isMobile()||event.touches.length!==1)return;
  const touch=event.touches[0],target=event.target,open=$("shell").classList.contains("menu-open");
  const left=touch.clientX<=edgeWidth;
  const page=activePage(),viewer=$("imageViewer").open;
  if(viewer){
   if(!left||iv.scale!==1||target instanceof Element&&target.closest("button,.iv-thumbs"))return;
   gesture={id:touch.identifier,x:touch.clientX,y:touch.clientY,action:"viewer",direction:1,page};return;
  }
  if(page){
   const rect=page.getBoundingClientRect();
   const panelEdge=touch.clientX>=rect.left-2&&touch.clientX<=rect.left+edgeWidth;
   if(!left&&!panelEdge)return;
   if(!(target instanceof Element)||!page.contains(target)||target.closest("button,a,summary,label,input,textarea,select,video,canvas,[contenteditable]"))return;
   if(blockedTarget(target,true))return;
   gesture={id:touch.identifier,x:touch.clientX,y:touch.clientY,action:"page",direction:1,page};return;
  }
  if(!open&&touch.clientX>drawerEdgeWidth)return;
  const replyEdge=!open&&!S.freeToolsMode;
  if(blockedTarget(target,replyEdge))return;
  let action="",direction=0;
  if(open){
   if(!(target instanceof Element)||!target.closest("#sidebar,#sideShade"))return;
   action="close";direction=-1;
  }else if(S.freeToolsMode){
   if(!left||target instanceof Element&&target.closest("button,a,summary,label"))return;
   action="back";direction=1;
  }else{
   if(target instanceof Element&&target.closest(".message-copy-bar,.message-translation,button,a,summary,label"))return;
   if(window.getSelection?.()?.toString())return;
   action="open";direction=1;
  }
  gesture={id:touch.identifier,x:touch.clientX,y:touch.clientY,action,direction,page};
 },{passive:true});
 document.addEventListener("touchmove",event=>{
  if(!gesture)return;
  if(event.touches.length!==1||event.touches[0].identifier!==gesture.id){gesture=null;return}
  const touch=event.touches[0],dx=touch.clientX-gesture.x,dy=touch.clientY-gesture.y;
  if(gesture.action==="open"||gesture.action==="close"){
   const distance=dx*gesture.direction,vertical=Math.abs(dy);
   if(!gesture.horizontal){
    if(distance< -12||(vertical>=12&&vertical>Math.abs(dx))){gesture=null;return}
    if(distance>=10&&distance>=vertical*drawerAxisRatio)gesture.horizontal=true;
   }
   if(gesture.horizontal&&event.cancelable)event.preventDefault();
   return;
  }
  if((Math.abs(dy)>14&&Math.abs(dy)>Math.abs(dx))||dx*gesture.direction< -16){gesture=null;return}
  if(["page","back","viewer"].includes(gesture.action)&&dx>12&&dx>Math.abs(dy)*2&&event.cancelable)event.preventDefault();
 },{passive:false});
 document.addEventListener("touchend",event=>{
  const origin=gesture;gesture=null;
  if(!origin||event.touches.length!==0||event.changedTouches.length!==1||!isMobile())return;
  if((origin.action==="viewer")!==$("imageViewer").open)return;
  const touch=event.changedTouches[0];
  if(touch.identifier!==origin.id||activePage()!==origin.page)return;
  const dx=touch.clientX-origin.x,dy=touch.clientY-origin.y;
  const opening=origin.action==="open",drawer=opening||origin.action==="close";
  if(dx*origin.direction<(drawer?drawerOpenDistance:minDistance)||Math.abs(dx)<Math.abs(dy)*(drawer?drawerAxisRatio:1.5))return;
  if(opening&&window.getSelection?.()?.toString())return;
  if(["page","back","viewer"].includes(origin.action)){goBack();return}
  if(document.querySelector("dialog[open]"))return;
  const open=$("shell").classList.contains("menu-open");
  if(origin.action==="close"&&open)closeMenu();
  else if(origin.action==="open"&&!open&&!S.freeToolsMode)openMenu();

 },{passive:true});
 document.addEventListener("touchcancel",()=>{gesture=null},{passive:true});
 window.addEventListener("resize",()=>{
  gesture=null;
  if(!isMobile()&&$("shell").classList.contains("menu-open"))closeMenu();
 },{passive:true});
}
function flashError(message){
 const bar=$("errorBanner");bar.textContent=message;bar.hidden=!message;
 if(message)setTimeout(()=>{if(bar.textContent===message)bar.hidden=true},9000);
}
function relayRequestStop(source,target){
 if(!source||!target)return ()=>{};
 const abort=()=>target.abort();
 if(source.aborted){abort();return ()=>{}}
 source.addEventListener("abort",abort,{once:true});
 return ()=>source.removeEventListener("abort",abort);
}
async function api(path,body,timeoutMs=0,stopSignal=null){
 const options={headers:{Accept:"application/json"},credentials:"same-origin",cache:"no-store"};
 if(body!==undefined){
  options.method="POST";options.headers["content-type"]="application/json";options.body=JSON.stringify(body);
 }
 const controller=timeoutMs?new AbortController():null,timer=controller?setTimeout(()=>controller.abort(),timeoutMs):null;
 const unlink=relayRequestStop(stopSignal,controller);
 if(controller||stopSignal)options.signal=controller?.signal||stopSignal;
 try{
  let resp;const owner=S.user?.id;
  try{resp=await fetch(path,options)}catch(e){throw Error(e?.name==="AbortError"?"连接超时，请重试":"网络连接失败，请检查当前网络")}
  const data=await resp.json().catch(()=>null);
  if(path==="/api/message/translate"||path.startsWith("/api/image/task/")&&data?.done)invalidateUsageOverview(owner);
  if(!resp.ok||!data?.ok)throw Object.assign(Error(data?.error||"请求失败，HTTP "+resp.status),{code:data?.code||null,httpStatus:resp.status,upstreamStatus:data?.upstreamStatus||null,providerRetryAt:data?.providerRetryAt,retryAt:Number.isSafeInteger(data?.retryAt)?data.retryAt:null});
  return data;
 }finally{unlink();if(timer!==null)clearTimeout(timer)}
}
let avatarOwner=null,avatarEpoch=0;
/* Same-origin avatar URLs comply with the site's img-src CSP. Never use blob: here. */
async function refreshAvatar(){
 const uid=S.user?.id||null,letter=S.user?.email?.slice(0,1).toUpperCase()||"A",epoch=++avatarEpoch;
 const targets=[$("accountAvatar"),$("settingsAvatarThumb")].filter(Boolean);
 if(!uid){for(const target of targets)target.textContent=letter;return false}
 return new Promise(resolve=>{
  const img=new Image();img.alt="";img.decoding="async";
  img.onload=()=>{
   if(epoch!==avatarEpoch||S.user?.id!==uid){resolve(false);return}
   for(const target of targets){const copy=img.cloneNode(false);copy.alt="";target.replaceChildren(copy)}
   resolve(true);
  };
  img.onerror=()=>{
   if(epoch===avatarEpoch){for(const target of targets)if(!target.querySelector("img"))target.textContent=letter}
   resolve(false);
  };
  img.src="/api/avatar?v="+Date.now();
 });
}


function setAuthUI(){
 syncNormalDraftOwner();
 const logged=!!S.user,uid=S.user?.id||null;
 syncWorkReceiptOwner(uid);
 $("accountName").textContent=logged?S.user.email:"登录 / 注册";
 const adminEntry=$("settingsAdmin");if(adminEntry)adminEntry.hidden=S.user?.adminEntry!==true;
 $("avatarQuickInput").disabled=!logged;
 if(uid!==avatarOwner){avatarOwner=uid;$("avatarStatus").textContent="";refreshAvatar();applyChatTextSize(savedChatTextSize())}
 const q=S.quota;
 $("quotaLabel").textContent=logged?(Number.isFinite(q?.remaining)&&Number.isFinite(q?.limit)?"免费请求保护配额："+q.remaining+"/"+q.limit:"上游额度以实际统计为准"):"外部免费 · 登录后使用";
}
async function uploadAvatar(file){
 if(!S.user){show("authDialog");return}
 if(!file)return;
 const owner=S.user.id,status=$("avatarStatus"),label=$("changeAvatar");
 const notify=(msg)=>{if(S.user?.id!==owner)return;status.textContent=msg;if(!$("settingsDialog").open)flashError(msg)};
 if(file.size>12000000||!/^image\//.test(file.type)){notify("请选择12MB以内的图片");return}
 if(label.getAttribute("aria-busy")==="true")return;
 label.setAttribute("aria-busy","true");status.textContent="正在处理头像…";
 try{
  // CSP allows data: images; blob: URLs were blocked on iOS PWA.
  const preview=await new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onerror=()=>reject(Error("无法读取照片"));
   reader.onload=()=>typeof reader.result==="string"?resolve(reader.result):reject(Error("无法读取照片"));
   reader.readAsDataURL(file);
  });
  const photo=new Image();
  await new Promise((resolve,reject)=>{photo.onload=resolve;photo.onerror=()=>reject(Error("照片格式无法解码"));photo.src=preview});
  const canvas=document.createElement("canvas");canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext("2d");if(!ctx)throw Error("设备不支持处理图片");
  const side=Math.min(photo.naturalWidth,photo.naturalHeight),sx=(photo.naturalWidth-side)/2,sy=(photo.naturalHeight-side)/2;
  ctx.drawImage(photo,sx,sy,side,side,0,0,256,256);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.86));
  if(S.user?.id!==owner)return;
  if(!blob)throw Error("头像压缩失败");
  const form=new FormData();form.append("file",blob,"avatar.jpg");
  const resp=await fetch("/api/avatar",{method:"POST",credentials:"same-origin",body:form});
  const data=await resp.json().catch(()=>null);
  if(!resp.ok||!data?.ok)throw Error(data?.error||"头像保存失败");
  if(S.user?.id!==owner)return;
  const verified=await refreshAvatar();if(!verified)throw Error("头像已保存，但图片读取失败");
  notify("头像已更换");
 }catch(error){notify("更换失败："+humanError(error))}
 finally{label.removeAttribute("aria-busy")}
}

const KEY_SITES={
 replicate:{url:"https://replicate.com/account/api-tokens",name:"获取 Replicate API Token"},
 openrouter:{url:"https://openrouter.ai/settings/keys",name:"获取 OpenRouter 密钥"},
 groq:{url:"https://console.groq.com/keys",name:"获取 Groq 密钥"},
 cerebras:{url:"https://cloud.cerebras.ai/platform",name:"打开 Cerebras 密钥控制台"},
 mistral:{url:"https://console.mistral.ai/api-keys",name:"获取 Mistral Studio 密钥"},
 openai:{url:"https://platform.openai.com/api-keys",name:"获取 OpenAI 密钥"},
 claude:{url:"https://console.anthropic.com/settings/keys",name:"获取 Claude API 密钥"},
 novai:{url:"https://once-cf.novai.su/",name:"Nova AI（novai.su）创建令牌"},
 novai_pro:{url:"https://aiapi-pro.com/",name:"NovAI（aiapi-pro.com）创建令牌"},
 grok:{url:"https://console.x.ai/",name:"打开 xAI 控制台"},
 runway:{url:"https://dev.runwayml.com/",name:"获取 Runway API Key"},
 luma:{url:"https://platform.lumalabs.ai/",name:"获取 Luma API Key"},
 vidu:{url:"https://platform.vidu.com/",name:"获取 Vidu API Key"},
 gemini:{url:"https://aistudio.google.com/apikey",name:"获取 Gemini 密钥"},
 qwen:{url:"https://modelstudio.console.alibabacloud.com/",name:"打开千问密钥控制台"},
 deepseek:{url:"https://platform.deepseek.com/api_keys",name:"获取DeepSeek密钥"},
 zhipu:{url:"https://open.bigmodel.cn/usercenter/proj-mgmt/apikeys",name:"获取智谱 GLM密钥"},
 kimi:{url:"https://platform.kimi.com/console/api-keys",name:"获取 Kimi 密钥"},
 minimax:{url:"https://platform.minimaxi.com/user-center/basic-information/interface-key",name:"获取 MiniMax 密钥"},
 siliconflow:{url:"https://cloud.siliconflow.cn/account/ak",name:"获取硅基流动密钥"},
 doubao:{url:"https://console.volcengine.com/ark/region:cn-beijing/apikey",name:"获取豆包 / 方舟密钥"},
 qianfan:{url:"https://console.bce.baidu.com/qianfan/ais/console/apiKey",name:"获取百度千帆密钥"},
 hunyuan:{url:"https://console.cloud.tencent.com/hunyuan/start",name:"打开腾讯混元 API 开通与密钥页面"},
 stepfun:{url:"https://platform.stepfun.com/interface-key",name:"获取阶跃星辰 API Key"},
 xiaomi:{url:"https://platform.xiaomimimo.com/#/console/api-keys",name:"获取小米 MiMo API Key"},
 longcat:{url:"https://longcat.chat/platform/",name:"获取美团 LongCat API Key"},
 baichuan:{url:"https://platform.baichuan-ai.com/",name:"获取百川智能 API Key"},
 iflytek:{url:"https://console.xfyun.cn/services/bm35",name:"获取讯飞星火 API Password"},
 sensetime:{url:"https://token.sensetime.com/",name:"获取商汤 SenseNova API Key"},
 yandex:{url:"https://aistudio.yandex.cloud/platform/",name:"获取 Yandex AI Studio 密钥"},
 gigachat:{url:"https://developers.sber.ru/studio/workspaces/",name:"打开 GigaChat 项目授权控制台"}
};
const MODEL_FIELD_LINKS=Object.freeze({openai:"https://platform.openai.com/docs/models",claude:"https://platform.claude.com/docs/en/about-claude/models/overview",groq:"https://console.groq.com/docs/models",openrouter:"https://openrouter.ai/models",deepseek:"https://api-docs.deepseek.com/quick_start/pricing",cerebras:"https://inference-docs.cerebras.ai/"});
function refreshManualFieldLink(){
 const provider=$("keyProvider").value,link=$("manualModelLink"),value=$("manualModel").value.trim();
 if(provider==="yandex"){
  const folder=value.match(/^gpt:\/\/([^/]+)\//)?.[1]||value;
  const valid=/^b1g[a-z0-9]{8,61}$/i.test(folder);
  const url=valid?"https://console.yandex.cloud/folders/"+encodeURIComponent(folder):"https://console.yandex.cloud/";
  link.href=url;link.textContent="获取 Folder ID ↗";
  $("yandexPermissionsLink").href=url;
  $("yandexAccessLinks").hidden=false;
 }else{
  link.href=MODEL_FIELD_LINKS[provider]||KEY_SITES[provider].url;
  link.textContent=MODEL_FIELD_LINKS[provider]?"查看模型 ↗":"服务商控制台 ↗";
  $("yandexAccessLinks").hidden=true;
 }
}
const VIDEO_ONLY_PROVIDERS=new Set(["runway","luma","vidu","freetext","freewan","freeloop"]);
const RETIRED_VIDEO_MODEL_IDS=new Set(["wan2.2-ti2v","wan2.2-i2v-fast","wan2.2-firstlast","grok-imagine-video-1.5","gen4.5","veo3.1_fast","seedance2_fast","ray-2","ray-flash-2","viduq3-turbo","viduq3-pro","viduq2"]);
const retiredVideoModel=(provider,id)=>VIDEO_ONLY_PROVIDERS.has(provider)||RETIRED_VIDEO_MODEL_IDS.has(String(id||"").split("/").pop());
const THIRD_PARTY_PROVIDERS=new Set(["replicate","openrouter","groq","cerebras","novai","novai_pro","siliconflow"]);
const PROVIDER_BRAND_DOMAINS={mistral:"chat.mistral.ai",replicate:"replicate.com",freetext:"ltx.studio",LTX:"ltx.studio",freewan:"wan.video",freeloop:"wan.video",manus:"manus.im",jules:"google.com",sai:"simular.ai",kilo:"kilo.ai",opencode:"opencode.ai",openai:"openai.com",claude:"claude.ai",gemini:"google.com",grok:"x.ai",deepseek:"deepseek.com",qwen:"qwen.ai",zhipu:"bigmodel.cn",kimi:"kimi.com",minimax:"minimax.io",doubao:"doubao.com",qianfan:"baidu.com",hunyuan:"tencent.com",stepfun:"stepfun.com",xiaomi:"mi.com",longcat:"longcat.chat",baichuan:"baichuan-ai.com",iflytek:"xfyun.cn",sensetime:"sensetime.com",yandex:"yandex.com",gigachat:"giga.chat",runway:"runwayml.com",luma:"lumalabs.ai",vidu:"vidu.com",openrouter:"openrouter.ai",groq:"groq.com",cerebras:"cerebras.ai",novai:"novai.su",novai_pro:"aiapi-pro.com",siliconflow:"siliconflow.cn"};
const providerRoute=p=>p==="free"||["freetext","freewan","freeloop"].includes(p)?"free":THIRD_PARTY_PROVIDERS.has(p)?"third":Object.hasOwn(KEY_SITES,p)?"official":"unknown";
const providerRouteLabel=p=>({official:"官方直连",third:"第三方",free:"免费线路",unknown:"其他线路"})[providerRoute(p)];
const modelRoute=m=>m.availableWith==="openrouter-key"?"openrouter":m.provider;
const CHAT_PROVIDER_LABELS=Object.freeze({free:"免费自动",freetext:"LTX",freewan:"Wan",freeloop:"Wan",openrouter:"OpenRouter",groq:"Groq",openai:"OpenAI",claude:"Claude",gemini:"Gemini",grok:"Grok",qwen:"千问",cerebras:"Cerebras",deepseek:"DeepSeek",yandex:"Yandex",gigachat:"GigaChat",runway:"Runway",luma:"Luma",vidu:"Vidu"});
function providerLabel(p){if(p==="sleepyai")return "SleepyAI";if(p==="apisfreellm")return "APIsFreeLLM";if(p==="site-kado")return "Kado";if(p==="site-grex")return "GrexLabs";if(p==="site-aether")return "AetherComputee";if(p==="site-ovh")return "OVHcloud";if(p==="site-aion")return "Aion Labs";if(p==="site-zai")return "Z.ai（智谱）";if(p==="site-gemini")return "Google Gemini";if(customProviderId(p))return S.savedProviders[p]?.name||"自定义模型";return Object.hasOwn(CHAT_PROVIDER_LABELS,p)?CHAT_PROVIDER_LABELS[p]:$("keyProvider")?.querySelector('option[value="'+p+'"]')?.textContent||p}
const SITE_BRAND_ICON="/app-icon-192.png?v=58";
function brandMark(src,name,site=false){
 const mark=node("span","provider-brand-mark"+(site?" site-brand-mark":""));mark.setAttribute("aria-hidden","true");
 const fallback=node("span","provider-brand-fallback");fallback.textContent=Array.from(String(name||"?").trim()).slice(0,2).join("").toUpperCase()||"?";mark.append(fallback);
 if(src){const img=node("img","provider-brand-img");img.alt="";img.width=24;img.height=24;img.loading="eager";img.decoding="async";img.referrerPolicy="no-referrer";img.addEventListener("load",()=>{if(img.naturalWidth>=16&&img.naturalHeight>=16)mark.classList.add("has-logo");else img.remove()},{once:true});img.addEventListener("error",()=>img.remove(),{once:true});mark.append(img);img.src=src}
 return mark
}
// Local brand artwork sourced from upstream icon projects. No network lookup for bundled marks.
const BUNDLED_BRAND_SVGS=Object.freeze({"ads.google.com":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><title>Google Ads</title><path fill=\"#34A853\" d=\"M3.9998 22.9291C1.7908 22.9291 0 21.1383 0 18.9293s1.7908-3.9998 3.9998-3.9998 3.9998 1.7908 3.9998 3.9998-1.7908 3.9998-3.9998 3.9998z\"/><path fill=\"#4285F4\" d=\"m23.4641 16.9287-8.0009-13.8567C14.3586 1.1587 11.9121.5028 9.9988 1.6074S7.4295 5.1585 8.5341 7.0718l8.0009 13.8567c1.1046 1.9133 3.5511 2.5679 5.4644 1.4646 1.9134-1.1046 2.568-3.5511 1.4647-5.4644z\"/><path fill=\"#FBBC04\" d=\"M7.5137 4.8438L1.5645 15.1484A4.5 4.5 0 0 1 4 14.4297c2.5597-.0075 4.6248 2.1585 4.4941 4.7148l3.2168-5.5723-3.6094-6.25c-.4499-.7793-.6322-1.6394-.5878-2.4784z\"/></svg>","workspace.google.com":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" width=\"24\" height=\"24\"><title>Google</title><path fill=\"#4285F4\" d=\"M43.61 24.46c0-1.36-.12-2.67-.35-3.94H24v7.45h11a9.4 9.4 0 0 1-4.08 6.17v5.13h6.6c3.87-3.57 6.09-8.82 6.09-14.81z\"/><path fill=\"#34A853\" d=\"M24 44c5.51 0 10.13-1.83 13.52-4.73l-6.6-5.13C29.09 35.36 26.74 36 24 36c-5.32 0-9.83-3.59-11.44-8.42H5.75v5.28A20 20 0 0 0 24 44z\"/><path fill=\"#FBBC05\" d=\"M12.56 27.58A12 12 0 0 1 12 24c0-1.24.2-2.44.56-3.58v-5.28H5.75A20 20 0 0 0 4 24c0 3.19.75 6.2 1.75 8.86z\"/><path fill=\"#EA4335\" d=\"M24 12c3 0 5.69 1.03 7.81 3.06l5.86-5.86A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.75 15.14l6.81 5.28C14.17 15.59 18.68 12 24 12z\"/></svg>","github.com":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"#344054\"><path d=\"M10.226 17.284c-2.965-.36-5.054-2.493-5.054-5.256 0-1.123.404-2.336 1.078-3.144-.292-.741-.247-2.314.09-2.965.898-.112 2.111.36 2.83 1.01.853-.269 1.752-.404 2.853-.404 1.1 0 1.999.135 2.807.382.696-.629 1.932-1.1 2.83-.988.315.606.36 2.179.067 2.942.72.854 1.101 2 1.101 3.167 0 2.763-2.089 4.852-5.098 5.234.763.494 1.28 1.572 1.28 2.807v2.336c0 .674.561 1.056 1.235.786 4.066-1.55 7.255-5.615 7.255-10.646C23.5 6.188 18.334 1 11.978 1 5.62 1 .5 6.188.5 12.545c0 4.986 3.167 9.12 7.435 10.669.606.225 1.19-.18 1.19-.786V20.63a2.9 2.9 0 0 1-1.078.224c-1.483 0-2.359-.808-2.987-2.313-.247-.607-.517-.966-1.034-1.033-.27-.023-.359-.135-.359-.27 0-.27.45-.471.898-.471.652 0 1.213.404 1.797 1.235.45.651.921.943 1.483.943.561 0 .92-.202 1.437-.719.382-.381.674-.718.944-.943\"/></svg>","supabase.com":"<svg role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#3ECF8E\"><title>Supabase</title><path d=\"M11.9 1.036c-.015-.986-1.26-1.41-1.874-.637L.764 12.05C-.33 13.427.65 15.455 2.409 15.455h9.579l.113 7.51c.014.985 1.259 1.408 1.873.636l9.262-11.653c1.093-1.375.113-3.403-1.645-3.403h-9.642z\"/></svg>","developers.cloudflare.com":"<svg role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#F38020\"><title>Cloudflare</title><path d=\"M16.5088 16.8447c.1475-.5068.0908-.9707-.1553-1.3154-.2246-.3164-.6045-.499-1.0615-.5205l-8.6592-.1123a.1559.1559 0 0 1-.1333-.0713c-.0283-.042-.0351-.0986-.021-.1553.0278-.084.1123-.1484.2036-.1562l8.7359-.1123c1.0351-.0489 2.1601-.8868 2.5537-1.9136l.499-1.3013c.0215-.0561.0293-.1128.0147-.168-.5625-2.5463-2.835-4.4453-5.5499-4.4453-2.5039 0-4.6284 1.6177-5.3876 3.8614-.4927-.3658-1.1187-.5625-1.794-.499-1.2026.119-2.1665 1.083-2.2861 2.2856-.0283.31-.0069.6128.0635.894C1.5683 13.171 0 14.7754 0 16.752c0 .1748.0142.3515.0352.5273.0141.083.0844.1475.1689.1475h15.9814c.0909 0 .1758-.0645.2032-.1553l.12-.4268zm2.7568-5.5634c-.0771 0-.1611 0-.2383.0112-.0566 0-.1054.0415-.127.0976l-.3378 1.1744c-.1475.5068-.0918.9707.1543 1.3164.2256.3164.6055.498 1.0625.5195l1.8437.1133c.0557 0 .1055.0263.1329.0703.0283.043.0351.1074.0214.1562-.0283.084-.1132.1485-.204.1553l-1.921.1123c-1.041.0488-2.1582.8867-2.5527 1.914l-.1406.3585c-.0283.0713.0215.1416.0986.1416h6.5977c.0771 0 .1474-.0489.169-.126.1122-.4082.1757-.837.1757-1.2803 0-2.6025-2.125-4.727-4.7344-4.727\"/></svg>","manus":"<svg fill-rule=\"evenodd\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>Manus</title><path d=\"M8.047 1.163A.936.936 0 119.863.709c.063.256.132.508.2.76l.005.016c.158.58.315 1.16.416 1.771a.936.936 0 11-1.847.305c-.085-.517-.203-.949-.346-1.473v-.002c-.075-.274-.157-.573-.244-.923zM3.67 2.753a.936.936 0 00.428 1.252c.667.327 1.245.65 1.818 1.295a.936.936 0 001.4-1.242C6.5 3.138 5.66 2.687 4.922 2.325a.936.936 0 00-1.252.428z\"></path><path clip-rule=\"evenodd\" d=\"M15.672 21.284c-.17-.036-.356-.075-.546-.117-.7-.152-1.65-.365-2.097-.513l-.033-.011-.032-.012c-.198-.074-.534-.156-1.09-.283l-.103-.023c-.48-.11-1.07-.244-1.63-.413-.578-.176-1.294-.437-1.903-.862-.638-.446-1.364-1.232-1.404-2.412a5.024 5.024 0 01.009-.51 2.716 2.716 0 01-.65-1.24 2.632 2.632 0 01.03-1.275c.083-.317.21-.594.316-.8.036-.07.073-.14.11-.206-.35-.111-.747-.248-1.133-.412-.503-.215-1.218-.57-1.752-1.141a2.798 2.798 0 01-.71-1.327 2.55 2.55 0 01.226-1.68c.604-1.208 1.757-1.635 2.782-1.672.926-.033 1.912.226 2.795.536.804.282 1.955.807 2.933 1.264.322-.529.747-1.126 1.149-1.608l.08-.095.092-.084a3.43 3.43 0 012.06-.887 3.559 3.559 0 011.059.08l.036.008.023.007h.003l.002.001s.002 0-.477 1.786l.479-1.786.208.058.19.102c.964.516 1.238 1.406 1.31 1.876a2.9 2.9 0 01-.008.903l-.003.018v.005l-1.858-.37 1.857.371-.01.054-.3 1.19c-.058.292-.065.459-.062.547a.286.286 0 00.016.107v.001c.013.03.043.095.154.263.043.066.088.131.144.214l.058.084c.08.118.174.257.274.412.623.97.684 1.902.68 2.499v.026l.238.078.103.032.153.049c.076.024.173.056.267.09.11-.202.407-.636.945-.636.702 0 .99.987.99.987.275 1.838-.98 8.013-2.794 9.164-1.386.88-2.413-.427-3.176-2.437zM8.72 12.868c.118-.119.47-.37 1.136-.445a4.337 4.337 0 012.228.365c.623.276 1.053.908 1.233 1.667.088.371.104.731.066 1.025-.04.31-.128.465-.169.511-.05.058-.228.157-.721.053a3.417 3.417 0 01-.764-.266l-.006-.003a.936.936 0 00-.861 1.662h.001l.003.002.008.004.024.012a4.888 4.888 0 00.34.152c.215.086.52.194.866.267.615.13 1.75.23 2.52-.652.37-.424.548-.98.615-1.501a4.789 4.789 0 00-.1-1.697c-.268-1.128-.976-2.362-2.297-2.948a6.208 6.208 0 00-3.195-.513c-.619.07-1.211.242-1.69.504l-.02-.006h-.004c-1.183-.338-3.536-1.01-2.956-2.17.44-.88 1.643-.807 3.275-.234.663.232 1.584.647 2.453 1.051.27.125.534.25.784.367l.974.454c.693-.832.962-1.29 1.2-1.695.163-.278.312-.53.573-.862l.025-.032a9.902 9.902 0 01.146-.18.895.895 0 01.02-.017c.642-.567 1.389-.36 1.389-.36.427.228.318.806.318.806l-.296 1.178c-.284 1.386.03 1.845.547 2.6.09.133.188.275.29.433.412.643.392 1.26.377 1.765-.01.324-.019.602.09.809.224.425 1.06.69 1.61.862.132.042.247.078.333.11l.059.023c-.078.24-.148.489-.218.737-.313 1.103-.623 2.202-1.55 2.53-.632.225-1.263.214-1.71.156-.786-.17-1.716-.379-2.066-.495-.363-.135-.871-.25-1.424-.377-1.316-.3-2.883-.656-3.331-1.462a.975.975 0 01-.125-.447c-.026-.74.234-1.404.234-1.404s-.403.002-.685-.27a.853.853 0 01-.238-.431c-.03-.13-.042-.28-.025-.44.008 0 .012-.008.012-.028 0-.234.234-.702.702-1.17z\"></path><path d=\"M14.077.604a.936.936 0 01.315 1.285c-.355.584-.561 1.181-.786 2.081a.936.936 0 11-1.816-.454c.243-.971.504-1.778 1.002-2.598a.936.936 0 011.285-.314z\"></path></svg>","openrouter":"<svg fill-rule=\"evenodd\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>OpenRouter</title><path d=\"M18.654 3.87a5.087 5.087 0 110 10.174L23.7 19.09c.64.641.187 1.737-.72 1.737H8.48a8.479 8.479 0 010-16.958h10.175zM8.479 7.26a5.087 5.087 0 100 10.176 5.087 5.087 0 000-10.175z\"></path></svg>","groq":"<svg fill-rule=\"evenodd\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>Groq</title><path d=\"M12.036 2c-3.853-.035-7 3-7.036 6.781-.035 3.782 3.055 6.872 6.908 6.907h2.42v-2.566h-2.292c-2.407.028-4.38-1.866-4.408-4.23-.029-2.362 1.901-4.298 4.308-4.326h.1c2.407 0 4.358 1.915 4.365 4.278v6.305c0 2.342-1.944 4.25-4.323 4.279a4.375 4.375 0 01-3.033-1.252l-1.851 1.818A7 7 0 0012.029 22h.092c3.803-.056 6.858-3.083 6.879-6.816v-6.5C18.907 4.963 15.817 2 12.036 2z\"></path></svg>","replicate":"<svg fill-rule=\"evenodd\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>Replicate</title><path d=\"M22 10.552v2.26h-7.932V22H11.54V10.552H22zM22 2v2.264H4.528V22H2V2h20zm0 4.276V8.54H9.296V22H6.768V6.276H22z\"></path></svg>","zhipu":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>Zhipu</title><path d=\"M11.991 23.503a.24.24 0 00-.244.248.24.24 0 00.244.249.24.24 0 00.245-.249.24.24 0 00-.22-.247l-.025-.001zM9.671 5.365a1.697 1.697 0 011.099 2.132l-.071.172-.016.04-.018.054c-.07.16-.104.32-.104.498-.035.71.47 1.279 1.186 1.314h.366c1.309.053 2.338 1.173 2.286 2.523-.052 1.332-1.152 2.38-2.478 2.327h-.174c-.715.018-1.274.64-1.239 1.368 0 .124.018.23.053.337.209.373.54.658.96.8.75.23 1.517-.125 1.9-.782l.018-.035c.402-.64 1.17-.96 1.92-.711.854.284 1.378 1.226 1.099 2.167a1.661 1.661 0 01-2.077 1.102 1.711 1.711 0 01-.907-.711l-.017-.035c-.2-.323-.463-.58-.851-.711l-.056-.018a1.646 1.646 0 00-1.954.746 1.66 1.66 0 01-1.065.764 1.677 1.677 0 01-1.989-1.279c-.209-.906.332-1.83 1.257-2.043a1.51 1.51 0 01.296-.035h.018c.68-.071 1.151-.622 1.116-1.333a1.307 1.307 0 00-.227-.693 2.515 2.515 0 01-.366-1.403 2.39 2.39 0 01.366-1.208c.14-.195.21-.444.227-.693.018-.71-.506-1.261-1.186-1.332l-.07-.018a1.43 1.43 0 01-.299-.07l-.05-.019a1.7 1.7 0 01-1.047-2.114 1.68 1.68 0 012.094-1.101zm-5.575 10.11c.26-.264.639-.367.994-.27.355.096.633.379.728.74.095.362-.007.748-.267 1.013-.402.41-1.053.41-1.455 0a1.062 1.062 0 010-1.482zm14.845-.294c.359-.09.738.024.992.297.254.274.344.665.237 1.025-.107.36-.396.634-.756.718-.551.128-1.1-.22-1.23-.781a1.05 1.05 0 01.757-1.26zm-.064-4.39c.314.32.49.753.49 1.206 0 .452-.176.886-.49 1.206-.315.32-.74.5-1.185.5-.444 0-.87-.18-1.184-.5a1.727 1.727 0 010-2.412 1.654 1.654 0 012.369 0zm-11.243.163c.364.484.447 1.128.218 1.691a1.665 1.665 0 01-2.188.923c-.855-.36-1.26-1.358-.907-2.228a1.68 1.68 0 011.33-1.038c.593-.08 1.183.169 1.547.652zm11.545-4.221c.368 0 .708.2.892.524.184.324.184.724 0 1.048a1.026 1.026 0 01-.892.524c-.568 0-1.03-.47-1.03-1.048 0-.579.462-1.048 1.03-1.048zm-14.358 0c.368 0 .707.2.891.524.184.324.184.724 0 1.048a1.026 1.026 0 01-.891.524c-.569 0-1.03-.47-1.03-1.048 0-.579.461-1.048 1.03-1.048zm10.031-1.475c.925 0 1.675.764 1.675 1.706s-.75 1.705-1.675 1.705-1.674-.763-1.674-1.705c0-.942.75-1.706 1.674-1.706zm-2.626-.684c.362-.082.653-.356.761-.718a1.062 1.062 0 00-.238-1.028 1.017 1.017 0 00-.996-.294c-.547.14-.881.7-.752 1.257.13.558.675.907 1.225.783zm0 16.876c.359-.087.644-.36.75-.72a1.062 1.062 0 00-.237-1.019 1.018 1.018 0 00-.985-.301 1.037 1.037 0 00-.762.717c-.108.361-.017.754.239 1.028.245.263.606.377.953.305l.043-.01zM17.19 3.5a.631.631 0 00.628-.64c0-.355-.279-.64-.628-.64a.631.631 0 00-.628.64c0 .355.28.64.628.64zm-10.38 0a.631.631 0 00.628-.64c0-.355-.28-.64-.628-.64a.631.631 0 00-.628.64c0 .355.279.64.628.64zm-5.182 7.852a.631.631 0 00-.628.64c0 .354.28.639.628.639a.63.63 0 00.627-.606l.001-.034a.62.62 0 00-.628-.64zm5.182 9.13a.631.631 0 00-.628.64c0 .355.279.64.628.64a.631.631 0 00.628-.64c0-.355-.28-.64-.628-.64zm10.38.018a.631.631 0 00-.628.64c0 .355.28.64.628.64a.631.631 0 00.628-.64c0-.355-.279-.64-.628-.64zm5.182-9.148a.631.631 0 00-.628.64c0 .354.279.639.628.639a.631.631 0 00.628-.64c0-.355-.28-.64-.628-.64zm-.384-4.992a.24.24 0 00.244-.249.24.24 0 00-.244-.249.24.24 0 00-.244.249c0 .142.122.249.244.249zM11.991.497a.24.24 0 00.245-.248A.24.24 0 0011.99 0a.24.24 0 00-.244.249c0 .133.108.236.223.247l.021.001zM2.011 6.36a.24.24 0 00.245-.249.24.24 0 00-.244-.249.24.24 0 00-.244.249.24.24 0 00.244.249zm0 11.263a.24.24 0 00-.243.248.24.24 0 00.244.249.24.24 0 00.244-.249.252.252 0 00-.244-.248zm19.995-.018a.24.24 0 00-.245.248.24.24 0 00.245.25.24.24 0 00.244-.25.252.252 0 00-.244-.248z\" fill=\"#3859FF\" fill-rule=\"nonzero\"></path></svg>","minimax":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>Minimax</title><defs><linearGradient id=\"lobe-icons-minimax-_R_0_\" x1=\"0%\" x2=\"100.182%\" y1=\"50.057%\" y2=\"50.057%\"><stop offset=\"0%\" stop-color=\"#E2167E\"></stop><stop offset=\"100%\" stop-color=\"#FE603C\"></stop></linearGradient></defs><path d=\"M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z\" fill=\"url(#lobe-icons-minimax-_R_0_)\" fill-rule=\"nonzero\"></path></svg>","doubao":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>Doubao</title><path d=\"M5.31 15.756c.172-3.75 1.883-5.999 2.549-6.739-3.26 2.058-5.425 5.658-6.358 8.308v1.12C1.501 21.513 4.226 24 7.59 24a6.59 6.59 0 002.2-.375c.353-.12.7-.248 1.039-.378.913-.899 1.65-1.91 2.243-2.992-4.877 2.431-7.974.072-7.763-4.5l.002.001z\" fill=\"#1E37FC\"></path><path d=\"M22.57 10.283c-1.212-.901-4.109-2.404-7.397-2.8.295 3.792.093 8.766-2.1 12.773a12.782 12.782 0 01-2.244 2.992c3.764-1.448 6.746-3.457 8.596-5.219 2.82-2.683 3.353-5.178 3.361-6.66a2.737 2.737 0 00-.216-1.084v-.002z\" fill=\"#37E1BE\"></path><path d=\"M14.303 1.867C12.955.7 11.248 0 9.39 0 7.532 0 5.883.677 4.545 1.807 2.791 3.29 1.627 5.557 1.5 8.125v9.201c.932-2.65 3.097-6.25 6.357-8.307.5-.318 1.025-.595 1.569-.829 1.883-.801 3.878-.932 5.746-.706-.222-2.83-.718-5.002-.87-5.617h.001z\" fill=\"#A569FF\"></path><path d=\"M17.305 4.961a199.47 199.47 0 01-1.08-1.094c-.202-.213-.398-.419-.586-.622l-1.333-1.378c.151.615.648 2.786.869 5.617 3.288.395 6.185 1.898 7.396 2.8-1.306-1.275-3.475-3.487-5.266-5.323z\" fill=\"#1E37FC\"></path></svg>","qianfan":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>Wenxin</title><path d=\"M11.32 1.176a1.4 1.4 0 011.36 0l8.64 4.843c.421.234.68.67.68 1.141v9.68c0 .472-.259.908-.68 1.143l-8.64 4.84a1.4 1.4 0 01-1.36 0l-8.64-4.84A1.31 1.31 0 012 16.84V7.159c0-.471.259-.907.68-1.142l8.64-4.84zm7.42 13.839V8.227L12.002 12 12 19.551l6.059-3.394a1.31 1.31 0 00.68-1.142zM12.68 4.833a1.393 1.393 0 00-1.36 0L5.944 7.846c-.421.235-.68.67-.68 1.142v6.027c0 .47.259.905.68 1.142l2.795 1.566V11.09a1.546 1.546 0 00.221.79 1.527 1.527 0 01-.216-.834l.004-.094.02-.15.018-.084.017-.062.039-.117.062-.142.035-.065.081-.13.094-.122.084-.091.08-.075.125-.1.071-.048.134-.076 5.87-3.29-2.796-1.566z\" fill=\"url(#lobe-icons-wenxin-_R_0_)\"></path><path d=\"M12 11.088c0-.875-.73-1.584-1.631-1.584a1.66 1.66 0 00-.855.237c-.027.016-.055.033-.08.05a2.361 2.361 0 00-.123.093c-.022.02-.045.038-.066.059l-.048.045-.063.067c-.014.016-.028.031-.04.048a2.303 2.303 0 00-.094.125l-.042.069a1.7 1.7 0 00-.07.13l-.036.081a.764.764 0 00-.022.06c-.01.03-.02.058-.028.087l-.017.062a.883.883 0 00-.03.16c-.002.025-.007.05-.008.074a1.527 1.527 0 00.213.929c.302.508.85.792 1.414.792.277 0 .558-.068.814-.212l.815-.457v-.914L12 11.088z\" fill=\"#012F8D\"></path><defs><linearGradient id=\"lobe-icons-wenxin-_R_0_\" x1=\"9.155%\" x2=\"90.531%\" y1=\"75.177%\" y2=\"25.028%\"><stop offset=\"0%\" stop-color=\"#0A51C3\"></stop><stop offset=\"100%\" stop-color=\"#23A4FB\"></stop></linearGradient></defs></svg>","hunyuan":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>Hunyuan</title><circle cx=\"12\" cy=\"12\" fill=\"#0055E9\" r=\"12\"></circle><path d=\"M12 0c.518 0 1.028.033 1.528.096A6.188 6.188 0 0112.12 12.28l-.12.001c-2.99 0-5.242 2.179-5.554 5.11-.223 2.086.353 4.412 2.242 6.146C3.672 22.1 0 17.479 0 12 0 5.373 5.373 0 12 0z\" fill=\"#A8DFF5\"></path><path d=\"M5.286 5a2.438 2.438 0 01.682 3.38c-3.962 5.966-3.215 10.743 2.648 15.136C3.636 22.056 0 17.452 0 12c0-1.787.39-3.482 1.09-5.006.253-.435.525-.872.817-1.311A2.438 2.438 0 015.286 5z\" fill=\"#0055E9\"></path><path d=\"M12.98.04c.272.021.543.053.81.093.583.106 1.117.254 1.538.44 6.638 2.927 8.07 10.052 1.748 15.642a4.125 4.125 0 01-5.822-.358c-1.51-1.706-1.3-4.184.357-5.822.858-.848 3.108-1.223 4.045-2.441 1.257-1.634 2.122-6.009-2.523-7.506L12.98.039z\" fill=\"#00BCFF\"></path><path d=\"M13.528.096A6.187 6.187 0 0112 12.281a5.75 5.75 0 00-1.71.255c.147-.905.595-1.784 1.321-2.501.858-.848 3.108-1.223 4.045-2.441 1.27-1.651 2.14-6.104-2.676-7.554.184.014.367.033.548.056z\" fill=\"#ECECEE\"></path></svg>","stepfun":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>Stepfun</title><path d=\"M22.012 0h1.032v.927H24v.968h-.956V3.78h-1.032V1.896h-1.878v-.97h1.878V0zM2.6 12.371V1.87h.969v10.502h-.97zm10.423.66h10.95v.918h-6.208v9.579h-4.742V13.03zM5.629 3.333v12.356H0v4.51h10.386V8L20.859 8l-.003-4.668-15.227.001z\" fill=\"url(#lobe-icons-stepfun-_R_0_)\" fill-rule=\"evenodd\"></path><defs><linearGradient gradientUnits=\"userSpaceOnUse\" id=\"lobe-icons-stepfun-_R_0_\" x1=\"1.646\" x2=\"18.342\" y1=\"1.916\" y2=\"22.091\"><stop stop-color=\"#01A9FF\"></stop><stop offset=\"1\" stop-color=\"#0160FF\"></stop></linearGradient></defs></svg>","xiaomi":"<svg fill-rule=\"evenodd\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>XiaomiMiMo</title><path d=\"M.958 15.936a.459.459 0 01.459.44v2.729a.46.46 0 01-.918 0v-2.729a.459.459 0 01.459-.44zm4.814-2.035a.46.46 0 01.553.45v4.754a.458.458 0 11-.918 0V15.48L3.74 17.202a.462.462 0 01-.655.016.462.462 0 01-.065-.082L.628 14.67a.459.459 0 01.658-.637l2.124 2.187 2.127-2.188a.46.46 0 01.235-.13zm2.068.004a.46.46 0 01.458.445v4.755a.46.46 0 01-.458.458.459.459 0 01-.458-.458V14.35a.459.459 0 01.458-.445zm1.973 2.014a.46.46 0 01.46.457v2.729a.46.46 0 01-.784.324.46.46 0 01-.134-.324v-2.729a.46.46 0 01.458-.458zm.002-2.045a.458.458 0 01.328.157l2.127 2.19 2.125-2.19a.459.459 0 01.784.318v4.756a.46.46 0 01-.455.458.46.46 0 01-.458-.458V15.48l-1.667 1.723a.46.46 0 01-.65.008l-.005-.005c0-.002-.002-.002-.004-.003l-2.455-2.534a.46.46 0 01-.008-.667.461.461 0 01.338-.128zm6.797 1.206a.46.46 0 01.53.651A1.966 1.966 0 0019.81 18.4a.462.462 0 01.623.18.46.46 0 01-.181.624 2.863 2.863 0 01-1.38.353l-.142-.004a2.88 2.88 0 01-2.393-4.263.461.461 0 01.274-.21zm.864-.931a2.884 2.884 0 013.915 3.914.46.46 0 01-.402.24l-.057-.004a.458.458 0 01-.164-.055.46.46 0 01-.182-.622 1.967 1.967 0 00-2.669-2.67.459.459 0 11-.441-.803zM9.59 6.368c1.481 0 1.696 1.202 1.696 1.654v2.648h-.917v-.432c-.26.346-.792.535-1.36.535-.133 0-1.289-.03-1.384-1.136-.082-.932.675-1.61 2.053-1.61h.691c0-.563-.367-.886-.983-.886-.44.013-.864.174-1.2.458l-.36-.664c.484-.379 1.012-.567 1.764-.567zm4.427.1c1.263 0 2.082.97 2.083 2.15 0 1.181-.824 2.154-2.083 2.154-1.26 0-2.084-.972-2.084-2.152 0-1.18.82-2.153 2.084-2.153zm6.801.015c.68 0 1.202.465 1.197 1.548v2.642H21.1V8.29c0-.312-.002-.98-.63-.98s-.628.667-.628.838v2.524h-.89V8.148c0-.17-.001-.838-.63-.838-.628 0-.628.668-.628.98v2.383h-.917v-4.03h.917V7a1.22 1.22 0 01.947-.516c.398 0 .76.193.982.686a1.321 1.321 0 011.195-.686zm-18.093.872l1.457-1.772H5.32L3.311 8.07l2.14 2.602H4.24L2.725 8.796 1.21 10.672H0L2.138 8.07.13 5.583h1.138l1.458 1.772zm4.149 3.317h-.916V6.644h.916v4.028zm16.99 0h-.916V6.644h.916v4.028zM9.925 8.71c-1.055 0-1.359.412-1.326.742.032.329.324.537.757.537a1.013 1.013 0 001.014-.968l.002-.31h-.447zM14.018 7.3c-.663 0-1.184.487-1.184 1.32 0 .832.52 1.32 1.184 1.32.662 0 1.182-.49 1.182-1.32 0-.832-.52-1.32-1.182-1.32zM6.417 5.001a.568.568 0 01.587.582.588.588 0 01-1.175 0A.57.57 0 016.417 5zm16.991 0a.57.57 0 01.592.582.588.588 0 01-1.174 0 .57.57 0 01.357-.542.572.572 0 01.225-.04z\"></path></svg>","siliconflow":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>SiliconCloud</title><path clip-rule=\"evenodd\" d=\"M22.956 6.521H12.522c-.577 0-1.044.468-1.044 1.044v3.13c0 .577-.466 1.044-1.043 1.044H1.044c-.577 0-1.044.467-1.044 1.044v4.174C0 17.533.467 18 1.044 18h10.434c.577 0 1.044-.467 1.044-1.043v-3.13c0-.578.466-1.044 1.043-1.044h9.391c.577 0 1.044-.467 1.044-1.044V7.565c0-.576-.467-1.044-1.044-1.044z\" fill=\"#6E29F6\" fill-rule=\"evenodd\"></path></svg>","mistral":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>Mistral</title><path d=\"M3.428 3.4h3.429v3.428H3.428V3.4zm13.714 0h3.43v3.428h-3.43V3.4z\" fill=\"gold\"></path><path d=\"M3.428 6.828h6.857v3.429H3.429V6.828zm10.286 0h6.857v3.429h-6.857V6.828z\" fill=\"#FFAF00\"></path><path d=\"M3.428 10.258h17.144v3.428H3.428v-3.428z\" fill=\"#FF8205\"></path><path d=\"M3.428 13.686h3.429v3.428H3.428v-3.428zm6.858 0h3.429v3.428h-3.429v-3.428zm6.856 0h3.43v3.428h-3.43v-3.428z\" fill=\"#FA500F\"></path><path d=\"M0 17.114h10.286v3.429H0v-3.429zm13.714 0H24v3.429H13.714v-3.429z\" fill=\"#E10500\"></path></svg>","cohere":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>Cohere</title><path clip-rule=\"evenodd\" d=\"M8.128 14.099c.592 0 1.77-.033 3.398-.703 1.897-.781 5.672-2.2 8.395-3.656 1.905-1.018 2.74-2.366 2.74-4.18A4.56 4.56 0 0018.1 1H7.549A6.55 6.55 0 001 7.55c0 3.617 2.745 6.549 7.128 6.549z\" fill=\"#39594D\" fill-rule=\"evenodd\"></path><path clip-rule=\"evenodd\" d=\"M9.912 18.61a4.387 4.387 0 012.705-4.052l3.323-1.38c3.361-1.394 7.06 1.076 7.06 4.715a5.104 5.104 0 01-5.105 5.104l-3.597-.001a4.386 4.386 0 01-4.386-4.387z\" fill=\"#D18EE2\" fill-rule=\"evenodd\"></path><path d=\"M4.776 14.962A3.775 3.775 0 001 18.738v.489a3.776 3.776 0 007.551 0v-.49a3.775 3.775 0 00-3.775-3.775z\" fill=\"#FF7759\"></path></svg>","nvidia":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>Nvidia</title><path d=\"M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z\" fill=\"#74B71B\" fill-rule=\"nonzero\"></path></svg>","huggingface":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>HuggingFace</title><path d=\"M2.25 11.535c0-3.407 1.847-6.554 4.844-8.258a9.822 9.822 0 019.687 0c2.997 1.704 4.844 4.851 4.844 8.258 0 5.266-4.337 9.535-9.687 9.535S2.25 16.8 2.25 11.535z\" fill=\"#FF9D0B\"></path><path d=\"M11.938 20.086c4.797 0 8.687-3.829 8.687-8.551 0-4.722-3.89-8.55-8.687-8.55-4.798 0-8.688 3.828-8.688 8.55 0 4.722 3.89 8.55 8.688 8.55z\" fill=\"#FFD21E\"></path><path d=\"M11.875 15.113c2.457 0 3.25-2.156 3.25-3.263 0-.576-.393-.394-1.023-.089-.582.283-1.365.675-2.224.675-1.798 0-3.25-1.693-3.25-.586 0 1.107.79 3.263 3.25 3.263h-.003z\" fill=\"#FF323D\"></path><path d=\"M14.76 9.21c.32.108.445.753.767.585.447-.233.707-.708.659-1.204a1.235 1.235 0 00-.879-1.059 1.262 1.262 0 00-1.33.394c-.322.384-.377.92-.14 1.36.153.283.638-.177.925-.079l-.002.003zm-5.887 0c-.32.108-.448.753-.768.585a1.226 1.226 0 01-.658-1.204c.048-.495.395-.913.878-1.059a1.262 1.262 0 011.33.394c.322.384.377.92.14 1.36-.152.283-.64-.177-.925-.079l.003.003zm1.12 5.34a2.166 2.166 0 011.325-1.106c.07-.02.144.06.219.171l.192.306c.069.1.139.175.209.175.074 0 .15-.074.223-.172l.205-.302c.08-.11.157-.188.234-.165.537.168.986.536 1.25 1.026.932-.724 1.275-1.905 1.275-2.633 0-.508-.306-.426-.81-.19l-.616.296c-.52.24-1.148.48-1.824.48-.676 0-1.302-.24-1.823-.48l-.589-.283c-.52-.248-.838-.342-.838.177 0 .703.32 1.831 1.187 2.56l.18.14z\" fill=\"#3A3B45\"></path><path d=\"M17.812 10.366a.806.806 0 00.813-.8c0-.441-.364-.8-.813-.8a.806.806 0 00-.812.8c0 .442.364.8.812.8zm-11.624 0a.806.806 0 00.812-.8c0-.441-.364-.8-.812-.8a.806.806 0 00-.813.8c0 .442.364.8.813.8zM4.515 13.073c-.405 0-.765.162-1.017.46a1.455 1.455 0 00-.333.925 1.801 1.801 0 00-.485-.074c-.387 0-.737.146-.985.409a1.41 1.41 0 00-.2 1.722 1.302 1.302 0 00-.447.694c-.06.222-.12.69.2 1.166a1.267 1.267 0 00-.093 1.236c.238.533.81.958 1.89 1.405l.24.096c.768.3 1.473.492 1.478.494.89.243 1.808.375 2.732.394 1.465 0 2.513-.443 3.115-1.314.93-1.342.842-2.575-.274-3.763l-.151-.154c-.692-.684-1.155-1.69-1.25-1.912-.195-.655-.71-1.383-1.562-1.383-.46.007-.889.233-1.15.605-.25-.31-.495-.553-.715-.694a1.87 1.87 0 00-.993-.312zm14.97 0c.405 0 .767.162 1.017.46.216.262.333.588.333.925.158-.047.322-.071.487-.074.388 0 .738.146.985.409a1.41 1.41 0 01.2 1.722c.22.178.377.422.445.694.06.222.12.69-.2 1.166.244.37.279.836.093 1.236-.238.533-.81.958-1.889 1.405l-.239.096c-.77.3-1.475.492-1.48.494-.89.243-1.808.375-2.732.394-1.465 0-2.513-.443-3.115-1.314-.93-1.342-.842-2.575.274-3.763l.151-.154c.695-.684 1.157-1.69 1.252-1.912.195-.655.708-1.383 1.56-1.383.46.007.889.233 1.15.605.25-.31.495-.553.718-.694.244-.162.523-.265.814-.3l.176-.012z\" fill=\"#FF9D0B\"></path><path d=\"M9.785 20.132c.688-.994.638-1.74-.305-2.667-.945-.928-1.495-2.288-1.495-2.288s-.205-.788-.672-.714c-.468.074-.81 1.25.17 1.971.977.721-.195 1.21-.573.534-.375-.677-1.405-2.416-1.94-2.751-.532-.332-.907-.148-.782.541.125.687 2.357 2.35 2.14 2.707-.218.362-.983-.42-.983-.42S2.953 14.9 2.43 15.46c-.52.558.398 1.026 1.7 1.803 1.308.778 1.41.985 1.225 1.28-.187.295-3.07-2.1-3.34-1.083-.27 1.011 2.943 1.304 2.745 2.006-.2.7-2.265-1.324-2.685-.537-.425.79 2.913 1.718 2.94 1.725 1.075.276 3.813.859 4.77-.522zm4.432 0c-.687-.994-.64-1.74.305-2.667.943-.928 1.493-2.288 1.493-2.288s.205-.788.675-.714c.465.074.807 1.25-.17 1.971-.98.721.195 1.21.57.534.377-.677 1.407-2.416 1.94-2.751.532-.332.91-.148.782.541-.125.687-2.355 2.35-2.137 2.707.215.362.98-.42.98-.42S21.05 14.9 21.57 15.46c.52.558-.395 1.026-1.7 1.803-1.308.778-1.408.985-1.225 1.28.187.295 3.07-2.1 3.34-1.083.27 1.011-2.94 1.304-2.743 2.006.2.7 2.263-1.324 2.685-.537.423.79-2.912 1.718-2.94 1.725-1.077.276-3.815.859-4.77-.522z\" fill=\"#FFD21E\"></path></svg>","perplexity":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#344054\"><title>Perplexity</title><path d=\"M19.785 0v7.272H22.5V17.62h-2.935V24l-7.037-6.194v6.145h-1.091v-6.152L4.392 24v-6.465H1.5V7.188h2.884V0l7.053 6.494V.19h1.09v6.49L19.786 0zm-7.257 9.044v7.319l5.946 5.234V14.44l-5.946-5.397zm-1.099-.08l-5.946 5.398v7.235l5.946-5.234V8.965zm8.136 7.58h1.844V8.349H13.46l6.105 5.54v2.655zm-8.982-8.28H2.59v8.195h1.8v-2.576l6.192-5.62zM5.475 2.476v4.71h5.115l-5.115-4.71zm13.219 0l-5.115 4.71h5.115v-4.71z\" fill=\"#22B8CD\" fill-rule=\"nonzero\"></path></svg>","drive.google.com":"<svg role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#4285F4\"><title>Google Drive</title><path d=\"M12.01 1.485c-2.082 0-3.754.02-3.743.047.01.02 1.708 3.001 3.774 6.62l3.76 6.574h3.76c2.081 0 3.753-.02 3.742-.047-.005-.02-1.708-3.001-3.775-6.62l-3.76-6.574zm-4.76 1.73a789.828 789.861 0 0 0-3.63 6.319L0 15.868l1.89 3.298 1.885 3.297 3.62-6.335 3.618-6.33-1.88-3.287C8.1 4.704 7.255 3.22 7.25 3.214zm2.259 12.653-.203.348c-.114.198-.96 1.672-1.88 3.287a423.93 423.948 0 0 1-1.698 2.97c-.01.026 3.24.042 7.222.042h7.244l1.796-3.157c.992-1.734 1.85-3.23 1.906-3.323l.104-.167h-7.249z\"/></svg>","mail.google.com":"<svg role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#EA4335\"><title>Gmail</title><path d=\"M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z\"/></svg>","www.notion.so":"<svg role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#111111\"><title>Notion</title><path d=\"M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z\"/></svg>","gitlab.com":"<svg role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#FC6D26\"><title>GitLab</title><path d=\"m23.6004 9.5927-.0337-.0862L20.3.9814a.851.851 0 0 0-.3362-.405.8748.8748 0 0 0-.9997.0539.8748.8748 0 0 0-.29.4399l-2.2055 6.748H7.5375l-2.2057-6.748a.8573.8573 0 0 0-.29-.4412.8748.8748 0 0 0-.9997-.0537.8585.8585 0 0 0-.3362.4049L.4332 9.5015l-.0325.0862a6.0657 6.0657 0 0 0 2.0119 7.0105l.0113.0087.03.0213 4.976 3.7264 2.462 1.8633 1.4995 1.1321a1.0085 1.0085 0 0 0 1.2197 0l1.4995-1.1321 2.4619-1.8633 5.006-3.7489.0125-.01a6.0682 6.0682 0 0 0 2.0094-7.003z\"/></svg>","figma.com":"<svg role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#F24E1E\"><title>Figma</title><path d=\"M15.852 8.981h-4.588V0h4.588c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.491-4.49 4.491zM12.735 7.51h3.117c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-3.117V7.51zm0 1.471H8.148c-2.476 0-4.49-2.014-4.49-4.49S5.672 0 8.148 0h4.588v8.981zm-4.587-7.51c-1.665 0-3.019 1.355-3.019 3.019s1.354 3.02 3.019 3.02h3.117V1.471H8.148zm4.587 15.019H8.148c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h4.588v8.98zM8.148 8.981c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h3.117V8.981H8.148zM8.172 24c-2.489 0-4.515-2.014-4.515-4.49s2.014-4.49 4.49-4.49h4.588v4.441c0 2.503-2.047 4.539-4.563 4.539zm-.024-7.51a3.023 3.023 0 0 0-3.019 3.019c0 1.665 1.365 3.019 3.044 3.019 1.705 0 3.093-1.376 3.093-3.068v-2.97H8.148zm7.704 0h-.098c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h.098c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.49-4.49 4.49zm-.097-7.509c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h.098c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-.098z\"/></svg>","calendar.google.com":"<svg role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#4285F4\"><title>Google Calendar</title><path d=\"M18.316 5.684H24v12.632h-5.684V5.684zM5.684 24h12.632v-5.684H5.684V24zM18.316 5.684V0H1.895A1.894 1.894 0 0 0 0 1.895v16.421h5.684V5.684h12.632zm-7.207 6.25v-.065c.272-.144.5-.349.687-.617s.279-.595.279-.982c0-.379-.099-.72-.3-1.025a2.05 2.05 0 0 0-.832-.714 2.703 2.703 0 0 0-1.197-.257c-.6 0-1.094.156-1.481.467-.386.311-.65.671-.793 1.078l1.085.452c.086-.249.224-.461.413-.633.189-.172.445-.257.767-.257.33 0 .602.088.816.264a.86.86 0 0 1 .322.703c0 .33-.12.589-.36.778-.24.19-.535.284-.886.284h-.567v1.085h.633c.407 0 .748.109 1.02.327.272.218.407.499.407.843 0 .336-.129.614-.387.832s-.565.327-.924.327c-.351 0-.651-.103-.897-.311-.248-.208-.422-.502-.521-.881l-1.096.452c.178.616.505 1.082.977 1.401.472.319.984.478 1.538.477a2.84 2.84 0 0 0 1.293-.291c.382-.193.684-.458.902-.794.218-.336.327-.72.327-1.149 0-.429-.115-.797-.344-1.105a2.067 2.067 0 0 0-.881-.689zm2.093-1.931l.602.913L15 10.045v5.744h1.187V8.446h-.827l-2.158 1.557zM22.105 0h-3.289v5.184H24V1.895A1.894 1.894 0 0 0 22.105 0zm-3.289 23.5l4.684-4.684h-4.684V23.5zM0 22.105C0 23.152.848 24 1.895 24h3.289v-5.184H0v3.289z\"/></svg>","docs.google.com":"<svg role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#4285F4\"><title>Google Docs</title><path d=\"M14.727 6.727H14V0H4.91c-.905 0-1.637.732-1.637 1.636v20.728c0 .904.732 1.636 1.636 1.636h14.182c.904 0 1.636-.732 1.636-1.636V6.727h-6zm-.545 10.455H7.09v-1.364h7.09v1.364zm2.727-3.273H7.091v-1.364h9.818v1.364zm0-3.273H7.091V9.273h9.818v1.363zM14.727 6h6l-6-6v6z\"/></svg>","sheets.google.com":"<svg role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#34A853\"><title>Google Sheets</title><path d=\"M11.318 12.545H7.91v-1.909h3.41v1.91zM14.728 0v6h6l-6-6zm1.363 10.636h-3.41v1.91h3.41v-1.91zm0 3.273h-3.41v1.91h3.41v-1.91zM20.727 6.5v15.864c0 .904-.732 1.636-1.636 1.636H4.909a1.636 1.636 0 0 1-1.636-1.636V1.636C3.273.732 4.005 0 4.909 0h9.318v6.5h6.5zm-3.273 2.773H6.545v7.909h10.91v-7.91zm-6.136 4.636H7.91v1.91h3.41v-1.91z\"/></svg>","vercel.com":"<svg role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#000000\"><title>Vercel</title><path d=\"m12 1.608 12 20.784H0Z\"/></svg>","railway.com":"<svg role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#0B0D0E\"><title>Railway</title><path d=\"M.113 10.27A13.026 13.026 0 000 11.48h18.23c-.064-.125-.15-.237-.235-.347-3.117-4.027-4.793-3.677-7.19-3.78-.8-.034-1.34-.048-4.524-.048-1.704 0-3.555.005-5.358.01-.234.63-.459 1.24-.567 1.737h9.342v1.216H.113v.002zm18.26 2.426H.009c.02.326.05.645.094.961h16.955c.754 0 1.179-.429 1.315-.96zm-17.318 4.28s2.81 6.902 10.93 7.024c4.855 0 9.027-2.883 10.92-7.024H1.056zM11.988 0C7.5 0 3.593 2.466 1.531 6.108l4.75-.005v-.002c3.71 0 3.849.016 4.573.047l.448.016c1.563.052 3.485.22 4.996 1.364.82.621 2.007 1.99 2.712 2.965.654.902.842 1.94.396 2.934-.408.914-1.289 1.458-2.353 1.458H.391s.099.42.249.886h22.748A12.026 12.026 0 0024 12.005C24 5.377 18.621 0 11.988 0z\"/></svg>","telegram.org":"<svg role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"#26A5E4\"><title>Telegram</title><path d=\"M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z\"/></svg>"});
function bundledBrandURL(key){const svg=BUNDLED_BRAND_SVGS[key];return typeof svg==="string"?"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg):""}
function compactBrand(domain,name){return brandMark(bundledBrandURL(domain)||(domain?"/tool-icons/v1/"+encodeURIComponent(domain):""),name)}
// Reuse first-party icons from the same-origin official-site icon cache.
const CONNECTOR_BRANDS=Object.freeze({"github":"github.com","gitlab":"gitlab.com","supabase":"supabase.com","cloudflare":"developers.cloudflare.com","google ads":"ads.google.com","google workspace":"workspace.google.com","google drive":"drive.google.com","gmail":"mail.google.com","google calendar":"calendar.google.com","google docs":"docs.google.com","google sheets":"sheets.google.com","notion":"www.notion.so","slack":"slack.com","linear":"linear.app","figma":"figma.com","dropbox":"dropbox.com","vercel":"vercel.com","railway":"railway.com","discord":"discord.com","telegram":"telegram.org","microsoft":"microsoft.com","onedrive":"onedrive.live.com","canva":"canva.com","salesforce":"salesforce.com","hubspot":"hubspot.com","stripe":"stripe.com","airtable":"airtable.com","asana":"asana.com","trello":"trello.com","zoom":"zoom.us","shopify":"shopify.com","monday":"monday.com","atlassian":"atlassian.com","jira":"atlassian.com","google contacts":"contacts.google.com","wps":"wps.com"});
function connectorBrand(name){const n=String(name||"").trim().toLowerCase().replace(/[_-]+/g," ");const key=Object.keys(CONNECTOR_BRANDS).sort((a,b)=>b.length-a.length).find(k=>n===k||n.startsWith(k+" ")||n.startsWith(k+"."));return key?compactBrand(CONNECTOR_BRANDS[key],name):skillIconMark("plug")}
function githubBrand(){return compactBrand("github.com","GitHub")}
function deepLinkBrand(kind){return kind==="supabase"?compactBrand("supabase.com","Supabase"):compactBrand("developers.cloudflare.com","Cloudflare")}
function brandHeading(label,mark){const heading=node("span","brand-inline-heading");heading.append(mark,node("span","",label));return heading}
function setBrandSlot(el,mark,key){if(!el||el.dataset.brandKey===key)return;el.dataset.brandKey=key;el.replaceChildren(mark)}
function syncRepoBrand(){const b=$("chatRepoButton");if(!b||b.dataset.brandKey==="github")return;b.dataset.brandKey="github";b.firstElementChild.replaceWith(githubBrand())}
const LOCAL_BRANDS={openai:"openai",claude:"claude-color",gemini:"gemini-color",grok:"grok",deepseek:"deepseek-color",qwen:"qwen-color",kimi:"kimi-color",meta:"metaai-color"};
// Directly sourced provider marks, stored locally to avoid slow or missing upstream icons.
const HALL_BRAND_HOSTS=Object.freeze({"aionlabs.ai":"site-aion","api.aionlabs.ai":"site-aion","liquid.ai":"liquidai","www.liquid.ai":"liquidai","meta.ai":"meta","www.meta.ai":"meta","about.meta.com":"meta"});
const OFFICIAL_MODEL_MARKS=Object.freeze({
 // https://kado.so/icon.svg?icon.378y0n8qur4cl.svg (official favicon; local artwork)
 "site-kado":"data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjI4IiBoZWlnaHQ9IjYyOCIgdmlld0JveD0iMCAwIDYyOCA2MjgiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CiAgPHJlY3Qgd2lkdGg9IjYyOCIgaGVpZ2h0PSI2MjgiIHJ4PSIxMjQiIGZpbGw9IiNGQUY5RjYiLz4KICA8cGF0aCBkPSJNMTkwLjc3NiA0MTAuNDE4TDE5MC41OTggMzMyLjgyNUgyMDAuODk2TDI5OC45MDggMjIzLjI3M0gzNzQuMDE0TDI1My40NTMgMzU3LjUwNkgyNDAuMTM2TDE5MC43NzYgNDEwLjQxOFpNMTMyLjE4MiA0OTZWMTMyLjM2NEgxOTYuNDU3VjQ5NkgxMzIuMTgyWk0zMDMuMzQ3IDQ5NkwyMTQuNTY4IDM3MS44ODhMMjU3Ljg5MiAzMjYuNjExTDM4MC4yMjkgNDk2SDMwMy4zNDdaIiBmaWxsPSIjMTQxMzBGIi8+CiAgPHBhdGggZD0iTTQ1Ni40NDUgNDk5LjkwNkM0NDUuNjczIDQ5OS45MDYgNDM2LjQ0IDQ5Ni4xMTggNDI4Ljc0NiA0ODguNTQzQzQyMS4wNTIgNDgwLjk2NyA0MTcuMjY0IDQ3MS43MzQgNDE3LjM4MiA0NjAuODQ0QzQxNy4yNjQgNDUwLjE5IDQyMS4wNTIgNDQxLjA3NiA0MjguNzQ2IDQzMy41QzQzNi40NCA0MjUuOTI0IDQ0NS42NzMgNDIyLjEzNiA0NTYuNDQ1IDQyMi4xMzZDNDY2Ljg2MiA0MjIuMTM2IDQ3NS45MTcgNDI1LjkyNCA0ODMuNjExIDQzMy41QzQ5MS40MjQgNDQxLjA3NiA0OTUuMzg5IDQ1MC4xOSA0OTUuNTA3IDQ2MC44NDRDNDk1LjM4OSA0NjguMDY0IDQ5My40OTUgNDc0LjYzNCA0ODkuODI2IDQ4MC41NTNDNDg2LjI3NSA0ODYuNDcxIDQ4MS41NCA0OTEuMjA2IDQ3NS42MjEgNDk0Ljc1N0M0NjkuODIxIDQ5OC4xOSA0NjMuNDI5IDQ5OS45MDYgNDU2LjQ0NSA0OTkuOTA2WiIgZmlsbD0iIzVCM0RGNSIvPgo8L3N2Zz4K",
 // https://api.aionlabs.ai/static/images/favicons/favicon.899794a8a01e.ico
 "site-aion":"data:image/png;base64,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",
 // https://www.liquid.ai/icon1.png?icon1.1squsv16wkm-_.png
 "liquidai":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAADK0lEQVR4AaSXSchOURjHr5koQ6YM2ZlKho2ykCzIkLKQpEgoCrEwZcgYmclCEZKFITaWRCmhzGVBIWOmBZIh4+/f+933e+/zPudO39f/9z3nPme4zz33nuect3nUtL+RdJ8BpdWUANR3P3feAe2hlDRIqY50mgmagT7YFVBKZQPowN22QazlFPpBYZUNYBV36g2x2lHQq8AUU5kAWnOLJWA1DcdoKKSyARxx7tIM3z5oAblVNIAxjHwYNsEHsBqOYw7kVpEA9GR6wumMPgTWgactODtCLhUJYB4jDoV4qo9Svg9WPXCshVzKG0AnRtsMsUZQmAVL4R9Y6SPtb53edd4A1tO5G9RqKxd34DxYaaXstk7vOk8AA+m4CKy649BTKgn9oGw1Gcd4SFWeAPYwQiuwOo3jFjyD0NPupc7ri7uirAAm0mwCWH3DsRJibafwGqwG4VgIQaUFoMj19F7nnThfQKyvFFaDpw04u4KrtAAW02MAWL3E4eX9k/hvgFVnHEpcmHqFAtAXH0o0mnq9AjualqOW5V9bwfV8UPLCJBUKQNlMaz/ZOoqu4TgFId2kQjOBSaglV8qimKS8AIbRZC542ohTT4oJKtRmLD2mQkJeAIpUeT/RkIufcAWy9JQGj8DTLpxtoSobQE9qRoGnzzh/Qx59NI0U/Fl8+rB/YauyAbyl5iB46oJTRzFMpuLj2W1a6qa9Gux77B+oygagCi0Zb6/Xh1T3DtXBoPSsp9XOqdlUgjpGmyfwBRLyAvhEi9AS1AYUTCr0kx7z7wToYPIKq81qCvYQqA7TKC8A1erI5e31fam8DEqxmIT0ijTdmvZ71CgnKJ9QjN7xr3Y757KiUAB6T8sqTer+K6E8wHsBdDrCRJrqhxQOgM4KmIQ0o/qIE05dhAJQnZbcORUc9D1oOV2kbjZoVrSCKNbpLh6dnjD1SgtArUN7vVaK9nv9PjhOwzbgSUlLr0Iz6tVHWQFor6/dEbWGFzDSGtDsKECKQZ2h5ioElRWAOuon2BsKSi7jsJfgOkyCNH2nUhsXJqw8AWiv14lYP0R1ItaGMzg8ZLVGafd59SpQ+A8AAP//CoEbrAAAAAZJREFUAwDzXHtSDrmVFgAAAABJRU5ErkJggg==",
 // Meta company brand page’s own transparent mark.
 // https://static.xx.fbcdn.net/rsrc.php/yf/r/-7pQO6hUGK_.svg
 meta:"data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEwLjUxMTkgNi4wMzEyNUMxMC41MDIzIDYuMDMxMjUgMTAuNDkyNyA2LjAzMTI4IDEwLjQ4MzEgNi4wMzEzM0wxMC40NDM2IDkuMjg5OTVDMTAuNDUyNiA5LjI4OTg2IDEwLjQ2MTYgOS4yODk3OCAxMC40NzA3IDkuMjg5NzhIMTAuNDcwN0MxMi42MTU2IDkuMjg5NzggMTQuMjc5MiAxMC45ODA5IDE3Ljg5NTIgMTcuMDcxN0wxOC4xMTU3IDE3LjQ0MjVMMTguMTMwMSAxNy40NjY4TDIwLjE1NDMgMTQuNDI5N0wyMC4xNDAzIDE0LjQwNjJDMTkuNjYzOSAxMy42MzE1IDE5LjIwNjIgMTIuOTE4NiAxOC43NjczIDEyLjI2NzdDMTguMjU4MyAxMS41MTM1IDE3Ljc3MTUgMTAuODM5NyAxNy4yOTkxIDEwLjIzODJDMTQuOTA3IDcuMTkyNDYgMTIuOTA2IDYuMDMxMjUgMTAuNTExOSA2LjAzMTI1WiIgZmlsbD0idXJsKCNwYWludDBfbGluZWFyKSIvPgo8cGF0aCBkPSJNMTAuNDgzMiA2LjAzMTMzQzguMDc3NTggNi4wNDM3MSA1Ljk1MDgxIDcuNTk5MyA0LjQxNTEgOS45Nzk2OEM0LjQxMDYgOS45ODY2NSA0LjQwNjExIDkuOTkzNjMgNC40MDE2MSAxMC4wMDA2TDcuMjIwNTkgMTEuNTM0OUM3LjIyNTE2IDExLjUyOCA3LjIyOTc2IDExLjUyMTEgNy4yMzQzNiAxMS41MTQyQzguMTMxMTIgMTAuMTY0IDkuMjQ3MTEgOS4zMDI3NyAxMC40NDM4IDkuMjg5OTVDMTAuNDUyOCA5LjI4OTg2IDEwLjQ2MTggOS4yODk3OCAxMC40NzA5IDkuMjg5NzhMMTAuNTEyMSA2LjAzMTI1QzEwLjUwMjUgNi4wMzEyNSAxMC40OTI5IDYuMDMxMjggMTAuNDgzMiA2LjAzMTMzWiIgZmlsbD0idXJsKCNwYWludDFfbGluZWFyKSIvPgo8cGF0aCBkPSJNNC40MTUzNSA5Ljk4MDQ3QzQuNDEwODYgOS45ODc0NCA0LjQwNjM2IDkuOTk0NDIgNC40MDE4NyAxMC4wMDE0QzMuMzkyNzMgMTEuNTcyMyAyLjY0MDQ2IDEzLjUgMi4yMzM5IDE1LjU3OTZDMi4yMzIxNCAxNS41ODg2IDIuMjMwMzkgMTUuNTk3NiAyLjIyODY0IDE1LjYwNjZMNS4zOTU2NCAxNi4zNTM4QzUuMzk3MyAxNi4zNDQ4IDUuMzk4OTYgMTYuMzM1OCA1LjQwMDYzIDE2LjMyNjdDNS43MzkxNCAxNC40OTkxIDYuMzgzNjMgMTIuODA0MSA3LjIyMDgzIDExLjUzNTdDNy4yMjU0IDExLjUyODggNy4yMyAxMS41MjE5IDcuMjM0NiAxMS41MTVMNC40MTUzNSA5Ljk4MDQ3WiIgZmlsbD0idXJsKCNwYWludDJfbGluZWFyKSIvPgo8cGF0aCBkPSJNNS40MDA0NiAxNi4zMjUzTDIuMjMzNzMgMTUuNTc4MUMyLjIzMTk3IDE1LjU4NzEgMi4yMzAyMSAxNS41OTYxIDIuMjI4NDYgMTUuNjA1MkMyLjAwNjc3IDE2Ljc0ODggMS44OTM5OSAxNy45MTEgMS44OTE2MiAxOS4wNzU5QzEuODkxNjEgMTkuMDg1MyAxLjg5MTYgMTkuMDk0OCAxLjg5MTYgMTkuMTA0Mkw1LjEzOTQ5IDE5LjM5NDdDNS4xMzkyMyAxOS4zODUzIDUuMTM4OTYgMTkuMzc2IDUuMTM4NzQgMTkuMzY2NUM1LjEzNzE1IDE5LjI5ODkgNS4xMzYzNCAxOS4yMzA0IDUuMTM2MzEgMTkuMTYxQzUuMTM3OTMgMTguMjE4OSA1LjIyNDY3IDE3LjI3ODkgNS4zOTU0NyAxNi4zNTI0QzUuMzk3MTIgMTYuMzQzNCA1LjM5ODc5IDE2LjMzNDMgNS40MDA0NiAxNi4zMjUzWiIgZmlsbD0idXJsKCNwYWludDNfbGluZWFyKSIvPgo8cGF0aCBkPSJNNS4yMzgyOCAyMC40MDgzQzUuMTgwMDIgMjAuMDczNSA1LjE0NyAxOS43MzQ4IDUuMTM5NDkgMTkuMzk1QzUuMTM5MjMgMTkuMzg1NSA1LjEzODk2IDE5LjM3NjIgNS4xMzg3NCAxOS4zNjY3TDEuODkxNjIgMTkuMDc2MkMxLjg5MTYxIDE5LjA4NTYgMS44OTE2IDE5LjA5NSAxLjg5MTYgMTkuMTA0NFYxOS4xMDYzQzEuODkxNiAxOS44MzEzIDEuOTUyMDcgMjAuNTEwMSAyLjA2OTU4IDIxLjEzNzNDMi4wNzEyNyAyMS4xNDYzIDIuMDcyOTQgMjEuMTU1MiAyLjA3NDY3IDIxLjE2NDNMNS4yNDMxOSAyMC40MzU0QzUuMjQxNTIgMjAuNDI2NCA1LjIzOTkgMjAuNDE3NCA1LjIzODI4IDIwLjQwODNaIiBmaWxsPSJ1cmwoI3BhaW50NF9saW5lYXIpIi8+CjxwYXRoIGQ9Ik01Ljk3Nzg4IDIyLjA4NzNDNS42MjQ0NiAyMS43MDE1IDUuMzc0MzMgMjEuMTQ1IDUuMjQyODMgMjAuNDMzNEM1LjI0MTE3IDIwLjQyNDQgNS4yMzk1NSAyMC40MTUzIDUuMjM3OTMgMjAuNDA2MkwyLjA2OTIxIDIxLjEzNTJDMi4wNzA5MSAyMS4xNDQzIDIuMDcyNTggMjEuMTUzMiAyLjA3NDMxIDIxLjE2MjJDMi4zMTM4MSAyMi40MTk3IDIuNzgzNTIgMjMuNDY3NyAzLjQ1NjE4IDI0LjI2MDVDMy40NjIxNiAyNC4yNjc2IDMuNDY4MTYgMjQuMjc0NiAzLjQ3NDE4IDI0LjI4MTZMNS45OTY3NiAyMi4xMDc2QzUuOTkwNDUgMjIuMTAwOSA1Ljk4NDEzIDIyLjA5NDEgNS45Nzc4OCAyMi4wODczWiIgZmlsbD0idXJsKCNwYWludDVfbGluZWFyKSIvPgo8cGF0aCBkPSJNMTUuMzY1OSAxMy4wNzQyQzEzLjQ1NjUgMTYuMDAzIDEyLjI5OTcgMTcuODQgMTIuMjk5NyAxNy44NEM5Ljc1NjEzIDIxLjgyNzMgOC44NzYxOSAyMi43MjA5IDcuNDYwMDQgMjIuNzIwOUM2Ljg2OTEyIDIyLjcyMDkgNi4zNzU0NSAyMi41MTA1IDUuOTk3MjQgMjIuMTA4M0M1Ljk5MDk0IDIyLjEwMTYgNS45ODQ2MiAyMi4wOTQ4IDUuOTc4MzcgMjIuMDg4TDMuNDU2NjcgMjQuMjYxM0MzLjQ2MjY1IDI0LjI2ODMgMy40Njg2NSAyNC4yNzU0IDMuNDc0NjcgMjQuMjgyNEM0LjQwMzQ2IDI1LjM2NSA1LjcxNDQ2IDI1Ljk2NTcgNy4zMzYzIDI1Ljk2NTdDOS43OTAwNSAyNS45NjU3IDExLjU1NDggMjQuODA4OSAxNC42OTIxIDE5LjMyNDlDMTQuNjkyMSAxOS4zMjQ5IDE1Ljk5OTkgMTcuMDE1NSAxNi44OTk1IDE1LjQyNDZDMTYuMzQyMiAxNC41MjQ4IDE1LjgzNTEgMTMuNzQ1OSAxNS4zNjU5IDEzLjA3NDJaIiBmaWxsPSIjMDA4MkZCIi8+CjxwYXRoIGQ9Ik0xOC43Njk2IDguNDUzMTJDMTguNzYzMSA4LjQ1OTk2IDE4Ljc1NjYgOC40NjY5NCAxOC43NTAxIDguNDczNzlDMTguMjQ4NyA5LjAwODA0IDE3Ljc2NzUgOS42MDQ2NiAxNy4yOTkzIDEwLjIzNzdDMTcuNzcxNyAxMC44MzkyIDE4LjI1OTQgMTEuNTE0MyAxOC43Njg1IDEyLjI2ODRDMTkuMzY4NCAxMS4zNDI1IDE5LjkyODQgMTAuNTkyNSAyMC40NzczIDEwLjAxNzdDMjAuNDgzOCAxMC4wMTA5IDIwLjQ5MDIgMTAuMDA0MyAyMC40OTY3IDkuOTk3NDlMMTguNzY5NiA4LjQ1MzEyWiIgZmlsbD0idXJsKCNwYWludDZfbGluZWFyKSIvPgo8cGF0aCBkPSJNMjguMDM5MiA4LjE2NTk2QzI2LjcwNzYgNi44MjA2MyAyNS4xMTk3IDYuMDMxMjUgMjMuNDIyMyA2LjAzMTI1QzIxLjYzMjQgNi4wMzEyNSAyMC4xMjY5IDcuMDEyMDkgMTguNzY4OSA4LjQ1MzA2QzE4Ljc2MjUgOC40NTk4OSAxOC43NTU5IDguNDY2ODggMTguNzQ5NSA4LjQ3MzczTDIwLjQ3NjcgMTAuMDE3NkMyMC40ODMyIDEwLjAxMDggMjAuNDg5NiAxMC4wMDQyIDIwLjQ5NjEgOS45OTc0MkMyMS4zOTA2IDkuMDY2OTIgMjIuMjU2NCA4LjYwMjMzIDIzLjIxNjEgOC42MDIzM0gyMy4yMTYxQzI0LjI0OSA4LjYwMjMzIDI1LjIxNjEgOS4wODg1OSAyNi4wNTM2IDkuOTQxMDZDMjYuMDYwMSA5Ljk0Nzc0IDI2LjA2NjYgOS45NTQzNiAyNi4wNzMyIDkuOTYxMDlMMjguMDU5IDguMTg1OTlDMjguMDUyNCA4LjE3OTI4IDI4LjA0NTggOC4xNzI2NCAyOC4wMzkyIDguMTY1OTZaIiBmaWxsPSIjMDA4MkZCIi8+CjxwYXRoIGQ9Ik0zMS44ODk1IDE4LjY0NzhDMzEuODE0OSAxNC4zMjgyIDMwLjMwMzQgMTAuNDY2NSAyOC4wNTk3IDguMTg2MDRDMjguMDUzIDguMTc5MzMgMjguMDQ2NCA4LjE3MjcgMjguMDM5OCA4LjE2NjAyTDI2LjA1NDIgOS45NDExMUMyNi4wNjA4IDkuOTQ3NzkgMjYuMDY3MyA5Ljk1NDQxIDI2LjA3MzggOS45NjExNEMyNy43NjE3IDExLjY5NSAyOC45MTk1IDE0LjkxOTkgMjkuMDI0OCAxOC42NDY4QzI5LjAyNSAxOC42NTYyIDI5LjAyNTMgMTguNjY1NiAyOS4wMjU2IDE4LjY3NUwzMS44OSAxOC42NzU5QzMxLjg4OTggMTguNjY2NSAzMS44ODk3IDE4LjY1NzIgMzEuODg5NSAxOC42NDc4WiIgZmlsbD0idXJsKCNwYWludDdfbGluZWFyKSIvPgo8cGF0aCBkPSJNMzEuODg5MiAxOC42NzU2QzMxLjg4OTEgMTguNjY2MiAzMS44ODg5IDE4LjY1NjggMzEuODg4OCAxOC42NDc0TDI5LjAyNCAxOC42NDY1QzI5LjAyNDMgMTguNjU1OSAyOS4wMjQ2IDE4LjY2NTIgMjkuMDI0OCAxOC42NzQ2QzI5LjAyOTUgMTguODQ5NiAyOS4wMzE4IDE5LjAyNTUgMjkuMDMxOCAxOS4yMDI2QzI5LjAzMTggMjAuMjE4NyAyOC44ODAxIDIxLjA0MDEgMjguNTcxNCAyMS42MzMxQzI4LjU2NjggMjEuNjQxOSAyOC41NjIxIDIxLjY1MDggMjguNTU3NSAyMS42NTk1TDMwLjY5MzQgMjMuODgwOEMzMC42OTg3IDIzLjg3MjggMzAuNzAzOSAyMy44NjQ3IDMwLjcwOTEgMjMuODU2NkMzMS40ODQ1IDIyLjY2MDIgMzEuODkxNiAyMC45OTgxIDMxLjg5MTYgMTguOTgyNkMzMS44OTE2IDE4Ljg4IDMxLjg5MDggMTguNzc3NiAzMS44ODkyIDE4LjY3NTZaIiBmaWxsPSJ1cmwoI3BhaW50OF9saW5lYXIpIi8+CjxwYXRoIGQ9Ik0yOC41NzE1IDIxLjYzMjhDMjguNTY2OSAyMS42NDE2IDI4LjU2MjIgMjEuNjUwNCAyOC41NTc2IDIxLjY1OTFDMjguMjkwNCAyMi4xNTkgMjcuOTA5MiAyMi40OTI0IDI3LjQxMDggMjIuNjM4MkwyOC4zODQ1IDI1LjcwNjhDMjguNTEzNCAyNS42NjMgMjguNjM4OSAyNS42MTM5IDI4Ljc2MTEgMjUuNTU5M0MyOC43OTc1IDI1LjU0MzEgMjguODMzNyAyNS41MjY0IDI4Ljg2OTYgMjUuNTA5MkMyOC44OTAzIDI1LjQ5OTMgMjguOTEwOSAyNS40ODkyIDI4LjkzMTQgMjUuNDc5QzI5LjU3NTIgMjUuMTU4MSAzMC4xMTkzIDI0LjY4NDkgMzAuNTU5MyAyNC4wNzUxQzMwLjU4NjIgMjQuMDM3OCAzMC42MTI4IDI0LjAwMDMgMzAuNjM4OSAyMy45NjIxQzMwLjY1NzMgMjMuOTM1MSAzMC42NzU1IDIzLjkwNzkgMzAuNjkzNCAyMy44ODA1QzMwLjY5ODcgMjMuODcyNSAzMC43MDM5IDIzLjg2NDQgMzAuNzA5MiAyMy44NTYzTDI4LjU3MTUgMjEuNjMyOFoiIGZpbGw9InVybCgjcGFpbnQ5X2xpbmVhcikiLz4KPHBhdGggZD0iTTI2Ljc5MTMgMjIuNzIzNEMyNi40NjQ4IDIyLjcyMzQgMjYuMTc2NyAyMi42NzQ4IDI1Ljg5NDggMjIuNTQ4OEwyNC44OTc4IDI1LjY5MDVDMjUuNDU4MiAyNS44ODE5IDI2LjA1NTkgMjUuOTY4MiAyNi43MjI1IDI1Ljk2ODJDMjcuMzM2NyAyNS45NjgyIDI3LjkwMDUgMjUuODc2MiAyOC40MTE2IDI1LjY5OTFMMjcuNDM4MSAyMi42MzE1QzI3LjIyODMgMjIuNjk0NCAyNy4wMTAzIDIyLjcyNTQgMjYuNzkxMyAyMi43MjM0VjIyLjcyMzRaIiBmaWxsPSJ1cmwoI3BhaW50MTBfbGluZWFyKSIvPgo8cGF0aCBkPSJNMjQuNzk1OSAyMS42NDY0QzI0Ljc4OTcgMjEuNjM5MyAyNC43ODM2IDIxLjYzMjIgMjQuNzc3NCAyMS42MjVMMjIuNDgzNCAyNC4wMTA4QzIyLjQ4OTggMjQuMDE3NyAyMi40OTYyIDI0LjAyNDYgMjIuNTAyNiAyNC4wMzE0QzIzLjI5OTggMjQuODgwOCAyNC4wNjA5IDI1LjQwNzggMjQuOTI0MSAyNS42OTdMMjUuOTIwMyAyMi41NTc3QzI1LjU1NjUgMjIuNDAxNCAyNS4yMDQ3IDIyLjExODIgMjQuNzk1OSAyMS42NDY0WiIgZmlsbD0idXJsKCNwYWludDExX2xpbmVhcikiLz4KPHBhdGggZD0iTTI0Ljc3NzQgMjEuNjI2OEMyNC4wODkzIDIwLjgyNjYgMjMuMjM4MSAxOS40OTQyIDIxLjg5OTEgMTcuMzM5OEwyMC4xNTQyIDE0LjQyOTdMMjAuMTQwMiAxNC40MDYyTDE4LjExNTYgMTcuNDQyNkwxOC4xMyAxNy40NjY4TDE5LjM2NjQgMTkuNTQ2N0MyMC41NjQ4IDIxLjU1MjIgMjEuNTQxMiAyMy4wMDMgMjIuNDgzNCAyNC4wMTI2QzIyLjQ4OTggMjQuMDE5NSAyMi40OTYyIDI0LjAyNjMgMjIuNTAyNiAyNC4wMzMxTDI0Ljc5NTggMjEuNjQ4MkMyNC43ODk3IDIxLjY0MTEgMjQuNzgzNiAyMS42MzQgMjQuNzc3NCAyMS42MjY4WiIgZmlsbD0idXJsKCNwYWludDEyX2xpbmVhcikiLz4KPGRlZnM+CjxsaW5lYXJHcmFkaWVudCBpZD0icGFpbnQwX2xpbmVhciIgeDE9IjE4LjgwODgiIHkxPSIxNi4yMzE3IiB4Mj0iMTIuMDg4NCIgeTI9IjcuNDI1NjYiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KPHN0b3Agb2Zmc2V0PSIwLjAwMDYiIHN0b3AtY29sb3I9IiMwODY3REYiLz4KPHN0b3Agb2Zmc2V0PSIwLjQ1MzkiIHN0b3AtY29sb3I9IiMwNjY4RTEiLz4KPHN0b3Agb2Zmc2V0PSIwLjg1OTEiIHN0b3AtY29sb3I9IiMwMDY0RTAiLz4KPC9saW5lYXJHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJwYWludDFfbGluZWFyIiB4MT0iNS43MjU3NCIgeTE9IjEwLjUyNzIiIHgyPSIxMC4zMzMiIHkyPSI3LjAyOTQ0IiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+CjxzdG9wIG9mZnNldD0iMC4xMzIzIiBzdG9wLWNvbG9yPSIjMDA2NERGIi8+CjxzdG9wIG9mZnNldD0iMC45OTg4IiBzdG9wLWNvbG9yPSIjMDA2NEUwIi8+CjwvbGluZWFyR3JhZGllbnQ+CjxsaW5lYXJHcmFkaWVudCBpZD0icGFpbnQyX2xpbmVhciIgeDE9IjMuNzczMTciIHkxPSIxNS42NjA5IiB4Mj0iNS42MjEzMSIgeTI9IjExLjAwODYiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KPHN0b3Agb2Zmc2V0PSIwLjAxNDciIHN0b3AtY29sb3I9IiMwMDcyRUMiLz4KPHN0b3Agb2Zmc2V0PSIwLjY4ODEiIHN0b3AtY29sb3I9IiMwMDY0REYiLz4KPC9saW5lYXJHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJwYWludDNfbGluZWFyIiB4MT0iMy41MjIwMiIgeTE9IjE5LjAyMDMiIHgyPSIzLjczNTg2IiB5Mj0iMTYuMTc5IiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+CjxzdG9wIG9mZnNldD0iMC4wNzMxIiBzdG9wLWNvbG9yPSIjMDA3Q0Y2Ii8+CjxzdG9wIG9mZnNldD0iMC45OTQzIiBzdG9wLWNvbG9yPSIjMDA3MkVDIi8+CjwvbGluZWFyR3JhZGllbnQ+CjxsaW5lYXJHcmFkaWVudCBpZD0icGFpbnQ0X2xpbmVhciIgeDE9IjMuNjM5NjIiIHkxPSIyMC41NjM5IiB4Mj0iMy40ODY2NSIgeTI9IjE5LjQyNTYiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KPHN0b3Agb2Zmc2V0PSIwLjA3MzEiIHN0b3AtY29sb3I9IiMwMDdGRjkiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDA3Q0Y2Ii8+CjwvbGluZWFyR3JhZGllbnQ+CjxsaW5lYXJHcmFkaWVudCBpZD0icGFpbnQ1X2xpbmVhciIgeDE9IjMuNTQ5NDciIHkxPSIyMC44NjA5IiB4Mj0iNC41MDI3NSIgeTI9IjIyLjg4MjgiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KPHN0b3Agb2Zmc2V0PSIwLjA3MzEiIHN0b3AtY29sb3I9IiMwMDdGRjkiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDA4MkZCIi8+CjwvbGluZWFyR3JhZGllbnQ+CjxsaW5lYXJHcmFkaWVudCBpZD0icGFpbnQ2X2xpbmVhciIgeDE9IjE4LjIwMTkiIHkxPSIxMS4wODAzIiB4Mj0iMTkuNDYyMiIgeTI9IjkuMzM3MyIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPgo8c3RvcCBvZmZzZXQ9IjAuMjc5OSIgc3RvcC1jb2xvcj0iIzAwN0ZGOCIvPgo8c3RvcCBvZmZzZXQ9IjAuOTE0MSIgc3RvcC1jb2xvcj0iIzAwODJGQiIvPgo8L2xpbmVhckdyYWRpZW50Pgo8bGluZWFyR3JhZGllbnQgaWQ9InBhaW50N19saW5lYXIiIHgxPSIyNy43ODM4IiB5MT0iOC44MjEyOCIgeDI9IjMwLjQyMDMiIHkyPSIxOC41MTk4IiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+CjxzdG9wIHN0b3AtY29sb3I9IiMwMDgyRkIiLz4KPHN0b3Agb2Zmc2V0PSIwLjk5OTUiIHN0b3AtY29sb3I9IiMwMDgxRkEiLz4KPC9saW5lYXJHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJwYWludDhfbGluZWFyIiB4MT0iMzEuMDU2MSIgeTE9IjE4Ljg5MDQiIHgyPSIyOS4zODc1IiB5Mj0iMjIuMjYyMiIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPgo8c3RvcCBvZmZzZXQ9IjAuMDYxOSIgc3RvcC1jb2xvcj0iIzAwODFGQSIvPgo8c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwMDgwRjkiLz4KPC9saW5lYXJHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJwYWludDlfbGluZWFyIiB4MT0iMjguMDYxNSIgeTE9IjI0LjA0OTUiIHgyPSIyOS42MjEyIiB5Mj0iMjIuOTg3MiIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPgo8c3RvcCBzdG9wLWNvbG9yPSIjMDI3QUYzIi8+CjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzAwODBGOSIvPgo8L2xpbmVhckdyYWRpZW50Pgo8bGluZWFyR3JhZGllbnQgaWQ9InBhaW50MTBfbGluZWFyIiB4MT0iMjUuNjE1NyIgeTE9IjI0LjI1ODUiIHgyPSIyNy43ODMxIiB5Mj0iMjQuMjU4NSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPgo8c3RvcCBzdG9wLWNvbG9yPSIjMDM3N0VGIi8+CjxzdG9wIG9mZnNldD0iMC45OTk0IiBzdG9wLWNvbG9yPSIjMDI3OUYxIi8+CjwvbGluZWFyR3JhZGllbnQ+CjxsaW5lYXJHcmFkaWVudCBpZD0icGFpbnQxMV9saW5lYXIiIHgxPSIyMy43MzEiIHkxPSIyMy4wNjIzIiB4Mj0iMjUuMjg5MiIgeTI9IjIzLjk3OTEiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KPHN0b3Agb2Zmc2V0PSIwLjAwMTkiIHN0b3AtY29sb3I9IiMwNDcxRTkiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDM3N0VGIi8+CjwvbGluZWFyR3JhZGllbnQ+CjxsaW5lYXJHcmFkaWVudCBpZD0icGFpbnQxMl9saW5lYXIiIHgxPSIxOC45Nzc5IiB5MT0iMTYuMzA0NSIgeDI9IjIzLjk2OTMiIHkyPSIyMi41ODAzIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+CjxzdG9wIG9mZnNldD0iMC4yNzY1IiBzdG9wLWNvbG9yPSIjMDg2N0RGIi8+CjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzA0NzFFOSIvPgo8L2xpbmVhckdyYWRpZW50Pgo8L2RlZnM+Cjwvc3ZnPgo=",
 // https://www.nvidia.com/favicon.ico
 nvidia:"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAC2ElEQVR42u1Y25HbMAxcXlKIrxIxlRHqJKkkcCfXCfJhQQYhvuTT3U+IGQ/Fh2gCCyxAAVOmTJkyZcr/LswszCwiyFqYPhEJM2etrtMx37drsn2vlscBHz+YZxl4hjz6+p72dd7uqa1V4u0KBdYVoLQps41RysftczBraN3m1m1s6+t8Ss852RGP34uAjrUQ8Qh4q9v2Ujfym1mftweH1F2ipGBX4c8c2P957x1/8FY8jLREJC+7ydFFxjeTxsFKSknFHU8hUPLjkoW9dVt+WrL+GQSGWEg3VcbgO4MIIYSdRHaxTBEMU9QUIUKIkTM2yhhsPfbtfzRZSIOwZfGxIB5jjhJboetqVEFAIMxx5+UYGSWLa5YlgsQlt0aMMYSAQIRgLcgcUUNDc4S3fAmB0HIZ6TCLp0NN9SMs1EP0DBJ2jze1pvVfOKvrGkUmpYfliEit3aRTi0YAUGIuIoTgYqAUCwBwv7N9kZpJQnm/xS5EtK+pss9AIrJJTyr+v/drEKOgAE64FioGsIfruVmrKCwa0S/yC0Ysd0g4Rvmq5Qq1lAgElRqpmcg8TKdQkHoAZolqoCzZiaHwvrRKCQt1ydojCOFE6tdirxV/tUKwynwtFLyfWiV84qutqxFHr0Q+1kuN+qsHuy+2LAv1Dl4ijFpctCrabu7pI0E5rINFoUdptKpsIdDMzD7RlA4VConPr9Eror1GlvYrxWVcIgT5NVOAYonT1bx1SHsTO0V/jYLy4M4DpXrX92pxUaPPM5ceT9elDCwn4qbK194Xdf6Vbzfe2tLIwDZXfOo+3AvyVy09dhfIXfHnmT+OMe6Bw5Fl5QgCQAMHXpa4B+KyxKzSXE3Nj8b4ugVxvDOAC78N1b4DfVWb3QeuUiKlJyfX7rJXja/rE/PLFAg4Xuz958WrxlN6KvDjGhdiuv25ISVGCAx9/nVnfHzc8DdeO/7+/jtgypQpU6ZMAfAPV+BJC34fEdwAAAAASUVORK5CYII=",
 // https://cohere.com/apple-touch-icon.png
 cohere:"data:image/png;base64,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",
 // https://www.perplexity.ai/favicon.ico
 perplexity:"data:image/png;base64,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",
 // https://sambanova.ai/hubfs/sambanova-favicon.png
 sambanova:"data:image/png;base64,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",
 // https://www.shlab.org.cn/static/asset/img/favicon.ico
 opengvlab:"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABoElEQVR42nXTz4tNcRjH8de5c3LnDqMpLPxIiRmibKgpwk5Z2JCyu9lYWSgbxfKu/AGsZTeNnZ2NkqjJr8QooZD8yI9rZjSjca/N5+h0a546nfo+z/l838/zeU7RaHfGsdrK0ccbzGEvxnNW4H2JSWzJ4WA08BfTEWhiFL0IDJd4sAJBH2/z4TD2YwgvajXfSpzA9qhWUeTmq3iONTiOsRppAw9L3MRILVFE7AO6ya3FjQHCAgslLmY4vVriDy5gJuhXgj84n3slLmU4VVSFn/N+jDMh7A2ILJTpfwLrgzuNlziJzbiF2Ti1C1vRwjxmSxzEYWwIyf0IHMA+PMFr7MAx7Ixrc7hdNNqdCruFEr8zg2aQlwd2ZCjPMnolToXiFa5lOOfT2hfcwd18vAln48pPzJTYnW2s+zuR6X/NMlUCozkfi8XdqoVWsOZTOBL8JfR71y9LXYFVNat7RaPdOZ3iKezBuSTn8B2f8C47sZQLJnEIj0ocwa8IrMPRasvwAx/xFM9qAtvyCzSLRrvTClY39mwMwWIcWczE1Vr579g/TxdyrsrrFb0AAAAASUVORK5CYII=",
 // https://www.lingyiwanwu.com/branding/apple-touch-icon.3bb243e8.png
 yi:"data:image/png;base64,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",
 // https://www.gstatic.com/images/branding/product/2x/googleg_48dp.png
 gemma:"data:image/png;base64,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",
});
let modelBrandSvgSerial=0;
function cloneLocalModelBrand(source){
 const logo=source.cloneNode(true),prefix="model-brand-svg-"+(++modelBrandSvgSerial)+"-";
 const ids=new Map();
 for(const part of [logo,...logo.querySelectorAll("[id]")])if(part.id){const original=part.id;part.id=prefix+original;ids.set(original,part.id)}
 if(ids.size)for(const part of [logo,...logo.querySelectorAll("*")]){
  for(const attr of Array.from(part.attributes)){
   const localLink=attr.name==="href"||attr.name==="xlink:href";
   const old=attr.value;let value=old.replace(/url\(\s*#([^\s)]+)\s*\)/g,(match,id)=>ids.has(id)?"url(#"+ids.get(id)+")":match);
   if(localLink&&value.startsWith("#")&&ids.has(value.slice(1)))value="#"+ids.get(value.slice(1));
   if(value!==old)part.setAttributeNS(attr.namespaceURI,attr.name,value);
  }
 }
 logo.removeAttribute("width");logo.removeAttribute("height");logo.setAttribute("class","provider-local-logo");
 return logo;
}
function providerLogo(p){
 if(p==="cloudflare")return compactBrand("developers.cloudflare.com","Cloudflare Workers AI");
 if(["free","auto","freepool"].includes(p))return brandMark(SITE_BRAND_ICON,"IM",true);
 if(Object.hasOwn(OFFICIAL_MODEL_MARKS,p))return brandMark(OFFICIAL_MODEL_MARKS[p],providerLabel(p));
 const source=LOCAL_BRANDS[p]&&document.querySelector('#homeAiBrands [data-brand="'+LOCAL_BRANDS[p]+'"] svg');
 if(source){const mark=node("span","provider-brand-mark has-logo");mark.setAttribute("aria-hidden","true");mark.append(cloneLocalModelBrand(source));return mark}
 const url=bundledBrandURL(p);return url?brandMark(url,providerLabel(p)):compactBrand(PROVIDER_BRAND_DOMAINS[p],providerLabel(p));
}
function modelBrand(m){
 if(m.provider==="site-kado")return "site-kado";
 // For a verified Workers AI connection, show the billing/connection provider, not just the model author.
 const saved=customProviderId(m.provider)?S.savedProviders[m.provider]:null;
 if(saved?.custom&&saved.verified&&saved.baseUrl?.startsWith("https://api.cloudflare.com/"))return "cloudflare";
 const identity=[m.sharedModel,m.id,m.name,m.author].filter(Boolean).join(" ").toLowerCase();
 const rules=[["claude",/claude|anthropic/],["openai",/\bgpt[-_ ]|openai\/|\bo[1-9](?:[-_ ]|$)/],["gemini",/gemini|google\//],["grok",/grok|x-ai\//],["deepseek",/deepseek/],["qwen",/qwen|tongyi/],["kimi",/kimi|moonshot/],["meta",/llama|meta-llama/],["xiaomi",/\bmimo[-_ ]|xiaomi/],["zhipu",/\bglm[-_ ]|zhipu/],["minimax",/minimax/],["doubao",/doubao|bytedance-seed/],["longcat",/longcat/],["stepfun",/stepfun|\bstep[-_]/]];
 const group=domesticGroupFor(m);const authors=[["liquidai",/liquidai|liquid ai|\blfm[0-9]/],["site-aion",/\baion(?:[-_ /]|$)/],["gemma",/\bgemma[-_ ]|google\/gemma/],["sambanova",/sambanova/],["mistral",/mistral|mixtral/],["cohere",/cohere|command-r/],["nvidia",/nvidia|nemotron/],["perplexity",/perplexity|sonar/],["huggingface",/huggingface|hugging-face/]];return rules.find(([,pattern])=>pattern.test(identity))?.[0]||group?.api||group?.id||authors.find(([,pattern])=>pattern.test(identity))?.[0]||russianGroupFor(m)?.id||modelRoute(m);
}
function modelBrandMark(brand){const mark=providerLogo(brand);mark.classList.add("model-brand-mark");return mark}
function modelLogo(m){return modelBrandMark(modelBrand(m))}
function skillIconMark(icon){const mark=node("span","provider-brand-mark skill-icon-mark");mark.setAttribute("aria-hidden","true");mark.append(iconSlot(icon));renderIcons(mark);return mark}
function fixedPersonalProviderStatus(preset){
 const matches=Object.values(S.savedProviders||{}).some(x=>x.custom&&x.verified&&(preset==="cloudflare"?x.baseUrl?.startsWith("https://api.cloudflare.com/"):x.baseUrl==="https://api.you.com/v1"));
 if(matches)return "已连接";
 return S.fixedProviderDrafts?.owner===S.user?.id&&S.fixedProviderDrafts?.[preset]?"密钥已存 · 待验证":"";
}
// A fixed official-entry directory, not a list of inference model IDs.
const PERSONAL_TASK_PLATFORMS=Object.freeze([
 {id:"manus",name:"Manus",domain:"manus.im",url:"https://manus.im/app?show_settings=integrations&app_name=api",docs:"https://open.manus.im/docs/v2/introduction",status:"已接入任务 API",action:"manus"},
 {id:"you",name:"You.com",domain:"you.com",url:"https://you.com/platform/api-keys",docs:"https://you.com/docs/api-reference/research/v1-research",status:"研究 API · 搜索 MCP",action:"you",detail:"个人模型连接可用；非仓库或部署执行器"},
]);
function taskPlatformLink(url,label){const a=node("a","outline task-platform-action",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a}
let expandedProvider=null;
function providerAuthorizationOpen(){return $("modelDialog").open&&!$("providerAuthorization").hidden}
function closeProviderAuthorization(){
 collapseProviderEditor();resetFixedProviderPanel();
 $("providerAuthorization").hidden=true;
 $("bindProviderQuick").setAttribute("aria-expanded","false");syncModelHallView();
}
function leaveProviderAuthorization(){closeProviderAuthorization();hide("modelDialog")}
function providerConnectionState(saved){
 if(S.user&&!S.connectionsLoaded)return S.connectionsLoading?"读取中…":connectionsReadFailed?"读取失败":"尚未读取";
 return saved?(saved.verified?"已连接":"待验证"):"未连接";
}
const HUGGING_FACE_TOKEN_URL="https://huggingface.co/settings/tokens";
const PERSONAL_HF_IMAGE_BASE="https://slq520-aigzt-image.hf.space",PERSONAL_HF_IMAGE_MODEL="Tongyi-MAI/Z-Image-Turbo";
const PERSONAL_HF_IMAGE_RATIOS=["1:1","3:4","4:3","9:16","16:9"];
function personalHfImageSelected(provider=S.provider,model=S.model){
 const item=S.savedProviders?.[provider];
 return item?.model===model&&(item.mediaKind||item.personalHfImage===true);
}
function personalHfVideoTask(prompt,attachments){
 const clip=/^(?:请|帮我|给我)?(?:视频转视频|视频生视频|视频改风格|把这段视频改成)/.test(prompt);
 if(clip)return attachments.length===1&&attachments[0].videoInput?"clip":"invalid";
 if(!isDirectVideoRequest(prompt))return "";
 if(!attachments.every(a=>a.type?.startsWith("image/"))||attachments.length>2)return "invalid";
 if(/首尾帧/.test(prompt)&&attachments.length!==2||/^图生视频/.test(prompt)&&attachments.length!==1||/^文生视频/.test(prompt)&&attachments.length!==0)return "invalid";
 return ["text","image","frames"][attachments.length];
}
function usePersonalHfEdit(mode,binding,retry,intent,attachments,video){
 if(mode!=="personal"||!binding?.verified||!binding.personalHfImage||binding.model!==PERSONAL_HF_IMAGE_MODEL)return false;
 if(retry)return retry.chatMode==="personal"&&retry.hfEditConsent==="qwen-2511-v1"&&retry.hfEditRevision===binding.updatedAt;
 return !!intent&&!video&&attachments.length>0&&attachments.every(a=>a.type?.startsWith("image/"));
}
function requestPersonalDrawSelection(){
 if(!personalDrawAccounts().length){flashError("请先绑定个人作图模型");openKeyPanel();return}
 updateComposerModel();
 if($("personalDrawSettingsPanel").hidden)$("personalDrawSettingsToggle").click();
 flashError("原作图模型不可用，请重新选择");
}
async function grexEnglishPrompt(prompt,signal){
 const options={sourceLanguage:"zh",targetLanguage:"en"};
 const api=globalThis.Translator;
 if(!api||await api.availability(options)!=="available")return "";
 const translator=await api.create({...options,signal});
 try{
  const text=(await translator.translate(prompt,{signal})).trim();
  return text&&!/\p{Script=Han}/u.test(text)?text:"";
 }finally{translator.destroy()}
}
function personalReplyDrawProvider(mode,requested,previousProvider=""){
 if(mode!=="personal"||!requested)return "";
 const choices=personalDrawAccounts();
 const preferred=previousProvider||(S.user?.id?readModelPref("aigzt:personal-draw-model:"+S.user.id):null);
 return (preferred?choices.find(([provider])=>provider===preferred):choices.find(([,item])=>!item.mediaKind||item.mediaKind==="image")||choices[0])?.[0]||"";
}
const PERSONAL_SITE_DRAW=Object.freeze({
 aicreate:{model:"AICreate · FLUX",ratios:["1:1","3:4","4:3","9:16","16:9"]},
 prexzy:{model:"Prexzy · GenImage",flag:"prexzyImage",ratios:["1:1","3:4","4:3","9:16","16:9"]},
 grex:{model:"GrexLabs · English",flag:"grexImage",ratios:["1:1","3:4","4:3","9:16","16:9"]},
 anoman:{model:"Anoman · FLUX.1 Schnell",flag:"anomanImage",ratios:["1:1","4:7","7:4"]},
 lightcanvas:{model:"轻画 AI",flag:"lightcanvasImage",ratios:["1:1","3:4","4:3","9:16","16:9"],edit:true},
 cloudinary:{model:"Cloudinary",flag:"cloudinaryImage",ratios:["1:1","2:3","3:2","9:16","16:9"],edit:true}
});
function personalSiteDrawChoice(id,user=S.user){
 const provider=String(id||"").replace(/^site-image:/,"");
 if(provider==="aicreate"){const c=user?.id===S.user?.id&&typeof currentAICreateRecord==="function"?currentAICreateRecord():null;return c?{provider,...PERSONAL_SITE_DRAW.aicreate,connectionId:c.id}:null}
 return Object.hasOwn(PERSONAL_SITE_DRAW,provider)&&user?.[PERSONAL_SITE_DRAW[provider].flag]===true?{provider,...PERSONAL_SITE_DRAW[provider]}:null;
}
function personalSiteDrawShape(ratio){return ({"1:1":"square","3:4":"portrait","2:3":"portrait","4:7":"portrait","4:3":"landscape","3:2":"landscape","7:4":"landscape","9:16":"portrait916","16:9":"landscape169"})[ratio]||"square"}
function personalDrawAccounts(){
 const bound=Object.entries(S.savedProviders||{}).filter(([provider,saved])=>saved?.verified===true&&(
  saved.mediaKind||saved.personalHfImage===true&&saved.model===PERSONAL_HF_IMAGE_MODEL||
  saved.outputImages===true&&typeof cloudflareCatalogImage==="function"&&cloudflareCatalogImage(provider,saved.model)));
 return [...bound,...Object.keys(PERSONAL_SITE_DRAW).flatMap(provider=>{const row=personalSiteDrawChoice(provider);return row?[["site-image:"+provider,{model:row.model,name:row.model,siteImage:true}]]:[]})];
}
const PERSONAL_PROVIDER_ENTRY=Object.freeze({
 [PERSONAL_HF_IMAGE_BASE]:[HUGGING_FACE_TOKEN_URL,"huggingface.co"],
 "https://api.you.com/v1":["https://you.com/platform/api-keys","you.com"],
 "https://api.prod.adaptionlabs.ai/api/v1":["https://adaptionlabs.ai/app","adaptionlabs.ai"],
 "https://api.xkiro.com/v1":["https://xkiro.com/dashboard/api/keys","xkiro.com"],
 "https://integrate.api.nvidia.com/v1":["https://build.nvidia.com","build.nvidia.com"],
 "https://api.sea-lion.ai/v1":["https://sea-lion.ai/try-sea-lion/","sea-lion.ai"]
});

function revealModelHallField(field,focus=false){
 const scroller=$("modelScroll");
 if(!field?.isConnected||!$("modelDialog").open||!scroller.contains(field)||!field.getClientRects().length)return;
 // Focus inside the original click to open iOS's keyboard, then scroll only the hall.
 if(focus)field.focus({preventScroll:true});
 const viewport=window.visualViewport,bounds=scroller.getBoundingClientRect(),rect=field.getBoundingClientRect();
 const top=Math.max(bounds.top,viewport?.offsetTop||0)+12;
 const bottom=Math.min(bounds.bottom,(viewport?.offsetTop||0)+(viewport?.height||window.innerHeight))-12;
 if(bottom<=top||(!focus&&rect.top>=top&&rect.bottom<=bottom))return;
 scroller.scrollTop+=(rect.top+rect.bottom-top-bottom)/2;
}
function keepModelHallFieldVisible(){
 const active=document.activeElement;
 if(active?.matches("input:not([type=checkbox]),textarea")&&active.closest("#providerAuthorization,#customModelEditor"))revealModelHallField(active);
}
let refreshManusDirectoryRow=null;
function collapseProviderEditor(){
 const directory=$("providerDirectory");
 for(const id of ["keyForm","keyFixedProviderEditor"]){
  const panel=$(id);panel.hidden=true;
  for(const field of panel.querySelectorAll('input[type="password"]'))field.value="";
  if(directory.contains(panel))directory.after(panel);
 }
 $("personalKey").value="";
 for(const panel of directory.querySelectorAll(".provider-inline-edit")){panel.hidden=true;for(const field of panel.querySelectorAll('input[type="password"]'))field.value=""}
 expandedProvider=null;
}
function hallVendor(provider,saved=S.savedProviders[provider]){
 const names={openai:"OpenAI",claude:"Anthropic",gemini:"Google",grok:"xAI",zhipu:"智谱",qwen:"阿里云百炼",kimi:"月之暗面",doubao:"火山方舟",qianfan:"百度千帆",hunyuan:"腾讯混元",xiaomi:"小米",replicate:"Replicate"};
 if(!saved?.custom)return {key:provider,label:names[provider]||providerLabel(provider)};
 if(saved.personalHfImage)return {key:"huggingface",label:"Hugging Face"};
 let host="";
 try{host=new URL(saved.baseUrl).hostname}catch{}
 const known={"api.cloudflare.com":["cloudflare","Cloudflare Workers AI"],"api.you.com":["you","You.com"],"api.xkiro.com":["xkiro","xKiro"],"api.prod.adaptionlabs.ai":["adaption","Adaption"],"api.openai.com":["openai","OpenAI"],"api.anthropic.com":["claude","Anthropic"],"generativelanguage.googleapis.com":["gemini","Google"],"api.groq.com":["groq","Groq"],"openrouter.ai":["openrouter","OpenRouter"]}[host];
 return known?{key:known[0],label:known[1]}:{key:host||provider,label:host||"自定义服务商"};
}
function hallModelVendor(model){
 const route=modelRoute(model);
 if(route==="free")return model.autoService||model.shared?{key:model.autoService||"openrouter",label:autoServiceLabel(model)}:null;
 return hallVendor(route);
}
function renderProviderDirectory(){
 const directory=$("providerDirectory"),select=$("keyProvider");
 $("keyProviderNative").hidden=true;
 if(!providerAuthorizationOpen())return;
 const accounts=Object.values(S.savedProviders).filter(account=>account.custom);
 const options=Array.from(select.options),groupNodes=new Map(),allSections=[];
 const groupOpen=new Set([...directory.querySelectorAll(".provider-account-group[open]")].map(el=>el.dataset.vendor));
 const signature=JSON.stringify([S.user?.id,options.map(o=>[o.value,S.savedProviders[o.value]?.verified]),accounts.map(a=>[a.provider,a.updatedAt,a.verified]),fixedPersonalProviderStatus("cloudflare"),fixedPersonalProviderStatus("you")]);
 if(directory.dataset.owner===(S.user?.id||"")){
  refreshManusDirectoryRow?.();
  for(const row of directory.querySelectorAll("[data-provider]")){
   const badge=row.querySelector(".provider-connection-state");
   if(!badge)continue;
   const id=row.dataset.provider,known=(id==="you"||id==="cloudflare")&&fixedPersonalProviderStatus(id);
   badge.textContent=badge.dataset.state=known||providerConnectionState(S.savedProviders[id]);
  }
 }
 if(directory.dataset.signature===signature)return;
 if(directory.dataset.owner===(S.user?.id||"")&&directory.querySelector('input[type="password"]:not(:placeholder-shown),.provider-inline-edit:not([hidden]) input:focus,#keyFixedProviderEditor:not([hidden]) input:focus,#keyForm:not([hidden]) input:focus'))return;
 directory.dataset.owner=S.user?.id||"";
 collapseProviderEditor();directory.replaceChildren();directory.dataset.signature=signature;
 function add(id,name,logo,status,url,edit,hasSaved=false,vendor=hallVendor(id)){
  const row=node("section","provider-directory-row"),header=node("div","provider-directory-heading"),actions=node("div","provider-directory-actions");
  row.dataset.provider=id;
  const state=node("small","provider-connection-state",status);
  state.dataset.state=status;state.setAttribute("role","status");
  header.append(logo,node("strong","",name),state);
  const button=(label,handler)=>{const control=node("button","outline",label);control.type="button";control.onclick=handler;control.prepend(iconSlot(label==="绑定"?"link":"settings"));renderIcons(control);actions.append(control);return control};
  function expand(manage){
   if(!S.user){show("authDialog");return}
   if(!S.connectionsLoaded){
    const owner=S.user.id;
    void fetchConnections().then(ready=>{
     if(!ready||S.user?.id!==owner||!providerAuthorizationOpen()||expandedProvider)return;
     const current=[...directory.querySelectorAll("[data-provider]")].find(el=>el.dataset.provider===id);
     if(!current)return;
     current.querySelector(manage?'[data-action="manage"]':'[data-action="bind"]')?.click();
    });
    return;
   }
   collapseProviderEditor();expandedProvider=id;
   if(edit){const panel=$("keyFixedProviderEditor");row.append(panel);panel.hidden=false;edit(panel);return}
   select.value=id;const form=$("keyForm");row.append(form);form.hidden=false;refreshKeyPanel();
   const existingManagement=hasSaved&&manage;
   $("keyManageControls").hidden=!manage;
   $("keyAdvanced").hidden=existingManagement;
   $("keySaveLabel").hidden=existingManagement;
   $("allowPaid").closest("label").hidden=existingManagement;
   $("providerReplaceKey").hidden=!existingManagement;
   form.querySelector(".binding-provider-links")?.remove();
   const links=modelProviderDashboard(id,true);
   if(links){links.classList.add("binding-provider-links");form.prepend(links)}
   if(!manage)revealModelHallField($("personalKey"),true);else revealModelHallField($("keyManageControls"));
  }
  if(!hasSaved){const bind=button("绑定",()=>expand(false));bind.dataset.action="bind"}
  if(!hasSaved&&url){const get=taskPlatformLink(url,"获取");get.prepend(iconSlot("compass"));renderIcons(get);actions.append(get)}
  if(hasSaved){const manage=button("管理",()=>expand(true));manage.dataset.action="manage"}
  row.append(header,actions);
  if(usesPersonalZeroGpu(S.savedProviders[id])){const gpu=node("div","zero-gpu-quota","读取 ZeroGPU 额度…");gpu.dataset.zeroGpuProvider=id;row.append(gpu)}
  if(!groupNodes.has(vendor.key)){const group={vendor,rows:[]};groupNodes.set(vendor.key,group);allSections.push(group)}
  groupNodes.get(vendor.key).rows.push(row);
 }
 const manus=node("section","provider-directory-row");directory.append(manus);refreshManusDirectoryRow=appendManusAccount(manus);
 // Display existing authorizations first. Keep the saved provider ID per row so
 // managing one account cannot replace another account of the same provider.
 for(const account of accounts){
  const entry=PERSONAL_PROVIDER_ENTRY[account.baseUrl];
  const cf=account.baseUrl?.startsWith("https://api.cloudflare.com/client/v4/accounts/");
  const duplicates=accounts.filter(a=>a.name===account.name);
  const vendor=hallVendor(account.provider,account),multiple=accounts.filter(a=>hallVendor(a.provider,a).key===vendor.key).length>1;
  const label=account.personalHfImage?"Hugging Face · 图片与视频":multiple?(duplicates.length>1?account.name+" · "+account.provider.slice(-8):account.name):vendor.label;
  add(account.provider,label,account.personalHfImage?compactBrand("huggingface.co","Hugging Face"):cf?providerLogo("cloudflare"):entry?compactBrand(entry[1],account.name):providerLogo(account.provider),providerConnectionState(account),cf?"https://dash.cloudflare.com/?to=%2F%3Aaccount%2Fai%2Fworkers-ai":entry?.[0],panel=>openCustomModelEditor(account,false,null,panel),true);
 }
 for(const [id,name,domain,url] of [["cloudflare","Cloudflare Workers AI","developers.cloudflare.com","https://dash.cloudflare.com/?to=%2F%3Aaccount%2Fai%2Fworkers-ai"],["you","You.com · 研究与搜索","you.com",PERSONAL_TASK_PLATFORMS[1].url]]){
  const status=fixedPersonalProviderStatus(id),existing=accounts.some(a=>fixedPersonalCatalogKind(a)===id);
  if(existing)continue;
  add(id,existing?name+" · 添加账号":name,compactBrand(domain,name),existing?"新账号":status||providerConnectionState(null),url,panel=>openCustomModelEditor(null,false,id,panel));
 }
 if(!accounts.some(a=>a.personalHfImage))add("hf-image","Hugging Face · 图片与视频",compactBrand("huggingface.co","Hugging Face"),providerConnectionState(null),HUGGING_FACE_TOKEN_URL,panel=>openPersonalHfImageEditor(null,panel));
 for(const option of options){const id=option.value,rec=S.savedProviders[id];
  if(id==="gigachat"&&!rec)continue;
  add(id,hallVendor(id).label,providerLogo(id),providerConnectionState(rec),KEY_SITES[id]?.url,undefined,Boolean(rec));
 }
 for(const {vendor,rows} of allSections){
  const allowAnother=vendor.key==="cloudflare"&&accounts.some(a=>fixedPersonalCatalogKind(a)==="cloudflare");
  if(rows.length===1&&!allowAnother){directory.append(rows[0]);continue}
  const group=node("details","provider-account-group"),summary=node("summary","provider-directory-heading");
  group.dataset.vendor=vendor.key;group.open=groupOpen.has(vendor.key);
  summary.append(node("strong","",vendor.label),node("small","provider-connection-state",rows.length+" 个账号"));
  group.append(summary,...rows);
  if(allowAnother){
   const more=node("button","outline","添加账号");more.type="button";
   more.onclick=()=>{
    if(!S.user){show("authDialog");return}
    collapseProviderEditor();expandedProvider="cloudflare";
    const panel=$("keyFixedProviderEditor");group.append(panel);panel.hidden=false;openCustomModelEditor(null,false,"cloudflare",panel);
   };group.append(more);
  }
  directory.append(group);
 }
 if(accounts.some(usesPersonalZeroGpu))void loadZeroGpuQuota();
}
function connected(p){if(p==="site-kado")return Boolean(S.siteKadoModels?.length);if(p==="site-grex")return Boolean(S.siteGrexModels?.length);if(p==="site-aether")return Boolean(S.siteAetherModels?.length);if(p==="site-ovh")return Boolean(S.siteOvhModels?.length);if(p==="site-aion")return Boolean(S.siteAionModels?.length);return p==="site-zai"?Boolean(S.siteZaiModels?.length):p==="site-gemini"?S.siteModel?.provider===p:!!(S.savedProviders[p]||S.keys[p])}
function syncChatConnectButton(){const b=$("keySaveLabel"),rec=S.savedProviders[$("keyProvider").value],ok=!!rec?.verified&&!$("personalKey").value.trim();b.textContent=ok?"已连接":"验证并保存";b.classList.toggle("connected-button",ok)}
function refreshKeyPanel(){
 const provider=$("keyProvider").value,rec=S.savedProviders[provider];
 $("recheckProvider").hidden=!rec||VIDEO_ONLY_PROVIDERS.has(provider);
 renderProviderDirectory();
 $("providerHelp").textContent=provider==="yandex"?"AI Studio 密钥 + Folder ID；需计费账户":
 provider==="replicate"?"r8_ 开头的40字符 Token；作图可能收费":
 provider==="gigachat"?"填写 GigaChat 项目的授权密钥（默认个人版 PERS；企业版可加 B2B: 前缀）。本站按需兑换短期令牌。":
 provider==="iflytek"?"官方 HTTP API Password；按控制台填写模型 ID":
 provider==="sensetime"?"使用 TokenPlan 的 API Key，模型是否可调用以该账号目录和权限为准。":
 VIDEO_ONLY_PROVIDERS.has(provider)?"专用于视频生成。密钥加密保存，只有点击生成并授权额度才会发起可能收费的请求。":
 provider==="mistral"?"Mistral 免费计划无 API 推理；需相应套餐":
 provider==="qwen"?"请选择新加坡地区的密钥。":
 provider==="novai"?"使用 Nova 官方主、备用 API 自动验证。免费模型以账号实际返回为准。":
 provider==="novai_pro"?"部分 Flash 模型限额免费；其他模型可能收费。":
 provider==="openai"?"官方 API 按量计费":
 provider==="openrouter"?"可用官方账号授权，或创建 API Key。":"";
 $("personalKey").value="";
 $("personalKey").placeholder=rec?"••••••••••":provider==="replicate"?"r8_…":"API Key";
 syncChatConnectButton();
 $("savedConnectionPanel").hidden=!rec;
 $("useSavedKey").hidden=!rec;
 $("disconnectProvider").hidden=!rec;
 if(!$("personalKey").value)$("keyAdvanced").open=!rec;
 $("keyAdvancedSummary").textContent=rec?"更换 API Key":"首次连接 · 输入 API Key";
 $("manualModelWrap").hidden=provider==="replicate"||provider==="openrouter"||provider==="gemini"||VIDEO_ONLY_PROVIDERS.has(provider);
 const manualInput=$("manualModel"),manualWrap=$("manualModelWrap");
 if(manualInput.dataset.provider!==provider){
  manualInput.dataset.provider=provider;manualInput.value=provider==="yandex"?(String(rec?.model||"").match(/^gpt:\/\/([^/]+)\//)?.[1]||""):"";
 }
 $("manualModelLabel").textContent=provider==="yandex"?"Folder ID":"模型 ID（选填）";
 manualInput.oninput=refreshManualFieldLink;refreshManualFieldLink();
 manualInput.placeholder=provider==="yandex"?"b1g…":provider==="gigachat"?"GigaChat":"官方模型 ID";
 $("allowPaid").checked=Boolean(rec?.consent);
 $("keyStatus").textContent=rec&&!rec.verified?"待验证":"";
 $("openrouterLogin").hidden=provider!=="openrouter";
}
let connectionsFlight=null,connectionsReadFailed=false;
async function fetchConnections(){
 const owner=String(S.user?.id||"");
 if(!owner){S.savedProviders={};S.connected={};S.connectionsLoaded=false;return false}
 if(connectionsFlight?.owner===owner)return connectionsFlight.promise;
 const flight={owner,promise:null};connectionsFlight=flight;S.connectionsLoading=true;connectionsReadFailed=false;if(providerAuthorizationOpen())renderProviderDirectory();
 flight.promise=(async()=>{
 try{
  const result=await api("/api/connections",undefined,10000),saved={};
  if(String(S.user?.id||"")!==owner||connectionsFlight!==flight)return false;
  for(const item of result.connections||[]){
   if(item.custom&&customProviderId(item.provider)){rememberCustomConnection(saved,item);continue}
   saved[item.provider]={model:item.model||"",consent:!!item.consent,verified:!!item.verified,updatedAt:item.updatedAt};
   if(item.model&&!S.connected[item.provider])S.connected[item.provider]=[{id:item.model,name:item.model,type:item.provider==="replicate"?"image":/(?:^|[\/_-])whisper(?:$|[\/_-])/i.test(item.model)?"audio":"text"}];
  }
  if(result.customUnavailable)for(const item of Object.values(S.savedProviders))if(item.custom)rememberCustomConnection(saved,item);
  for(const id of Object.keys(S.connected))if(customProviderId(id)&&!saved[id])delete S.connected[id];
  S.savedProviders=saved;if(result.fixedProviderDrafts)S.fixedProviderDrafts={...result.fixedProviderDrafts,owner};S.connectionsLoaded=true;refreshSourceChips();
  if(selectedChatMode==="personal"&&personalHfImageSelected()){restoreLegacyHfChat()}
  if(customProviderId(S.provider)&&!result.customUnavailable){
   const active=saved[S.provider];
   if(!active)restoreSuccessfulMode("personal");
   else if(cloudflarePaidOnly(S.provider,S.model)){S.provider="";S.model="";S.modelTitle="";S.allowPaid=false;S.selectedFree=false;freeModeChoosing=false}
   else if(active.model!==S.model&&!fixedPersonalCatalogKind(active)&&!(active.baseUrl==="https://api.xkiro.com/v1"&&(!active.catalog?.length||active.catalog.some(m=>m.id===S.model)))&&!active.catalog?.some(m=>m.id===S.model)){S.model=active.model;S.modelTitle=active.model;rememberChatModelSelection()}
  }
  S.allowPaid=Boolean(S.savedProviders[S.provider]?.consent);
  S.selectedFree=isFreeModel(S.provider,S.model);
  updateModelTitle();
  if(providerAuthorizationOpen())renderProviderDirectory();
  if($("modelDialog").open)renderModels();
  return true;
 }catch(e){
  if(String(S.user?.id||"")===owner&&connectionsFlight===flight){
   connectionsReadFailed=true;
  }
  return false;
 }finally{if(connectionsFlight===flight){connectionsFlight=null;S.connectionsLoading=false;if(providerAuthorizationOpen())renderProviderDirectory();if($("modelDialog").open&&!providerAuthorizationOpen())renderModels()}}
 })();
 return flight.promise;
}
function groqModerationModel(provider,id){return provider==="openrouter"?["meta-llama/llama-guard-4-12b","meta-llama/llama-guard-4-12b:free"].includes(id):provider==="groq"&&["openai/gpt-oss-safeguard-20b","meta-llama/llama-prompt-guard-2-86m","meta-llama/llama-prompt-guard-2-22m","meta-llama/llama-guard-4-12b"].includes(id)}
function isFreeModel(provider,model){
 if(provider==="site-kado")return model==="kado";
 if(provider==="site-grex")return model==="auto:free";
 if(provider==="site-aether")return ["glm-5.3-flash","mimo-2.6-flash","deepseek-v4.1-flash"].includes(model);
 if(provider==="site-ovh")return model==="Olala-v1.0-mini-7A1B";
 if(provider==="site-aion")return model==="aion-labs/aion-2.0";
 if(provider==="site-zai")return model==="glm-4.6v-flash";
 if(provider==="site-gemini")return dedicatedFreeChoice(provider,model);
 if(provider==="free")return true;
 if(typeof model!=="string")return false;
 if(provider==="openrouter")return model==="openrouter/free"||model.endsWith(":free");
 if(personalHfImageSelected(provider,model))return true;
 if(typeof provider==="string"&&provider.startsWith("custom-"))return S.savedProviders?.[provider]?.catalog?.some(m=>m.id===model&&m.free===true)===true;
 if(provider==="novai")return /^\[free\]/i.test(model);
 if(provider==="novai_pro")return ["glm-4.7-flash","glm-4.1v-thinking-flash","glm-4.6v-flash"].includes(model);
 return false;
}
// Account-scoped model preference, independent of a chat's historical model.
let restoredChatModelOwner=null,chatModelPreferenceReady=false,freeModeChoosing=false,accountFetchEpoch=0,accountCheckedAt=0;
let selectedChatMode="auto",modeSwitchSerial=0,composerCatalogMode=null;
let legacyHistoryView=false,legacyChatOpen=false;const modeAttachmentDrafts=new Map();
function setChatModeScope(next){
 if(next===selectedChatMode)return;
 saveNormalDraft();const owner=modeDraftOwner();if(owner)modeAttachmentDrafts.set(modeDraftKey(owner,selectedChatMode),S.attachments.slice());
 selectedChatMode=next;
 ++chatOpenEpoch;chatOpenLoading=false;++chatFetchSerial;
 historyScope="";historyNextCursor=null;historyLoading=false;
 legacyHistoryView=false;legacyChatOpen=false;
 S.chatId=null;S.chats=[];S.activeProjectId=null;S.archivedView=false;
 newChat(true,true);syncNormalDraftOwner(true);const nextOwner=modeDraftOwner();S.attachments=nextOwner?(modeAttachmentDrafts.get(modeDraftKey(nextOwner,next))||[]).slice():[];renderAttachments();
 if(next!=="local")void fetchChats();
}
function chatModelStorageKey(userId){return "aigzt:chat-model:v1:"+String(userId)}
const PERSONAL_FREE_CHOICES=new Set([["groq","openai/gpt-oss-20b","GPT-OSS 20B"],["groq","openai/gpt-oss-120b","GPT-OSS 120B"],["groq","qwen/qwen3.8-27b","Qwen 3.8 27B"],["gemini","gemini-3.8-flash","Gemini 3.8 Flash"],["gemini","gemini-3.5-flash-lite","Gemini 3.5 Flash-Lite"],["gemini","gemini-3.6-flash","Gemini 3.6 Flash"],["gemini","gemini-3.5-flash","Gemini 3.5 Flash"],["gemini","gemma-4-26b-a4b-it","Gemma 4 26B A4B"],["gemini","gemma-4-31b-it","Gemma 4 31B"],["gemini","gemini-3.1-flash-lite","Gemini 3.1 Flash-Lite"],["gemini","gemini-2.5-flash","Gemini 2.5 Flash"],["gemini","gemini-2.5-flash-lite","Gemini 2.5 Flash-Lite"]].map(([provider,model])=>provider+"\0"+model));
function dedicatedFreeChoice(provider,model){return provider==="site-kado"&&model==="kado"||provider==="site-grex"&&model==="auto:free"||provider==="site-aether"&&["glm-5.3-flash","mimo-2.6-flash","deepseek-v4.1-flash"].includes(model)||provider==="site-ovh"&&model==="Olala-v1.0-mini-7A1B"||provider==="site-aion"&&model==="aion-labs/aion-2.0"||provider==="site-gemini"&&["gemini-3.5-flash-lite","gemini-3.1-flash-lite","gemini-helium","gemini-3-flash-preview"].includes(model)||provider==="site-zai"&&model==="glm-4.6v-flash"}
function dedicatedFreeAvailableModels(){
 return [...(S.siteGeminiModels||[]),...(S.siteAionModels||[]),...(S.siteZaiModels||[]),...(S.siteOvhModels||[]),...(S.siteAetherModels||[]),...(S.siteGrexModels||[]),...(S.siteKadoModels||[])].filter(row=>
  row?.type==="text"&&!row.unlisted&&dedicatedFreeChoice(row.provider,row.id)&&connected(row.provider)&&
  quickModelRouteSelectable(row.provider)&&!unavailableChatModel(row.provider,row.id));
}
function dedicatedFreeCandidate(pref){
 const routes=dedicatedFreeAvailableModels();
 const row=routes.find(row=>row.provider===pref?.provider&&row.id===pref.model)||routes[0];
 return row?{provider:row.provider,model:row.id,title:row.name}:null;
}
function pinDedicatedFreeModel(pref=null){
 const selected=dedicatedFreeCandidate(pref);
 setChatModeScope("free");S.provider=selected?.provider||"";S.model=selected?.model||"";S.modelTitle=selected?.title||S.model;S.allowPaid=false;S.selectedFree=Boolean(selected);
}
function personalFreeChoice(provider,model){return provider!=="site-kado"&&provider!=="site-grex"&&provider!=="site-aether"&&provider!=="site-gemini"&&provider!=="site-aion"&&provider!=="site-ovh"&&provider!=="free"&&!!provider&&!!model&&(isFreeModel(provider,model)||PERSONAL_FREE_CHOICES.has(provider+"\0"+model))}
function modeStorageKey(owner){return chatModelStorageKey(owner)+":mode"}
function saveModeIdentity(){if(S.user?.id){writeModelPref(modeStorageKey(S.user.id),{mode:selectedChatMode,provider:S.provider,model:S.model});if(S.provider&&S.model&&selectedChatMode!=="auto")writeModelPref(modeStorageKey(S.user.id)+":"+selectedChatMode,{provider:S.provider,model:S.model,title:S.modelTitle})}}

const modelPrefSync={owner:null,loaded:false,loading:null,attemptedAt:0,revision:{chat:0},serial:0,versions:{chat:0},queue:Promise.resolve()};
function modelPrefLocalKey(owner,mode){return chatModelStorageKey(owner)}
function modelPrefPendingKey(owner,mode){return modelPrefLocalKey(owner,mode)+":pending"}
function readModelPref(key){try{return JSON.parse(localStorage.getItem(key)||"null")}catch{return null}}
function writeModelPref(key,value){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(value))}catch{}}
function activateModelPrefOwner(owner){
 if(modelPrefSync.owner===owner)return;
 Object.assign(modelPrefSync,{owner,loaded:false,loading:null,attemptedAt:0,revision:{chat:0},versions:{chat:0},queue:Promise.resolve()});
 modelPrefSync.serial++;
}
function enqueueModelPref(mode,pref,baseRevision){
 const owner=String(S.user?.id||"");if(!owner)return;
 activateModelPrefOwner(owner);
 const serial=modelPrefSync.serial,version=++modelPrefSync.versions[mode],key=modelPrefPendingKey(owner,mode);
 const selection={provider:pref.provider,model:pref.model,title:pref.title||""};
 writeModelPref(key,{...selection,baseRevision:baseRevision??(modelPrefSync.loaded?modelPrefSync.revision[mode]:null)});
 const run=async()=>{
  if(S.user?.id!==owner||modelPrefSync.serial!==serial)return;
  try{
   const data=await api("/api/model-preferences",{owner,mode,...selection,...(baseRevision!==undefined?{baseRevision}:{})});
   if(S.user?.id!==owner||modelPrefSync.serial!==serial||data.owner!==owner)return;
   modelPrefSync.revision[mode]=data.preference.updatedAt;
   if(modelPrefSync.versions[mode]===version)writeModelPref(key,null);
  }catch(e){
   if(S.user?.id===owner&&modelPrefSync.serial===serial&&modelPrefSync.versions[mode]===version){
    if(baseRevision!==undefined&&/其他设备已更新/.test(String(e.message||""))){writeModelPref(key,null);modelPrefSync.loaded=false;modelPrefSync.attemptedAt=0;void hydrateModelPreferences(owner)}
    else flashError("模型选择已保存在本机，云端同步暂未成功");
   }
  }
 };
 modelPrefSync.queue=modelPrefSync.queue.catch(()=>{}).then(run);
}
function rememberChatModelSelection(){
 if(selectedChatMode==="local")return;
 if(!S.user?.id)return;
 const pref={provider:S.provider,model:S.model,title:S.modelTitle};
 freeModeChoosing=false;
 if(S.provider==="free"){setChatModeScope("auto");if(S.model!=="free:auto"){setFreeDefault(false);pref.model=S.model;pref.title=S.modelTitle}}
 else if(S.provider&&S.model){
  if(dedicatedFreeChoice(S.provider,S.model)){pinDedicatedFreeModel(pref);Object.assign(pref,{provider:S.provider,model:S.model,title:S.modelTitle})}
  else setChatModeScope("personal");
  writeModelPref(chatModelStorageKey(S.user.id)+":manual",pref);
 }
 saveModeIdentity();if(!S.provider||!S.model)return;
 try{localStorage.setItem(chatModelStorageKey(S.user.id),JSON.stringify(pref))}catch{}
 enqueueModelPref("chat",pref);
}
async function hydrateModelPreferences(owner){
 if(selectedChatMode==="local")return;
 if(!owner)return;
 activateModelPrefOwner(owner);
 if(modelPrefSync.loaded)return;
 if(modelPrefSync.loading)return modelPrefSync.loading;
 if(Date.now()-modelPrefSync.attemptedAt<15000)return;
 modelPrefSync.attemptedAt=Date.now();
 const serial=modelPrefSync.serial,versions={...modelPrefSync.versions};
 const job=(async()=>{
  try{
   const data=await api("/api/model-preferences",undefined,8000);
   if(S.user?.id!==owner||modelPrefSync.serial!==serial||data.owner!==owner)return;
   for(const mode of ["chat"]){
    if(versions[mode]!==modelPrefSync.versions[mode]||freeModeChoosing||!S.model)continue;
    if(S.busy){modelPrefSync.attemptedAt=0;return}
    const localKey=modelPrefLocalKey(owner,mode),pendingKey=modelPrefPendingKey(owner,mode);
    const remote=data.preferences?.[mode],pending=readModelPref(pendingKey),local=readModelPref(localKey);
    const revision=remote?.updatedAt||0;modelPrefSync.revision[mode]=revision;
    if(pending&&(!remote||pending.baseRevision===revision)){
     enqueueModelPref(mode,pending,revision);continue;
    }
    if(remote){
     writeModelPref(localKey,{provider:remote.provider,model:remote.model,title:remote.title||""});writeModelPref(pendingKey,null);
     if(mode==="chat"){restoredChatModelOwner=null;restoreChatModelSelection()}
    }else if(local){enqueueModelPref(mode,local,0)}
   }
   modelPrefSync.loaded=true;updateModelTitle();
  }catch(e){/* Local choice remains usable; retry on a later account refresh. */}
 })();
 modelPrefSync.loading=job;
 try{await job}finally{if(modelPrefSync.loading===job)modelPrefSync.loading=null}
}
function restoreChatModelSelection(){
 if(selectedChatMode==="local")return;
 const id=String(S.user?.id||"");
 if(!id||restoredChatModelOwner===id)return;
 restoredChatModelOwner=id;
 const localMode=readModelPref(modeStorageKey(id));
 if(localMode?.mode==="free"){pinDedicatedFreeModel(localMode);updateModelTitle();return}
 if(localMode?.mode==="personal"&&!localMode.model){setChatModeScope(localMode.mode);S.provider="";S.model="";S.modelTitle="";S.allowPaid=false;S.selectedFree=false;updateModelTitle();return}
 let saved=null;
 try{saved=JSON.parse(localStorage.getItem(chatModelStorageKey(id))||"null")}catch{}
 if(saved&&typeof saved.provider==="string"&&/^[a-z][a-z0-9_-]{0,35}$/.test(saved.provider)&&
   typeof saved.model==="string"&&saved.model.length>0&&saved.model.length<=180&&
   typeof saved.title==="string"&&saved.title.length<=240){
  S.provider=saved.provider;
  S.model=saved.provider==="free"?"free:auto":saved.model;
  if(S.connectionsLoaded&&personalHfImageSelected()){restoreLegacyHfChat();return}
  setChatModeScope(S.provider==="free"?"auto":dedicatedFreeChoice(S.provider,S.model)?"free":"personal");
  S.modelTitle=saved.provider==="free"&&S.model==="free:auto"?"免费自动":saved.title;
  // Respect saved consent only after connections have loaded; login requests may finish in either order.
  S.allowPaid=S.connectionsLoaded===true&&Boolean(S.savedProviders[S.provider]?.consent);
  S.selectedFree=isFreeModel(S.provider,S.model);
  if(selectedChatMode==="free")pinDedicatedFreeModel(saved);
  if(!isAutoChatModel())writeModelPref(chatModelStorageKey(id)+":manual",{provider:S.provider,model:S.model,title:S.modelTitle});
 }else setFreeDefault(false);
 updateModelTitle();
}
function setFreeDefault(render=true){
 freeModeChoosing=false;setChatModeScope("auto");S.provider="free";S.model="free:auto";S.modelTitle="免费自动";S.allowPaid=false;S.selectedFree=true;
 if(render)updateModelTitle();
}
async function useSavedConnection(){
 const provider=$("keyProvider").value,entry=S.savedProviders[provider];
 if(homeBrandBinding?.provider===provider&&entry){const route=homeBrandBinding;homeBrandBinding=null;leaveProviderAuthorization();openHomeBrandModels(route);return}
 if(!entry){$("keyStatus").textContent="请先保存密钥";return}
 const button=$("useSavedKey");button.disabled=true;
 try{
  if(VIDEO_ONLY_PROVIDERS.has(provider)){leaveProviderAuthorization();return}
  if(provider==="replicate"){leaveProviderAuthorization();chooseReplicateImage();return}
  let model=S.provider===provider&&S.model?S.model:entry.model;
  if(provider==="openai"){
   const catalog=await api("/api/connections/openai/models",{});
   if(!catalog.verified||!Array.isArray(catalog.models)||!catalog.models.length)throw Error("OpenAI 官方目录未验证，请稍后再试");
   S.connected.openai=catalog.models;entry.verified=true;refreshSourceChips();
   const directId=S.provider==="openrouter"&&S.model.startsWith("openai/")?S.model.slice(7):null;
   const candidate=[directId,model].find(id=>id&&catalog.models.some(m=>m.id===id&&m.type==="text"));
   if(!candidate){leaveProviderAuthorization();activateSource("openai");openModels(true);return}
   model=candidate;
   await api("/api/connections/openai/selected",{model});entry.model=model;
  }
  if(!model){
   const manual=$("manualModel").value.trim();
   if(manual){
    await api("/api/connections/"+provider+"/selected",{model:manual});
    entry.model=manual;model=manual;
   }
  }
  if(!model){
   try{
    const models=await api("/api/connections/"+provider+"/models",{});
    const item=(models.models||[]).find(x=>x.type==="text")||(models.models||[])[0];
    if(item){model=item.id;entry.model=model;entry.verified=true;S.connected[provider]=models.models}
   }catch(e){$("keyStatus").textContent="密钥已保存。"+humanError(e)+"。可填写官方模型 ID 后使用。";return}
  }
  if(!model){$("keyStatus").textContent="密钥已保存。请填写官方模型 ID 后使用。";return}
  S.provider=provider;S.model=model;S.modelTitle=provider+" · "+model;
  S.allowPaid=!!entry.consent;S.selectedFree=isFreeModel(provider,model);
  rememberChatModelSelection();updateModelTitle();leaveProviderAuthorization();$("prompt").focus();
 }catch(e){if(e?.code==="AUTH"){entry.verified=false;refreshKeyPanel();$("keyAdvanced").open=true} $("keyStatus").textContent=humanError(e)}
 finally{button.disabled=false}
}
async function removeSavedKey(){
 const p=$("keyProvider").value;
 if(!S.savedProviders[p])return;
 if(!confirm("删除已保存的 "+p+" 密钥？"))return;
 try{
  await api("/api/connections/"+p+"/delete",{});
  delete S.savedProviders[p];delete S.connected[p];delete S.keys[p];
  if(S.provider===p){setFreeDefault(false);rememberChatModelSelection();updateModelTitle()}
  refreshKeyPanel();$("keyStatus").textContent="已断开";
 }catch(e){$("keyStatus").textContent=humanError(e)}
}

async function fetchMe(){
 const epoch=++accountFetchEpoch;
 try{
  const v=await api("/api/me",undefined,8000);if(epoch!==accountFetchEpoch)return;
  const old=String(S.user?.id||""),owner=String(v.user?.id||"");
  if(old!==owner){if(selectedChatMode==="local"){leaveLocalMode();localSession=null;localProfile=null;localChoice=""}closeCustomModelEditor();closeProviderAuthorization();++chatOpenEpoch;chatOpenLoading=false;S.savedProviders={};S.connected={};S.connectionsLoaded=false;S.connectionsLoading=false;connectionsReadFailed=false;connectionsFlight=null;restoredChatModelOwner=null;activateModelPrefOwner(owner||null);setFreeDefault(false)}
  S.user=v.user;syncChatToolsOwner();S.quota=v.quota;S.voiceTranscriptionConfigured=v.voiceTranscriptionConfigured===true;S.voiceMeloConfigured=v.voiceMeloConfigured===true;accountCheckedAt=Date.now();if(old&&old!==owner){S.chats=[];S.projects=[];S.notes=[];S.activeProjectId=null;newChat();if(owner){void fetchChats()}}setAuthUI();
  restoreChatModelSelection();chatModelPreferenceReady=true;updateModelTitle();void loadModelHistory();
  if(owner){void hydrateModelPreferences(owner);if(!S.connectionsLoaded)void fetchConnections();if($("modelDialog").open)void syncCatalogFavorites("models");if(S.freeToolsMode)void syncCatalogFavorites("tools")}
 }catch(e){if(epoch!==accountFetchEpoch)return;chatModelPreferenceReady=true;updateModelTitle();flashError("账号状态读取失败："+humanError(e))}
}
const RECENT_CHAT_LIMIT=20;
let chatFetchSerial=0,historyScope="",historyNextCursor=null,historyLoading=false;
function historyListMode(){return legacyHistoryView?"legacy":selectedChatMode}
function chatHistoryScope(){return JSON.stringify([S.user?.id||"",historyListMode(),S.activeProjectId||"",!!S.archivedView])}
function chatHistoryUrl(cursor=null){
 const params=new URLSearchParams();params.set("mode",historyListMode());
 if(S.activeProjectId)params.set("project",S.activeProjectId);
 if(S.archivedView)params.set("archived","1");
 if(cursor)params.set("cursor",cursor);
 const query=params.toString();
 return "/api/chats"+(query?"?"+query:"");
}
function mergeHistoryRows(previous,next){
 const map=new Map(previous.map(x=>[x.id,x]));
 for(const x of next)map.set(x.id,x);
 return [...map.values()];
}
function currentHistoryRequest(seq,scope){return seq===chatFetchSerial&&scope===chatHistoryScope()}
function combinedHistoryRows(chatRows,workRows){
 return [...chatRows.map(x=>({...x,kind:"chat"})),...workRows.map(x=>({...x,kind:"work",pinned_at:0}))].sort((a,b)=>Number(b.pinned_at||0)-Number(a.pinned_at||0)||Number(b.updated_at||0)-Number(a.updated_at||0)||String(b.id).localeCompare(String(a.id)));
}

function openHistoryRecord(item){void loadChat(item.id)}
function renderHistory(){
 if(selectedChatMode==="local"){renderLocalHistory();return}
 const recent=$("history"),pinned=$("pinnedHistory"),pinHeading=$("pinHeading"),scroller=$("sidebarChatScroll");
 const rows=combinedHistoryRows(mergeHistoryRows([],S.chats||[]),[]),hasPinned=!S.archivedView&&rows.some(x=>!!x.pinned_at);
 const normal=rows.filter(x=>!hasPinned||!x.pinned_at);
 const compact=!legacyHistoryView&&!S.archivedView&&!S.activeProjectId;
 $("historyToggle").hidden=!compact||!S.user;$("historyLegacy").hidden=legacyHistoryView||!S.user;
 const heading=legacyHistoryView?"旧记录":(S.archivedView?"已归档":S.activeProjectId?"项目":chatModeLabel())+(S.archivedView||S.activeProjectId?"聊天":"记录");
 if($("historyHeading").textContent!==heading)$("historyHeading").textContent=heading;
 const navHidden=!(S.activeProjectId||S.archivedView||legacyHistoryView);
 if($("navChat").hidden!==navHidden)$("navChat").hidden=navHidden;
 const count=rows.length?String(rows.length):"";
 if($("chatCount").textContent!==count)$("chatCount").textContent=count;
 if(pinHeading.hidden===hasPinned)pinHeading.hidden=!hasPinned;
 if(pinned.hidden===hasPinned)pinned.hidden=!hasPinned;
 const existing=new Map([...pinned.children,...recent.children].filter(el=>el.dataset.chatId).map(el=>[(el.dataset.kind||"chat")+":"+el.dataset.chatId,el]));
 const makeRow=x=>{
  const row=node("div","history-row");row.dataset.chatId=x.id;row.dataset.kind=x.kind;
  const select=node("button","history-select");select.type="button";
  select.append(iconSlot(x.kind==="work"?"briefcase":"message-circle"),node("span","history-title",""));
  select.addEventListener("click",()=>openHistoryRecord(x));
  if(x.kind==="work"){row.append(select);renderIcons(row);return row}
  const more=node("button","history-more");more.type="button";more.title="聊天操作";
  more.setAttribute("aria-haspopup","dialog");more.setAttribute("aria-expanded","false");
   more.append(iconSlot("ellipsis"));more.addEventListener("click",event=>{event.stopPropagation();openChatActions(x.id,more)});
  row.append(select,more);renderIcons(row);return row;
 };
 const update=x=>{
  const key=x.kind+":"+x.id,row=existing.get(key)||makeRow(x),active=S.chatId===x.id;
  if(row.classList.contains("active")!==active)row.classList.toggle("active",active);
  const name=x.title||"新对话",select=row.querySelector(".history-select"),text=row.querySelector(".history-title"),more=row.querySelector(".history-more");
  if(active)select.setAttribute("aria-current","true");else select.removeAttribute("aria-current");
  if(text.textContent!==name)text.textContent=name;
  if(select.title!==name)select.title=name;
  const aria=name+"的操作";if(more&&more.getAttribute("aria-label")!==aria)more.setAttribute("aria-label",aria);
  existing.set(key,row);return row;
 };
 const reconcile=(target,items,emptyText)=>{
  if(!items.length){
   if(!emptyText){if(target.childNodes.length)target.replaceChildren();return}
   for(const el of [...target.children])if(!el.classList.contains("hint"))el.remove();
   let hint=target.firstElementChild;
   if(!hint){hint=node("div","hint",emptyText);target.append(hint)}
   else if(hint.textContent!==emptyText)hint.textContent=emptyText;
   return;
  }
  let cursor=target.firstChild;const keep=new Set();
  for(const x of items){
   const row=update(x);keep.add(row);
   if(row!==cursor)target.insertBefore(row,cursor);
   cursor=row.nextSibling;
  }
  for(const child of [...target.children])if(!keep.has(child))child.remove();
 };
 const top=scroller.scrollTop;
 reconcile(pinned,hasPinned?rows.filter(x=>x.pinned_at):[],"");
 const empty=!S.user?"登录后查看聊天记录":!rows.length?(S.archivedView?"暂无归档聊天":"暂无记录"):"";
 reconcile(recent,compact?normal.slice(0,RECENT_CHAT_LIMIT):normal,empty);
 if(scroller.scrollTop!==top)scroller.scrollTop=top;
 if(historyActionAnchor)positionHistoryActions();
}
// A normal follow-up already carries the server chat id, model and timestamp.
function applyChatReceipt(result){
 if(!result?.assistantMessageId||result.replayed||!Number.isFinite(result.createdAt)||!result.provider||!result.model||
    historyLoading||historyScope!==chatHistoryScope()||S.archivedView||S.activeProjectId||S.chatId!==result.chatId)return false;
 const row=S.chats.find(r=>r.id===result.chatId);
 if(!row||row.archived_at||row.updated_at>result.createdAt)return false;
 Object.assign(row,{updated_at:result.createdAt,provider:result.provider,model:result.model});
 S.chats.sort((a,b)=>b.pinned_at-a.pinned_at||b.updated_at-a.updated_at||String(b.id).localeCompare(String(a.id)));
 renderHistory();
 return true;
}
async function fetchChats(){
 if(selectedChatMode==="local")return;
 const seq=++chatFetchSerial,scope=chatHistoryScope(),sameScope=historyScope===scope;
 const recent=!legacyHistoryView&&!S.archivedView&&!S.activeProjectId;
 const targetCount=!recent&&sameScope&&sidebarIsVisible()?Math.max(100,S.chats.length):100;
 historyLoading=true;historyNextCursor=null;
 if(!S.user){historyScope=scope;historyLoading=false;S.chats=[];renderHistory();return}
 try{
  let rows=[],cursor=null;
  do{
   const data=recent&&!cursor?await api("/api/chats/recent",{mode:historyListMode()}):await api(chatHistoryUrl(cursor));
   if(!currentHistoryRequest(seq,scope))return;
   rows=mergeHistoryRows(rows,data.chats||[]);
   const next=typeof data.nextCursor==="string"&&data.nextCursor!==cursor?data.nextCursor:null;
   cursor=next;
   if(!(data.chats||[]).length)cursor=null;
  }while(cursor&&rows.length<targetCount);
  if(!currentHistoryRequest(seq,scope))return;
  historyScope=scope;historyNextCursor=cursor;
  if(!sameScope)$("sidebarChatScroll").scrollTop=0;
  S.chats=rows;renderHistory();
 }catch(e){if(currentHistoryRequest(seq,scope))flashError("聊天列表读取失败："+humanError(e))}
 finally{if(seq===chatFetchSerial)historyLoading=false}
}
async function loadOlderHistory(explicit=false){
 const scope=chatHistoryScope(),seq=chatFetchSerial,cursor=historyNextCursor,box=$("sidebarChatScroll");

 if(!S.user||historyLoading||!cursor||historyScope!==scope||!sidebarIsVisible()||(!explicit&&box.scrollHeight-box.clientHeight-box.scrollTop>120))return;
 historyLoading=true;
 try{

  if(cursor){const data=await api(chatHistoryUrl(cursor));
  if(!currentHistoryRequest(seq,scope))return;
  S.chats=mergeHistoryRows(S.chats,data.chats||[]);
  historyNextCursor=(data.chats||[]).length&&typeof data.nextCursor==="string"&&data.nextCursor!==cursor?data.nextCursor:null;}
  renderHistory();
 }catch(e){if(currentHistoryRequest(seq,scope))flashError("旧聊天读取失败："+humanError(e))}
 finally{if(seq===chatFetchSerial)historyLoading=false}
}
let historyActionAnchor=null;
function closeHistoryActions(){
 const dialog=$("actionsDialog"),anchor=historyActionAnchor;
 historyActionAnchor=null;
 if(anchor)anchor.setAttribute("aria-expanded","false");
 if(dialog.open){dialog.close();queueLayerSync();}
 dialog.classList.remove("history-anchored");
 for(const key of ["left","right","top","max-height","width"])dialog.style.removeProperty(key);
}
function historyMenuPosition(anchor,drawer,menuHeight,viewportHeight){
 const left=drawer.left+8,right=drawer.right-8,width=Math.min(224,Math.max(0,right-left));
 const maxHeight=Math.max(60,viewportHeight-16),height=Math.min(menuHeight,maxHeight);
 const below=viewportHeight-8-anchor.bottom,above=anchor.top-8;
 const preferred=below>=height||below>=above?anchor.bottom+4:anchor.top-height-4;
 return {left:Math.max(left,Math.min(anchor.right-width,right-width)),top:Math.max(8,Math.min(preferred,viewportHeight-height-8)),width,maxHeight};
}
function positionHistoryActions(){
 const anchor=historyActionAnchor,dialog=$("actionsDialog");
 if(!anchor||!dialog.open)return;
 if(!anchor.isConnected||!sidebarIsVisible()){closeHistoryActions();return}
 const a=anchor.getBoundingClientRect(),d=$("sidebar").getBoundingClientRect(),scroller=$("sidebarChatScroll").getBoundingClientRect();
 if(a.bottom<=scroller.top||a.top>=scroller.bottom){closeHistoryActions();return}
 const height=window.visualViewport?.height||window.innerHeight;
 const pos=historyMenuPosition(a,d,dialog.scrollHeight+2,height);
 Object.assign(dialog.style,{left:pos.left+"px",top:pos.top+"px",right:"auto",width:pos.width+"px",maxHeight:pos.maxHeight+"px"});
}
function showHistoryActions(anchor){
 const dialog=$("actionsDialog");
 historyActionAnchor=anchor;anchor.setAttribute("aria-expanded","true");
 dialog.classList.add("history-anchored");
 if(!dialog.open){dialog.show();queueLayerSync();}
 positionHistoryActions();
}
function actionItem(icon,label,job){
 return iconButton(icon,label,async()=>{closeHistoryActions();try{await job()}catch(e){flashError(humanError(e))}});
}
function openChatActions(chatId=S.chatId,anchor=null){
 if(anchor&&historyActionAnchor===anchor&&$("actionsDialog").open){closeHistoryActions();return}
 closeHistoryActions();
 S.actionChatId=chatId;
 const list=$("chatActionList");list.replaceChildren();
 if(!chatId){list.append(actionItem("square-pen","新聊天",async()=>newChat()),actionItem("search","搜索聊天",async()=>show("searchDialog")));show("actionsDialog");return}
 const item=S.chats.find(x=>x.id===chatId)||{id:chatId};
 list.append(
  actionItem("share","分享 / 导出聊天",async()=>exportChat(chatId)),
  actionItem("pin",item.pinned_at?"取消置顶":"置顶聊天",async()=>{await api("/api/chats/"+chatId+"/pin",{pinned:!item.pinned_at});await fetchChats()}),
  anchor?iconButton("square-pen","重命名",()=>showHistoryRename(chatId,item.title,anchor)):actionItem("square-pen","重命名",async()=>{const name=prompt("聊天名称",item.title||"新对话");if(name?.trim()){await api("/api/chats/"+chatId+"/rename",{title:name.trim()});await fetchChats()}}),
  actionItem("archive",item.archived_at?"恢复聊天":"归档聊天",async()=>{await api("/api/chats/"+chatId+"/archive",{archived:!item.archived_at});if(S.chatId===chatId){const viewingLegacy=legacyHistoryView;newChat(Boolean(anchor));legacyHistoryView=viewingLegacy}await fetchChats()}),
  actionItem("trash","删除聊天",async()=>{if(!confirm("永久删除这段聊天及消息？"))return;await api("/api/chats/"+chatId+"/delete",{});if(S.chatId===chatId){const viewingLegacy=legacyHistoryView;newChat(Boolean(anchor));legacyHistoryView=viewingLegacy}await fetchChats()})
 );
 if(anchor)showHistoryActions(anchor);else show("actionsDialog");
}
function showHistoryRename(chatId,title,anchor){
 const list=$("chatActionList"),form=node("form","history-inline-rename"),input=node("input"),save=node("button","action-row","保存名称");
 list.replaceChildren();input.value=title||"新对话";input.maxLength=120;input.setAttribute("aria-label","聊天名称");save.type="submit";
 form.append(input,save);list.append(form,iconButton("arrow-up","取消",()=>{closeHistoryActions();openChatActions(chatId,anchor)}));
 form.addEventListener("submit",async event=>{
  event.preventDefault();const name=input.value.trim();if(!name)return;
  save.disabled=true;
  try{await api("/api/chats/"+chatId+"/rename",{title:name});closeHistoryActions();await fetchChats()}
  catch(e){flashError(humanError(e));save.disabled=false}
 });
 positionHistoryActions();input.focus({preventScroll:true});input.select();
}
async function readChatExport(api,id){
 const path="/api/chats/"+encodeURIComponent(id)+"?export=text";
 let title="聊天",cursor=null,first=true;const parts=[],seen=new Set();
 do{
  const d=await api(path+(cursor?"&cursor="+encodeURIComponent(cursor):""));
  if(!Array.isArray(d?.messages)||!("nextCursor" in d))throw Error("聊天导出未完成，请稍后重试");
  if(first){title=d.chat?.title||"聊天";first=false}
  for(const msg of d.messages){
   if(parts.length)parts.push("\n\n");
   parts.push((msg.role==="assistant"?"AI":"我")+"："+msg.body);
  }
  cursor=d.nextCursor;
  if(cursor!==null&&(typeof cursor!=="string"||!cursor||!d.messages.length||seen.has(cursor)))throw Error("聊天导出未完成，请稍后重试");
  if(cursor)seen.add(cursor);
 }while(cursor);
 return {title,parts};
}
async function exportChat(id){
 const {title,parts}=await readChatExport(api,id);
 const file=new File(parts,title.replace(/[\\/:*?"<>|]/g,"_")+".txt",{type:"text/plain"});
 if(navigator.share&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title}).catch(e=>{if(e.name!=="AbortError")throw e});return}
 const link=document.createElement("a"),url=URL.createObjectURL(file);link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
let chatSearchTimer=0,chatSearchSerial=0,chatSearchComposing=false;
function fuzzyChatMatch(value,query){
 const text=String(value||"").toLocaleLowerCase(),q=String(query||"").trim().toLocaleLowerCase();
 if(!q||text.includes(q))return true;
 let index=0;for(const char of q.replace(/\s+/g,"")){index=text.indexOf(char,index);if(index<0)return false;index+=char.length}return true;
}
function renderChatSearchRows(rows){
 const r=$("searchResults");r.replaceChildren();
 for(const c of rows){const b=iconButton(c.kind==="work"?"briefcase":"message-circle",c.title||"未命名记录",()=>{hide("searchDialog");openHistoryRecord(c)});r.append(b)}
}
function queueChatSearch(immediate=false){
 clearTimeout(chatSearchTimer);const serial=++chatSearchSerial,owner=S.user?.id,q=$("chatSearchInput").value.trim(),r=$("searchResults");
 if(!$("searchDialog").open)return;
 if(selectedChatMode==="local"){
  const rows=(localSession?.history()||[]).filter(c=>fuzzyChatMatch(c.title,q)||(localSession.get(c.id)?.messages||[]).some(m=>fuzzyChatMatch(m.content,q))).slice(0,35);
  renderChatSearchRows(rows);if(!rows.length)r.append(node("div","hint","未找到聊天"));return;
 }
 if(!owner){r.replaceChildren(node("div","hint","登录后搜索聊天记录"));return}
 const mode=historyListMode();
 const local=combinedHistoryRows(S.chats||[],[]).filter(c=>fuzzyChatMatch(c.title,q)).slice(0,35);renderChatSearchRows(local);
 if(!q){if(!local.length)r.append(node("div","hint","暂无聊天记录"));return}
 if(!local.length)r.append(node("div","hint","搜索中…"));
 const current=()=>serial===chatSearchSerial&&S.user?.id===owner&&historyListMode()===mode&&$("searchDialog").open&&$("chatSearchInput").value.trim()===q;
 const run=async()=>{try{
  const encoded=encodeURIComponent(q),result=await api("/api/chats/search?q="+encoded+"&mode="+encodeURIComponent(mode));if(!current())return;
  const chats=result.chats||[];
  const rows=combinedHistoryRows(chats,[]).slice(0,35);renderChatSearchRows(rows);
  if(!rows.length)r.append(node("div","hint","未找到聊天"));
 }catch(e){if(current()){renderChatSearchRows(local);r.append(node("div","hint",humanError(e)))}}};
 if(immediate)void run();else chatSearchTimer=setTimeout(run,350);
}
function searchChats(e){e.preventDefault();if(!chatSearchComposing)queueChatSearch(true)}
let uploadedFilesOwner=null,uploadedFilesSignature="",uploadedFilesRequest=0,uploadedFileItems=[],uploadedFileCursor="";
function uploadedFileKind(f){
 const type=String(f.type||"").toLowerCase(),name=String(f.name||"").toLowerCase();
 if(type.startsWith("image/")||/\.(png|jpe?g|webp|gif|avif|heic|heif)$/.test(name))return "image";
 if(type.startsWith("video/")||/\.(mp4|mov|webm|m4v|mkv|avi)$/.test(name))return "video";
 return "file-text";
}
function renderUploadedFiles(files,box){
 const signature=JSON.stringify(files.map(f=>[f.id,f.name,f.type,f.size,f.uploadedAt]));
 if(signature===uploadedFilesSignature&&box.children.length)return;
 const fragment=document.createDocumentFragment();
 for(const f of files){
  const a=node("button","file-link uploaded-file"),kind=uploadedFileKind(f);
  a.type="button";a.addEventListener("click",()=>ivOpenFile(f,a));
  const media=node("span","uploaded-file-media");const glyph=iconSlot(kind);media.append(glyph);renderIcons(media);
  if(kind==="image"){
   const img=node("img");img.alt="";img.loading="lazy";img.decoding="async";
   img.addEventListener("load",()=>{media.classList.add("has-thumbnail")},{once:true});
   img.addEventListener("error",()=>img.remove(),{once:true});
   media.append(img);img.src=f.url;
  }
  const info=node("span","uploaded-file-info");const title=node("strong","",f.name||"附件");const stamp=new Date(f.uploadedAt||NaN);
  const time=node("time","uploaded-file-time",Number.isFinite(stamp.getTime())?new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(stamp):"上传时间未记录");
  if(Number.isFinite(stamp.getTime()))time.dateTime=stamp.toISOString();
  info.append(title,node("span","uploaded-file-time",formatUploadedSize(f.size)+" · "+(kind==="image"?"图片":kind==="video"?"视频":String(f.name||"").split(".").pop().toUpperCase())),time);a.append(media,info);fragment.append(a);
 }
 if(!files.length)fragment.append(node("div","hint","尚无已上传文件"));
 box.replaceChildren(fragment);uploadedFilesSignature=signature;
}
function formatUploadedSize(n){n=Number(n)||0;return n>=1000000?(n/1000000).toFixed(2)+" MB":n>=1000?(n/1000).toFixed(1)+" KB":n+" B"}
async function openFiles(more=false,fromSettings=false){
 if(!S.user){show("authDialog");return}
 const owner=S.user.id,box=$("savedFiles"),request=++uploadedFilesRequest,button=$("filesMore");
 if(fromSettings){filesBackPage="settingsDialog";hide("settingsDialog")}
 if(!more){uploadedFileItems=[];uploadedFileCursor="";uploadedFilesSignature="";uploadedFilesOwner=owner;box.replaceChildren(node("div","hint","读取文件中…"))}
 if(more&&!uploadedFileCursor)return;
 show("filesDialog");closeMenu();button.disabled=true;
 try{
  const d=await api("/api/files"+(more?"?cursor="+encodeURIComponent(uploadedFileCursor):""));if(S.user?.id!==owner||request!==uploadedFilesRequest)return;
  const items=new Map(uploadedFileItems.map(f=>[f.id,f]));for(const f of d.files||[])items.set(f.id,f);
  uploadedFileItems=[...items.values()].sort((a,b)=>String(b.uploadedAt||"").localeCompare(String(a.uploadedAt||"")));
  uploadedFileCursor=d.nextCursor||"";renderUploadedFiles(uploadedFileItems,box);button.hidden=!uploadedFileCursor;
 }catch(e){if(S.user?.id===owner&&request===uploadedFilesRequest){if(!uploadedFileItems.length)box.replaceChildren(node("div","hint",humanError(e)));else flashError(humanError(e))}}
 finally{if(request===uploadedFilesRequest)button.disabled=false}
}
const CHAT_TEXT_SIZE_KEY="aigzt:chat-text-size";
const CHAT_TEXT_SIZES=Object.freeze({xs:0.875,sm:0.9375,normal:1,lg:1.125,xl:1.25});
function normalizeChatTextSize(value){
 const size=value==="small"?"xs":value==="large"?"xl":value;
 return Object.hasOwn(CHAT_TEXT_SIZES,size)?size:"normal";
}
function accountChatTextSizeKey(){const owner=S.user?.id;return owner?CHAT_TEXT_SIZE_KEY+":"+owner:CHAT_TEXT_SIZE_KEY}
function savedChatTextSize(){
 try{return normalizeChatTextSize(localStorage.getItem(accountChatTextSizeKey())??localStorage.getItem(CHAT_TEXT_SIZE_KEY))}
 catch{return "normal"}
}
function applyChatTextSize(value){
 const size=normalizeChatTextSize(value);
 document.documentElement.dataset.chatTextSize=size;
 requestAnimationFrame(refreshUserMessageFolds);
}
function previewChatTextSize(value){
 const preview=$("chatTextSizePreview");
 if(preview)preview.dataset.size=Object.hasOwn(CHAT_TEXT_SIZES,value)?value:"normal";
}
function syncChatTextSizeSettings(){
 const size=savedChatTextSize();
 const radio=$('settingsTextSize')?.querySelector('input[value="'+size+'"]');
 if(radio)radio.checked=true;
 previewChatTextSize(size);
 $("chatTextSizeStatus").textContent="";
}
const appearanceMedia=window.matchMedia("(prefers-color-scheme: dark)");
function normalizeAppearance(mode){return ["light","dark","system"].includes(mode)?mode:"light"}
function storedAppearance(){try{return normalizeAppearance(localStorage.getItem("aigzt:appearance"))}catch{return "light"}}
function normalizeBackgroundTheme(mode){return ["plain","rainbow","breathing"].includes(mode)?mode:"rainbow"}
function storedBackgroundTheme(){try{return normalizeBackgroundTheme(localStorage.getItem("aigzt:background-theme")||(localStorage.getItem("aigzt:rainbow")==="0"?"plain":"rainbow"))}catch{return "rainbow"}}
function syncAppearance(){
 const root=document.documentElement,mode=normalizeAppearance(root.dataset.appearance||storedAppearance()),dark=mode==="dark"||(mode==="system"&&appearanceMedia.matches);
 root.dataset.appearance=mode;root.dataset.theme=dark?"dark":"light";
 document.querySelector('meta[name="theme-color"]')?.setAttribute("content",S.currentTheme==="rainbow"?(dark?"#22253a":"#f2ecff"):(dark?"#151a21":"#ffffff"));
 root.dataset.backgroundTheme=normalizeBackgroundTheme(S.currentTheme);
 document.body.classList.toggle("rainbow-enabled",!dark&&S.currentTheme==="rainbow");
 const rainbow=$("settingRainbow");rainbow.checked=S.currentTheme==="rainbow";rainbow.disabled=false;
 const breathing=$("settingBreathing");if(breathing){breathing.checked=S.currentTheme==="breathing";breathing.disabled=false}
 for(const radio of document.querySelectorAll('input[name="appearanceMode"]'))radio.checked=radio.value===mode;
}
function setAppearance(mode){mode=normalizeAppearance(mode);try{localStorage.setItem("aigzt:appearance",mode)}catch{}document.documentElement.dataset.appearance=mode;syncAppearance()}
function applyTheme(mode){
 S.currentTheme=normalizeBackgroundTheme(mode);
 try{localStorage.setItem("aigzt:background-theme",S.currentTheme);localStorage.setItem("aigzt:rainbow",S.currentTheme==="rainbow"?"1":"0")}catch{}
 syncAppearance();
}
async function persistPrefs(){
 if(!S.user)return;
 await api("/api/preferences",{memoryEnabled:S.memoryEnabled,theme:S.currentTheme});
}
let settingsStateOwner=null,settingsOverviewAfterUsage=null;
function openUsageFromDrawer(){
 if(!S.user){closeMenu();show("authDialog");return}
 const dialog=$("settingsDialog"),usage=$("settingsUsage"),scroll=dialog.querySelector(".settings-scroll");
 if(dialog.open)return;
 if(settingsOverviewAfterUsage?.owner!==S.user.id)settingsOverviewAfterUsage={owner:S.user.id,open:settingsStateOwner===S.user.id&&usage.open,top:settingsStateOwner===S.user.id?scroll.scrollTop:0};
 dialog.removeAttribute("data-appearance-guest");
 dialog.setAttribute("data-usage-only","");
 $("settingsPageTitle").textContent="用量与限额";
 show("settingsDialog");
 usage.open=true;scroll.scrollTop=0;void loadUsageOverview();
}
function resetUsageDrawerView(){
 const dialog=$("settingsDialog");
 if(dialog.open||!dialog.hasAttribute("data-usage-only"))return;
 dialog.removeAttribute("data-usage-only");
 $("settingsPageTitle").textContent="设置";
 $("settingsUsage").open=Boolean(S.user&&settingsOverviewAfterUsage?.owner===S.user.id&&settingsOverviewAfterUsage.open);
}
async function openSettings(fromDrawer=false){
 const dialog=$("settingsDialog");resetUsageDrawerView();dialog.toggleAttribute("data-appearance-guest",!S.user);
 show("settingsDialog");closeMenu();syncAppearance();
 if(!S.user){for(const item of dialog.querySelectorAll("details.settings-entry"))item.open=false;$("settingsAppearance").open=true;dialog.querySelector(".settings-scroll").scrollTop=0;return}
 $("settingsEmail").textContent=S.user.email;
 syncChatTextSizeSettings();
 showDeviceMediaSettings();
 if(settingsStateOwner!==S.user.id){settingsStateOwner=S.user.id;for(const item of $("settingsDialog").querySelectorAll("details.settings-entry"))item.open=false;$("settingsDialog").querySelector(".settings-scroll").scrollTop=0;$("savedMessagesList").hidden=true;}
 $("settingsExportChat").disabled=!S.chatId;
 if(fromDrawer){$("settingsCustom").open=false;dialog.querySelector(".settings-scroll").scrollTop=0;}
 else if(settingsOverviewAfterUsage?.owner===S.user.id)dialog.querySelector(".settings-scroll").scrollTop=settingsOverviewAfterUsage.top;
 settingsOverviewAfterUsage=null;
 if($("settingsCustom").open)selectModeDirective(selectedChatMode,true);
 $("settingsDictationLang").value=settingsDictationLanguage();
 updateTokenSettingsSummary();
 try{
  const owner=S.user?.id;const d=await api("/api/memory");if(owner!==S.user?.id)return;S.notes=d.notes||[];S.memoryEnabled=d.enabled;applyTheme(d.theme);
  $("settingMemory").checked=S.memoryEnabled;renderNotes();
 }catch(e){flashError(humanError(e))}
}
function updateTokenSettingsSummary(){
 const target=$("settingsTokenSummary");if(!target)return;
 let reported=0,input=0,output=0,total=0;
 for(const row of $("messageList").querySelectorAll(".message.assistant")){
  let u=null;try{u=JSON.parse(row.dataset.usage||"null")}catch{}
  if(!u||typeof u!=="object")continue;
  if(!Number.isSafeInteger(u.total)||u.total<0)continue;
  reported++;total+=u.total;
  if(Number.isSafeInteger(u.input)&&u.input>=0)input+=u.input;
  if(Number.isSafeInteger(u.output)&&u.output>=0)output+=u.output;
 }
 target.textContent=reported?"已报告用量："+reported+" 条 · 输入 "+input.toLocaleString()+" · 输出 "+output.toLocaleString()+" · 合计 "+total.toLocaleString()+" tokens":"当前聊天暂无服务商返回的 Token 统计";
}
let usageOverviewCache=null,usageOverviewFlight=null,usageGeneration=0;
function invalidateUsageOverview(owner){
 if(!owner||owner!==S.user?.id)return;
 usageGeneration++;usageOverviewCache=null;
 if($("settingsDialog")?.open&&$("settingsUsage")?.open)void loadUsageOverview();
}
const usageRangeCache=new Map();
let usageCacheOwner=null,usageRenderedRange=null;
const usageDay=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
function usageCachedRange(owner,range,day){const saved=usageRangeCache.get(range);return saved?.owner===owner&&saved.data.day===day?saved:null;}
function usageSnapshotHistorical(snap,now){return !!snap.stale||!Number.isFinite(snap.at)||snap.at>now||now-snap.at>=30*60000;}
function usageFieldHistorical(snap,field,now){return usageSnapshotHistorical(snap,now)||!Number.isFinite(field.resetAt)||field.resetAt<=now||!Number.isSafeInteger(field.limit)||field.limit<=0||!Number.isSafeInteger(field.remaining)||field.remaining<0||field.remaining>field.limit;}
function usageQuotaCurrent(q,now){const v=q.dailyQuota;return !!v&&!q.sharesSitePool&&Number.isFinite(v.at)&&v.at<=now&&Number.isFinite(v.validUntil)&&v.validUntil>now&&now-v.at<30*60000&&Number.isSafeInteger(v.total)&&v.total>0&&Number.isSafeInteger(v.remaining)&&v.remaining>=0&&v.remaining<=v.total;}
function usageLoadingPlaceholder(root){const panel=node("div","usage-loading");panel.setAttribute("aria-hidden","true");for(let i=0;i<3;i++){const section=node("div","usage-loading-row");section.append(node("span","usage-skeleton-label"),node("span","usage-skeleton-bar"),node("span","usage-skeleton-note"));panel.append(section)}root.replaceChildren(panel);}
function usageNum(n){return typeof n==="number"&&Number.isFinite(n)?n.toLocaleString("zh-CN"):"未提供"}
function usageSum(rows){
 return rows.reduce((v,r)=>{for(const k of ["requests","succeeded","failed","reported","input_tokens","output_tokens","total_tokens"])v[k]+=(Number(r[k])||0);return v},{requests:0,succeeded:0,failed:0,reported:0,input_tokens:0,output_tokens:0,total_tokens:0});
}
function usageToken(n,reported,requests){return reported?usageNum(n)+(reported<requests?"（部分）":""):"未报告"}
function usageCell(value){
 return node("td",value==="未报告"||value==="未提供"?"usage-unreported":"",String(value));
}
function usageIcon(name){const icon=iconSlot(name);icon.setAttribute("aria-hidden","true");renderIcons(icon);return icon;}
function usageHeading(text,icon,tag="h3"){const heading=node(tag,"usage-title");heading.append(usageLabel(text,usageIcon(icon)));return heading;}
function usageLabel(text,mark,subtext){
 const label=node("span","usage-label");if(mark)label.append(mark);
 const name=node("span","usage-name",text);name.title=text;if(subtext)name.append(node("small","usage-name-secondary",subtext));label.append(name);return label;
}
function usageTable(headers,rows,icons=[],subtexts=[]){
 const wrap=node("div","usage-table-wrap"),table=node("table","usage-table"),thead=node("thead"),tr=node("tr");wrap.tabIndex=0;wrap.setAttribute("role","region");wrap.setAttribute("aria-label","用量表格");
 for(const x of headers)tr.append(node("th","",String(x)));
 thead.append(tr);table.append(thead);
 const body=node("tbody");
 rows.forEach((values,i)=>{const row=node("tr");for(const x of values)row.append(usageCell(x));if(icons[i])row.firstChild.replaceChildren(usageLabel(values[0],icons[i],subtexts[i]));body.append(row)});
 table.append(body);wrap.append(table);return wrap;
}
function usageProviderName(p){return p?providerLabel(p):"未确定"}
function usagePercent(pool){
 const clamp=n=>Number.isFinite(n)?Math.min(100,Math.max(0,n)):null;
 if(!pool||!pool.known||!Number.isFinite(pool.total)||pool.total<=0)return {percent:null,label:"额度待核实",reference:false};
 if(!pool.unknown){const percent=clamp(100*pool.used/pool.total);return {percent,label:percent===null?"额度待核实":"已用",reference:false};}
 return {percent:null,label:"总体额度待核实",reference:false};
}
function usageModeBar(title,mode,total,all){
 const section=node("section","usage-mode"),head=node("div","usage-mode-head"),name=node("strong");name.append(usageLabel(title,usageIcon({auto:"zap",free:"compass",personal:"circle-user",work:"briefcase"}[mode])));section.dataset.mode=mode;head.append(name,node("span","usage-mode-count","已调用 "+usageNum(total.requests)+" 次"));section.append(head);
 const track=node("div","usage-progress"),fill=node("span","usage-progress-fill");const share=all.requests>0?100*total.requests/all.requests:0;fill.style.width=(Number.isFinite(share)?Math.min(100,Math.max(0,share)):0)+"%";track.setAttribute("role","img");track.setAttribute("aria-label","占本期调用 "+Math.round(Number.isFinite(share)?Math.min(100,Math.max(0,share)):0)+"%");track.append(fill);section.append(track);
 const foot=node("div","usage-mode-foot");foot.append(node("span","","成功 "+usageNum(total.succeeded)+" · 失败 "+usageNum(total.failed)),node("span","","Tokens "+usageToken(total.total_tokens,total.reported,total.requests)));section.append(foot);return section
}
function usageModelRows(d,providers=[]){
 const models=new Map();for(const r of d.rows||[]){if(!["auto","shared","free","personal","work","voice-asr","voice-tts"].includes(r.mode)||!r.requests)continue;const p=r.actual_provider||r.provider,m=r.actual_model||r.model,key=JSON.stringify([p,m]);if(!models.has(key))models.set(key,{p,m,rows:[]});models.get(key).rows.push(r)}
 return [...models.values()].map(x=>({...x,t:usageSum(x.rows)})).sort((a,b)=>b.t.requests-a.t.requests).map(x=>{providers.push(x.p);return [x.m,usageNum(x.t.requests),usageNum(x.t.succeeded),usageNum(x.t.failed),usageToken(x.t.total_tokens,x.t.reported,x.t.requests)]})
}
function compactQuotaTable(items,rows){
 const wrap=node("div","usage-table-wrap"),table=node("table","usage-table"),head=node("thead"),tr=node("tr");wrap.tabIndex=0;wrap.setAttribute("role","region");wrap.setAttribute("aria-label","服务商用量表格");
 for(const label of ["服务商","本站调用","Tokens","官方额度快照"])tr.append(node("th","",label));head.append(tr);table.append(head);const body=node("tbody");
 for(const q of items){const p=q.provider,used=q.used||usageSum([]),now=Date.now(),quota=q.dailyQuota,valid=usageQuotaCurrent(q,now);
  const row=node("tr"),label=node("td");label.append(usageLabel(providerLabel(p),providerLogo(p)));const quotaCell=usageCell(valid?usageNum(quota.remaining):q.sharesSitePool?"共用":"未提供");if(valid)quotaCell.append(node("small","usage-quota-used","/ "+usageNum(quota.total)+" 次 · "+(p==="groq"?(q.selectedModel||"所选模型"):"账号")));row.append(label,usageCell(usageNum(used.requests)),usageCell(usageToken(used.total_tokens,used.reported,used.requests)),quotaCell);body.append(row);
  const detail=node("tr","quota-detail-row"),cell=node("td");cell.colSpan=4;
  if(!q.sharesSitePool&&!valid)cell.append(node("p","small-note",q.unavailable?"读取失败，可刷新重试。":q.snapshots?.length?"暂无有效的每日请求快照。":"余量未提供"));
  for(const snap of q.snapshots||[]){
   const stale=usageSnapshotHistorical(snap,now),stamp=Number.isFinite(snap.at)?new Date(snap.at).toLocaleString("zh-CN",{timeZone:"Asia/Shanghai"}):"时间未提供";
   cell.append(node("p",stale?"small-note usage-stale":"small-note",(snap.model||"账号")+" · "+stamp+(stale?" · 历史快照":"")));
   if(snap.source==="key"&&Number.isFinite(snap.creditRemaining))cell.append(node("p","small-note","API Key 消费限额剩余（非账户余额）USD "+usageNum(snap.creditRemaining)));
   if(snap.source==="deepseek-balance"){
    const balances=Array.isArray(snap.balances)?snap.balances.filter(b=>["CNY","USD"].includes(b?.currency)&&[b.granted,b.toppedUp].every(v=>typeof v==="string"&&/^\d{1,18}(?:\.\d{1,8})?$/.test(v))):[];
    for(const b of balances)cell.append(node("p","small-note",b.currency+" · API 赠金 "+b.granted+" · 充值余额 "+b.toppedUp));
    if(balances.length)cell.append(node("p","small-note","恢复时间未提供"));
   }
   if(snap.fields?.length){const detailTable=usageTable(["额度项目","总量","已用","剩余"],snap.fields.map(f=>[f.label+(usageFieldHistorical(snap,f,now)?"（历史/无效）":""),usageNum(f.limit),Number.isSafeInteger(f.limit)&&Number.isSafeInteger(f.remaining)&&f.limit>0&&f.remaining>=0&&f.remaining<=f.limit?usageNum(f.limit-f.remaining):"未提供",usageNum(f.remaining)]),snap.fields.map(()=>usageIcon("layers")));const detailRows=detailTable.querySelectorAll("tbody tr");snap.fields.forEach((f,i)=>{if(usageFieldHistorical(snap,f,now))detailRows[i]?.classList.add("usage-stale")});cell.append(detailTable)}
  }
  const mr=rows.filter(r=>(r.actual_provider||r.provider)===p);if(mr.length)cell.append(usageTable(["模型","调用","Tokens"],mr.map(r=>[r.actual_model||r.model,usageNum(r.requests),usageToken(r.total_tokens,r.reported,r.requests)]),mr.map(()=>providerLogo(p))));
  if(cell.childNodes.length){detail.append(cell);body.append(detail)}
 }table.append(body);wrap.append(table);return wrap
}
function usageProviderGroups(d,kind){
 const rows=(d.rows||[]).filter(r=>{
  const site=["site-zai","site-aion","site-ovh","site-gemini","site-aether","site-grex","site-kado"].includes(r.provider);
  return kind==="shared"?site||["auto","shared"].includes(r.mode):!site&&["free","personal"].includes(r.mode);
 }),map=new Map((d.quotas||[]).filter(q=>q.kind===kind).map(q=>[q.provider,{...q}]));
 for(const r of rows){const p=r.actual_provider||r.provider;if(!map.has(p))map.set(p,{provider:p,kind,snapshots:[],historical:true})}
 const all=[...map.values()].map(q=>({...q,used:usageSum(rows.filter(r=>(r.actual_provider||r.provider)===q.provider))})).sort((a,b)=>b.used.requests-a.used.requests);
 return {rows,used:all.filter(q=>q.used.requests>0),unused:all.filter(q=>!q.used.requests&&!q.historical)}
}
function renderUsageOverview(d){
 const root=$("settingsUsageResults"),fragment=document.createDocumentFragment(),rows=d.rows||[],all=usageSum(rows),totals=node("div","usage-totals");
 totals.append(usageHeading("总计 · "+usageNum(all.requests)+" 次","list-checks"),node("p","small-note","成功 "+usageNum(all.succeeded)+" · 失败 "+usageNum(all.failed)+" · Tokens "+usageToken(all.total_tokens,all.reported,all.requests)));
 if(d.billing?.reported){
  const cost=d.billing.usd.toLocaleString("zh-CN",{maximumSignificantDigits:8});
  totals.append(node("p","small-note","已报告计费 USD "+cost+" · "+usageNum(d.billing.charged)+" 次产生费用"+(d.billing.reported<all.requests?" · 其余调用计费未报告":"")));
 }else totals.append(node("p","small-note","实际计费未报告"));
 fragment.append(totals);
 for(const [title,mode,keys] of [["自动模式","auto",["auto","shared"]],["自由模式","free",["free"]],["个人模式","personal",["personal"]],["工作模式","work",["work"]]])fragment.append(usageModeBar(title,mode,usageSum(rows.filter(r=>keys.includes(r.mode))),all));
 const providers=[],list=usageModelRows(d,providers);if(list.length)fragment.append(usageHeading("已使用模型 · "+list.length,"layers"),usageTable(["模型","调用","成功","失败","Tokens"],list,providers.map(p=>p?providerLogo(p):usageIcon("layers")),providers.map(usageProviderName)));
 for(const [kind,title,icon] of [["shared","平台使用量","layers"],["personal","个人 API 使用量","key"]]){
  const groups=usageProviderGroups(d,kind);fragment.append(usageHeading(title,icon));
  if(kind==="personal"&&d.personalUsage?.length){
   const labels={chat:"聊天","image-generation":"文生图","image-edit":"图生图","video-generation":"视频生成"};
   fragment.append(usageTable(["个人模式","调用","成功","失败","Tokens"],d.personalUsage.map(r=>[labels[r.feature]||r.feature,usageNum(r.requests),usageNum(r.succeeded),usageNum(r.failed),usageToken(r.total_tokens,r.reported,r.requests)])));
  }
  if(groups.used.length)fragment.append(compactQuotaTable(groups.used,groups.rows));else fragment.append(node("p","small-note","本期暂无已记录调用"));
  if(groups.unused.length)fragment.append(usageHeading("其他已连接线路 · "+groups.unused.length,"link","h4"),compactQuotaTable(groups.unused,groups.rows));
 }
 const names={chat:"聊天",vision:"图片识别","file-analysis":"文件分析","image-generation":"图片生成","image-edit":"图片编辑","video-generation":"视频生成","video-project":"视频项目","voice-asr":"语音识别","voice-tts":"语音生成","web-search":"联网搜索",translation:"翻译",work:"工作任务"};
 if(d.features?.length){
   const icons={chat:"message-circle",vision:"scan","file-analysis":"file-text","image-generation":"image","image-edit":"palette","video-generation":"film","video-project":"clapperboard","voice-asr":"mic","voice-tts":"volume-2","web-search":"search",translation:"languages",work:"briefcase"};
  fragment.append(usageHeading("功能用量","list-checks"),usageTable(["功能","调用","成功","失败","Tokens"],d.features.map(r=>[names[r.feature]||r.feature,usageNum(r.requests),usageNum(r.succeeded),usageNum(r.failed),usageToken(r.total_tokens,r.reported,r.requests)]),d.features.map(r=>usageIcon(icons[r.feature]||"list-checks"))));
 }
 if(d.imageUsage?.jobs||rows.some(r=>r.legacyVoice)){
  const history=node("section","usage-section"),audio=rows.filter(r=>r.legacyVoice);
  history.append(usageHeading("作图任务与旧语音记录","image"));
  if(d.imageUsage?.jobs)history.append(node("p","small-note","免费作图任务 "+usageNum(d.imageUsage.jobs)+" · 已完成 "+usageNum(d.imageUsage.succeeded)));
  if(audio.length)history.append(node("p","small-note","旧语音记录 "+usageNum(usageSum(audio).requests)+" 次"));
  fragment.append(history);
 }
 if(d.legacyRows?.length){const old=node("section","usage-section");old.append(usageHeading("历史 UTC 用量（独立口径）","clock"),usageTable(["UTC 日期 / 模式 / 服务商","调用","Tokens"],d.legacyRows.map(r=>[r.day+" · "+({auto:"自动",shared:"共享",free:"自由",personal:"个人"}[r.mode]||r.mode)+" · "+usageProviderName(r.actual_provider||r.provider),usageNum(r.requests),usageToken(r.total_tokens,r.reported,r.requests)]),d.legacyRows.map(r=>r.actual_provider||r.provider?providerLogo(r.actual_provider||r.provider):usageIcon("layers"))));fragment.append(old)}
 root.replaceChildren(fragment);root.dataset.usageState="ready";usageRenderedRange=d.range;renderUsageDetails(d)
}
/* BEGIN PERSONAL ZERO GPU QUOTA */
let zeroGpuView={owner:null,accounts:null,site:null,at:0,flight:null,error:false};
function usesPersonalZeroGpu(row){return Boolean(row?.personalHfImage||row?.mediaKind&&row.protocol?.startsWith("hf-gradio-"))}
function gpuQuotaSeconds(n){
 if(n===null||!Number.isFinite(n))return "未提供";
 if(n>0&&n<0.01)return "不到 0.01 秒";
 const ticks=Math.round(n*100),min=Math.floor(ticks/6000),sec=ticks%6000/100;
 return (min?min+"分":"")+sec+"秒";
}
function zeroGpuDate(ms){
 return ms===null||!Number.isFinite(ms)?"未提供":new Date(ms).toLocaleString("zh-CN",{timeZone:"Asia/Shanghai",hour12:false});
}
function zeroGpuProgress(percent){
 const known=Number.isFinite(percent);
 const track=node("div","usage-progress"+(known?"":" unknown"));
 track.setAttribute("role","img");
 track.setAttribute("aria-label",known?"剩余 "+percent+"%":"剩余比例未知");
 if(known){
  const fill=node("span","usage-progress-fill");fill.style.width=Math.max(0,Math.min(100,percent))+"%";track.append(fill);
 }
 return track;
}
function showZeroGpuQuota(root,account){
 const site=root.dataset.mode==="auto",snapshot=account?.quota;
 const q=!site&&snapshot?.resetsAt&&snapshot.checkedAt<snapshot.resetsAt&&snapshot.resetsAt<=Date.now()?null:snapshot;
 const title=site?"网站图生图":account?.name?"个人 · @"+account.name:"个人";
 const problem={permission:"无额度读取权限",auth:"Hugging Face 授权无效","identity-unavailable":"账号暂未核实",unavailable:"暂未取得官方额度",unconfigured:"未绑定"}[account?.status];
 const heading=node("div","usage-mode-head"),name=node("strong");
 name.append(usageLabel(title,usageIcon(site?"zap":"circle-user")));
 const text=q?(account.stale?"上次剩余 ":"剩余 ")+gpuQuotaSeconds(q.remaining)+(q.percent===null?"":" · "+q.percent+"%"):problem||(snapshot?"等待更新":"读取中…");
 heading.append(name,node("span","usage-mode-count",text));
 root.replaceChildren(heading,zeroGpuProgress(q?.percent??null));
 if(!site&&account?.providers?.some(p=>S.savedProviders?.[p]?.personalHfImage))
  root.append(node("small","usage-quota-unknown","个人文生图、图生图和视频生成共享此账号的 ZeroGPU 秒数"));
 if(q){
  const foot=node("div","usage-mode-foot");
  foot.append(node("span","","已用 "+gpuQuotaSeconds(q.used)),node("span","","总计 "+gpuQuotaSeconds(q.base)));
  const detail=node("div","usage-mode-foot");
  detail.append(node("span","","恢复（北京时间）： "+zeroGpuDate(q.resetsAt)),node("span","","超额付费： "+gpuQuotaSeconds(q.overquotaUsed)));
  root.append(foot,detail);
  root.append(node("small","usage-quota-unknown",(account.stale?"上次记录 · ":"查询时间 · ")+zeroGpuDate(q.checkedAt)));
 }
}
function renderZeroGpuQuota(state){
 if(state.owner!==S.user?.id)return;
 for(const target of els("[data-zero-gpu-provider]")){
  if(!usesPersonalZeroGpu(S.savedProviders[target.dataset.zeroGpuProvider])){target.replaceChildren();continue}
  const a=state.accounts?.find(a=>a.providers.includes(target.dataset.zeroGpuProvider));
  if(!a){target.textContent=state.flight?"读取 ZeroGPU 额度…":"ZeroGPU 额度暂不可查";continue}
  const first=a.providers.find(p=>els("[data-zero-gpu-provider]").some(el=>el.dataset.zeroGpuProvider===p));
  if(first&&first!==target.dataset.zeroGpuProvider){target.textContent=(a.name?"@"+a.name+" · ":"")+"同一账号共享额度";continue}
  target.dataset.mode="personal";target.classList.add("usage-mode");showZeroGpuQuota(target,a);
 }
 const box=$("settingsZeroGpu");
 box.replaceChildren();box.hidden=false;
 const title=node("h4","usage-title");
 title.append(usageLabel("Hugging Face ZeroGPU",compactBrand("huggingface.co","Hugging Face")));box.append(title);
 const website=node("div","usage-mode");website.dataset.mode="auto";
 showZeroGpuQuota(website,state.site);box.append(website);
 const anonymous=node("div","usage-mode-head");
 anonymous.append(node("strong","","网站文生图"),node("span","usage-mode-count","匿名额度未公开"));
 box.append(anonymous);
 const accounts=state.accounts?.length?state.accounts:[{status:state.error?"unavailable":state.accounts?"unconfigured":null}];
 for(const account of accounts){
  const group=node("div","usage-mode");group.dataset.mode="personal";
  showZeroGpuQuota(group,account);box.append(group);
 }
}
async function loadZeroGpuQuota(refreshProvider="",reload=false){
 const owner=S.user?.id;if(!owner)return;
 if(zeroGpuView.owner!==owner){zeroGpuView={owner,accounts:null,site:null,at:0,flight:null,error:false};renderZeroGpuQuota(zeroGpuView)}
 const state=zeroGpuView;
 if(state.flight){
  if(!refreshProvider)return state.flight;
  await state.flight;
  if(S.user?.id!==owner||zeroGpuView!==state)return;
  return loadZeroGpuQuota(refreshProvider);
 }
 if(!refreshProvider&&!reload&&state.site&&state.at>Date.now()-30000&&![state.site,...state.accounts||[]].some(a=>a?.quota?.checkedAt<a?.quota?.resetsAt&&a.quota.resetsAt<=Date.now())){renderZeroGpuQuota(state);return}
 const suffix=refreshProvider?"?refresh="+encodeURIComponent(refreshProvider):"";
 state.flight=(async()=>{
  try{
   const data=await api("/api/usage/zero-gpu"+suffix,undefined,18000);
   if(S.user?.id!==owner||zeroGpuView!==state)return;
   if(Object.hasOwn(data,"accounts")){state.accounts=data.accounts;state.error=false}
   if(Object.hasOwn(data,"site"))state.site=data.site;
  }catch{
   if(refreshProvider!=="site"){state.accounts=state.accounts?.map(a=>({...a,status:"unavailable",stale:!!a.quota}))||null;state.error=true}
   if(!/^custom-[a-f0-9]{28}$/.test(refreshProvider))state.site={...state.site,status:"unavailable",stale:!!state.site?.quota};
  }finally{
   state.at=Date.now();state.flight=null;
   if(zeroGpuView===state)renderZeroGpuQuota(state);
  }
 })();
 renderZeroGpuQuota(state);return state.flight;
}
/* END PERSONAL ZERO GPU QUOTA */
function renderUsageDetails(d){
 const root=$("settingsUsageDetails");root.replaceChildren();
 if(d.historical?.reported>0)root.append(node("p","settings-hint","未分类历史回复 "+usageNum(d.historical.reported)+" 条 · Tokens "+usageNum(d.historical.total_tokens)));
 $("settingsQuotaSummary").textContent="更新 "+new Date(d.at).toLocaleTimeString("zh-CN",{timeZone:"Asia/Shanghai",hour:"2-digit",minute:"2-digit"})
}
function initYouCreditForm(){
 const form=$("youCreditForm"),field=$("youCreditKey"),state=$("youCreditState");
 if(!form||!field||!state)return;
 $("workProviderEvidence")?.querySelector(".you-credit-brand")?.replaceWith(compactBrand("you.com","You.com"));
 const button=form.querySelector("button[type=submit]");
 let generation=0;
 const clear=()=>{++generation;field.value="";state.textContent="未查询。";button.disabled=false};
 $("settingsUsage")?.addEventListener("toggle",()=>{if(!$("settingsUsage").open)clear()});
 $("settingsDialog")?.addEventListener("close",clear);
 form.addEventListener("submit",async event=>{
  event.preventDefault();
  const owner=S.user?.id;if(!owner||button.disabled)return;
  const key=field.value.trim(),run=++generation;field.value="";button.disabled=true;state.textContent="查询中…";
  try{
   const row=await api("/api/usage/work/you-balance",{key},10000);
   if(owner!==S.user?.id||run!==generation)return;
   const amount=(row.balanceCents/100).toLocaleString("zh-CN",{style:"currency",currency:"USD",maximumFractionDigits:6});
   const scope=row.scope==="organization"?"组织共享余额":row.scope==="account"?"个人账号余额":"账号范围未报告";
   state.textContent=scope+" · "+amount+" · "+new Date(row.checkedAt).toLocaleTimeString("zh-CN")+" · 额度恢复时间未报告";
  }catch(error){if(owner===S.user?.id&&run===generation)state.textContent=humanError(error)}
  finally{if(run===generation)button.disabled=false}
 });
}
let usageRange="today";
async function loadUsageOverview(force=false){
 const owner=S.user?.id;if(!owner||!$("settingsUsage").open)return;
 const target=$("settingsQuotaSummary"),button=$("settingsUsageRefresh"),root=$("settingsUsageResults"),day=usageDay();
 if(usageCacheOwner!==owner){usageCacheOwner=owner;usageRangeCache.clear();usageOverviewCache=null;usageOverviewFlight=null;usageRenderedRange=null;root.replaceChildren();$("settingsUsageDetails").replaceChildren();}
 if(!usageOverviewCache)for(const cached of usageRangeCache.values())cached.at=0;
 const cached=usageCachedRange(owner,usageRange,day);
 if(!force&&cached&&Date.now()-cached.at<30000){usageOverviewFlight=null;button.disabled=false;usageOverviewCache=cached;renderUsageOverview(cached.data);root.setAttribute("aria-busy","false");return}
 if(usageOverviewFlight?.owner===owner&&usageOverviewFlight.range===usageRange&&usageOverviewFlight.day===day&&usageOverviewFlight.generation===usageGeneration)return usageOverviewFlight.job;
 const flight={owner,range:usageRange,day,generation:usageGeneration,job:null};usageOverviewFlight=flight;button.disabled=true;root.setAttribute("aria-busy","true");
 if(cached){if(usageRenderedRange!==flight.range||root.dataset.usageState!=="ready")renderUsageOverview(cached.data);target.textContent="更新中（上次记录）";}
 else{usageRenderedRange=null;root.dataset.usageState="loading";$("settingsUsageDetails").replaceChildren();usageLoadingPlaceholder(root);target.textContent="读取中…";}
 flight.job=(async()=>{try{
  const d=force?await api("/api/usage/overview?range="+encodeURIComponent(flight.range)+"&verify=openrouter",undefined,20000):await api("/api/usage/overview?range="+encodeURIComponent(flight.range),undefined,15000);
  if(S.user?.id!==owner||usageOverviewFlight!==flight||flight.generation!==usageGeneration)return;
  if(d.range!==flight.range||d.day!==usageDay())throw Error("日期已变化，请刷新");
  usageOverviewCache={owner,at:Date.now(),data:d};usageRangeCache.set(flight.range,usageOverviewCache);renderUsageOverview(d);
 }catch(e){if(S.user?.id===owner&&usageOverviewFlight===flight){const retained=usageCachedRange(owner,flight.range,usageDay());if(retained){renderUsageOverview(retained.data);target.textContent="更新失败 · 显示本期上次记录"}else{usageRenderedRange=null;root.dataset.usageState="error";root.replaceChildren(node("p","small-note","用量读取失败"));target.textContent="读取失败，可刷新重试"}}}
 finally{if(usageOverviewFlight===flight){usageOverviewFlight=null;button.disabled=false;root.setAttribute("aria-busy","false")}}})();
 return flight.job;
}
function sizeSettingsEditor(field){
 if(!field.getClientRects().length)return;
 const expandFull=field.id==="modelInstruction";
 if(expandFull&&CSS.supports("field-sizing","content"))return;
 field.style.height="";
 if(!expandFull&&document.activeElement!==field)return;
 const border=field.offsetHeight-field.clientHeight,min=field.offsetHeight;
 field.style.height=Math.max(min,field.scrollHeight+border)+"px";
}
function revealSettingsEditor(field,align=false){
 const page=$("settingsDialog"),scroll=page.querySelector(".settings-scroll");
 if(!page.open||!field.getClientRects().length)return;
 const box=scroll.getBoundingClientRect(),r=field.getBoundingClientRect();
 if(align||r.top<box.top+8||r.top>box.bottom-44||(r.height<box.height-16&&r.bottom>box.bottom-8))scroll.scrollTop+=r.top-box.top-12;
}
function locateSettingsEditor(field){
 field.focus({preventScroll:true});
 sizeSettingsEditor(field);
 revealSettingsEditor(field,true);
}
function syncSettingsEditorViewport(){
 positionSettingsViewport();
 const field=document.activeElement;
 if(field===$("memoryInput")||field===$("modelInstruction"))requestAnimationFrame(()=>{if(document.activeElement===field)revealSettingsEditor(field)});
}
function setSettingsCustomizePane(mode){
 const showMemory=mode==="memory";
 $("settingsMemoryTab").setAttribute("aria-pressed",String(showMemory));
 $("settingsDirectiveTab").setAttribute("aria-pressed",String(!showMemory));
 $("settingsMemoryPane").hidden=!showMemory;
 $("settingsDirectivePane").hidden=showMemory;
 sizeSettingsEditor($(showMemory?"memoryInput":"modelInstruction"));
 if(!showMemory&&$("modeDirectiveEdit").hidden)void openModeDirective();
}
let modeDirectiveView=null;
function selectModeDirective(mode,reset=false){
 const owner=S.user?.id||"";
 if(reset||modeDirectiveView?.owner!==owner)modeDirectiveView={owner,mode,drafts:new Map()};
 else modeDirectiveView={...modeDirectiveView,mode};
 for(const tab of els("#modeDirectiveModes [data-directive-mode]"))tab.setAttribute("aria-pressed",String(tab.dataset.directiveMode===mode));
 $("modeDirectiveEditor").hidden=true;$("modeDirectiveEdit").hidden=true;$("modelInstruction").disabled=false;
 $("modelInstruction").value="";$("modelInstructionStatus").textContent="";
}
function modeDirectiveVisible(state){
 return modeDirectiveView===state&&state.owner===S.user?.id&&$("settingsDialog").open&&$("settingsCustom").open&&!$("modeDirectiveEditor").hidden;
}
async function openModeDirective(){
 if(!S.user)return;
 if(!modeDirectiveView||modeDirectiveView.owner!==S.user.id)selectModeDirective(selectedChatMode,true);
 if(!$("modeDirectiveEditor").hidden)return;
 const state=modeDirectiveView,field=$("modelInstruction"),note=$("modelInstructionStatus"),save=$("modelInstructionSave");
 $("modeDirectiveEditor").hidden=false;$("modeDirectiveEdit").hidden=true;
 field.readOnly=true;save.disabled=true;note.textContent="读取中…";
 revealSettingsEditor(field);
 try{
  const instruction=state.drafts.has(state.mode)?state.drafts.get(state.mode):(await api("/api/mode-directive?mode="+encodeURIComponent(state.mode))).instruction||"";
  if(!modeDirectiveVisible(state))return;
  field.value=instruction;field.readOnly=false;save.disabled=false;note.textContent="";
  sizeSettingsEditor(field);
 }catch(e){if(modeDirectiveVisible(state)){field.readOnly=false;note.textContent="";$("modeDirectiveEdit").hidden=false;$("modeDirectiveEditor").hidden=true;flashError(humanError(e))}}
}
async function saveModeDirective(){
 const state=modeDirectiveView,save=$("modelInstructionSave"),field=$("modelInstruction"),note=$("modelInstructionStatus");
 if(!state||!modeDirectiveVisible(state)||save.disabled)return;
 const instruction=field.value.trim();save.disabled=true;field.disabled=true;
 try{
  await api("/api/mode-directive",{mode:state.mode,instruction});
  if(modeDirectiveVisible(state)){state.drafts.delete(state.mode);field.value=instruction;sizeSettingsEditor(field);note.textContent=instruction?"已保存":"已清空"}
 }catch(e){if(modeDirectiveVisible(state))note.textContent=humanError(e)}
 finally{if(modeDirectiveVisible(state)){save.disabled=false;field.disabled=false}}
}
async function toggleSavedMessages(){
 const list=$("savedMessagesList");if(!list.hidden){list.hidden=true;return}
 list.hidden=false;list.replaceChildren(node("div","hint","正在读取收藏…"));
 try{
  const data=await api("/api/saved-messages"),items=data.items||[];
  list.replaceChildren();
  if(!items.length){list.append(node("div","hint","没有已保存的消息"));return}
  for(const item of items){
   const kind=item.role==="assistant"?"AI":"我";
   const label=kind+" · "+(item.title||"对话")+" · "+String(item.preview||"").replace(/\s+/g," ").slice(0,85);
   const button=iconButton("bookmark",label,async()=>{
    hide("settingsDialog");
    if(!await loadChat(item.chat_id,{messageId:item.message_id}))return;
    const wanted=Array.from($("messageList").querySelectorAll(".message")).find(x=>x.dataset.messageId===item.message_id);
    if(wanted)wanted.scrollIntoView({behavior:"smooth",block:"center"});
    else flashError("该消息不在当前加载范围，已打开对应聊天");
   });
   list.append(button);
  }
 }catch(e){list.replaceChildren(node("div","hint","收藏读取失败："+humanError(e)))}
}
let memoryEditId=null,memoryNewDraft="",memorySaveFlight=null;
function resetMemoryEditor(draft=""){
 memoryEditId=null;memoryNewDraft="";
 $("memoryInput").value=draft;
 $("memoryCancel").hidden=true;$("memorySave").textContent="保存记忆";
 $("memoryStatus").textContent="";
 sizeSettingsEditor($("memoryInput"));
}
function editMemoryNote(id){
 if(memorySaveFlight)return;
 const row=S.notes.find(x=>x.id===id);if(!row)return;
 const field=$("memoryInput");
 if(!memoryEditId)memoryNewDraft=field.value;
 else if(memoryEditId===id){locateSettingsEditor(field);return}
 else if(field.value!==S.notes.find(x=>x.id===memoryEditId)?.note&&!confirm("放弃这条记忆的未保存修改？"))return;
 memoryEditId=id;field.value=row.note;
 $("memoryCancel").hidden=false;$("memorySave").textContent="保存修改";$("memoryStatus").textContent="";
 sizeSettingsEditor(field);
 field.setSelectionRange(0,0);
 locateSettingsEditor(field);
}
function renderNotes(){
 const list=$("memoryList");list.replaceChildren();
 if(!S.notes.length){list.append(node("div","hint","还没有保存的长期记忆"));return}
 for(const m of S.notes){
  const row=node("div","memory-row"),text=node("span","memory-preview",m.note),actions=node("div","memory-row-actions");
  const edit=node("button","outline","编辑"),del=node("button","icon-btn","");
  edit.type=del.type="button";
  edit.addEventListener("click",()=>editMemoryNote(m.id));
  del.title="删除记忆";del.setAttribute("aria-label","删除记忆");del.append(iconSlot("x"));
  del.addEventListener("click",async()=>{if(memorySaveFlight||del.disabled)return;const owner=S.user?.id;del.disabled=true;try{
   await api("/api/memory/"+m.id+"/delete",{});
   if(owner!==S.user?.id)return;
   S.notes=S.notes.filter(x=>x.id!==m.id);if(memoryEditId===m.id)resetMemoryEditor(memoryNewDraft);renderNotes();
  }catch(e){if(owner===S.user?.id)flashError(humanError(e))}finally{del.disabled=false}});
  actions.append(edit,del);row.append(text,actions);list.append(row);renderIcons(row);
 }
}
async function saveNote(e){
 e.preventDefault();
 const owner=S.user?.id,field=$("memoryInput"),save=$("memorySave"),cancel=$("memoryCancel"),status=$("memoryStatus"),id=memoryEditId,note=field.value.trim();
 if(!owner||!note||memorySaveFlight)return;
 const flight={};memorySaveFlight=flight;
 field.readOnly=save.disabled=cancel.disabled=true;status.textContent="保存中…";
 try{
  const d=await api(id?"/api/memory/"+id+"/update":"/api/memory",{note});
  if(owner!==S.user?.id)return;
  if(id)S.notes=S.notes.map(x=>x.id===id?d.note:x);else S.notes.unshift(d.note);
  if($("settingsDialog").open){
   resetMemoryEditor(id?memoryNewDraft:"");
   status.textContent="已保存";
   renderNotes();
  }
 }catch(e){if(owner===S.user?.id&&$("settingsDialog").open)status.textContent=humanError(e)}
 finally{if(memorySaveFlight===flight){memorySaveFlight=null;field.readOnly=save.disabled=cancel.disabled=false}}
}
async function listArchived(fromDrawer=false){
 if(!fromDrawer)hide("settingsDialog");
 legacyHistoryView=false;S.archivedView=true;S.activeProjectId=null;S.chats=[];
 if(fromDrawer)renderHistory();else newChat();
 await fetchChats();if(!fromDrawer)openMenu();
}

function syncHomeAmbient(){
 const view=$("conversation");
 document.body.classList.toggle("home-ambient",!!view&&view.classList.contains("empty-chat")&&!view.hidden&&!S.freeToolsMode);
}
function hideWelcome(){$("welcome").hidden=true;$("conversation").classList.remove("empty-chat");syncHomeAmbient()}
function showWelcome(){$("welcome").hidden=false;$("conversation").classList.add("empty-chat");syncHomeAmbient()}



/* The assistant's expression follows actual response progress; older rows do not animate. */
let aiPortraitSerial=0;
function makeAssistantPortrait(){
 const el=node("span","avatar-ai");el.dataset.state="idle";
 el.setAttribute("role","img");el.setAttribute("aria-label","IMAI 助手");
 const id="aigzt-portrait-"+(++aiPortraitSerial);
 el.innerHTML="<svg viewBox=\"0 0 64 64\" width=\"36\" height=\"36\" aria-hidden=\"true\" focusable=\"false\">\n<defs><radialGradient id=\"AVID-halo\" cx=\"25%\" cy=\"16%\" r=\"90%\"><stop stop-color=\"#fcffff\"/><stop offset=\".46\" stop-color=\"#b4e7f5\"/><stop offset=\"1\" stop-color=\"#7493df\"/></radialGradient>\n<linearGradient id=\"AVID-shell\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop stop-color=\"#ffffff\"/><stop offset=\".48\" stop-color=\"#e1ecf8\"/><stop offset=\"1\" stop-color=\"#94b7d5\"/></linearGradient>\n<linearGradient id=\"AVID-screen\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop stop-color=\"#285f78\"/><stop offset=\"1\" stop-color=\"#152d4a\"/></linearGradient>\n<linearGradient id=\"AVID-eye\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop stop-color=\"#5bf8e5\"/><stop offset=\"1\" stop-color=\"#99bbff\"/></linearGradient></defs>\n<circle class=\"ai-avatar-halo\" cx=\"32\" cy=\"32\" r=\"30\" fill=\"url(#AVID-halo)\"/><circle cx=\"32\" cy=\"32\" r=\"29.2\" stroke=\"#fff\" stroke-opacity=\".85\" stroke-width=\"1.4\" fill=\"none\"/>\n<g class=\"ai-avatar-core\">\n<path d=\"M32 14V9\" fill=\"none\" stroke=\"#367b97\" stroke-linecap=\"round\" stroke-width=\"2.1\"/><circle class=\"ai-avatar-beacon\" cx=\"32\" cy=\"7.6\" r=\"3.1\" fill=\"#69e9df\" stroke=\"#fff\" stroke-width=\"1.3\"/>\n<rect x=\"7\" y=\"29\" width=\"8\" height=\"15\" rx=\"4\" fill=\"#c5e0ef\" stroke=\"#7ca6c2\"/><rect x=\"49\" y=\"29\" width=\"8\" height=\"15\" rx=\"4\" fill=\"#c5e0ef\" stroke=\"#7ca6c2\"/>\n<rect x=\"11\" y=\"15\" width=\"42\" height=\"42\" rx=\"17\" fill=\"url(#AVID-shell)\" stroke=\"#83a4bd\" stroke-width=\"1.2\"/>\n<path d=\"M17 24c3-5 7.5-7 13.5-7h9\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".85\" stroke-width=\"2\" stroke-linecap=\"round\"/>\n<rect x=\"15.5\" y=\"25.5\" width=\"33\" height=\"23\" rx=\"11.5\" fill=\"url(#AVID-screen)\" stroke=\"#719fb9\"/><path d=\"M19 29c5.5-3.7 17-4.6 26 0\" fill=\"none\" stroke=\"#d2ffff\" stroke-opacity=\".19\" stroke-width=\"1.7\"/>\n<ellipse class=\"ai-avatar-eye\" cx=\"25\" cy=\"35\" rx=\"3.2\" ry=\"3.9\" fill=\"url(#AVID-eye)\"/><ellipse class=\"ai-avatar-eye\" cx=\"39\" cy=\"35\" rx=\"3.2\" ry=\"3.9\" fill=\"url(#AVID-eye)\"/>\n<circle cx=\"26\" cy=\"33.8\" r=\".95\" fill=\"#fff\"/><circle cx=\"40\" cy=\"33.8\" r=\".95\" fill=\"#fff\"/>\n<path class=\"ai-avatar-smile\" d=\"M27 42q5 4 10 0\" fill=\"none\" stroke=\"#a9edf8\" stroke-width=\"1.9\" stroke-linecap=\"round\"/>\n<ellipse class=\"ai-avatar-mouth\" cx=\"32\" cy=\"43\" rx=\"3.7\" ry=\"2.3\" fill=\"#8ee7f5\"/>\n<circle cx=\"17.5\" cy=\"43\" r=\"2.2\" fill=\"#f4a7c1\" opacity=\".68\"/><circle cx=\"46.5\" cy=\"43\" r=\"2.2\" fill=\"#f4a7c1\" opacity=\".68\"/>\n<path d=\"M26 52q6 3 12 0\" fill=\"none\" stroke=\"#95abc5\" stroke-width=\"1.1\" stroke-linecap=\"round\"/>\n</g></svg>".replaceAll("AVID",id);
 return el;
}
function setPortraitState(row,state){
 const avatar=row?.querySelector(":scope > .avatar-ai");
 if(!avatar)return;
 // Keep the reply indicator beside the portrait, outside Markdown and media rendering.
 let indicator=row.querySelector(":scope > .assistant-reply-dots");
 if((state==="thinking"||state==="speaking")&&!row.dataset.workStage){
  if(!indicator){indicator=node("span","assistant-reply-dots thinking-dots");indicator.setAttribute("aria-hidden","true");indicator.append(node("i"),node("i"),node("i"));avatar.after(indicator);}
 }else indicator?.remove();
 if(avatar.dataset.state===state)return;
 avatar.dataset.state=state;
 if(state==="finished")window.setTimeout(()=>{
  if(avatar.isConnected&&avatar.dataset.state==="finished")setPortraitState(row,"idle");
 },900);
}
/* Work animation controller */
const WORK_TOOL_ANIMATION_OPERATIONS=new Set(["read","edit","check","organize","test","deploy"]);
let activeWorkAnimation=null;
function workStageFromActivity(event){
 const stage=event?.stage;
 if(stage==="tool"||stage==="work-step"&&event.status==="running")return event.operation==="thinking"?"thinking":WORK_TOOL_ANIMATION_OPERATIONS.has(event.operation)?event.operation:"tools";
 if(stage==="model")return "thinking";
 if(stage==="save-reply")return "organize";
 if(stage==="output"||stage==="reply")return "reply";
 return null;
}
function workAnimationVisible(){
 const conversation=$("conversation");
 return selectedChatMode==="personal"&&S.composerMode==="text"&&!S.freeToolsMode&&!!conversation&&!conversation.hidden;
}
function workAnimationScope(){return [S.user?.id,S.provider,S.model,chatTools.agent,chatOpenEpoch].join("\n")}
function workAnimationPortraitState(stage){return stage==="idle"?"idle":stage==="reply"?"speaking":"thinking"}
function clearWorkAnimation(){
 const run=activeWorkAnimation;if(!run)return;
 activeWorkAnimation=null;run.indicator.remove();delete run.row.dataset.workStage;
 setPortraitState(run.row,"idle");
}
function syncWorkAnimation(){
 const visible=workAnimationVisible(),top=$("workAgentTop");
 if(activeWorkAnimation&&(!visible||!activeWorkAnimation.row.isConnected||activeWorkAnimation.scope!==workAnimationScope()))clearWorkAnimation();
 if(!top)return;
 top.hidden=!visible;
 if(!visible){delete top.dataset.workStage;top.querySelector(":scope > .avatar-ai")?.setAttribute("data-state","idle");return}
 let avatar=top.querySelector(":scope > .avatar-ai");
 if(!avatar){avatar=makeAssistantPortrait();top.append(avatar)}
 const stage=activeWorkAnimation?.stage||"idle";
 if(top.dataset.workStage!==stage)top.dataset.workStage=stage;
 const portrait=workAnimationPortraitState(stage);
 if(avatar.dataset.state!==portrait)avatar.dataset.state=portrait;
}
function startWorkAnimation(row){
 if(!row?.isConnected||!workAnimationVisible())return null;
 const avatar=row.querySelector(":scope > .avatar-ai");if(!avatar)return null;
 clearWorkAnimation();
 const indicator=node("span","work-agent-reply");indicator.setAttribute("aria-hidden","true");avatar.after(indicator);
 const run={row,indicator,scope:workAnimationScope(),stage:"thinking"};
 activeWorkAnimation=run;row.dataset.workAnimated="true";row.dataset.workStage=run.stage;
 setPortraitState(row,"thinking");syncWorkAnimation();return run;
}
function updateWorkAnimation(run,event){
 if(!run||activeWorkAnimation!==run)return;
 if(event?.stage==="recover"){stopWorkAnimation(run);return}
 if(!workAnimationVisible()||!run.row.isConnected||run.scope!==workAnimationScope()){stopWorkAnimation(run);return}
 const stage=workStageFromActivity(event);if(!stage||stage===run.stage)return;
 run.stage=stage;run.row.dataset.workStage=stage;
 setPortraitState(run.row,workAnimationPortraitState(stage));syncWorkAnimation();
}
function stopWorkAnimation(run=activeWorkAnimation){
 if(!run||activeWorkAnimation!==run)return;
 clearWorkAnimation();syncWorkAnimation();
}
const WORK_TRACE_STATE={running:"执行中",done:"完成",pending:"待确认",submitted:"已受理",failed:"失败",uncertain:"未确认"};
const workTraceElements=new WeakMap();
function updateWorkTrace(row,event){
 if(!row||event?.stage!=="work-step"||typeof event.id!=="string"||typeof event.label!=="string"||!Object.hasOwn(WORK_TRACE_STATE,event.status))return;
 let t=workTraceElements.get(row);
 if(!t){
  const root=node("section","work-live-process"),current=node("p","work-live-current"),history=node("details","work-live-trace"),summary=node("summary"),list=node("ol");
  root.setAttribute("aria-label","工作过程");current.setAttribute("role","status");current.setAttribute("aria-atomic","true");current.hidden=true;
  history.append(summary,list);root.append(current,history);row.querySelector(":scope > .bubble")?.before(root);
  t={root,current,history,summary,list,entries:new Map(),running:new Map()};workTraceElements.set(row,t);
 }
 if(event.status==="running"){if(!t.entries.has(event.id))t.running.set(event.id,event)}
 else{
  t.running.delete(event.id);
  if(!t.entries.has(event.id)){
   const entry=node("li");entry.append(node("strong",null,event.label+" · "+WORK_TRACE_STATE[event.status]));
   if(event.target)entry.append(node("span","work-live-target",event.target));
   if(event.result)entry.append(node("span","work-live-result",event.result));
   t.entries.set(event.id,entry);t.list.append(entry);
   if(t.entries.size>120){const oldest=t.entries.keys().next().value;t.entries.get(oldest).remove();t.entries.delete(oldest)}
  }
 }
 const live=[...t.running.values()].at(-1);
 t.current.hidden=!live;
 if(live)t.current.textContent=live.label+" · 执行中"+(live.target?" · "+live.target:"");
 t.history.hidden=!t.entries.size;
 t.summary.textContent="工作记录（"+t.entries.size+" 项）";
}
function finishWorkTrace(row){
 const t=workTraceElements.get(row);if(!t)return;
 for(const event of t.running.values())updateWorkTrace(row,{...event,status:"uncertain",result:"未收到这一步的最终状态"});
}
function restoreWorkTrace(row,usage){
 let events;try{events=(typeof usage==="string"?JSON.parse(usage):usage)?.workTrace}catch{return}
 if(Array.isArray(events))for(const event of events.slice(-120))if(event.status!=="running")updateWorkTrace(row,event);
}
/* End work animation controller */

function createImageWaitingFrame(){
 const frame=node("div","image-loading-card");frame.setAttribute("role","img");frame.setAttribute("aria-label","七彩图片生成中");
 frame.append(node("span","image-loading-glow"),node("span","image-loading-shimmer"));return frame;
}
/* New image content changes the conversation height after the empty reply has been positioned. */
function followLatestImage(bubble){
 const viewport=$("conversation"),row=bubble?.closest(".message"),list=$("messageList");
 if(!viewport||viewport.hidden||!row?.isConnected||row!==list?.lastElementChild)return;
 requestAnimationFrame(()=>{
  if(!row.isConnected||row!==list.lastElementChild||viewport.hidden)return;
  viewport.scrollTop=viewport.scrollHeight-viewport.clientHeight;
 });
}
function chatImageNearBottom(bubble){
 const viewport=$("conversation"),row=bubble?.closest(".message");
 return !!viewport&&!viewport.hidden&&!!row?.isConnected&&row===$("messageList")?.lastElementChild&&
  viewport.scrollHeight-viewport.scrollTop-viewport.clientHeight<140;
}
function validMediaPreviewRatio(value){
 const match=typeof value==="string"&&value.match(/^([1-9][0-9]{0,4}):([1-9][0-9]{0,4})$/);
 return match?match[1]+":"+match[2]:"";
}
function referenceMediaPreviewRatio(image){
 return validMediaPreviewRatio(Number(image?.naturalWidth||0)+":"+Number(image?.naturalHeight||0));
}
function generationPreviewRatio({kind,selected,reference,previous,personal=false}){
 const retained=validMediaPreviewRatio(previous),choice=validMediaPreviewRatio(selected),source=validMediaPreviewRatio(reference);
 if(retained)return retained;
 if(kind==="video")return personal?choice||source||"3:4":"16:9";
 if(kind==="edit")return choice||source||"1:1";
 return "";
}
function showChatImageWaiting(bubble,label,onStop,ratio=""){
 const frame=createImageWaitingFrame(),use=validMediaPreviewRatio(ratio);
 if(use){
  const [w,h]=use.split(":").map(Number);
  frame.style.aspectRatio=w+" / "+h;
  frame.style.setProperty("--media-preview-vh",55*w/h+"dvh");
  frame.classList.add("media-aspect-wait");
  bubble.dataset.previewRatio=use;
 }
 bubble.classList.add("chat-image-task");
 const actions=node("div","chat-image-progress");actions.append(label);
 if(onStop){const stop=node("button","chat-image-stop","停止作图");stop.type="button";stop.setAttribute("aria-label","停止作图");stop.addEventListener("click",onStop,{once:true});actions.append(stop)}
 bubble.replaceChildren(actions,frame);
 // Follow only the newly submitted picture, never historical jobs during chat restore.
 if(S.busy)followLatestImage(bubble);
}

function personalOutputFrame({mode,text,hf,cloud,routerImageOnly,ratio}){
 if(mode!=="personal"||!text)return null;
 if(hf)return PERSONAL_HF_IMAGE_RATIOS.includes(ratio)?ratio:"3:4";
 return cloud||routerImageOnly?"1:1":null;
}
function fitPersonalImageWidth(frame,ratio,viewportHeight){
 const [w,h]=ratio.split(":").map(Number);
 const fitHeight=viewportHeight>0?Math.min(440,Math.max(48,viewportHeight-36)):440;
 frame.style.maxWidth=Math.min(440,fitHeight*w/h)+"px";
}
function watchPersonalImageViewport(frame,ratio,viewport,list){
 if(!viewport||!list)return ()=>{};
 let stopped=false,tick=0;
 const disengage=()=>{
  if(stopped)return;stopped=true;observer?.disconnect();
  if(tick)cancelAnimationFrame(tick);
  viewport.removeEventListener("touchmove",disengage);
  viewport.removeEventListener("wheel",disengage);
 };
 const align=()=>{
  if(stopped||tick)return;
  tick=requestAnimationFrame(()=>{
   tick=0;
   if(stopped||!frame.isConnected||frame.closest(".message")!==list.lastElementChild||viewport.hidden){disengage();return}
   fitPersonalImageWidth(frame,ratio,viewport.clientHeight);
   const view=viewport.getBoundingClientRect(),slot=frame.getBoundingClientRect(),gap=8;
   if(slot.bottom>view.bottom-gap)viewport.scrollTop+=slot.bottom-view.bottom+gap;
   else if(slot.top<view.top+gap)viewport.scrollTop+=slot.top-view.top-gap;
  });
 };
 const observer=typeof ResizeObserver==="function"?new ResizeObserver(align):null;
 observer?.observe(viewport);
 viewport.addEventListener("touchmove",disengage,{passive:true,once:true});
 viewport.addEventListener("wheel",disengage,{passive:true,once:true});
 align();
 return disengage;
}
function showPersonalImageWaiting(bubble,ratio,viewportHeight=0,kind="image"){
 const use=PERSONAL_HF_IMAGE_RATIOS.includes(ratio)?ratio:(kind==="video"?validMediaPreviewRatio(ratio)||"3:4":"3:4");
 const [w,h]=use.split(":").map(Number);
 const frame=node("div","image-loading-card personal-image-wait");
 frame.style.aspectRatio=w+" / "+h;
 fitPersonalImageWidth(frame,use,viewportHeight);
 if(kind==="video"){
  frame.classList.add("media-aspect-wait");
  frame.style.setProperty("--media-preview-vh",55*w/h+"dvh");
 }
 const activity=kind==="video"?"视频生成中":"作图中";
 const label=node("div","personal-image-wait-time",activity+" · 0秒");
 label.setAttribute("role","timer");
 frame.append(label);bubble.replaceChildren(frame);
 const started=Date.now();
 const timer=window.setInterval(()=>{
  if(!frame.isConnected){window.clearInterval(timer);stop.observe?.();return}
  label.textContent=activity+" · "+Math.max(0,Math.floor((Date.now()-started)/1000))+"秒";
 },1000);
 const stop=()=>{window.clearInterval(timer);stop.observe?.();if(!frame.classList?.contains("personal-image-result"))frame.remove()};
 stop.frame=frame;
 return stop;
}
async function waitPersonalFrameImage(image,signal){
 if(signal?.aborted)return false;
 if(image.complete&&image.naturalWidth)return true;
 return new Promise(resolve=>{
  let done=false;
  const settle=value=>{
   if(done)return;done=true;clearTimeout(watchdog);
   image.removeEventListener("load",load);image.removeEventListener("error",lose);
   signal?.removeEventListener("abort",lose);resolve(value);
  };
  const load=()=>settle(Boolean(image.naturalWidth)),lose=()=>settle(false);
  const watchdog=setTimeout(lose,12000);
  image.addEventListener("load",load,{once:true});
  image.addEventListener("error",lose,{once:true});
  signal?.addEventListener("abort",lose,{once:true});
  if(signal?.aborted)lose();
  else if(image.complete)load();
  else if(typeof image.decode==="function")image.decode().then(()=>{if(image.naturalWidth)load()}).catch(()=>{if(image.complete)load()});
 });
}
async function fillPersonalImageWaiting(wait,source,signal){
 const frame=wait?.frame;
 if(!frame?.isConnected||signal?.aborted)return false;
 const prepared=node("div");
 if(source instanceof Blob)prepared.append(localImageElement(source,"eager"));
 else if(source)appendReplyImage(prepared,source,"生成的图片");
 const image=prepared.querySelector("img");
 let ready=false;
 if(image){
  image.loading="eager";
  image.classList.add("personal-image-decoding");
  frame.append(image);
  ready=await waitPersonalFrameImage(image,signal);
 }
 if(!frame.isConnected||signal?.aborted){
  if(image?.src?.startsWith("blob:"))URL.revokeObjectURL(image.src);
  return false;
 }
 wait.observe?.();
 frame.classList.add("personal-image-result");
 if(ready){
  if(frame.dataset?.mediaPreviewKind==="edit"&&image.naturalWidth&&image.naturalHeight){
   frame.style.aspectRatio=image.naturalWidth+" / "+image.naturalHeight;
   frame.style.maxWidth="440px";
   frame.style.setProperty("--media-preview-vh",55*image.naturalWidth/image.naturalHeight+"dvh");
   frame.classList.add("media-aspect-wait");
  }
  image.classList.remove("personal-image-decoding");
  frame.replaceChildren(image);
 }else{
  if(image?.src?.startsWith("blob:"))URL.revokeObjectURL(image.src);
  const note=node("div","personal-image-result-note","这张图片暂未显示");
  if(image?.src?.startsWith("https:")||image?.getAttribute("src")?.startsWith("/api/files/")){
   const link=node("a","chat-inline-link","打开原图");link.href=image.src;link.target="_blank";link.rel="noopener noreferrer";note.append(document.createElement("br"),link);
  }
  frame.replaceChildren(note);
 }
 return ready;
}
async function personalReplayedImage(owner,id){
 if(!owner||!id||owner!==S.user?.id)return null;
 const value=await deviceMediaGet(owner+":"+id+":reply-images");
 if(owner!==S.user?.id||!Array.isArray(value))return null;
 return value.find(item=>item instanceof Blob&&item.size>0&&/^image\/(?:png|jpeg|webp|gif|avif)$/i.test(item.type))||null;
}

/* Generated media is stored only on this device; reading history never submits jobs. */
let localMediaDB;
function openLocalMedia(){
 if(!localMediaDB)localMediaDB=new Promise((resolve,reject)=>{
  const req=indexedDB.open("aigzt-device-media-v1",1);
  req.onupgradeneeded=()=>req.result.createObjectStore("media");
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 }).catch(e=>{localMediaDB=null;throw e});
 return localMediaDB;
}
function deviceMediaKey(id){return S.user?.id&&id?S.user.id+":"+id:null}
const localImageFiles=new WeakMap();
function localImageElement(blob,loading="eager"){
 const img=node("img","chat-generated-image");img.alt="生成图片";img.loading=loading;
 localImageFiles.set(img,blob);img.src=URL.createObjectURL(blob);return img;
}
let mediaPersistenceRequested=false;
function requestDeviceMediaPersistence(){
 if(mediaPersistenceRequested)return;
 mediaPersistenceRequested=true;
 try{void navigator.storage?.persist?.().catch(()=>{})}catch{}
}
async function deviceMediaPut(key,value){
 if(!key||(!(value instanceof Blob&&value.size>0)&&!(Array.isArray(value)&&value.length&&value.every(b=>b instanceof Blob&&b.size>0))))return false;
 try{const db=await openLocalMedia();await new Promise((resolve,reject)=>{
  const tx=db.transaction("media","readwrite");
  tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  tx.objectStore("media").put(value,key);
 });return true}catch(e){console.warn("Device media cache write failed",e?.name||"unknown");return false}
}
function mediaCacheWarning(bubble){
 if(!bubble?.isConnected)return;
 if(!bubble.querySelector(".device-media-warning"))bubble.append(node("span","video-job-hint device-media-warning","本机缓存未写入，请先下载图片或视频，关闭后可能无法恢复。"));
}
async function cacheReplyImages(owner,id,sources){
 if(!sources?.length)return true;
 if(!owner||!id)return false;
 requestDeviceMediaPersistence();
 const results=await Promise.all(sources.map(src=>deviceMediaBlob(src).catch(()=>null)));
 const blobs=results.filter(b=>b instanceof Blob&&b.size>0&&b.type.startsWith("image/"));
 if(!blobs.length)return false;
 const saved=await deviceMediaPut(owner+":"+id+":reply-images",blobs);
 return saved&&blobs.length===sources.length;
}
async function restoreReplyImages(bubble,id,replace=false,model=""){
 const key=deviceMediaKey(id);if(!key)return false;
 let blobs=await deviceMediaGet(key+":reply-images");
 if(!Array.isArray(blobs)||!blobs.length){const legacy=await deviceMediaGet(key);blobs=legacy instanceof Blob&&legacy.type.startsWith("image/")?[legacy]:[]}
 blobs=blobs.filter(b=>b instanceof Blob&&b.type.startsWith("image/"));
 if(!blobs.length||!bubble.isConnected||deviceMediaKey(id)!==key||bubble.closest(".message")?.dataset.messageId!==id)return false;
 if(replace)bubble.replaceChildren();
 for(const blob of blobs){
  bubble.append(localImageElement(blob,"lazy"));
 }
 if(model)showImageModel(bubble,model);
 return true;
}
async function visitDeviceMedia(owner,remove=false){
 const db=await openLocalMedia();
 return new Promise((resolve,reject)=>{
  const totals={image:0,video:0,images:0,videos:0};
  const tx=db.transaction("media",remove?"readwrite":"readonly"),store=tx.objectStore("media");
  tx.oncomplete=()=>resolve(totals);tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);
  const req=store.openCursor();
  req.onsuccess=()=>{
   const c=req.result;if(!c)return;
   if(typeof c.key==="string"&&c.key.startsWith(owner+":")){
    const blobs=Array.isArray(c.value)?c.value:[c.value];let generated=false;
    for(const b of blobs){if(!(b instanceof Blob))continue;
     if(b.type.startsWith("image/")){totals.image+=b.size;totals.images++;generated=true}
     else if(b.type.startsWith("video/")){totals.video+=b.size;totals.videos++;generated=true}
    }
    if(remove&&generated)c.delete();
   }
   c.continue();
  };
 });
}
function formatDeviceMediaSize(bytes){
 if(bytes>=1073741824)return (bytes/1073741824).toFixed(2)+" GB";
 if(bytes>=1048576)return (bytes/1048576).toFixed(2)+" MB";
 if(bytes>=1024)return (bytes/1024).toFixed(1)+" KB";
 return bytes+" B";
}
function showDeviceMediaSettings(){
 if(!S.user)return;
 let panel=$("deviceMediaSettings");
 if(!panel){
  panel=node("details","settings-entry");panel.id="deviceMediaSettings";
  const heading=node("summary","settings-row"),iconWrap=node("span","settings-entry-icon"),icon=node("span","ui-icon");
  icon.dataset.icon="folder";icon.setAttribute("aria-hidden","true");iconWrap.append(icon);
  const label=node("span","settings-row-text"),hint=node("small","","本机图片与视频");hint.id="deviceMediaSummary";
  label.append(node("strong","","存储空间"),hint);
  const chevron=node("span","settings-chevron ui-icon");chevron.dataset.icon="chevron-down";chevron.setAttribute("aria-hidden","true");
  heading.append(iconWrap,label,chevron);
  const body=node("div","settings-entry-body"),total=node("p","small-note","正在读取…");total.id="deviceMediaStatus";
  const images=node("p","small-note","图片 —");images.id="deviceMediaImageSize";
  const videos=node("p","small-note","视频 —");videos.id="deviceMediaVideoSize";
  const actions=node("div","settings-actions"),clear=node("button","outline full","清理缓存");clear.type="button";clear.id="deviceMediaClear";clear.disabled=true;
  const note=node("p","settings-hint","本机存储，清理不可恢复。");
  clear.onclick=async()=>{const account=S.user?.id;if(!account||clear.disabled||!confirm("清理后，本机生成的图片和视频将无法恢复。确定清理？"))return;
   clear.disabled=true;try{await visitDeviceMedia(account,true);if(S.user?.id===account)await refreshDeviceMediaSettings(account)}catch{if(S.user?.id===account){total.textContent="清理失败，请重试";clear.disabled=false}}};
  actions.append(clear);body.append(total,images,videos,actions,note);panel.append(heading,body);
  $("settingsUsage").after(panel);
  renderIcons(panel);
  panel.addEventListener("toggle",()=>{if(panel.open&&S.user)void refreshDeviceMediaSettings(S.user.id)});
 }
}
async function refreshDeviceMediaSettings(owner){
 const status=$("deviceMediaStatus"),clear=$("deviceMediaClear");if(!status||!clear)return;
 status.textContent="正在读取…";clear.disabled=true;
 try{
  const t=await visitDeviceMedia(owner);if(S.user?.id!==owner)return;
  const size=formatDeviceMediaSize(t.image+t.video);
  $("deviceMediaSummary").textContent=size+" · 此设备";
  status.textContent="已用空间　"+size;
  $("deviceMediaImageSize").textContent="图片　"+t.images+" 张 · "+formatDeviceMediaSize(t.image);
  $("deviceMediaVideoSize").textContent="视频　"+t.videos+" 个 · "+formatDeviceMediaSize(t.video);
  clear.disabled=t.images+t.videos===0;
 }catch{if(S.user?.id===owner)status.textContent="无法读取存储空间";}
}
async function deviceMediaGet(key){
 if(!key)return null;
 try{const db=await openLocalMedia();return await new Promise((resolve,reject)=>{
  const req=db.transaction("media","readonly").objectStore("media").get(key);
  req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);
 })}catch{return null}
}
async function deviceMediaBlob(src){
 const match=String(src||"").match(/^data:(image\/[\w.+-]+);base64,([A-Za-z0-9+/=]+)$/i);
 if(match){const raw=atob(match[2]),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return new Blob([bytes],{type:match[1]})}
 if(!/^\/api\/(?:files|video\/(?:media|result)|chat\/media-result)\/[0-9a-f-]{36}$/i.test(src))return null;
 const res=await fetch(src,{cache:"no-store",credentials:"same-origin"});
 if(!res.ok)return null;
 const blob=await res.blob();return /^(image\/|video\/)/.test(blob.type)?blob:null;
}
function localMediaNotice(bubble,kind){bubble.replaceChildren(node("span","video-job-hint",kind==="video"?"视频仅在原设备":"图片仅在原设备"))}
function imageModelShortName(model){
 const name=typeof model==="string"?model.trim().split("/").at(-1):"";
 return name&&name.length<=100&&!/[\r\n]/.test(name)&&!["免费作图","自动作图","贴纸","GIF动图","ComfyUI · Replicate","free:auto","auto"].includes(name)?name:"";
}
const DEVICE_IMAGE_MODEL_PREFIX="aigzt-model:";
function imageBlobWithModel(blob,model){
 const name=imageModelShortName(model);
 return blob instanceof Blob&&blob.type.startsWith("image/")&&name&&typeof File==="function"?new File([blob],DEVICE_IMAGE_MODEL_PREFIX+name,{type:blob.type}):blob;
}
function cachedImageModel(blob){
 return blob?.name?.startsWith(DEVICE_IMAGE_MODEL_PREFIX)?imageModelShortName(blob.name.slice(DEVICE_IMAGE_MODEL_PREFIX.length)):"";
}
function showImageModel(bubble,model){
 const name=imageModelShortName(model);
 if(name)bubble.dataset.imageModel=name;else delete bubble.dataset.imageModel;
}
function renderDeviceMedia(bubble,blob,kind,model=""){
 if(kind==="video"){
  const url=URL.createObjectURL(blob);
  const video=node("video","chat-generated-video");video.controls=true;video.playsInline=true;video.preload="metadata";video.src=url;
  const link=node("a","chat-video-save","下载");link.href=url;link.download="aigzt-video.mp4";bubble.replaceChildren(video,link);
 }else{
  bubble.replaceChildren(localImageElement(blob));
  showImageModel(bubble,cachedImageModel(blob)||model);
  const row=bubble.closest(".message");if(row)appendMessageCopy(row,"");
 }
}
async function restoreDeviceMedia(bubble,id,kind,legacyUrl="",legacyJobId="",model=""){
 const key=deviceMediaKey(id);localMediaNotice(bubble,kind);
 let blob=await deviceMediaGet(key);
 if(!(blob instanceof Blob)&&kind==="image"&&legacyJobId&&legacyJobId!==id){
  const legacyKey=deviceMediaKey(legacyJobId);blob=await deviceMediaGet(legacyKey);
  if(blob instanceof Blob&&blob.size&&key)await deviceMediaPut(key,blob);
 }
 if(!(blob instanceof Blob)&&kind==="image"&&await restoreReplyImages(bubble,id,true,model)){const row=bubble.closest(".message");if(row)appendMessageCopy(row,"");return true}
 if(!(blob instanceof Blob)&&legacyUrl){try{blob=await deviceMediaBlob(legacyUrl);if(blob)await deviceMediaPut(key,blob)}catch{}}
 if(blob instanceof Blob&&bubble.isConnected&&deviceMediaKey(id)===key){renderDeviceMedia(bubble,blob,kind,model);return true}return false;
}

function showImageStopped(bubble,detail="已停止作图"){
 delete bubble.dataset.imageTask;delete bubble.dataset.imageFinalizing;bubble.classList.remove("chat-image-task");
 bubble.replaceChildren(node("div","image-stop-status",detail));
 setPortraitState(bubble.closest(".message"),"idle");
}
async function cancelChatImageJob(bubble,id){
 delete bubble.dataset.imageTask;delete bubble.dataset.imageFinalizing;
 showImageStopped(bubble,"正在停止作图…");
 try{
  const result=await api("/api/image/task/"+id+"/cancel",{},12000);
  if(!bubble.isConnected)return;
  if(result.completed){showImageStopped(bubble,"图片已生成，无法撤销已完成的计算");const view=node("button","chat-image-stop","查看图片");view.type="button";view.addEventListener("click",()=>renderImageJob(bubble,id),{once:true});bubble.append(view);return}
  showImageStopped(bubble,"已停止作图");
 }catch(e){
  if(!bubble.isConnected)return;
  showImageStopped(bubble,"停止尚未确认");const retry=node("button","chat-image-stop","重试停止");retry.type="button";retry.addEventListener("click",()=>void cancelChatImageJob(bubble,id),{once:true});bubble.append(retry);
 }
}
function renderImageJob(bubble,id){
 bubble.dataset.imageTask=id;
 const mediaLabel=bubble.closest(".message")?.dataset.messageKind==="video"?"视频生成中":"作图中";
 const label=node("span","image-job-label",mediaLabel+" 1秒");
 bubble.dataset.imageStart=String(Date.now());
 const row=bubble.closest(".message"),video=row?.dataset.messageKind==="video",edit=/Qwen.*Edit|图生图|Media Edit/i.test(row?.dataset.usedModel||"");
 const reference=referenceMediaPreviewRatio(row?.previousElementSibling?.querySelector("img.chat-upload-image"));
 const ratio=generationPreviewRatio({kind:video?"video":edit?"edit":"image",reference,previous:bubble.dataset.previewRatio});
 showChatImageWaiting(bubble,label,()=>void cancelChatImageJob(bubble,id),ratio);
 const interval=window.setInterval(()=>{
  if(!bubble.isConnected||bubble.dataset.imageTask!==id){window.clearInterval(interval);return}
  const elapsed=Math.max(1,Math.floor((Date.now()-Number(bubble.dataset.imageStart||Date.now()))/1000)+1);
  label.textContent=mediaLabel+" "+elapsed+"秒";
 },1000);
 window.setTimeout(()=>void pollImageJob(bubble,id,false),0);
}
const CHAT_VIDEO_MODELS=new Set(["cogvideox-flash","agnes-video-2.5-flash"]);
const autoMediaJobModel=model=>CHAT_VIDEO_MODELS.has(model);
function showImageRetry(bubble){
 delete bubble.dataset.imageTask;delete bubble.dataset.imageFinalizing;bubble.classList.remove("chat-image-task");
 const row=bubble.closest(".message");
 if(autoMediaJobModel(row?.dataset.usedModel)){bubble.replaceChildren(node("span","","生成任务可在聊天记录中查看。"));setPortraitState(row,"idle");return}
 if(row&&retiredImageMessage(row)){bubble.replaceChildren(node("span","","原图生图任务已停止，历史记录保留。"));setPortraitState(row,"idle");return}
 const button=messageTool("refresh-cw","重新作图",()=>{if(row)void retryImageMessage(row)});
 bubble.replaceChildren(button);renderIcons(button);setPortraitState(row,"idle");
}
async function pollImageJob(bubble,id,manual){
 if(!bubble.isConnected||bubble.dataset.imageTask!==id||bubble.dataset.imageBusy==="1")return;
 const now=Date.now();
 if(!manual&&now-Number(bubble.dataset.lastImagePoll||0)<900)return;
 bubble.dataset.imageBusy="1";bubble.dataset.lastImagePoll=String(now);
 let delay=10000;
 try{
  const messageId=bubble.closest(".message")?.dataset.messageId||id;
  const key=deviceMediaKey(messageId),owner=S.user?.id;
  requestDeviceMediaPersistence();
  const edit=["Qwen Image Edit 2511","Qwen-Image-Edit-2511"].includes(bubble.closest(".message")?.dataset.usedModel);
  const prexzy=["Prexzy · GenImage","GrexLabs · English"].includes(bubble.closest(".message")?.dataset.usedModel);
  const pollTimeout=edit?270000:100000;
  const r=await api("/api/image/task/"+id,undefined,prexzy?140000:pollTimeout);
  let cached=false,blob=null;
  const source=r.video||r.image,kind=r.video?"video":"image";
  const autoMedia=autoMediaJobModel(bubble.closest(".message")?.dataset.usedModel);
  if(r.done&&!r.failed&&source){
   try{blob=imageBlobWithModel(await deviceMediaBlob(source),r.model);cached=blob instanceof Blob&&blob.size>0&&blob.type.startsWith(kind+"/")&&await deviceMediaPut(key,blob)}catch{cached=false}
  }
  if(!bubble.isConnected||bubble.dataset.imageTask!==id||S.user?.id!==owner)return;
  if(Number.isFinite(r.startedAt)&&r.startedAt>0)bubble.dataset.imageStart=String(r.startedAt);
  if(r.done){
   delete bubble.dataset.imageTask;
   if(edit&&!r.failed&&r.image)void loadZeroGpuQuota("site");
   if(r.cancelled){showImageStopped(bubble);return}
   if(r.retired){delete bubble.dataset.imageFinalizing;bubble.classList.remove("chat-image-task");bubble.closest(".message")?.remove();return}
   if(r.failed&&autoMedia){
    bubble.classList.remove("chat-image-task");bubble.replaceChildren(node("span","",String(r.error||"生成失败，请重新发送。")));setPortraitState(bubble.closest(".message"),"idle");return;
   }
   if(autoMedia&&!(blob instanceof Blob)){
    const attempts=Number(bubble.dataset.mediaDownloadAttempts||0)+1;
    bubble.dataset.mediaDownloadAttempts=String(attempts);
    if(attempts<3){bubble.dataset.imageTask=id;return}
    const retry=node("button","chat-image-stop","重新下载");
    retry.type="button";retry.onclick=()=>{delete bubble.dataset.mediaDownloadAttempts;renderImageJob(bubble,id)};
    bubble.classList.remove("chat-image-task");bubble.replaceChildren(node("span","","文件暂时无法下载。"),retry);return;
   }
   if(r.video){
    bubble.classList.remove("chat-image-task");renderDeviceMedia(bubble,blob,"video");
    if(!cached)mediaCacheWarning(bubble);setPortraitState(bubble.closest(".message"),"finished");return;
   }
   if(r.failed){showImageRetry(bubble);if(r.error&&(personalSiteRetryModel(bubble.closest(".message")?.dataset.usedModel)||["Qwen-Image-Edit-2511","Qwen Image Edit 2511","ComfyUI · Replicate","Anoman · FLUX.1 Schnell","Prexzy · GenImage","GrexLabs · English","AICreate · FLUX"].includes(bubble.closest(".message")?.dataset.usedModel)))bubble.prepend(node("p","",String(r.error)));return}
   const img=blob instanceof Blob?localImageElement(blob):node("img","chat-generated-image");
   img.alt="生成图片";img.loading="eager";bubble.dataset.imageFinalizing=id;
   img.onload=()=>{
    if(!bubble.isConnected||bubble.dataset.imageFinalizing!==id)return;
    const follow=chatImageNearBottom(bubble);
    delete bubble.dataset.imageFinalizing;
    bubble.classList.remove("chat-image-task");bubble.replaceChildren(img);
    showImageModel(bubble,r.model);
    const row=bubble.closest(".message");
    if(row){row.dataset.messageKind="image";appendMessageCopy(row,"")}
    if(!cached)mediaCacheWarning(bubble);
    setPortraitState(row,"finished");
    // The final image can have a different height from the loading frame.
    if(follow)followLatestImage(bubble);
   };
   img.onerror=()=>{if(bubble.dataset.imageFinalizing!==id)return;showImageRetry(bubble)};
   if(blob instanceof Blob){if(img.complete&&img.naturalWidth)img.onload()}else img.src=r.image;return;
  }
  delay=Math.max(1000,Math.min(45000,Number(r.waitSeconds||12)*1000));
 }catch(e){/* Polling interruptions retain the original task; no new generation. */}
 finally{
  bubble.dataset.imageBusy="0";if(!bubble.dataset.imageStart)bubble.dataset.imageStart=String(Date.now());
  if(bubble.isConnected&&bubble.dataset.imageTask===id){if(Date.now()-Number(bubble.dataset.imageStart)<(autoMediaJobModel(bubble.closest(".message")?.dataset.usedModel)?1260000:720000))window.setTimeout(()=>void pollImageJob(bubble,id,false),delay);else showImageRetry(bubble)}
 }
}

/* Construct HTTP(S) chat links as DOM anchors; no model HTML is executed. */
const CHAT_LINKS=/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|https?:\/\/[^\s<>"'\x60]+|www\.[^\s<>"'\x60]+|\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|ai|cn|app|online|dev|site|co|me|info|xyz)(?::\d{2,5})?(?:\/[^\s<>"'\x60]*)?/gi;
function appendChatLinks(target,value){
 const input=String(value||"");CHAT_LINKS.lastIndex=0;let offset=0,match;
 while((match=CHAT_LINKS.exec(input))){
  if(match.index>offset)target.append(document.createTextNode(input.slice(offset,match.index)));
  const isMd=Boolean(match[2]),raw=isMd?match[2]:match[0],tail=isMd?"":(raw.match(/[.,!?;:，。！？；：）)\]}]+$/)||[""])[0];
  const cleaned=raw.slice(0,raw.length-tail.length),display=isMd?match[1]:cleaned;
  let url;try{url=new URL(/^https?:\/\//i.test(cleaned)?cleaned:"https://"+cleaned)}catch{}
  if(url&&["http:","https:"].includes(url.protocol)&&url.hostname){
   const a=node("a","chat-inline-link",display);a.href=url.href;a.target="_blank";a.rel="noopener noreferrer";target.append(a);
   if(tail)target.append(document.createTextNode(tail));
  }else target.append(document.createTextNode(match[0]));
  offset=CHAT_LINKS.lastIndex;
 }
 if(offset<input.length)target.append(document.createTextNode(input.slice(offset)));
}
/* Format AI output as a single conversational reply. No model-supplied HTML is executed. */
function appendReplyImage(target,raw,alt="模型返回的图片"){
 const src=String(raw||"");let safe=false;
 if(/^data:image\/(?:png|jpeg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i.test(src)&&src.length<=8000000)safe=true;
 else if(/^\/api\/files\/[0-9a-f-]{36}$/i.test(src))safe=true;
 else{try{const u=new URL(src);safe=u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&u.hostname.includes(".")&&!/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)&&!u.hostname.endsWith(".local")}catch{}}
 if(!safe)return false;
 const im=node("img","chat-generated-image");im.alt=String(alt||"模型返回的图片").slice(0,120);im.loading="lazy";im.referrerPolicy="no-referrer";
 im.addEventListener("error",()=>{if(src.startsWith("https:")){const a=node("a","chat-inline-link","打开原图");a.href=src;a.target="_blank";a.rel="noopener noreferrer";im.replaceWith(a)}else im.remove()},{once:true});
 im.src=src;target.append(im);return true;
}
// Some models surround ordinary Markdown with a Markdown fence. Unwrap only prose,
// never a language-tagged program or a genuine unlabelled code sample.
function normalizeAssistantMarkdown(answer){
 const lines=String(answer||"").replace(/\r\n?/g,"\n").split("\n"),out=[];
 for(let i=0;i<lines.length;i++){
  const open=lines[i].match(/^\s*(\x60{3,}|~{3,})\s*([\w+-]*)\s*$/);
  if(!open){out.push(lines[i]);continue}
  const fence=open[1],lang=open[2].toLowerCase();
  let end=i+1;
  for(;end<lines.length;end++){
   const close=lines[end].trim();
   if(close.length>=fence.length&&Array.from(close).every(ch=>ch===fence[0]))break;
  }
  const body=lines.slice(i+1,end),heading=body.filter(x=>/^\s*#{1,6}\s+\S/.test(x)).length,
   table=body.some((x,j)=>x.includes("|")&&/^\s*\|?\s*:?-{3,}:?\s*\|/.test(body[j+1]||"")),
   bullets=body.filter(x=>/^\s*(?:[-*]|\d+\.)\s+\S/.test(x)).length,
   prose=body.some(x=>/[\u3400-\u9fff]{5,}|[.!?。！？]\s*$/.test(x.trim())),
   code=body.some(x=>/^\s*(?:def |class |function |const |let |var |import |export |SELECT\s|CREATE\s|<\/?\w|#!|package\s|public\s|private\s|return\s|if\s*\(|for\s*\(|while\s*\(|[A-Za-z_$][\w$]*\s*=\s*[^=])/.test(x));
  const unwrap=["markdown","md","mdx"].includes(lang)||(!lang&&!code&&prose&&((table&&(heading>0||bullets>0))||heading>=2||(heading>0&&bullets>=2)));
  if(unwrap)out.push(...body);
  else{out.push(lines[i],...body);if(end<lines.length)out.push(lines[end])}
  i=end;
 }
 return out;
}
// Recover model-generated prompt sections without treating real program code as prompts.
function imagePromptLabel(line){
 const s=String(line||"").trim().replace(/^(?:(?:>\s*)|(?:#{1,6}\s+)|(?:[-*]\s+)|(?:\d+[.)、]\s+))+/,"").replace(/^\*\*/,"").replace(/\*\*\s*$/,"");
 const alias=s.match(/^(image[-_ ]prompt)\s*(?:\*\*)?[:：]\s*(?:\*\*)?(.*)$/i);
 if(alias)return {label:alias[1],body:alias[2].trim(),negative:false,generic:false};
 const m=s.match(/^((?:建议|推荐|完整|最终|优化后|可复制|通用)?\s*(?:(?:中文|英文|English|Chinese|中英双语)\s*)?(?:正向|负面|反向|否定|positive|negative)?\s*(?:AI\s*)?(?:作图|画图|绘图|生图|图像|图片|摄影|image|drawing|text.to.image|midjourney|flux|SDXL)?\s*(?:提示词|prompt(?:s)?)(?:\s*(?:正向|负面|反向|positive|negative))?(?:\s*[（(][^）)]{1,60}[）)]|\s*(?:中文版|英文版|中文|英文|Chinese|English))?)\s*(?:\*\*)?(?:[:：]\s*(?:\*\*)?\s*(.*)|$)/i);
 if(!m)return null;
 const label=m[1].trim();return {label,body:(m[2]||"").replace(/^\*\*|\*\*$/g,"").trim(),negative:/负面|反向|否定|negative/i.test(label),generic:/^(?:提示词|prompts?)$/i.test(label)};
}
function promptSectionBoundary(line){
 const s=String(line||"").trim().replace(/^(?:>\s*|#{1,6}\s+|\*\*)+/,"");
 return /^(?:(?:图(?:片)?\s*[0-9一二三四五六七八九十]+)[ \t]*[:：]?[ \t]*)?(?:图片内容|图像内容|原图描述|图片描述|画面描述)\s*[:：]/.test(s)||!!imagePromptLabel(line)||/^(?:主题|人物(?:档案|姓名|设定|一致性)|固定(?:身份|档案)|推荐(?:画面|图片)?比例|比例|参数|摄影(?:风格|参数)|镜头参数|光圈|继续完成|变体\s*[A-Z0-9一二三四五六七八九十]|第\s*\d+\s*[套组]|[-]{3,}|(?:parameters?|settings|aspect ratio|negative prompt)\b)(?:\s*[:：、.（(]|\s|$)/i.test(s)||/^\s*#{1,6}\s+\S/.test(line)||/^\s*\d{1,2}[.)、]\s+\S/.test(line);
}
function isImagePromptContext(value){
 const s=String(value||"");
 return /(?:提示词|prompts?)/i.test(s)&&/(?:作图|画图|绘图|生图|图像|图片|照片|摄影|人物|插画|海报|写实|角色|image|photo|portrait|illustration|midjourney|stable diffusion|flux|sdxl)/i.test(s)&&!/(?:系统提示词|system prompt|视频提示词|音乐提示词|编程提示词)/i.test(s);
}
function looksLikeImagePrompt(value){
 const s=String(value||"").trim();
 if(s.length<18||/^\s*(?:def |class |function |const |let |var |import |export |SELECT\s|CREATE\s|<\/?\w|#!|package\s|return\s|\{|\[)/m.test(s))return false;
 const matches=s.match(/photorealistic|portrait|photography|cinematic|lighting|camera|lens|background|full.body|close.up|high.quality|ultra.detailed|illustration|anime|render|bokeh|composition|selfie|masterpiece|detailed|8k|4k|--ar\b|写实|摄影|画面|镜头|光线|光影|背景|高清|服装|发型|构图|特写|全身|景深|插画|画质|细节|色调/gi)||[];
 return new Set(matches.map(x=>x.toLowerCase())).size>=2;
}
function normalizePromptSections(lines,imageContext=false){
 const out=[],mark=line=>String(line||"").trim().match(/^(\x60{3,}|~{3,})\s*([\w+-]*)\s*$/);
 const isText=lang=>/^(?:text|plaintext|txt|prompt|imageprompt|positive-prompt)?$/i.test(lang);
 const negativeLine=s=>/^(?:\*\*)?(?:建议|推荐|通用)?\s*(?:负面|反向|否定|negative)/i.test(String(s||"").trim().replace(/^#{1,6}\s+/,""));
 const wrap=(payload,negative,eligible)=>{if(payload.trim())out.push("\x60\x60\x60"+(!negative&&eligible?"image-prompt":"text"),payload.trim(),"\x60\x60\x60")};
 const closeAt=(from,open)=>{let j=from;for(;j<lines.length;j++){const f=mark(lines[j]);if(f&&!f[2]&&f[1][0]===open[1][0]&&f[1].length>=open[1].length)break}return j};
 for(let i=0;i<lines.length;i++){
  const label=imagePromptLabel(lines[i]),f=mark(lines[i]);
  if(/^\s*>\s?/.test(lines[i])&&!label){
   let j=i;const quoted=[];
   while(j<lines.length&&/^\s*>/.test(lines[j])){quoted.push(lines[j].replace(/^\s*>\s?/,""));j++}
   const value=quoted.join("\n").trim();
   if(imageContext&&!negativeLine(value)&&pastedImagePrompt(value)){wrap(value,false,true);i=j-1;continue}
  }
  if(label){
   const body=label.body?[label.body]:[];let j=i+1;
   while(j<lines.length&&!lines[j].trim())j++;
   const next=mark(lines[j]);
   if(next&&isText(next[2])){
    const end=closeAt(j+1,next);body.push(...lines.slice(j+1,end));j=end<lines.length?end+1:end;
   }else if(!next){
    for(;j<lines.length&&!promptSectionBoundary(lines[j])&&!mark(lines[j]);j++){
     if(!lines[j].trim()&&body.length)break;
     if(lines[j].trim())body.push(lines[j]);
    }
   }
   const payload=body.join("\n").trim();
   if(label.negative&&imageContext){i=j-1;continue}
   out.push("**"+label.label+"**");
   wrap(payload,label.negative,!label.generic||imageContext||looksLikeImagePrompt(payload));
   i=j-1;continue;
  }
  if(f){
   const end=closeAt(i+1,f),body=lines.slice(i+1,end).join("\n");
   if(/^image-prompt$/i.test(f[2])){
    const sections=splitNumberedVisionFence(body);
    for(const [index,section] of sections.entries()){
     const mixed=splitVisionPromptFence(section.body);
     if(section.label)out.push("", "**"+section.label+"**");
     const description=mixed?.description||(section.observation&&!mixed?section.body:"");
     if(description)out.push("**图片内容**","",description,"");
     const descriptionOnly=!mixed&&!section.observation&&/^(?:图片内容|图像内容|原图描述|图片描述|画面描述)\s*[:：]/.test(section.body);
    if(descriptionOnly)out.push(section.body,"");
    const eligible=mixed?mixed.prompt:!descriptionOnly&&!section.observation&&index===0?section.body:"";
     const subject=imageDrawingPayload(eligible).replace(/^正向提示词：/,"");
     if(subject)wrap(subject,false,true);
    }
    i=end;continue;
   }
   const prev=lines.slice(0,i).reverse().find(x=>x.trim())||"";
   const neg=negativeLine(prev)||negativeLine(body);
   if(isText(f[2])&&!neg&&!body.split("\n").some(line=>imagePromptLabel(line))&&(pastedImagePrompt(body)||imageContext&&/^(?:prompt|imageprompt|positive-prompt)$/i.test(f[2]))){
    wrap(body,false,true);
   }else if(isText(f[2])&&body.split("\n").some(line=>imagePromptLabel(line))){
    const inner=body.split("\n"),tail=imagePromptLabel(inner.at(-1));
    if(tail&&!tail.body&&!tail.negative){let j=end+1;while(j<lines.length&&!lines[j].trim())j++;for(;j<lines.length&&lines[j].trim()&&!mark(lines[j])&&!promptSectionBoundary(lines[j]);j++)inner.push(lines[j]);if(j>end+1){out.push(...normalizePromptSections(inner,imageContext));i=j-1;continue}}
    out.push(...normalizePromptSections(inner,imageContext));
   }else out.push(...lines.slice(i,end<lines.length?end+1:end));
   i=end;continue;
  }
  // Unlabelled natural-language image descriptions with an adjacent generation parameter.
  if(imageContext&&looksLikeImagePrompt(lines[i])&&(/^\s*(?:参数|parameters?|--ar\b)/i.test(lines[i+1]||"")||/--ar\s+\d+:\d+/i.test(lines[i]))){wrap(lines[i],false,true);continue}
  // Only explicit prompt sections/fences should become actionable cards. Ordinary analysis stays Markdown.
  out.push(lines[i]);
 }
 return out;
}
function imagePromptPayload(value){
 const text=String(value||"").trim(),lines=text.split("\n"),positive=[];let started=false;
 for(const line of lines){
  const label=imagePromptLabel(line);
  if(label){if(label.negative){if(!started)return "";break}if(started)break;started=true;if(label.body)positive.push(label.body);continue}
  if(started){if(promptSectionBoundary(line))break;positive.push(line)}
 }
 return (started?positive.join("\n"):text).trim();
}
function unwrapVisionSubject(text){
 const raw=text.trim();
 if(!/^(?:\{|\[\s*[{"])/.test(raw))return text;
 try{
  const parsed=JSON.parse(raw);
  const item=Array.isArray(parsed)&&parsed.length===1?parsed[0]:parsed;
  if(typeof item==="string")return item.trim();
  for(const key of ["图片主题","画面主题","主题","正向提示词","提示词","image_prompt","image-prompt","positive_prompt","prompt","subject","图片描述","画面描述","description"]){
   const value=item?.[key];
   if(typeof value==="string"&&value.trim())return value.trim();
  }
 }catch{}
 return "";
}
function splitNumberedVisionFence(value){
 const raw=String(value??"").replace(/\r\n?/g,"\n").trim();
 const marks=[...raw.matchAll(/^[ \t]*(?:#{1,6}[ \t]+)?(?:\*\*)?((?:第[ \t]*[0-9一二三四五六七八九十]+[ \t]*(?:张图(?:片)?|幅图(?:片)?)|图(?:片)?[ \t]*[0-9一二三四五六七八九十]+))(?:\*\*)?[ \t]*(?:(?:[:：][ \t]*)?(图片内容|图像内容|原图描述|图片描述|画面描述)[ \t]*[:：]|[：:]?[ \t]*$)/gim)];
 if(!marks.length)return [{body:raw,observation:false,label:""}];
 const out=[];
 if(marks[0].index>0)out.push({body:raw.slice(0,marks[0].index).trim(),observation:false,label:""});
 for(const [i,mark] of marks.entries())out.push({body:raw.slice(mark.index+mark[0].length,marks[i+1]?.index??raw.length).trim(),observation:Boolean(mark[2])||mark.index>0,label:mark[1]});
 return out;
}
function splitVisionPromptFence(value){
 const text=String(value??"").replace(/\r\n?/g,"\n").trim();
 const marker=/^[ \t]*(?:#{1,6}[ \t]+)?(?:\*\*)?(?:image[-_ ]prompt|作图提示词|正向(?:作图)?提示词)(?:\*\*)?[ \t]*[:：][ \t]*(?:\*\*)?/im.exec(text);
 if(!marker)return null;
 return {description:text.slice(0,marker.index).trim().replace(/^(?:图片内容|原图描述)\s*[:：]\s*/,""),prompt:text.slice(marker.index+marker[0].length).trim()};
}
function freeVisionReplyParts(answer){
 const raw=String(answer||"").replace(/\r\n?/g,"\n").trim();
 const observation=/^(?:(?:#{1,6}[ \t]+)?(?:\*\*)?(?:图片|图)\s*(?:\d+|[一二三四五六七八九十]+)(?:\*\*)?[ \t]*[:：]?[ \t]*\n\s*)?(?:\*\*)?[「『【]?(?:图片内容|图像内容|原图描述|图片描述|画面描述)(?:\*\*)?[」』】]?[ \t]*[:：]?(?:\*\*)?(?=\s|\p{Script=Han}|\d|$)/u;
 if(!observation.test(raw))return null;
 const fences=[...raw.matchAll(/^[ \t]*(\x60{3,}|~{3,})[ \t]*([a-z-]*)[ \t]*\n([\s\S]*?)\n[ \t]*\1[ \t]*(?=\n|$)/gim)];
 if(fences.length!==1)return {prompt:""};
 const [fence]=fences,[whole,marker,lang,body]=fence;
 const before=raw.slice(0,fence.index).trim(),after=raw.slice(fence.index+whole.length).trim();
 if(after||/^[ \t]*(?:\x60{3,}|~{3,})/m.test(before)||splitNumberedVisionFence(before).filter(s=>s.label).length>1)return {prompt:""};
 const visual=/^(?:markdown|md|text)?$/i.test(lang)&&looksLikeImagePrompt(body);
 if(!visual&&!/^image-prompt$/i.test(lang))return {prompt:""};
 return {prompt:body.trim(),before,marker};
}
function freeVisionDrawText(value,question){
 const raw=String(value||"");
 if(/(?:保留|复刻|还原|模仿|生成|画出|做成).{0,16}(?:(?:快手|抖音|小红书)(?:\s*APP)?\s*界面|APP界面|应用界面|状态栏|手机界面|社交平台截图)/i.test(question))return raw;
 // Omit inferred measurements and obvious app chrome, not visible pose or composition.
 return raw.replace(/(^|[，,、；;。]\s*)(?:(?:身高|体重)\s*[:：]?\s*)?\d+(?:\.\d+)?\s*(?:cm|厘米|kg|千克|公斤)(?=\s*[,，、；;。]|$)/gi,"$1")
  .replace(/(^|[，,；;。]\s*)(?:(?:保留|呈现|带有|叠加)\s*)?(?:手机\s*)?(?:快手|抖音|小红书|TikTok|Instagram)(?:\s*(?:APP|应用|短视频))?\s*(?:界面(?:元素|状态)?|交互按钮|状态栏)\s*(?:[（(][^）)\n]*[）)])?(?=\s*[,，；;。]|$)/gi,"$1")
  .replace(/[，,、；;][ \t]*(?=[。.!！？?])/g,"").replace(/([，,、；;。])[ \t]*[，,、；;。]+/g,"$1").replace(/^[，,、。；;\s]+|[，,、；;\s]+$/g,"");
}
function imageDrawingPayload(value){
 // Strip exclusions from older cards too. Keep the marker for the existing text-to-image route.
 const section=splitNumberedVisionFence(unwrapVisionSubject(String(value||"")))[0];
 const raw=section?.body||"";
 const split=splitVisionPromptFence(raw);
 if(!split&&section?.observation)return "";
 const subject=(split?split.prompt:raw).split(/(?:中文\s*)?(?:负面|反向|负向|否定)\s*(?:作图)?提示词\s*[:：]?|negative\s+prompts?\s*[:：]?/i,1)[0].replace(/[\s*#>-]+$/,"");
 const positive=imagePromptPayload(subject).replace(/^(?:图片主题|画面主题|主题)\s*[:：]\s*/,"").trim();
 return positive?"正向提示词："+positive:"";
}
function isDirectVideoRequest(value){
 const p=String(value||"").trim();
 if(!p)return false;
 // Only a negation of video creation itself blocks generation; a request
 // not to reply with text or code does not negate a requested video.
 const first=p.split(/[。！？\n;；]/)[0];
 if(/(?:不要|不用|禁止|无需|不需要|先别|别)(?:再|直接|真的|实际)?\s*(?:生成|制作|创建|做|拍|渲染|合成|输出)\s*[^，。！？\n]{0,16}视频/.test(p)||/\b(?:do not|don't|never)\s+(?:generate|create|make|animate|render)\b[^.!?\n]{0,45}\b(?:video|clip|animation)\b/i.test(p))return false;
 if(/^(?:(?:请|麻烦|帮我|请你|你|给我)\s*){0,4}(?:如何|怎么|为什么|能不能|是否|分析|识别|检查|解释|写|提供|给出|整理|优化|修改|下载|播放|搜索|查找)/.test(p)||/^(?:please\s+)?(?:how|why|can you explain|explain|write|provide|review|find|download|search)\b/i.test(p))return false;
 if(/(?:生成|制作|创建|设计|输出|写|提供|给出).{0,22}(?:视频提示词|视频脚本|视频代码|视频教程|视频方案|视频文案)|(?:生成|制作|创建|输出).{0,20}视频(?:的|用的)?(?:提示词|脚本|代码|教程|方案|文案)|(?:video|animation)\s+(?:prompt|script|code|tutorial)\b/i.test(first))return false;
 return /^(?:(?:请|麻烦|帮我|给我|直接|现在|再|继续|请你|为我|你|来)\s*){0,5}(?:(?:生成|制作|创建|做|拍|渲染|合成|输出)(?:一段|一个|一条|一部|一支|短)?[^，。！？\n]{0,20}视频|(?:文生视频|图生视频|首尾帧视频)|(?:让|把).{1,35}(?:动起来|变成视频|做成视频))/.test(p)||/^(?:please\s+)?(?:generate|create|make|animate|render)\b.{0,40}\b(?:video|clip|animation)\b/i.test(p);
}
// Distinguish a pasted visual prompt from requests to discuss or write prompts.
function imagePromptDiscussion(value){
 const s=String(value||"").trim().replace(/^[\s*#>]+/,"");
// Resource discovery is a text task even when the subject is image generation.
 if(/^(?:(?:请|麻烦|帮我|请你|你|给我)\s*){0,4}(?:推荐|比较|对比|查找|寻找|介绍|请问|有哪些|哪[个款家]|哪种|find\b|recommend\b|compare\b|which\b|where\b)/i.test(s))return true;
 if(/^(?:AI\s*)?(?:作图|画图|绘图|生图|文生图|图生图|生成图片|图片生成|图像生成).{0,80}(?:网站|平台|工具|软件|模型|服务|应用|程序|项目|API|接口)(?:的?(?:推荐|排行|排名|比较|对比|价格|费用|额度|速度|地址|链接|入口|下载|教程|使用方法|有哪些|哪个好|哪家好|哪个快|是什么|怎么用|如何用|在哪里|有吗|吗))?[\s。！!？?]*$/i.test(s))return true;
 return /^(?:(?:请|麻烦|帮我|请你|你|给我)\s*){0,4}(?:不要|不用|无需|禁止|先别|不需要|只写|仅写|如何|怎么|为什么|能不能|是否|什么是|分析|识别|检查|解释|评价|翻译|总结|润色|优化|修改提示词|改写|转换提示词|写(?!实)|编写|提供|给出|整理|列出|查询|搜索|教我|请问|tell me\b|explain\b|analy[sz]e\b|translate\b|rewrite\b|improve\b|review\b|describe\b|what\b|why\b|how\b|do not\b|don't\b|write\s+(?:an?\s+)?(?:image\s+)?prompt)/i.test(s)||
 /(?:只|仅)(?:写|生成|输出|提供|给出).{0,20}提示词|(?:写|提供|输出|整理|设计|生成|编写|给出|制作|优化).{0,24}(?:提示词|prompts?)\s*(?:[。！!？?]|$)|(?:不|别)(?:要)?(?:直接)?(?:生成|制作|画)(?:任何)?(?:图片|图像|照片|图)/i.test(s)&&!/^(?:根据|按照|使用|用|using|based on).{0,45}(?:提示词|prompt).{0,35}(?:生成|绘制|画|作图|generate|create)/i.test(s);
}
function pastedImagePrompt(value){
 const raw=String(value||"").trim();
 if(!raw||imagePromptDiscussion(raw))return false;
 if(/^\s*(?:def |class |function |const |let |var |import |export |SELECT\s|CREATE\s|<\/?\w|#!|package\s|return\s|\{|\[)/m.test(raw))return false;
 const fences=Array.from(raw.matchAll(/^\s*(?:\x60{3,}|~{3,})\s*([\w+-]*)\s*$/gm));
 if(fences.some(x=>! /^(?:text|plaintext|txt|image-prompt|prompt-set)?$/i.test(x[1])))return false;
 if(/^(?:[#*\s>-]*)(?:视频|音乐|音效|音频|video|music|audio)\s*(?:生成|正向)?\s*(?:提示词|prompt)/im.test(raw))return false;
 const labels=raw.split("\n").map(imagePromptLabel).filter(Boolean);
 if(labels.length&&labels.every(x=>x.negative))return false;
 const clean=raw.replace(/^\s*(?:\x60{3,}|~{3,})(?:image-prompt|prompt-set|text|plaintext|txt)?\s*$/gim,"").trim();
 const body=imagePromptPayload(clean)||clean;
 const groups=[
 /(?:photorealistic|ultra.realistic|hyper.realistic|写实|超写实|真实摄影|真实感|摄影|photography|realistic photo|8k|4k|high.resolution|高清)/i,
 /(?:portrait|full.body|half.body|close.up|wide.shot|medium.shot|人像|人物|全身|半身|特写|近景|远景|俯拍|仰拍|构图|composition)/i,
 /(?:lighting|light\s+(?:and|from)|soft light|golden hour|bokeh|光线|光影|灯光|逆光|柔光|自然光|景深)/i,
 /(?:lens|camera|aperture|[0-9]{2,3}\s*mm|f\/[0-9]|镜头|相机|光圈|胶片)/i,
 /(?:background|scenery|setting|scene|environment|背景|场景|海边|街道|室内|户外)/i,
 /(?:wearing|outfit|clothing|hair|hairstyle|pose|expression|服装|穿着|身穿|发型|长发|短发|姿势|表情|动作)/i,
 /(?:anime|illustration|digital art|watercolor|oil painting|3d render|cinematic|插画|动漫|卡通|水彩|油画|电影感|渲染|艺术风格)/i
 ];
 const score=groups.reduce((n,re)=>n+Number(re.test(body)),0);
 const structured=/(?:image[- ]prompt|prompt[- ]set|(?:正向|中文|英文|图片|图像|作图|绘图|摄影)\s*提示词|(?:positive|image|english|chinese)\s*prompt)\s*(?:[:：*]|\n)/i.test(raw);
 const separators=(body.match(/[,，、;；\n]/g)||[]).length;
 if(/(?:[?？]\s*$|请问|你觉得|什么意思|有什么区别|有什么问题|能不能|是否可以|怎么做|如何做|请告诉我|告诉我|what is|how to|why does|could you explain)/i.test(body))return false;
 const imageLabel=labels.some(x=>!x.negative&&/(?:作图|画图|绘图|生图|图像|图片|摄影|image|drawing|text.to.image|midjourney|flux|sdxl)/i.test(x.label));
 const visualSubject=/(?:少女|女性|男子|女孩|男孩|少年|人物|小猫|小狗|动物|森林|雪山|花朵|海边|建筑|城市|街景|天空|星空|夕阳|山水|风景|woman|girl|man|boy|cat|dog|forest|mountain|landscape|city|flower|sunset|sky|character)/i.test(body);
 const strongVisual=/(?:超写实|真实摄影|真实人体摄影|高清摄影|写实风格|电影感|插画|动漫|水彩|油画|photorealistic|cinematic|illustration|anime|watercolor|oil painting|masterpiece|--ar\s+\d+:\d+)/i.test(body);
 return imageLabel&&body.length>=4||
  structured&&score>=1&&body.length>=10||
  labels.some(x=>!x.negative)&&score>=1&&body.length>=10||
  body.length>=12&&visualSubject&&strongVisual||
  body.length>=18&&score>=2&&(separators>=1||strongVisual)||
  body.length>=25&&score>=3;

}
// Automatic generation requires an explicit command or a high-confidence, standalone visual prompt.
function automaticImagePrompt(value){
 const raw=String(value||"").trim();
 if(!raw||raw.length>1800||imagePromptDiscussion(raw))return false;
 if(/(?:工作台|工作模式|个人项目|技能库|免费额度|服务商|接入|部署|验收|接口|数据库|代码|源代码|技术方案|执行要求|使用策略|优先级|禁止未经授权|自动匹配|自动切换|提示词生成|视频制作|镜头规划|Agent\s+Skills|AIGZT|\bAPI\b|\bSDK\b|\bCLI\b|\bJSON\b|\bGitHub\b|\bRemotion\b|\bHyperframes\b)/i.test(raw))return false;
 if(/^\s*(?:#{1,6}\s|[-*]\s|\d+[.)、]\s|\|)|\|[^\n]+\|/m.test(raw))return false;
 const lines=raw.split("\n").map(x=>x.trim()).filter(Boolean);
 const first=imagePromptLabel(lines[0]);
 if(first&&!first.negative&&/(?:作图|画图|绘图|生图|图片|图像|摄影|正向|positive|image|drawing|midjourney|flux|sdxl)/i.test(first.label))return pastedImagePrompt(raw);
 if(lines.length>3||/[。！？?!]/.test(raw)||/https?:\/\//i.test(raw))return false;
 const visual=/(?:真实摄影|真实人体摄影|超写实|高清摄影|写实风格|photorealistic|cinematic|illustration|anime|watercolor|oil painting|masterpiece|--ar\s+\d+:\d+)/i.test(raw);
 return visual&&(raw.match(/[,，、;；]/g)||[]).length>=2&&pastedImagePrompt(raw);
}
function isDirectImageRequest(value){
 const s=String(value||"").trim();
 if(!s||imagePromptDiscussion(s))return false;
 if(/(?:写|生成|输出|提供).{0,20}(?:代码|网页|网站|功能|按钮|指令|视频|文章|故事)/.test(s)&&!/^(?:(?:请|帮我|给我|直接)\s*){0,4}(?:生成|制作|绘制|设计)(?:一张|一幅|一组|一套)[^，。！？\n]{0,40}(?:图片|图像|照片|海报|插画|头像|壁纸|效果图)[。！!]*$/.test(s))return false;
 if(/(?:画图|作图|绘图|生成图片).{0,6}(?:提示词|prompts?)\s*$/i.test(s))return false;
 return /^(?:(?:请|麻烦|帮我|给我|直接|现在|再|继续|请你|为我|你|来)\s*){0,5}(?:画(?!面|质|风|笔|册|法)(?:一张|一幅|一只|个|出|一下)?|绘制|作图(?!功能|模式|提示词|按钮|设置)|(?:生成|制作|创建|设计)(?:一张|一幅|一组|一套|一个)?[^，。！？\n]{0,25}?(?:图片|图像|照片|写真|海报|插画|头像|壁纸|人物图|效果图))/.test(s)||
 /^(?:根据|按照|使用|用)(?:以下|下面|这[个段套])?提示词.{0,20}(?:生成|绘制|画|作图)/.test(s)||
 /^(?:please\s+)?(?:generate|create|draw|make|render|paint)\b.{0,40}\b(?:image|picture|photo|portrait|illustration|poster|artwork|wallpaper)\b/i.test(s);
}
function renderAssistantText(bubble,answer,imageContext=false,textOnly=false){
 const vision=!textOnly&&typeof selectedChatMode!=="undefined"&&(selectedChatMode==="free"||selectedChatMode==="auto")?freeVisionReplyParts(answer):null;
 const rendered=vision?.prompt?vision.before+"\n\n"+vision.marker+"image-prompt\n"+vision.prompt+"\n"+vision.marker:answer;
 const markdownLines=normalizeAssistantMarkdown(rendered);
 const lines=textOnly?markdownLines:normalizePromptSections(markdownLines,imageContext);
 bubble.classList.remove("chat-revealing");bubble.replaceChildren();let paragraph=[],list=null,pre=null,code=null,activeFence=null;
 function inline(target,value){
  const pattern=/(!\[[^\]]*\]\((?:https:\/\/[^\s)]+|\/api\/files\/[0-9a-f-]{36})\)|\*\*[^*]+\*\*|(\x60+)[^\x60]+\2)/gi;
  let index=0,match;
  while((match=pattern.exec(value))){
   if(match.index>index)appendChatLinks(target,value.slice(index,match.index));
   const raw=match[0],bold=raw.startsWith("**");
   if(raw.startsWith("![")){const m=raw.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);if(textOnly)appendChatLinks(target,raw.slice(1));else if(!m||!appendReplyImage(target,m[2],m[1]))appendChatLinks(target,raw)}
   else if(bold){const strong=node("strong");appendChatLinks(strong,raw.slice(2,-2));target.append(strong)}
   else{
    const fence=raw.match(/^\x60+/)[0],value=raw.slice(fence.length,-fence.length),candidate=value.trim();
    // A URL formatted as inline code is still a link. Keep actual code literal.
    if(/^(?:https?:\/\/|www\.)[^\s<>"'\x60]+$/i.test(candidate)||/^(?:[a-z0-9-]+\.)+(?:com|net|org|io|ai|cn|app|online|dev|site|co|me|info|xyz)(?::\d{2,5})?(?:\/[^\s<>"'\x60]*)?$/i.test(candidate))appendChatLinks(target,candidate);
    else target.append(node("code","",value));
   }
   index=pattern.lastIndex;
  }
  if(index<value.length)appendChatLinks(target,value.slice(index));
 }
 function flush(){
  if(paragraph.length){const p=node("p");inline(p,paragraph.join("\n"));bubble.append(p);paragraph=[]}
 }
 function markdownCells(value){
  const line=String(value||"").trim();if(!line.includes("|"))return null;
  const part=line.replace(/\\\|/g,"\uE000"),inner=part.replace(/^\|/,"").replace(/\|$/,"");
  const cells=inner.split("|").map(x=>x.replace(/\uE000/g,"|").trim());
  return cells.length>=2?cells:null;
 }
 for(let lineIndex=0;lineIndex<lines.length;lineIndex++){
  const original=lines[lineIndex],line=original.trimEnd(),trim=line.trim();
  if(!pre){
   const heads=markdownCells(trim),divider=markdownCells(lines[lineIndex+1]||"");
   if(heads&&divider&&heads.length===divider.length&&divider.every(cell=>/^:?-{3,}:?$/.test(cell))){
    flush();list=null;
    const wrapper=node("div","chat-table-scroll"),table=node("table","chat-markdown-table"),thead=node("thead"),header=node("tr"),tbody=node("tbody");
    table.classList.toggle("chat-table-wide",heads.length>=3);
    table.setAttribute("role","table");thead.setAttribute("role","rowgroup");tbody.setAttribute("role","rowgroup");header.setAttribute("role","row");
    for(const item of heads){const th=node("th");th.setAttribute("scope","col");th.setAttribute("role","columnheader");inline(th,item);header.append(th)}
    thead.append(header);table.append(thead,tbody);
    let next=lineIndex+2;
    for(;next<lines.length;next++){
     const cells=markdownCells(lines[next]);if(!cells||cells.length!==heads.length)break;
     const tr=node("tr");tr.setAttribute("role","row");for(const [i,item] of cells.entries()){const td=node("td");td.setAttribute("role","cell");td.dataset.label=heads[i].replace(/\*\*|\x60/g,"");inline(td,item);tr.append(td)}tbody.append(tr);
    }
    wrapper.append(table);bubble.append(wrapper);lineIndex=next-1;continue;
   }
  }
  const fence=trim.match(/^(\x60{3,}|~{3,})\s*([\w+-]*)\s*$/);
  if(fence&&(!pre||(!fence[2]&&fence[1][0]===activeFence[0]&&fence[1].length>=activeFence.length))){
   flush();list=null;
   if(pre){pre=null;code=null;activeFence=null}
   else{activeFence=fence[1];pre=node("pre","chat-code");code=node("code");
    const promptBlock=!textOnly&&/^(?:image-prompt|prompt-set)$/i.test(fence[2]||"");
    const button=node("button","chat-code-copy");button.type="button";button.title=promptBlock?"复制完整提示词":"复制内容";button.dataset.originalTitle=button.title;button.setAttribute("aria-label",button.title);
    button.append(iconSlot("copy"),node("span","","复制"));
    // Reconciliation can retain a button while replacing its code node. Always read the live DOM.
    button.addEventListener("click",event=>{const b=event.currentTarget;void copyMessageText(b.closest("pre")?.querySelector("code")?.textContent?.trimEnd(),b)});
    pre.append(button,code);
    if(promptBlock){
     pre.classList.add("chat-image-prompt");
     const generate=node("button","chat-prompt-generate");generate.type="button";generate.title="使用此提示词作图";generate.append(iconSlot("image"),node("span","","作图"));
     generate.addEventListener("click",event=>{const target=event.currentTarget,row=target.closest(".message"),raw=target.closest("pre")?.querySelector("code")?.textContent;const prompt=target.dataset.freeVision==="1"?freeVisionDrawText(raw,messageQuestion(row)):raw;const text=imageDrawingPayload(prompt);if(text)drawFromReply(row,text)});
     if(vision)generate.dataset.freeVision="1";
     pre.prepend(generate);renderIcons(generate);
    }
    bubble.append(pre);renderIcons(button);
   }
   continue;
  }
  if(pre){code.append(document.createTextNode(original+"\n"));continue}
  if(!trim){flush();list=null;continue}
  if(/^(?:-{3,}|\*{3,}|_{3,})$/.test(trim)){flush();list=null;bubble.append(node("hr","chat-markdown-rule"));continue}
  const heading=trim.match(/^(#{1,6})\s+(.+)$/);
  if(heading){flush();list=null;const h=node("h"+Math.min(4,heading[1].length+2));inline(h,heading[2]);bubble.append(h);continue}
  const bullet=trim.match(/^([-*]|\d+\.)\s+(.+)$/);
  if(bullet){
   flush();const listType=/^\d/.test(bullet[1])?"ol":"ul";
   if(!list||list.tagName.toLowerCase()!==listType){list=node(listType);bubble.append(list)}
   const item=node("li");inline(item,bullet[2]);list.append(item);continue;
  }
  if(trim.startsWith("> ")){flush();list=null;const quote=node("blockquote");inline(quote,trim.slice(2));bubble.append(quote);continue}
  list=null;paragraph.push(line);
 }
 flush();
}
// One Markdown renderer for streaming, completed replies and restored history.
const assistantTextState=new WeakMap();
function streamingMarkdownPrefix(answer){
 const lines=String(answer||"").replace(/\r\n?/g,"\n").split("\n");
 let tail=lines.pop()||"";
 const cells=line=>String(line||"").trim().includes("|");
 const separator=line=>/^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line||"");
 let fence=null;
 for(let i=0;i<lines.length;i++){
  const m=lines[i].trim().match(/^(\x60{3,}|~{3,})\s*([\w+-]*)\s*$/);
  if(!m)continue;
  if(!fence)fence={index:i,mark:m[1],lang:m[2]};
  else if(!m[2]&&m[1][0]===fence.mark[0]&&m[1].length>=fence.mark.length)fence=null;
 }
 if(fence&&!fence.lang)return lines.slice(0,fence.index).join("\n");
 if(fence&&!/^(?:markdown|md|mdx)$/i.test(fence.lang)){
  return lines.concat(/^\s*(?:\x60{1,}|~{1,})\s*$/.test(tail)?[]:[tail]).join("\n");
 }
 // Wait for a table separator before displaying the header; wait for each full row.
 let inTable=false;
 for(let i=0;i<lines.length;i++){
  if(separator(lines[i])&&i>0&&cells(lines[i-1]))inTable=true;
  else if(!cells(lines[i]))inTable=false;
 }
 if(lines.length&&cells(lines[lines.length-1])&&!inTable&&!separator(lines[lines.length-1]))return lines.slice(0,-1).join("\n");
 if(cells(tail)||/^\s*(?:#{1,6}|\d+\.?|[-*~_]{1,}|\x60{1,})\s*$/.test(tail))return lines.join("\n");
 // Incomplete inline markers are held, rather than appearing raw and changing style later.
 const bold=Array.from(tail.matchAll(/\*\*/g));
 if(bold.length%2)tail=tail.slice(0,bold[bold.length-1].index);
 const code=Array.from(tail.matchAll(/\x60/g));
 if(code.length%2)tail=tail.slice(0,code[code.length-1].index);
 const link=tail.match(/!?\[[^\]]*(?:\]\([^)]*)?$/);
 if(link)tail=tail.slice(0,link.index);
 if(tail.endsWith("*")&&!tail.endsWith("**"))tail=tail.slice(0,-1);
 return lines.concat(tail).join("\n");
}
function syncAssistantChildren(target,source){
 const children=Array.from(source.childNodes);
 for(const [index,desired] of children.entries()){
  const current=target.childNodes[index];
  if(!current){target.append(desired);continue}
  if(current.isEqualNode(desired))continue;
  if(current.nodeType===3&&desired.nodeType===3){current.nodeValue=desired.nodeValue;continue}
  if(current.nodeType===1&&desired.nodeType===1&&current.tagName===desired.tagName&&
     current.attributes.length===desired.attributes.length&&Array.from(current.attributes).every(a=>desired.getAttribute(a.name)===a.value)&&
     !["IMG","BUTTON","A","SVG"].includes(current.tagName)){
   syncAssistantChildren(current,desired);continue;
  }
  target.replaceChild(desired,current);
 }
 while(target.childNodes.length>children.length)target.lastChild.remove();
}
// Double-tap copies only the touched text block. No per-cell buttons or layout changes.
const assistantCopyGestures=new WeakSet();
function assistantDoubleCopyTarget(bubble,target){
 const el=target?.nodeType===1?target:target?.parentElement;
 if(!el||!bubble.contains(el)||el.closest("button,a,input,textarea,select,img,video,canvas,summary,[contenteditable=true]"))return null;
 const block=el.closest("code,td,th,p,li,blockquote,h1,h2,h3,h4,h5,h6");
 return block&&bubble.contains(block)?block:null;
}
function assistantDoubleCopyValue(block){
 const value=String(block?.textContent||"");
 return value.trim()?value:"";
}
let assistantCopyToastTimer=null;
function assistantCopyNotice(){
 let toast=document.getElementById("assistantCopyNotice");
 if(!toast){
  toast=node("div");toast.id="assistantCopyNotice";toast.setAttribute("role","status");toast.setAttribute("aria-live","polite");
  toast.style.cssText="position:fixed;z-index:10000;top:calc(env(safe-area-inset-top,0px) + 12px);left:50%;transform:translateX(-50%);padding:7px 15px;border-radius:18px;background:#233b49;color:#fff;font-size:13px;pointer-events:none;white-space:nowrap";
  document.body.append(toast);
 }
 toast.textContent="已复制";toast.hidden=false;clearTimeout(assistantCopyToastTimer);
 assistantCopyToastTimer=setTimeout(()=>{toast.hidden=true},1500);
}
function wireAssistantDoubleCopy(bubble){
 if(assistantCopyGestures.has(bubble))return;assistantCopyGestures.add(bubble);
 let start=null,last=null,lastTouchCopy=0;
 const copy=block=>{const value=assistantDoubleCopyValue(block);if(value)void copyMessageText(value,null).then(ok=>{if(ok)assistantCopyNotice()})};
 bubble.addEventListener("touchstart",event=>{
  start=null;
  if(event.touches.length!==1){last=null;return}
  const t=event.touches[0],block=assistantDoubleCopyTarget(bubble,event.target);
  if(!block){last=null;return}
  start={id:t.identifier,x:t.clientX,y:t.clientY,block,time:Date.now()};
 },{passive:true});
 bubble.addEventListener("touchmove",event=>{
  if(!start)return;
  const t=event.touches[0];
  if(event.touches.length!==1||t.identifier!==start.id||Math.hypot(t.clientX-start.x,t.clientY-start.y)>10){start=null;last=null}
 },{passive:true});
 bubble.addEventListener("touchcancel",()=>{start=null;last=null},{passive:true});
 bubble.addEventListener("touchend",event=>{
  const tap=start;start=null;
  if(!tap||event.touches.length||event.changedTouches.length!==1){last=null;return}
  const t=event.changedTouches[0],now=Date.now();
  if(t.identifier!==tap.id||now-tap.time>260||Math.hypot(t.clientX-tap.x,t.clientY-tap.y)>10){last=null;return}
  if(last&&last.block===tap.block&&now-last.time<=350&&Math.hypot(t.clientX-last.x,t.clientY-last.y)<=24){
   last=null;lastTouchCopy=now;if(event.cancelable)event.preventDefault();copy(tap.block);
  }else last={block:tap.block,x:t.clientX,y:t.clientY,time:now};
 },{passive:false});
 bubble.addEventListener("dblclick",event=>{
  if(Date.now()-lastTouchCopy<650)return;
  const block=assistantDoubleCopyTarget(bubble,event.target);
  if(!block)return;event.preventDefault();copy(block);
 });
}
const incrementalAssistantState=new WeakMap();
function renderAssistantIncrement(bubble,incoming){
 const row=bubble.closest(".message");
 let state=incrementalAssistantState.get(bubble);
 if(!state){
  updateAssistantText(bubble,"");
  const tail=node("div","chat-stream-tail");bubble.append(tail);
  state={prefix:"",rest:"",tail,complex:!!row&&isImagePromptContext(messageQuestion(row))};
  incrementalAssistantState.set(bubble,state);
 }
 state.rest+=incoming;
 if(state.complex||/(?:~~~|```|提示词|\bprompts?\b)/i.test(state.rest)){
  state.complex=true;updateAssistantText(bubble,state.prefix+state.rest);return;
 }
 const split=state.rest.lastIndexOf("\n\n");
 if(split>=0){
  const chunk=state.rest.slice(0,split+2);
  const block=node("div");renderAssistantText(block,chunk);
  state.tail.before(...block.childNodes);
  state.prefix+=chunk;state.rest=state.rest.slice(split+2);
 }
 const rendered=streamingMarkdownPrefix(state.rest);
 if(rendered!==state.rendered){
  const staged=node("div");renderAssistantText(staged,rendered);syncAssistantChildren(state.tail,staged);
  state.rendered=rendered;
 }
}
function updateAssistantText(bubble,answer,complete=false){
 wireAssistantDoubleCopy(bubble);
 const text=complete?String(answer||""):streamingMarkdownPrefix(answer);
 const row=bubble.closest(".message");
 const textOnly=row?.dataset.usedModel==="kado"||row?.dataset.localChat==="1";
 const imageContext=!textOnly&&!!row&&isImagePromptContext(messageQuestion(row));
 const renderKey=(textOnly?"sponsored:":imageContext?"image:":"text:")+(complete?"final:":"stream:")+text;
 if(assistantTextState.get(bubble)===renderKey)return;
 const staged=node("div");
 renderAssistantText(staged,text,imageContext,textOnly);
 bubble.classList.remove("chat-revealing");
 syncAssistantChildren(bubble,staged);
 if(row)markImageMessage(row,row.dataset.messageKind==="image"||!!bubble.querySelector(".chat-image-prompt"));
 assistantTextState.set(bubble,renderKey);
}
// Position the new text turn once; do not chase its growing end while reading.
function positionNewTextReply(row,question,viewport){
 if(!row?.isConnected||!viewport||viewport.hidden||viewport.clientHeight<=0)return;
 const height=viewport.clientHeight;
 const oldMinHeight=row.style.minHeight,oldAlignContent=row.style.alignContent;
 row.dataset.readFromStart="1";
 row.style.minHeight=Math.max(0,height-24)+"px";
 row.style.alignContent="start";
 const questionRect=question.getBoundingClientRect();
 const anchor=questionRect.height<=height*.35?question:row;
 viewport.scrollTop+=anchor.getBoundingClientRect().top-viewport.getBoundingClientRect().top-12;
 return ()=>{row.style.minHeight=oldMinHeight;row.style.alignContent=oldAlignContent};
}
const VOICE_CHAT_ENABLED=true;
const MESSAGE_READ_ALOUD_ENABLED=true;
const REPLY_LEVELS={short:"简短",standard:"标准",long:"详细"};
let replyLevel="standard";
function closeReplyLevel(){
 $("replyLevelMenu").hidden=true;
 $("replyLevelTrigger").setAttribute("aria-expanded","false");
}
function chooseReplyLevel(level){
 if(!Object.hasOwn(REPLY_LEVELS,level))return;
 replyLevel=level;
 const button=$("replyLevelTrigger");
 button.dataset.level=level;
 button.title="回复长度："+REPLY_LEVELS[level];
 button.setAttribute("aria-label",button.title);
 for(const el of $("replyLevelMenu").querySelectorAll("[data-reply-level]")){
  const selected=el.dataset.replyLevel===level;
  el.classList.toggle("selected",selected);
  el.setAttribute("aria-pressed",String(selected));
 }
 try{localStorage.setItem("aigzt:reply-level:v1",level)}catch{}
 closeReplyLevel();
}
function wireReplyLevel(){
 let saved="standard";
 try{saved=localStorage.getItem("aigzt:reply-level:v1")||saved}catch{}
 chooseReplyLevel(saved);
 const button=$("replyLevelTrigger"),menu=$("replyLevelMenu");
 button.addEventListener("click",()=>{
  menu.hidden=!menu.hidden;
  button.setAttribute("aria-expanded",String(!menu.hidden));
 });
 menu.addEventListener("click",event=>{
  const option=event.target.closest("[data-reply-level]");
  if(option)chooseReplyLevel(option.dataset.replyLevel);
 });
 document.addEventListener("pointerdown",event=>{
  if(!menu.hidden&&!menu.contains(event.target)&&!button.contains(event.target))closeReplyLevel();
 });
 document.addEventListener("keydown",event=>{if(event.key==="Escape")closeReplyLevel()});
}
let dictationRecognition=null,dictationCapture=null,preferNativeVoice=0;
const voiceRoutes={asr:"auto",tts:"device"};
const MIMO_TTS_VOICES=["mimo_default","冰糖","茉莉","苏打","白桦","Mia","Chloe","Milo","Dean"];
function mimoVoiceAllowed(){return S.savedProviders.xiaomi?.verified===true&&!!S.savedProviders.xiaomi?.consent}
function voiceRouteLoad(){try{const v=JSON.parse(localStorage.getItem("aigzt:voice-routes:v1")||"{}");voiceRoutes.asr=["auto","device","xiaomi","local"].includes(v.asr)?v.asr:"auto";voiceRoutes.tts=["xiaomi","melo"].includes(v.tts)?v.tts:"device"}catch{}}
function voiceRouteSave(){try{localStorage.setItem("aigzt:voice-routes:v1",JSON.stringify(voiceRoutes))}catch{}}
function syncVoiceRoutes(){
 const playback=voicePlaybackRoute(),asr=$("voiceASR"),tts=$("voiceTTS");
 if(asr)asr.value=voiceRoutes.asr;
 if(tts){
  const m=tts.querySelector('option[value="melo"]');if(m){m.disabled=!voiceCloudAllowed("melo");m.textContent=m.disabled?"MeloTTS（不可用）":"MeloTTS（平台限额）"}
  const x=tts.querySelector('option[value="xiaomi"]');if(x)x.disabled=!voiceCloudAllowed("xiaomi");
  tts.value=playback;
 }
 $("voiceVolume").disabled=playback==="device";voiceChoices()
}
function voicePlaybackRoute(){return voiceCloudAllowed(voiceRoutes.tts)?voiceRoutes.tts:"device"}
function voiceCloudAllowed(provider){return provider==="xiaomi"?mimoVoiceAllowed():provider==="melo"&&selectedChatMode==="auto"&&S.voiceMeloConfigured===true}
function voiceSelectedCloud(){const route=voicePlaybackRoute();return voiceCloudAllowed(route)?route:""}
function voicePlaybackSession(){try{if(navigator.audioSession)navigator.audioSession.type="playback"}catch{}}
function voiceCaptureSession(){try{if(navigator.audioSession)navigator.audioSession.type="play-and-record"}catch{}}
function voiceNativeCaptureSession(){try{if(navigator.audioSession)navigator.audioSession.type="auto"}catch{}}
function openVoiceMicrophone(signal){
 if(signal?.aborted)return Promise.reject(new DOMException("已停止录音","AbortError"));
 return new Promise((resolve,reject)=>{
  let finished=false,timer;
  const settle=(ok,value)=>{
   if(finished){if(ok)for(const track of value.getTracks())track.stop();return}
   finished=true;clearTimeout(timer);signal?.removeEventListener("abort",cancel);(ok?resolve:reject)(value);
  };
  const cancel=()=>settle(false,new DOMException("已停止录音","AbortError"));
  signal?.addEventListener("abort",cancel,{once:true});
  timer=setTimeout(()=>settle(false,new DOMException("等待麦克风权限超时，请重试","TimeoutError")),20000);
  try{navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false}).then(v=>settle(true,v),e=>settle(false,e))}
  catch(e){settle(false,e)}
 });
}
function voiceMicrophoneError(e){
 if(e?.name==="TimeoutError")return "等待麦克风权限超时，请重试";
 if(e?.name==="NotAllowedError")return "麦克风权限未开放";
 if(e?.name==="NotFoundError")return "未找到麦克风";
 return "无法开启麦克风，请重试";
}
function voiceNativeError(code){
 if(code==="not-allowed")return "麦克风权限未开放";
 if(code==="service-not-allowed")return "系统语音识别不可用";
 if(code==="no-speech")return "未识别到语音，请重试";
 if(code==="audio-capture")return "系统未能读取麦克风";
 if(code==="network")return "系统语音连接失败，请检查网络";
 if(code==="language-not-supported")return "系统不支持当前识别语言";
 if(code==="timeout")return "语音识别超时，请重试";
 return "未收到语音，请重新说话";
}
function ensureVoiceAudioForNative(){
 voiceNativeCaptureSession();
}
function voiceNormalizedGain(buffer,boost=1.5){
 let peak=0,sum=0,n=0;for(let ch=0;ch<buffer.numberOfChannels;ch++){const data=buffer.getChannelData(ch);for(let i=0;i<data.length;i++){const a=Math.abs(data[i]);if(!Number.isFinite(a))continue;peak=Math.max(peak,a);sum+=a*a;n++}}
 if(!n||peak<0.0005)return 0;const rms=Math.sqrt(sum/n);
 return Math.min(12,0.96/peak,Math.max(1,0.15*boost/Math.max(rms,0.0001)));
}
function voiceConnectOutput(ctx,source,buffer){const scale=voiceNormalizedGain(buffer,voiceSession.volume||1.5);if(!scale)throw Error("语音音频为空或静音");const gain=ctx.createGain();gain.gain.value=scale;source.connect(gain);gain.connect(ctx.destination);return gain}

function selectMiMoVoice(kind){if(!mimoVoiceAllowed()){openKeyPanel("xiaomi","modelDialog");$("keyStatus").textContent="请确认个人语音服务及额度授权";return}
 voiceRouteLoad();voiceRoutes[kind]="xiaomi";voiceRouteSave();hide("modelDialog");voiceOpen(false);$("voiceDialog").querySelector(".voice-options").open=true}
function recordedVoiceRoute(mode=selectedChatMode){
 if(mode==="local")return "local-chat";
 if(voiceRoutes.asr==="local")return "local";
 if(voiceRoutes.asr==="xiaomi")return mimoVoiceAllowed()?"xiaomi":null;
 return voiceRoutes.asr==="auto"&&mode==="auto"&&Date.now()>=preferNativeVoice&&S.voiceTranscriptionConfigured===true?"groq":null;
}
function useRecordedVoice(){return voiceRecordSupported()&&!!recordedVoiceRoute()}
function voiceCaptureScope(){return {owner:selectedChatMode==="local"?localProfileKey():S.user?.id,chat:S.chatId,mode:selectedChatMode,route:recordedVoiceRoute()}}
function sameVoiceCapture(scope){return !!scope?.owner&&scope.owner===(scope.mode==="local"?localProfileKey():S.user?.id)&&scope.chat===S.chatId&&scope.mode===selectedChatMode}
function voiceWav16(samples,rate){const buf=new ArrayBuffer(44+samples.length*2),v=new DataView(buf);const label=(p,t)=>{for(let i=0;i<t.length;i++)v.setUint8(p+i,t.charCodeAt(i))};label(0,"RIFF");v.setUint32(4,36+samples.length*2,true);label(8,"WAVE");label(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);label(36,"data");v.setUint32(40,samples.length*2,true);for(let i=0;i<samples.length;i++){const x=Math.max(-1,Math.min(1,samples[i]));v.setInt16(44+i*2,x<0?x*32768:x*32767,true)}return new Blob([buf],{type:"audio/wav"})}
async function voiceAsWav(blob){const C=window.AudioContext||window.webkitAudioContext,O=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!C||!O)throw Error("设备不支持录音转换");const ctx=new C();try{const decoded=await ctx.decodeAudioData(await blob.arrayBuffer());if(!decoded.duration||decoded.duration>45)throw Error("录音时长无效");const rate=16000,offline=new O(1,Math.ceil(decoded.duration*rate),rate),source=offline.createBufferSource();source.buffer=decoded;source.connect(offline.destination);source.start();const output=await offline.startRendering();return voiceWav16(output.getChannelData(0),rate)}finally{await ctx.close().catch(()=>{})}}

function nativeVoiceAvailable(){return !!(window.SpeechRecognition||window.webkitSpeechRecognition)}
function voiceRecorder(stream){const Media=window.MediaRecorder;const mime=["audio/mp4","audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus"].find(x=>Media.isTypeSupported?.(x));try{return new Media(stream,mime?{mimeType:mime,audioBitsPerSecond:64000}:{audioBitsPerSecond:64000})}catch{return new Media(stream)}}
function voiceRouteFailed(e,scope){if(scope?.route==="groq"&&scope.mode==="auto"&&sameVoiceCapture(scope)&&voiceRoutes.asr==="auto"&&nativeVoiceAvailable()&&[429,502,503,504].includes(e?.status)){preferNativeVoice=Date.now()+60000;return true}return false}
function dictationButton(active,waiting=false){
 const b=$("voiceInput");b.classList.toggle("listening",active);b.disabled=waiting;b.setAttribute("aria-pressed",String(active));b.title=waiting?"识别中":active?"正在录音，点击结束":"语音转文字";
}
function finishDictation(rec){
 if(dictationRecognition!==rec)return;
 dictationRecognition=null;clearTimeout(rec._timer);dictationButton(false);
}
function releaseDictationCapture(state){
 clearTimeout(state.timer);state.opening?.abort();state.opening=null;state.stream?.getTracks().forEach(t=>t.stop());state.stream=null;
 if(dictationCapture===state){dictationCapture=null;voiceNativeCaptureSession();dictationButton(false)}
}
function stopDictation(abort=false){
 const state=dictationCapture;
 if(state){
  if(abort){state.cancelled=true;state.request?.abort();if(state.recorder?.state==="recording")try{state.recorder.stop()}catch{};releaseDictationCapture(state);return}
  if(state.recorder?.state==="recording"){dictationButton(false,true);try{state.recorder.stop()}catch{releaseDictationCapture(state)}}else if(!state.recorder&&!state.request){state.cancelled=true;releaseDictationCapture(state)}
  return;
 }
 const rec=dictationRecognition;if(!rec)return;
 if(abort){finishDictation(rec);try{rec.abort()}catch{};return}
 if(rec._stopping)return;rec._stopping=true;
 try{rec.stop();clearTimeout(rec._timer);rec._timer=setTimeout(()=>{if(dictationRecognition===rec){finishDictation(rec);try{rec.abort()}catch{}}},4000)}catch{finishDictation(rec)}
}
function insertDictation(text){
 const input=$("prompt"),value=String(text||"").trim();if(!value)return;
 const before=input.value;input.value=before+(before&&!/\s$/.test(before)?" ":"")+value;input.dispatchEvent(new Event("input",{bubbles:true}));
}
async function transcribeRecordedAudio(audio,lang,signal,scope=voiceCaptureScope()){
 const route=scope.route;
 const check=()=>{if(signal?.aborted||!sameVoiceCapture(scope)||!route||route!==recordedVoiceRoute(scope.mode))throw new DOMException("语音会话已切换","AbortError")};
 check();
 if(route==="local-chat"){
  const runner=await getLocalRunner("mandarin"),state=await runner.run("mandarin",{action:"status"},{signal});check();
  if(!state.ready)throw Error("请先下载本机普通话识别模型");
  const wav=await voiceAsWav(audio),buffer=await wav.arrayBuffer(),view=new DataView(buffer),pcm=new Float32Array((buffer.byteLength-44)/2);
  if(pcm.length>480000)throw Error("请选择30秒以内的录音");
  for(let i=0;i<pcm.length;i++)pcm[i]=view.getInt16(44+i*2,true)/32768;check();
  const value=await runner.run("mandarin",{pcm,language:"zh"},{signal});check();return value.text;
 }
 if(route==="local"){
  const {recognizeFile}=await import("/local-models/v3/media.mjs");check();
  return recognizeFile(audio,signal,p=>{
   if(!signal?.aborted&&voiceSession.active&&sameVoiceCapture(scope)&&p.phase==="asset")sayStatus("首次正在准备本机普通话模型…");
  });
 }
 if(route==="xiaomi"&&!/^audio\/(wav|mpeg|mp3)$/i.test(audio.type)){audio=await voiceAsWav(audio);check()}
 if(!audio.size||audio.size>2000000)throw Error("录音为空或超过大小限制");
 const owner=S.user?.id;
 const response=await fetch("/api/voice/transcribe",{method:"POST",headers:{"content-type":audio.type||"audio/mp4","x-voice-lang":lang,"x-voice-provider":route,"x-chat-mode":scope.mode},body:audio,credentials:"same-origin",cache:"no-store",signal});
 invalidateUsageOverview(owner);
 const data=await response.json().catch(()=>null);if(!response.ok||!data?.ok||!String(data.text||"").trim())throw Object.assign(Error(data?.error||"未识别到语句"),{status:response.status});
 return String(data.text).trim();
}
async function startRecordedDictation(){
 if(dictationCapture||dictationRecognition||(!S.user&&selectedChatMode!=="local"))return;
 if(!voiceRecordSupported()){flashError("当前浏览器不支持录音，请使用键盘听写");return}
 const state={stream:null,recorder:null,request:null,opening:new AbortController(),timer:null,cancelled:false,...voiceCaptureScope()};dictationCapture=state;dictationButton(true);
 try{
  voiceCaptureSession();
  const stream=await openVoiceMicrophone(state.opening.signal);state.opening=null;
  if(dictationCapture!==state||state.cancelled){stream.getTracks().forEach(t=>t.stop());return}
  state.stream=stream;
  const rec=voiceRecorder(stream),chunks=[];state.recorder=rec;
  rec.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
  rec.onerror=()=>{if(dictationCapture!==state)return;state.cancelled=true;releaseDictationCapture(state);flashError("录音中断，请重试")};
  rec.onstop=async()=>{
   clearTimeout(state.timer);state.stream?.getTracks().forEach(t=>t.stop());state.stream=null;
   if(dictationCapture!==state||state.cancelled)return;
   const ctrl=new AbortController();state.request=ctrl;dictationButton(false,true);state.timer=setTimeout(()=>ctrl.abort(),(state.route==="local"||state.route==="local-chat")?170000:35000);
   try{const audio=new Blob(chunks,{type:rec.mimeType||chunks[0]?.type||"audio/mp4"});const result=await transcribeRecordedAudio(audio,settingsDictationLanguage(),ctrl.signal,state);if(dictationCapture===state&&!state.cancelled&&sameVoiceCapture(state))insertDictation(result)}
   catch(e){if(dictationCapture===state&&!state.cancelled)flashError(voiceRouteFailed(e,state)?"站点语音识别暂不可用，再点麦克风使用系统识别":e.name==="AbortError"?"语音识别超时，请重试":e.message)}
   finally{releaseDictationCapture(state)}
  };
  rec.start();state.timer=setTimeout(()=>{if(dictationCapture===state&&rec.state==="recording")rec.stop()},30000);
 }catch(e){if(dictationCapture===state){releaseDictationCapture(state);if(e?.name!=="AbortError")flashError(voiceMicrophoneError(e))}}
}
function settingsDictationLanguage(){
 try{const value=localStorage.getItem("aigzt:dictation-language")||"auto";return ["auto","zh-CN","zh-TW","en-US","ja-JP"].includes(value)?value:"auto"}catch{return "auto"}
}
function startDictation(){
 if(dictationCapture||dictationRecognition){stopDictation();return}
 if(selectedChatMode==="local"){
  if(S.busy||S.uploading)return;
  if(!voiceRecordSupported()){flashError("当前设备不支持本机录音");return}
  void (async()=>{try{const runner=await getLocalRunner("mandarin"),state=await runner.run("mandarin",{action:"status"});if(selectedChatMode!=="local")return;if(!state.ready){flashError("请先下载本机普通话识别模型");openModels(false,"local");return}await startRecordedDictation()}catch(e){flashError(humanError(e))}})();return;
 }
 if(!S.user){show("authDialog");return}
 if(voiceSession.active||voiceSession.reading||voiceSession.opening||voiceSession.request)voiceStop();stopMessageReader();
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 voiceRouteLoad();if(voiceRoutes.asr==="xiaomi"&&!mimoVoiceAllowed()){flashError("MiMo 语音识别需要连接并授权个人额度");return}
 if(voiceRoutes.asr==="local"&&!voiceRecordSupported()){flashError("当前设备不支持本机录音。");return}
 if(useRecordedVoice()){void startRecordedDictation();return}
 if(!Speech&&voiceRecordSupported()){flashError("站点语音识别尚未配置，请使用系统键盘听写");return}
 if(!Speech){flashError("当前浏览器不支持录音，请使用键盘听写");return}
 startNativeDictation(Speech,voiceCaptureScope());
}
// Safari can end with only interim results. Keep the latest non-empty
// snapshot, and replace revised segments rather than appending them twice.
function nativeSpeechText(event){
 const rows=Array.from(event.results||[]);
 return rows.map(row=>row[0]?.transcript||"").join("").trim();
}
function retryNativeStart(code,retried,stopping,text){
 return !retried&&!stopping&&!text&&!document.hidden&&["aborted","audio-capture","network"].includes(code);
}
function startNativeDictation(Speech,scope,retried=false){
 let rec;try{ensureVoiceAudioForNative();rec=new Speech()}catch{flashError("无法开启系统语音识别");return}
 dictationRecognition=rec;
 const chosen=settingsDictationLanguage();
 rec.lang=chosen==="auto"?(navigator.language||"zh-CN"):chosen;
 rec.interimResults=true;rec.continuous=false;
 let text="",written="",draft="";
 const current=()=>dictationRecognition===rec&&sameVoiceCapture(scope);
 rec.onresult=event=>{
  if(!current())return;
  const value=nativeSpeechText(event);
  if(!value||value===text)return;
  const input=$("prompt");
  // Do not replace edits made by the user during recognition.
  if(written&&input.value!==written){stopDictation(true);return}
  if(!written)draft=input.value;
  text=value;
  written=draft+(draft&&!/\s$/.test(draft)?" ":"")+value;
  input.value=written;input.dispatchEvent(new Event("input",{bubbles:true}));
  if(!rec._stopping&&Array.from(event.results).every(row=>row.isFinal)){
   clearTimeout(rec._timer);
   rec._timer=setTimeout(()=>{if(dictationRecognition===rec)stopDictation()},800);
  }
 };
 const done=code=>{
  if(dictationRecognition!==rec)return;
  const valid=current();
  if(valid&&retryNativeStart(code,retried,rec._stopping,text)){
   rec.onresult=rec.onend=rec.onerror=null;clearTimeout(rec._timer);
   rec._timer=setTimeout(()=>{
    if(!current()||rec._stopping||document.hidden){finishDictation(rec);return}
    finishDictation(rec);startNativeDictation(Speech,scope,true);
   },300);
   return;
  }
  finishDictation(rec);
  if(!valid||text)return;
  if(code&&selectedChatMode==="auto"&&voiceRoutes.asr==="auto")preferNativeVoice=0;
  flashError(voiceNativeError(code||"no-speech"));
 };
 rec.onerror=e=>done(e.error);
 rec.onend=()=>done("");
 try{
  dictationButton(true);rec._timer=setTimeout(()=>{if(dictationRecognition===rec)stopDictation()},30000);
  rec.start();
 }catch{finishDictation(rec);flashError("无法开始语音识别，请检查麦克风权限")}
}
function wireDictation(){
 $("voiceInput").addEventListener("click",startDictation);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stopDictation(true)});
}
const voiceSession={active:false,opening:false,pending:false,listening:false,reading:false,resumePending:false,recognition:null,token:0,turn:0,button:null,voice:"",mimoVoice:"mimo_default",lang:"zh-CN",rate:1,volume:1.5,lastReply:"",utterance:null,watchdog:null,recorder:null,stream:null,recordTimer:null,request:null,context:null,analyser:null,source:null,frame:null,sessionChat:null};
function sayStatus(t){$("voiceStatus").textContent=t;const phase=voiceSession.reading?(/^正在播报/.test(t)?"speaking":"thinking"):voiceSession.listening?"listening":voiceSession.pending||voiceSession.request?"thinking":"idle";$("voiceDialog").dataset.voicePhase=phase}
function voiceTranscript(role,text){
 const entry=node("div","voice-transcript-entry"),body=node("div","voice-transcript-body");if(role==="user")body.append(node("p","",text));else renderAssistantText(body,text);entry.append(node("strong","",role==="user"?"你":"IMAI"),body);$("voiceTranscript").append(entry);$("voiceTranscript").scrollTop=$("voiceTranscript").scrollHeight;
}
function voiceSilenceStep(state,rms,now){
 if(rms>=0.018){if(!state.speechSince)state.speechSince=now;state.lastLoud=now;if(now-state.speechSince>=160)state.heard=true}
 else if(!state.heard)state.speechSince=0;
 if(state.heard&&now-state.lastLoud>=1050)return "send";
 if(!state.heard&&now-state.started>=15000)return "idle";
 return "";
}
function voiceAutoNext(){
 if(!voiceSession.active||!$("voiceDialog").open||voiceSession.listening||voiceSession.opening||voiceSession.reading)return;
 if(S.busy||voiceSession.pending||voiceSession.request){voiceSession.resumePending=true;return}
 voiceListen(true);
}
function voiceAudioContext(){
 try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return; if(!voiceSession.context||voiceSession.context.state==="closed")voiceSession.context=new C();void voiceSession.context.resume().catch(()=>{})}catch{}
}
function voiceWatchSilence(stream,recorder,turn){
 const ctx=voiceSession.context;if(!ctx||ctx.state!=="running")return false;
 try{
 const analyser=ctx.createAnalyser(),source=ctx.createMediaStreamSource(stream);analyser.fftSize=1024;source.connect(analyser);voiceSession.analyser=analyser;voiceSession.source=source;
 const samples=new Float32Array(analyser.fftSize),state={started:performance.now(),speechSince:0,lastLoud:0,heard:false};
 const check=()=>{
 if(turn!==voiceSession.turn||voiceSession.recorder!==recorder||recorder.state!=="recording")return;
 analyser.getFloatTimeDomainData(samples);let sum=0;for(const value of samples)sum+=value*value;
 const action=voiceSilenceStep(state,Math.sqrt(sum/samples.length),performance.now());
 if(action==="send"){recorder.stop();return}
 if(action==="idle"){voiceSession.recorder=null;voiceSession.listening=false;recorder.stop();voiceReleaseMic();voiceReady("继续说话");sayStatus("暂未听到说话，点击继续");return}
 voiceSession.frame=requestAnimationFrame(check);
 };voiceSession.frame=requestAnimationFrame(check);return true;
 }catch{try{voiceSession.source?.disconnect()}catch{}voiceSession.source=null;voiceSession.analyser=null;return false}
}
function voiceSave(){try{localStorage.setItem("aigzt:voice:v1",JSON.stringify({voice:voiceSession.voice,mimoVoice:voiceSession.mimoVoice,lang:voiceSession.lang,rate:voiceSession.rate,volume:voiceSession.volume}))}catch{}}
function voiceLoad(){try{const x=JSON.parse(localStorage.getItem("aigzt:voice:v1")||"null");if(x){if(typeof x.voice==="string")voiceSession.voice=x.voice;if(MIMO_TTS_VOICES.includes(x.mimoVoice))voiceSession.mimoVoice=x.mimoVoice;if(["zh-CN","zh-TW","en-US","ja-JP"].includes(x.lang))voiceSession.lang=x.lang;if([0.85,1,1.15,1.3].includes(Number(x.rate)))voiceSession.rate=Number(x.rate);if([1,1.5,2].includes(Number(x.volume)))voiceSession.volume=Number(x.volume)}}catch{}}
function voiceChoices(){
 const sel=$("voiceSelect");if(!sel)return;
 const route=voicePlaybackRoute();
 sel.disabled=route==="melo";
 if(route==="xiaomi"){
  sel.replaceChildren(...MIMO_TTS_VOICES.map(v=>new Option(v==="mimo_default"?"自动音色":v,v)));sel.value=voiceSession.mimoVoice;return
 }
 if(route==="melo"){sel.replaceChildren(new Option("按语言自动",""));return}
 const voices=window.speechSynthesis?.getVoices()||[];
 sel.replaceChildren(new Option("系统默认声音",""));
 for(const v of [...voices].sort((a,b)=>Number(b.lang.split("-")[0]===voiceSession.lang.split("-")[0])-Number(a.lang.split("-")[0]===voiceSession.lang.split("-")[0])||Number(b.localService)-Number(a.localService)))sel.add(new Option(v.name+" ("+v.lang+")",v.voiceURI));
 sel.value=voices.some(v=>v.voiceURI===voiceSession.voice)?voiceSession.voice:"";
}
function voicePlaybackButton(b,playing){
 if(!b)return;
 if(b.classList.contains("message-copy-btn")){b.classList.toggle("is-active",playing);b.title=playing?"停止播放":"播放回复";b.setAttribute("aria-label",b.title)}
 else b.textContent=playing?"停止播放":"播放回答";
 b.setAttribute("aria-pressed",String(playing));
}
function voiceReady(label="继续说话"){
 $("voiceStart").disabled=false;$("voiceStart").textContent=label;
}
function voiceCancel(){
 voiceSession.cloudAbort?.abort();voiceSession.cloudAbort=null;try{voiceSession.cloudSource?.stop()}catch{}voiceSession.cloudSource=null;
 voiceSession.token++;voiceSession.reading=false;
 clearTimeout(voiceSession.watchdog);voiceSession.watchdog=null;
 voicePlaybackButton(voiceSession.button,false);voiceSession.button=null;voiceSession.utterance=null;
 try{const synth=window.speechSynthesis;if(synth?.speaking||synth?.pending||synth?.paused)synth.cancel()}catch{}
}
/* BUILD_SPEECH_NORMALIZER */
function speechContent(v){return String(v||"").replace(/\x60{3}[\s\S]*?\x60{3}/g,"代码已省略").replace(/!\[[^\]]*\]\([^)]+\)/g,"").replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/https?:\/\/\S+/g,"链接").replace(/[*_#|~]+/g," ").trim()}
// Keep common context-dependent pronunciations together when a long
// utterance is split. The selected Chinese engine still chooses pronunciation.
const speechContextWords=new Set("银行 行长 行业 发行 执行 运行 行走 航行 重庆 重新 重要 重量 重复 长江 长城 成长 长大 长度 处长 音乐 乐器 快乐 朝阳 朝向 便宜 方便 銀行 行長 行業 發行 運行 重慶 長江 長城 成長 長大 長度 處長 音樂 樂器 快樂 朝陽 便宜".split(" "));
function speechChunks(text,max,min){
 const out=[];let start=0,i=0;
 for(const ch of text){
  i+=ch.length;
  if(i-start>=max||(/[。！？!?；;\n]/.test(ch)&&i-start>=min)){
   const cut=speechContextWords.has(text.slice(i-1,i+1))?i-1:i;
   const part=text.slice(start,cut).trim();if(part)out.push(part);start=cut;
  }
 }
 const tail=text.slice(start).trim();if(tail)out.push(tail);
 return out;
}
function voiceChunks(text){return speechChunks(text,130,35)}
function voiceLanguage(text){
 if(/[\u3040-\u30ff]/.test(text))return "ja-JP";
 if(/[\u3400-\u9fff]/.test(text))return voiceSession.lang==="zh-TW"?"zh-TW":"zh-CN";
 if(/[A-Za-z]/.test(text))return "en-US";
 return voiceSession.lang;
}
function speechForPlayback(text,lang=voiceLanguage(text)){return /^zh(?:-|$)/i.test(lang)?normalizeMandarinSpeech(text):text}
function deviceSpeechUtterance(synth,text,useDefault=false,lang=voiceLanguage(text)){
 const u=new window.SpeechSynthesisUtterance(text);
 const matching=useDefault?[]:(synth.getVoices()||[]).filter(v=>v.lang.toLowerCase().split("-")[0]===lang.toLowerCase().split("-")[0]);
 const voice=matching.find(v=>v.voiceURI===voiceSession.voice)||matching.find(v=>v.localService&&v.lang.toLowerCase()===lang.toLowerCase())||matching.find(v=>v.localService);
 u.lang=voice?.lang||lang;u.rate=voiceSession.rate;u.volume=1;if(voice)u.voice=voice;
 return u;
}
function deviceVoiceFallback(u,began,event){return !began&&!!u.voice&&["voice-unavailable","language-unavailable","synthesis-unavailable","synthesis-failed","network"].includes(event?.error)}
function voiceSpeak(value,button=null,continueAfter=false,onComplete=null){
 stopMessageReader();
 if(voicePlaybackRoute()!=="device"){if(!voiceSelectedCloud())return false;return voiceCloudSpeak(value,button,continueAfter,onComplete)}
 const synth=window.speechSynthesis,t=speechContent(value);
 if(!synth||typeof window.SpeechSynthesisUtterance!=="function"||!t)return false;
 voiceCancel();voicePlaybackSession();const token=voiceSession.token,lang=voiceLanguage(t);
 const chunks=voiceChunks(speechForPlayback(t,lang));let index=0,defaultVoiceOnly=false;
 voiceSession.reading=true;voiceSession.button=button;if(button===$("voiceReplay"))button.disabled=false;voicePlaybackButton(button,true);
 sayStatus("正在准备播报…");
 const fail=()=>{
  if(token!==voiceSession.token)return;
  voiceCancel();if(voiceSession.active)voiceReady();
  if(button?.classList.contains("message-copy-btn"))flashError("设备未能开始或完成播报，请检查媒体音量后再次点击");
  else sayStatus("设备未能完成播报，点击播放回答重试");
  onComplete?.(false);
 };
 const next=()=>{
  if(token!==voiceSession.token)return;
  clearTimeout(voiceSession.watchdog);voiceSession.watchdog=null;
  if(index>=chunks.length){
   voiceSession.reading=false;voiceSession.utterance=null;voicePlaybackButton(button,false);voiceSession.button=null;
   if(onComplete){onComplete(true)}
   else if(continueAfter&&voiceSession.active){voiceReady();sayStatus("继续聆听");voiceAutoNext()}
   else sayStatus("播报结束");
   return;
  }
  const u=deviceSpeechUtterance(synth,chunks[index],defaultVoiceOnly,lang);let began=false;
  voiceSession.utterance=u;
  u.onstart=()=>{
   if(token!==voiceSession.token||voiceSession.utterance!==u)return;
   began=true;sayStatus("正在播报…");clearTimeout(voiceSession.watchdog);
   voiceSession.watchdog=setTimeout(fail,Math.max(25000,u.text.length*650));
  };
  const retryStart=()=>{
   clearTimeout(voiceSession.watchdog);voiceSession.utterance=null;
   defaultVoiceOnly=true;
   voiceSession.watchdog=setTimeout(next,200);
  };
  u.onend=()=>{if(token!==voiceSession.token||voiceSession.utterance!==u)return;if(!began){if(!defaultVoiceOnly)retryStart();else fail();return}index++;next()};
  u.onerror=event=>{if(token!==voiceSession.token||voiceSession.utterance!==u)return;if(!began&&!defaultVoiceOnly&&(deviceVoiceFallback(u,began,event)||["interrupted","canceled","audio-busy"].includes(event.error)))retryStart();else fail()};
  voiceSession.watchdog=setTimeout(fail,10000);
  try{if(synth.paused)synth.resume();synth.speak(u)}catch{fail()}
 };
 next();return token===voiceSession.token;
}

function voiceCloudSpeak(value,button,continueAfter,onComplete){
 const provider=voiceSelectedCloud(),chunks=readerCloudChunks(speechForPlayback(speechContent(value))),scope=voiceCaptureScope();if(!provider||!chunks.length||!scope.owner)return false;
 voiceCancel();voicePlaybackSession();voiceAudioContext();const ctx=voiceSession.context;if(!ctx)return false;
 const token=voiceSession.token;voiceSession.reading=true;voiceSession.button=button;voicePlaybackButton(button,true);
 const ctrl=new AbortController();voiceSession.cloudAbort=ctrl;
 void (async()=>{try{for(const part of chunks){if(token!==voiceSession.token)return;
  if(!sameVoiceCapture(scope)||voiceSelectedCloud()!==provider)throw Error("播报授权或聊天已切换");
  sayStatus("正在生成语音…");const r=await fetch("/api/message/read-aloud",{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify({provider,text:part,voice:voiceSession.mimoVoice,confirmed:true,chatMode:scope.mode}),signal:ctrl.signal});
  if(!r.ok){const err=await r.json().catch(()=>null);throw Error(err?.error||"语音生成失败")}
  const bytes=await r.arrayBuffer();if(token!==voiceSession.token)return;
  const audio=await ctx.decodeAudioData(bytes);if(token!==voiceSession.token)return;await ctx.resume();if(token!==voiceSession.token)return;if(ctx.state!=="running")throw Error("设备音频未激活，请点击播放回答");
  await new Promise((resolve,reject)=>{const src=ctx.createBufferSource();src.buffer=audio;src.playbackRate.value=voiceSession.rate;const gain=voiceConnectOutput(ctx,src,audio);voiceSession.cloudSource=src;src.onended=()=>{try{src.disconnect();gain.disconnect()}catch{}resolve()};try{src.start();sayStatus("正在播报…")}catch(e){reject(e)}});
  if(token!==voiceSession.token)return;voiceSession.cloudSource=null;
 }if(token!==voiceSession.token)return;voiceSession.reading=false;voiceSession.cloudAbort=null;voicePlaybackButton(button,false);voiceSession.button=null;if(onComplete)onComplete(true);else if(continueAfter&&voiceSession.active){voiceReady();voiceAutoNext()}else sayStatus("播报结束");
 }catch(e){if(token!==voiceSession.token)return;voiceCancel();voiceReady();sayStatus(e.message||"播报失败");onComplete?.(false)}})();
 return true;
}
let voiceStream=null;
function voiceStreamReset(){voiceStream=null}
function voiceStreamFeed(turn,text,done=false){
 if(turn!==voiceSession.turn||!voiceSession.active)return;
 if(!voiceStream||voiceStream.turn!==turn)voiceStream={turn,raw:"",offset:0,queue:[],playing:false,done:false,failed:false};
 const state=voiceStream;if(state.failed)return;
 const incoming=String(text||"").trimStart();
 // The final response can add citations or trim whitespace, never replay text already queued.
 if(incoming.startsWith(state.raw)||!state.raw)state.raw=incoming;
 else if(done&&incoming.startsWith(state.raw.trimEnd()))state.raw=incoming;
 const pending=state.raw.slice(state.offset);
 let cut=0,inside=false;
 for(let i=0;i<pending.length;i++){
  if(pending.slice(i,i+3)==="\x60\x60\x60"){inside=!inside;i+=2;continue}
  if(!inside&&/[。！？!?；;\n]/.test(pending[i]))cut=i+1;
  if(!inside&&i>=100&&/[,，、\s]/.test(pending[i]))cut=i+1;
 }
 if(done)cut=pending.length;
 if(cut>0){const part=pending.slice(0,cut);state.offset+=cut;const clean=speechContent(part);if(clean)state.queue.push(clean)}
 if(done)state.done=true;
 voiceStreamPump(state);
}
function voiceStreamPump(state){
 if(voiceStream!==state||state.turn!==voiceSession.turn||!voiceSession.active||state.playing||state.failed)return;
 const next=state.queue.shift();
 if(next){
  state.playing=true;
  const started=voiceSpeak(next,$("voiceReplay"),false,ok=>{
   if(voiceStream!==state)return;state.playing=false;
   if(!ok){state.failed=true;voiceReady();sayStatus("播报中断，可播放完整回答重试");return}
   voiceStreamPump(state);
  });
  if(!started){state.playing=false;state.failed=true;voiceReady();sayStatus("设备无法自动播报，可播放完整回答重试")}
 }else if(state.done){voiceStreamReset();voiceReady();sayStatus("继续聆听");voiceAutoNext()}
 else sayStatus("正在等待后续回答");
}

/* Independent, single-owner message reader. Never start paid/cloud speech silently. */
let messageReader=null;
function readerStatus(p,value){if(messageReader!==p)return;p.button.title=value;p.button.setAttribute("aria-label",value);p.button.dataset.readerPhase=p.phase;p.button.classList.toggle("is-active",p.phase==="playing");p.button.setAttribute("aria-pressed",String(p.phase==="playing"));
 const player=$("chatReadPlayer"),status=$("chatReadStatus"),toggle=$("chatReadToggle");player.hidden=false;status.textContent=p.phase==="playing"?"正在播报 · "+(p.provider==="xiaomi"?"MiMo":p.provider==="melo"?"MeloTTS":"系统声音"):p.phase==="paused"?"已暂停":value;toggle.textContent=p.phase==="paused"?"继续":"暂停";toggle.disabled=p.phase==="loading";toggle.setAttribute("aria-label",toggle.textContent+"朗读")}
function stopMessageReader(){
 const p=messageReader;if(!p)return;messageReader=null;clearTimeout(p.timer);p.abort?.abort();
 if(p.utterance){p.utterance.onstart=p.utterance.onend=p.utterance.onerror=p.utterance.onboundary=null;try{window.speechSynthesis.cancel()}catch{}}
 try{p.source?.stop()}catch{}if(p.context)void p.context.close().catch(()=>{});
 $("chatReadPlayer").hidden=true;delete p.button.dataset.readerPhase;voicePlaybackButton(p.button,false);p.button.title="朗读回复";p.button.setAttribute("aria-label","朗读回复");
}
function readerFail(p,why){if(messageReader!==p)return;stopMessageReader();flashError(why)}
function readerDone(p){if(messageReader===p)stopMessageReader()}
function readerLocal(p){
 if(messageReader!==p)return;
 const synth=window.speechSynthesis;if(!synth||typeof window.SpeechSynthesisUtterance!=="function"){readerFail(p,"本机没有可用语音引擎，请在语音设置选择已连接的 MiMo");return}
 const chunks=p.chunks||(p.chunks=voiceChunks(speechForPlayback(p.text)));let i=p.index||0;
 function next(){
  if(messageReader!==p)return;clearTimeout(p.timer);if(i>=chunks.length){readerDone(p);return}
  const part=chunks[i],u=deviceSpeechUtterance(synth,part,p.defaultVoiceOnly===true);p.index=i;
  p.utterance=u;p.phase="loading";readerStatus(p,"正在准备语音");
  let began=false,startAt=0,progress=false;
  p.timer=setTimeout(()=>readerFail(p,"系统语音未启动，请在语音设置选择可用云端声音"),8000);
  u.onstart=()=>{if(messageReader!==p||p.utterance!==u)return;began=true;startAt=performance.now();clearTimeout(p.timer);p.phase="playing";readerStatus(p,"暂停朗读");p.timer=setTimeout(()=>readerFail(p,"系统语音播放超时，请切换语音线路"),Math.max(25000,part.length*900))};
  u.onboundary=e=>{if(messageReader===p&&p.utterance===u&&e.charIndex>0)progress=true};
  u.onend=()=>{if(messageReader!==p||p.utterance!==u)return;if(!began||(!progress&&part.length>8&&performance.now()-startAt<180)){readerFail(p,"系统语音没有正常播放，请在语音设置选择可用云端声音");return}p.index=++i;next()};
  u.onerror=event=>{if(messageReader!==p||p.utterance!==u)return;if(!p.defaultVoiceOnly&&deviceVoiceFallback(u,began,event)){p.defaultVoiceOnly=true;next()}else readerFail(p,"系统语音播放失败，请在语音设置选择可用声音")};
  try{if(synth.paused)synth.resume();synth.speak(u)}catch{readerFail(p,"系统朗读启动失败")}
 }
 next();
}
function readerAudioHasSignal(buffer){
 if(!buffer?.length||!buffer.numberOfChannels||!Number.isFinite(buffer.duration)||buffer.duration<=0)return false;
 for(let ch=0;ch<buffer.numberOfChannels;ch++){const samples=buffer.getChannelData(ch);for(let i=0;i<samples.length;i++)if(Number.isFinite(samples[i])&&Math.abs(samples[i])>0.0005)return true}
 return false;
}
function readerCloudChunks(text){return speechChunks(text,420,220)}
async function readerCloud(p){
 const ctx=p.context,parts=readerCloudChunks(speechForPlayback(p.text));
 if(!ctx||!parts.length){readerFail(p,"设备音频引擎不可用");return}
 const load=async part=>{
  if(!sameVoiceCapture(p.scope)||voiceSelectedCloud()!==p.provider)throw Error("播报授权或聊天已切换");
  const ctrl=new AbortController();p.abort=ctrl;const timer=setTimeout(()=>ctrl.abort(),45000);
  const owner=S.user?.id;
  try{const r=await fetch("/api/message/read-aloud",{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify({provider:p.provider,text:part,voice:voiceSession.mimoVoice,confirmed:true,chatMode:p.scope.mode}),signal:ctrl.signal});
  invalidateUsageOverview(owner);
  if(!r.ok){const e=await r.json().catch(()=>null);throw Error(e?.error||"语音服务 HTTP "+r.status)}
  if(!/^audio\//i.test(r.headers.get("content-type")||""))throw Error("服务商未返回音频");const bytes=await r.arrayBuffer();if(!bytes.byteLength)throw Error("语音数据为空");
  const buffer=await ctx.decodeAudioData(bytes);if(!readerAudioHasSignal(buffer))throw Error("语音服务返回静音或无效音频");return buffer
  }finally{clearTimeout(timer);if(p.abort===ctrl)p.abort=null}
 };
 try{
  await p.unlocked;if(messageReader!==p)return;if(ctx.state!=="running")throw Error("设备音频未启动，请再次点击喇叭");
  let pending=load(parts[0]);pending.catch(()=>{});
  for(let i=0;i<parts.length;i++){
   if(messageReader!==p)return;const buffer=await pending;if(messageReader!==p)return;
   if(i+1<parts.length){pending=load(parts[i+1]);pending.catch(()=>{})}
   const source=ctx.createBufferSource();source.buffer=buffer;source.playbackRate.value=voiceSession.rate;const gain=voiceConnectOutput(ctx,source,buffer);p.source=source;
   await new Promise((resolve,reject)=>{source.onended=()=>{try{source.disconnect();gain.disconnect()}catch{}resolve()};try{source.start();p.phase="playing";readerStatus(p,"暂停朗读")}catch(e){reject(e)}});
   if(messageReader!==p)return;p.source=null;if(i+1<parts.length&&p.phase!=="paused"){p.phase="loading";readerStatus(p,"正在准备后续语音")}
  }
  readerDone(p)
 }catch(e){if(messageReader===p)readerFail(p,e.name==="AbortError"?"语音生成超时，请重试":e.message||"语音播放失败")}
}
function startMessageReader(row,text,button){
 const old=messageReader;
 if(old?.button===button){
  if(old.phase==="loading"){stopMessageReader();return}
  if(old.phase==="playing"){old.phase="paused";if(old.local){window.speechSynthesis.pause();clearTimeout(old.timer)}else void old.context.suspend().catch(()=>readerFail(old,"暂停失败"));readerStatus(old,"继续朗读");return}
  if(old.phase==="paused"){if(old.local){window.speechSynthesis.resume();old.phase="playing";old.timer=setTimeout(()=>readerFail(old,"系统语音恢复失败"),Math.max(25000,(old.utterance?.text.length||130)*900));readerStatus(old,"暂停朗读")}else void old.context.resume().then(()=>{if(messageReader===old){old.phase="playing";readerStatus(old,"暂停朗读")}}).catch(()=>readerFail(old,"恢复播放失败"));return}
 }
 stopMessageReader();if(voiceSession.reading||voiceSession.active)voiceStop();stopDictation(true);
 voiceLoad();voiceRouteLoad();voicePlaybackSession();const provider=voiceSelectedCloud();if(voicePlaybackRoute()!=="device"&&!provider){flashError("所选语音线路尚未启用或授权，请在语音设置切换");return}
 const p={row,button,text:speechContent(text),local:!provider,provider,scope:voiceCaptureScope(),phase:"loading",timer:null,utterance:null,context:null,source:null,abort:null};messageReader=p;readerStatus(p,"正在准备语音");
 if(!p.text){readerFail(p,"这条消息没有可朗读文字");return}
 if(provider){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error("设备不支持音频播放");p.context=new C();p.unlocked=p.context.resume();void readerCloud(p)}catch(e){readerFail(p,e.message)}}
 else readerLocal(p)
}

function voiceReleaseMic(){
 voiceSession.microphoneOpening?.abort();voiceSession.microphoneOpening=null;
 clearTimeout(voiceSession.recordTimer);voiceSession.recordTimer=null;
 if(voiceSession.frame!==null)cancelAnimationFrame(voiceSession.frame);voiceSession.frame=null;
 try{voiceSession.source?.disconnect()}catch{}voiceSession.source=null;voiceSession.analyser=null;
 const stream=voiceSession.stream;voiceSession.stream=null;
 if(stream)for(const track of stream.getTracks())track.stop();voicePlaybackSession();
}
function voiceStop(){
 voiceStreamReset();voiceSession.active=false;voiceSession.opening=false;voiceSession.pending=false;voiceSession.listening=false;voiceSession.resumePending=false;voiceSession.turn++;
 voiceSession.request?.abort();voiceSession.request=null;
 const recorder=voiceSession.recorder;voiceSession.recorder=null;
 if(recorder?.state==="recording")try{recorder.stop()}catch{}
 voiceReleaseMic();
 const rec=voiceSession.recognition;voiceSession.recognition=null;
 if(rec)try{rec.abort()}catch{}
 voiceCancel();const context=voiceSession.context;voiceSession.context=null;if(context)void context.close().catch(()=>{});voiceReady("开始说话");sayStatus("已停止对话");
}
function voiceSendTranscript(text,turn){
 if(turn!==voiceSession.turn||!voiceSession.active||!sameVoiceCapture(voiceSession.captureScope))return;
 const transcript=String(text||"").trim();
 if(!transcript){voiceReady("重新说话");sayStatus("没有识别到语句，请重新说话");return}
 $("voiceHeard").hidden=true;$("voiceHeard").textContent=transcript;
 if(S.busy||$("prompt").value.trim()||S.attachments.length){voiceReady();$("voiceHeard").hidden=false;$("voiceHeard").textContent=transcript;sayStatus("聊天已有请求或草稿，识别文字已保留");return}
 setComposerDraft(transcript);voiceSession.pending=true;$("voiceStart").disabled=true;$("voiceStart").textContent="等待回答…";
 voiceStreamReset();$("voiceReplay").disabled=true;voiceTranscript("user",transcript);sayStatus("正在思考");void sendMessage(null,false,turn).finally(()=>{if(turn===voiceSession.turn&&voiceSession.pending){voiceSession.pending=false;$("voiceReplay").disabled=!voiceSession.lastReply;voiceReady();sayStatus("发送未完成，请返回聊天检查原消息")}});
}
function voiceRecordSupported(){return typeof window.MediaRecorder==="function"&&!!navigator.mediaDevices?.getUserMedia}
function voiceRecognitionSupported(){if(voiceRoutes.asr==="local")return voiceRecordSupported();return voiceRoutes.asr==="xiaomi"?mimoVoiceAllowed()&&voiceRecordSupported():useRecordedVoice()||nativeVoiceAvailable()}
async function voiceRecord(turn,scope=voiceSession.captureScope){
 $("voiceStart").disabled=true;$("voiceStart").textContent="开启麦克风…";sayStatus("正在开启麦克风");
 const opening=new AbortController();voiceSession.microphoneOpening=opening;
 try{
  const stream=await openVoiceMicrophone(opening.signal);
  if(voiceSession.microphoneOpening===opening)voiceSession.microphoneOpening=null;
  if(turn!==voiceSession.turn||!voiceSession.active){for(const track of stream.getTracks())track.stop();return}
  voiceSession.opening=false;voiceSession.stream=stream;
  const recorder=voiceRecorder(stream);
  const chunks=[];let failed=false;
  voiceSession.recorder=recorder;voiceSession.listening=true;
  recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
  recorder.onerror=()=>{failed=true;if(turn!==voiceSession.turn)return;voiceSession.recorder=null;voiceSession.listening=false;voiceReleaseMic();voiceReady("重新说话");sayStatus("录音中断，请重新说话")};
  recorder.onstop=async()=>{
   if(turn!==voiceSession.turn||voiceSession.recorder!==recorder)return;
   voiceSession.recorder=null;voiceSession.listening=false;voiceReleaseMic();
   if(failed)return;
   const audio=new Blob(chunks,{type:recorder.mimeType||chunks[0]?.type||"audio/mp4"});
   if(!audio.size){voiceReady("重新说话");sayStatus("未录到声音，请重试");return}
   if(audio.size>2000000){voiceReady("重新说话");sayStatus("录音文件过大，请缩短语句");return}
   const request=new AbortController();voiceSession.request=request;
   $("voiceStart").disabled=true;$("voiceStart").textContent="识别中…";sayStatus("正在识别语音…");
   const timeout=setTimeout(()=>request.abort(),scope.route==="local"?170000:35000);
   try{
    const text=await transcribeRecordedAudio(audio,voiceSession.lang,request.signal,scope);
   if(voiceSession.request===request)voiceSession.request=null;
   voiceSendTranscript(text,turn);
   }catch(e){if(turn===voiceSession.turn&&voiceSession.active){voiceReady("重新说话");sayStatus(voiceRouteFailed(e,scope)?"站点语音识别暂不可用，点击重新说话使用系统识别":e?.name==="AbortError"?"语音识别超时，请重试":String(e?.message||"识别失败，请重试"))}}
   finally{clearTimeout(timeout);if(voiceSession.request===request)voiceSession.request=null;if(turn===voiceSession.turn&&voiceSession.resumePending)voiceAutoNext()}
  };
  recorder.start();if(voiceSession.context?.state!=="running")try{await Promise.race([voiceSession.context?.resume(),new Promise(resolve=>setTimeout(resolve,600))])}catch{}
  if(turn!==voiceSession.turn||voiceSession.recorder!==recorder)return;
  const automatic=voiceWatchSilence(stream,recorder,turn);
  $("voiceStart").disabled=false;$("voiceStart").textContent="结束本句";$("voiceHeard").textContent="正在录音…";sayStatus(automatic?"正在聆听":"点击结束本句发送");
  voiceSession.recordTimer=setTimeout(()=>{
   if(turn!==voiceSession.turn||recorder.state!=="recording")return;
   recorder.stop();
  },30000);
 }catch(e){
  if(turn!==voiceSession.turn)return;
  voiceSession.opening=false;voiceSession.recorder=null;voiceSession.listening=false;voiceReleaseMic();voiceReady("重新说话");
  sayStatus(voiceMicrophoneError(e));
 }
}
function voiceNativeListen(turn,retried=false){
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech){voiceReady();sayStatus("当前浏览器不支持录音或语音识别");return}
 let rec;try{ensureVoiceAudioForNative();rec=new Speech()}catch{voiceReady();sayStatus("无法开启系统语音识别");return}
 voiceSession.recognition=rec;voiceSession.listening=true;rec.lang=voiceSession.lang;rec.interimResults=true;rec.continuous=false;
 let text="",final=false,stopping=false;
 const current=()=>turn===voiceSession.turn&&voiceSession.recognition===rec;
 const finish=(code="")=>{
  if(!current())return;
  voiceSession.recognition=null;voiceSession.listening=false;
  rec.onresult=rec.onerror=rec.onend=null;
  clearTimeout(voiceSession.recordTimer);voiceSession.recordTimer=null;
  if(code)try{rec.abort()}catch{}
  if(!voiceSession.active||!sameVoiceCapture(voiceSession.captureScope)){voiceReady();return}
  if(retryNativeStart(code,retried,stopping,text)){
   voiceSession.opening=true;
   voiceSession.recordTimer=setTimeout(()=>{
    if(turn!==voiceSession.turn)return;
    voiceSession.opening=false;
    if(!voiceSession.active||document.hidden||!sameVoiceCapture(voiceSession.captureScope)){voiceReady();return}
    voiceNativeListen(turn,true);
   },300);
   return;
  }
  voiceReady();
  if(code&&selectedChatMode==="auto"&&voiceRoutes.asr==="auto")preferNativeVoice=0;
  if(text&&(!code||final||stopping)){voiceSendTranscript(text,turn);return}
  if(text){$("voiceHeard").hidden=false;sayStatus("语音未发送，请重新说话");return}
  sayStatus(voiceNativeError(code||"no-speech"));
 };
 rec.onresult=e=>{
  if(!current())return;
  const value=nativeSpeechText(e);if(!value)return;
  text=value;final=Array.from(e.results).every(row=>row.isFinal);
  $("voiceHeard").hidden=false;$("voiceHeard").textContent=text;
  if(final&&!stopping){clearTimeout(voiceSession.recordTimer);voiceSession.recordTimer=setTimeout(rec._endSentence,800)}
 };
 rec.onerror=e=>finish(e.error);
 rec.onend=()=>finish();
 rec._endSentence=()=>{
  if(!current()||stopping)return;
  stopping=true;
  clearTimeout(voiceSession.recordTimer);
  voiceSession.recordTimer=setTimeout(()=>finish("timeout"),4000);
  try{rec.stop()}catch{finish("aborted")}
 };
 try{
  $("voiceHeard").textContent="";$("voiceStart").disabled=false;$("voiceStart").textContent="结束并发送";sayStatus("正在收听…");
  voiceSession.recordTimer=setTimeout(rec._endSentence,30000);
  rec.start();
 }catch{finish("audio-capture")}
}
function voiceChatModelIssue(){
 // Voice turns use the same automatic route as typed messages, regardless of a saved personal selection.
 if(selectedChatMode==="auto")return "";
 if(!S.provider||S.provider==="free"||!S.model)return "请先在当前模式选择模型";
 if(selectedChatMode==="free"&&!dedicatedFreeChoice(S.provider,S.model))return "自由模式使用已验证的站点免费线路";
 if(!connected(S.provider))return "模型未连接，请先选择可用模型";
 if(S.provider!=="site-gemini"&&!isFreeModel(S.provider,S.model)&&!S.allowPaid)return "当前模型未授权使用额度";
 return "";
}
function voiceListen(auto=false){
 if(voiceSession.opening||auto&&voiceSession.listening)return;
 if(voiceSession.reading){sayStatus("正在播报，结束后继续聆听");return}
 if(voiceSession.listening){
  const recorder=voiceSession.recorder,rec=voiceSession.recognition;
  $("voiceStart").disabled=true;$("voiceStart").textContent="识别中…";
  try{if(recorder?.state==="recording")recorder.stop();else if(rec)rec._endSentence()}catch{voiceStop()}
  return;
 }
 if(!S.user){sayStatus("请先登录");return}
 if(S.freeToolsMode){sayStatus("请返回聊天模式");return}
 if(voiceRoutes.asr==="local"&&!voiceRecordSupported()){sayStatus("当前设备不支持本机录音。");return}
 if(voiceRoutes.asr==="xiaomi"&&!mimoVoiceAllowed()){sayStatus("请先连接小米并授权个人额度");return}
 if(S.busy||voiceSession.pending||voiceSession.request){if(auto)voiceSession.resumePending=true;else sayStatus("等待上一轮回复完成");return}
 if($("prompt").value.trim()||S.attachments.length){sayStatus("输入框已有草稿，请先处理");return}
 const modelIssue=voiceChatModelIssue();if(modelIssue){sayStatus(modelIssue);return}
 stopDictation(true);stopMessageReader();voiceCancel();voiceSession.active=true;voiceSession.resumePending=false;
 const recording=useRecordedVoice();
 if(!auto){
  voiceStreamReset();
  // Do not start a synthesis utterance while the microphone is opening.
  if(recording){voiceCaptureSession();voiceAudioContext()}
 }
 const turn=++voiceSession.turn;voiceSession.captureScope=voiceCaptureScope();
 // Web Speech owns its native audio session; only MediaRecorder needs this category.
 if(recording){if(auto)voiceCaptureSession();voiceSession.opening=true;void voiceRecord(turn)}else voiceNativeListen(turn);
}
function voiceOpen(autoStart=true){
 voiceLoad();voiceRouteLoad();syncVoiceRoutes();$("voiceDialog").querySelector(".voice-options").open=false;$("voiceLang").value=voiceSession.lang;$("voiceRate").value=String(voiceSession.rate);$("voiceVolume").value=String(voiceSession.volume);
 if(S.freeToolsMode)setFreeToolsMode(false);
 voiceStop();stopDictation(true);stopMessageReader();if(S.composerMode!=="text")setComposerMode("text");voiceChoices();show("voiceDialog");
 voiceSession.lastReply="";$("voiceHeard").hidden=true;$("voiceTranscript").replaceChildren();$("voiceHeard").textContent="";$("voiceReply").textContent="";$("voiceReplay").disabled=true;
 $("voiceStart").disabled=!voiceRecognitionSupported();$("voiceStart").textContent="开始说话";
 sayStatus(voiceRecognitionSupported()?"点击开始说话":"当前浏览器不支持录音，可使用系统键盘听写");
 if(autoStart!==false&&voiceRecognitionSupported())voiceListen();
}
function voiceWire(){
 voiceLoad();voiceRouteLoad();syncVoiceRoutes();
 for(const [id,key] of [["voiceASR","asr"],["voiceTTS","tts"]])$(id).addEventListener("change",e=>{const v=e.target.value;if(v==="xiaomi"&&!mimoVoiceAllowed()){syncVoiceRoutes();sayStatus("请先连接小米并授权个人额度");return}if(v==="melo"&&!voiceCloudAllowed("melo")){syncVoiceRoutes();sayStatus("MeloTTS 平台线路尚未启用");return}voiceStop();voiceRoutes[key]=v;voiceRouteSave();syncVoiceRoutes();$("voiceStart").disabled=!voiceRecognitionSupported();sayStatus("点击开始说话")});
 $("voiceChatOpen").addEventListener("click",()=>voiceOpen());
 $("chatReadToggle").addEventListener("click",()=>{const p=messageReader;if(p)startMessageReader(p.row,p.text,p.button)});$("chatReadStop").addEventListener("click",()=>stopMessageReader());$("voiceVolume").addEventListener("change",e=>{voiceSession.volume=Number(e.target.value);voiceSave()});
 $("voiceReplay").addEventListener("click",()=>{if(voiceSession.reading){if(voiceStream)voiceStream.failed=true;voiceCancel();voiceReady();sayStatus("已停止播报");return}if(voiceSession.listening||voiceSession.opening||voiceSession.pending||voiceSession.request)return;if(voiceSession.lastReply&&!voiceSpeak(voiceSession.lastReply,$("voiceReplay"),true))sayStatus("当前设备不支持播报")});
 $("voiceStart").addEventListener("click",()=>voiceListen());
 $("voiceStop").addEventListener("click",()=>{voiceStop();hide("voiceDialog")});
 $("voiceDialog").addEventListener("close",voiceStop);
 $("voiceSelect").addEventListener("change",e=>{const route=voicePlaybackRoute();if(route==="xiaomi"&&MIMO_TTS_VOICES.includes(e.target.value))voiceSession.mimoVoice=e.target.value;else if(route==="device")voiceSession.voice=e.target.value;voiceSave()});
 $("voiceLang").addEventListener("change",e=>{voiceSession.lang=e.target.value;voiceSave();voiceChoices()});
 $("voiceRate").addEventListener("change",e=>{voiceSession.rate=Number(e.target.value);voiceSave()});
 window.speechSynthesis?.addEventListener?.("voiceschanged",voiceChoices);
 document.addEventListener("visibilitychange",()=>{if(document.hidden){stopMessageReader();if(voiceSession.active||voiceSession.reading)voiceStop()}});
}

async function copyMessageText(value,button){
 const content=String(value||"");if(!content)return false;
 let copied=false;
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(content);copied=true}}catch{}
 if(!copied){
  const temp=document.createElement("textarea");
  temp.value=content;temp.setAttribute("readonly","");temp.style.cssText="position:fixed;left:-9999px;top:0;opacity:0";
  document.body.append(temp);
  try{temp.focus({preventScroll:true});temp.select();temp.setSelectionRange(0,temp.value.length);copied=document.execCommand("copy")}catch{}
  finally{temp.remove()}
 }
 if(!copied){flashError("复制失败，请长按消息选择文字");return false}
 if(!button)return true;
 button.classList.add("is-copied");
 button.title="已复制";button.setAttribute("aria-label","已复制");
 if(button._copyLabelTimer)clearTimeout(button._copyLabelTimer);
 button._copyLabelTimer=setTimeout(()=>{
  if(button.isConnected){button.classList.remove("is-copied");button.title=button.dataset.originalTitle||"复制";button.setAttribute("aria-label",button.dataset.originalTitle||"复制")}
  button._copyLabelTimer=null;
 },1300);
 return true;
}
function messageTool(icon,label,action){
 const b=node("button","message-copy-btn");b.type="button";
 b.title=label;b.dataset.originalTitle=label;b.setAttribute("aria-label",label);
 b.append(iconSlot(icon));b.addEventListener("click",event=>{
  event.stopPropagation();
  try{
   const result=action(b);
   if(result&&typeof result.catch==="function")void result.catch(e=>flashError(humanError(e)));
  }catch(e){flashError(humanError(e))}
 });
 renderIcons(b);return b;
}
/* One-tap, per-message translation. The original message is immutable;
 * translations stay in memory only, and never create another chat message. */
const messageTranslations=new WeakMap();
function messageTranslationSource(row,content){
 if(!row||row.dataset.messageKind==="image"||row.dataset.messageKind==="video")return "";
 if(row.querySelector("img.chat-generated-image,video.chat-generated-video"))return "";
 let source=String(content||"").trim();
 if(!source||/^\[\[aigzt:(?:image|video)/i.test(source))return "";
 source=source.replace(/(?:^|\n)\[文件：[^\]]+\]\(\/api\/files\/[0-9a-f-]{36}\)/gi,"").trim();
 if(!source)return "";
 return source;
}

/* User text has no whole-message length limit. Split only for provider context;
 * preserve original whitespace and source order without censoring any words. */
function splitMessageForTranslation(value){
 const source=String(value||""),result=[];
 let from=0;
 while(from<source.length){
  let to=Math.min(source.length,from+2000);
  if(to<source.length){
   const part=source.slice(from,to);
   const breakAt=Math.max(part.lastIndexOf("\n\n"),part.lastIndexOf("\n"),part.lastIndexOf("。"),part.lastIndexOf("！"),part.lastIndexOf("？"),part.lastIndexOf(". "),part.lastIndexOf("? "),part.lastIndexOf("! "));
   if(breakAt>1200)to=from+breakAt+1;
   if(to<source.length&&to>from&&source.charCodeAt(to-1)>=0xD800&&source.charCodeAt(to-1)<=0xDBFF)to--;
  }
  if(to<=from)to=from+1;
  result.push(source.slice(from,to));from=to;
 }
 return result;
}
async function continueMessageTranslation(row,state,button){
 if(state.pending)return;
 state.pending=true;state.failed=false;
 try{
  for(let i=state.nextIndex;i<state.chunks.length;i++){
   if(messageTranslations.get(row)!==state||!row.isConnected)return;
   const part=state.chunks[i],leading=(part.match(/^\s*/)||[""])[0],trailing=(part.match(/\s*$/)||[""])[0];
   const source=part.slice(leading.length,part.length-trailing.length);
   state.panel.textContent=state.chunks.length>1?"正在翻译 "+(i+1)+"/"+state.chunks.length+"…":"正在翻译…";
   if(!source){state.parts[i]=part;state.nextIndex=i+1;continue}
   const result=await api("/api/message/translate",{text:source,target:state.target,chatMode:selectedChatMode});
   if(messageTranslations.get(row)!==state||!row.isConnected)return;
   const translated=typeof result?.translation==="string"?result.translation:"";
   if(!translated.trim())throw Error("翻译来源未返回完整译文");
   state.parts[i]=leading+translated+trailing;
   state.nextIndex=i+1;
  }
  if(messageTranslations.get(row)!==state||!row.isConnected)return;
  state.panel.textContent=state.parts.join("");
  state.failed=false;button.title="收起翻译";button.setAttribute("aria-label","收起翻译");
 }catch(error){
  if(messageTranslations.get(row)!==state||!row.isConnected)return;
  state.failed=true;
  state.panel.textContent="翻译中断（已完成 "+state.nextIndex+"/"+state.chunks.length+" 段），再次点击可接着翻译。";
  button.title="继续翻译";button.setAttribute("aria-label","继续翻译");
 }finally{state.pending=false}
}
async function toggleMessageTranslation(row,source,button){
 let state=messageTranslations.get(row);
 const currentSource=messageTranslationSource(row,source);
 if(!currentSource||!row.isConnected)return;
 if(state&&state.source!==currentSource){state.panel.remove();messageTranslations.delete(row);state=null}
 if(state?.failed){
  state.panel.hidden=false;
  button.classList.add("is-active");button.setAttribute("aria-pressed","true");
  await continueMessageTranslation(row,state,button);
  return;
 }
 if(state){
  const open=state.panel.hidden;
  state.panel.hidden=!open;
  button.classList.toggle("is-active",open);
  button.setAttribute("aria-pressed",String(open));
  button.title=open?"收起翻译":"翻译";button.setAttribute("aria-label",button.title);
  return;
 }
 const panel=node("div","message-translation");
 panel.setAttribute("role","status");panel.setAttribute("aria-live","polite");
 panel.textContent="正在翻译…";row.append(panel);
 state={source:currentSource,panel,pending:false,failed:false,chunks:splitMessageForTranslation(currentSource),parts:[],nextIndex:0,target:"zh-CN"};
 messageTranslations.set(row,state);
 button.classList.add("is-active");button.setAttribute("aria-pressed","true");
 button.title="收起翻译";button.setAttribute("aria-label","收起翻译");
 await continueMessageTranslation(row,state,button);
}

function messageQuestion(row){
 let previous=row?.previousElementSibling||(!row?.isConnected&&row?.parentNode?.nodeType!==11?$("messageList").lastElementChild:null);
 while(previous&&!previous.classList.contains("user"))previous=previous.previousElementSibling;
 return String(previous?.dataset.sourceText||"");
}
function drawFromReply(row,text){
 if(!row?.isConnected||S.busy||S.uploading||chatOpenLoading)return;
 // Reply drawing is text-to-image only. Never inherit historical reference files.
 if(selectedChatMode==="personal"){
  if(!personalReplyDrawProvider("personal",true)){requestPersonalDrawSelection();return}
  return messageDraft(text,true,"image",null,true);
 }
 return messageDraft(text,true,"image");
}
function messageDraft(content,send=false,mode="text",continueFrom=null,personalReplyDraw=false,originalFreeDraw=""){
 if(S.busy||S.freeToolsMode)return false;
 const text=String(content||"").trim(),input=$("prompt");if(!text)return false;
 if(input.value.trim()&&input.value.trim()!==text&&!confirm("替换当前未发送的草稿？"))return false;
 if(send&&mode==="image"&&S.attachments.length){flashError("当前有未发送附件，请先发送或移除后再使用回复作图");return false}
 if(send&&/\[文件：/.test(text)){flashError("原消息包含附件，请重新选择文件后发送");return false}
 setComposerDraft(text);
 setComposerMode(mode,originalFreeDraw);
 if(send)void sendMessage(continueFrom,false,null,null,false,mode==="image",personalReplyDraw);else input.focus();
 return true;
}
function personalSiteRetryModel(model){
 return ({ "ming-image-0.2-design":"lightcanvas", "z-image-turbo":"lightcanvas", "nano-banana-2-lite":"cloudinary", "nano-banana-2-lite-edit":"cloudinary" })[model]||"";
}
function retiredImageMessage(row){
 if(personalSiteRetryModel(row?.dataset.usedModel))return false;
 if(row?.dataset.usedModel==="Qwen Image Edit 2511")return false;
 if(/^(?:Qwen-Image-Edit-2511|FLUX\.2 Klein 4B$|agnes-image-2\.5-flash$)/.test(row?.dataset.usedModel||""))return true;
 return Boolean(row?.dataset.mediaFormat)||row?.dataset.messageKind==="video"||/图生图/.test(String(row?.dataset.usedModel||""))||/^(?:图生图失败|图生图排队超时|图生图已下线)/.test(String(row?.textContent||"").trim())||/\[文件：参考图\]\(\/api\/files\//.test(messageQuestion(row));
}
function retryImageMessage(row){
 if(S.busy||S.freeToolsMode||!row?.isConnected||retiredImageMessage(row))return;
 const original=messageQuestion(row);
 const siteProvider=personalSiteRetryModel(row.dataset.usedModel);
 if(siteProvider){
  const edit=["z-image-turbo","nano-banana-2-lite-edit"].includes(row.dataset.usedModel),flag=siteProvider==="lightcanvas"?"lightcanvasImage":"cloudinaryImage";
  if(selectedChatMode!=="personal"||!S.user?.[flag]){flashError("请在个人模式重试原作图模型");return}
  const refs=[...original.matchAll(/\[文件：[^\]\n]+\]\(\/api\/files\/([0-9a-f-]{36})\)/gi)];
  const prompt=original.replace(/\n\[文件：[^\]\n]+\]\(\/api\/files\/[0-9a-f-]{36}\)/gi,"").trim();
  if(!prompt||edit&&!refs.length||!edit&&refs.length||refs.length>(siteProvider==="lightcanvas"?1:4)){flashError("请重新选择原参考图");return}
  if(S.attachments.length&&(!edit||!confirm("用原参考图替换当前未发送的附件？"))){flashError("请先处理未发送附件");return}
  if(!messageDraft(prompt,false,"image"))return;
  if(edit){S.attachments=refs.map(m=>({id:m[1],url:"/api/files/"+m[1],type:"image/*",name:"参考图"}));renderAttachments()}
  selectedImageProvider=siteProvider;writeModelPref("aigzt:personal-draw-model:"+S.user.id,"site-image:"+siteProvider);
  $(siteProvider+"Image")?.setAttribute("aria-pressed","true");updateComposerModel();refreshChatModeUI();return sendMessage();
 }
 if(row.dataset.usedModel==="AICreate · FLUX"){
  if(!currentAICreateRecord()||S.attachments.length){flashError("请在个人模式移除附件后重试 AICreate 作图");return}
  if(!messageDraft(original,false,"image"))return;
  chooseAICreateDraw();return sendMessage();
 }
 if(row.dataset.usedModel==="Prexzy · GenImage"){
  if(!(selectedChatMode==="free"&&S.user?.id||selectedChatMode==="personal"&&S.user?.prexzyImage)||S.attachments.length){flashError("请在自由或已授权个人模式移除附件后重试 Prexzy");return}
  if(!messageDraft(original,false,"image",null,false,"prexzy"))return;selectedImageProvider="prexzy";if(selectedChatMode==="personal")writeModelPref("aigzt:personal-draw-model:"+S.user.id,"site-image:prexzy");else {$("imageMode").setAttribute("aria-pressed","false");$("imageMode").classList.remove("active")}$("prexzyImage")?.setAttribute("aria-pressed","true");updateComposerModel();refreshChatModeUI();return sendMessage();
 }
 if(row.dataset.usedModel==="GrexLabs · English"){
  if(selectedChatMode!=="personal"||!S.user?.grexImage||S.attachments.length){flashError("请在个人模式移除附件后重试 GrexLabs 英文作图");return}
  if(!messageDraft(original,false,"image"))return;selectedImageProvider="grex";writeModelPref("aigzt:personal-draw-model:"+S.user.id,"site-image:grex");$("grexImage")?.setAttribute("aria-pressed","true");updateComposerModel();refreshChatModeUI();return sendMessage();
 }
 if(row.dataset.usedModel==="Anoman · FLUX.1 Schnell"){
  if(selectedChatMode!=="personal"||!S.user?.anomanImage||S.attachments.length){flashError("请在个人模式移除附件后重试 Anoman 作图");return}
  if(!messageDraft(original,false,"image"))return;selectedImageProvider="anoman";writeModelPref("aigzt:personal-draw-model:"+S.user.id,"site-image:anoman");$("anomanImage")?.setAttribute("aria-pressed","true");updateComposerModel();refreshChatModeUI();return sendMessage();
 }
 if(row.dataset.usedModel==="Qwen Image Edit 2511"){
  if(selectedChatMode!=="auto"){flashError("请切回自动模式后重试改图");return}
  const refs=[...original.matchAll(/\[文件：[^\]\n]+\]\(\/api\/files\/([0-9a-f-]{36})\)/gi)];
  const prompt=original.replace(/\n\[文件：[^\]\n]+\]\(\/api\/files\/[0-9a-f-]{36}\)/gi,"").trim();
  if(!refs.length||!prompt){flashError("请重新选择原参考图");return}
  if(S.attachments.length&&!confirm("用原参考图替换当前未发送的附件？"))return;
  if(!messageDraft(prompt,false,"image"))return;
  S.attachments=refs.map(m=>({id:m[1],url:"/api/files/"+m[1],type:"image/*",name:"参考图"}));renderAttachments();
  return sendMessage();
 }
 if(/\[文件：/.test(original))return;
 if(row.dataset.usedModel===PERSONAL_HF_IMAGE_MODEL||Object.hasOwn(CF_IMAGE_TIERS,row.dataset.usedModel)){
  if(selectedChatMode!=="personal"){flashError("请回到个人模式再重做；不会改用公共额度。");return}
  return drawFromReply(row,original);
 }
 messageDraft(original,true,"image",null,false,"free");
}
function retryMessage(row){
 if(retiredImageMessage(row))return;
 if(personalSiteRetryModel(row?.dataset.usedModel)||["Qwen Image Edit 2511","Anoman · FLUX.1 Schnell","Prexzy · GenImage","GrexLabs · English","AICreate · FLUX"].includes(row?.dataset.usedModel))return retryImageMessage(row);
 const text=messageQuestion(row);
 if(!text){flashError("找不到当前回复对应的问题");return}
 const image=row.dataset.messageKind==="image"||!!row.querySelector("img.chat-generated-image");
 messageDraft(text,true,image?"image":"text",null,false,image?"free":"");
}
/* File content is created on this device; image bytes are not stored online. */
function messageIsIOS(){
 return /iPhone|iPad|iPod/i.test(navigator.userAgent||"")||
  (navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
}
function messageTextFile(content,format="auto"){
 const text=String(content||"");
 const md=format==="md"||(format==="auto"&&/(^|\n)\s*(?:#{1,6}\s|[-*]\s|\d+\.\s|>\s|\|.+\|)|\*\*[^*]+\*\*|\x60{3}/m.test(text));
 const extension=md?"md":"txt";
 return new File([text],"IMAI-message."+extension,{type:(md?"text/markdown":"text/plain")+";charset=utf-8"});
}
function messageImageFile(image){
 const local=localImageFiles.get(image);
 if(local instanceof Blob&&local.size){const mime=local.type||"image/png",ext=mime==="image/jpeg"?"jpg":mime.slice(6);return new File([local],"IMAI-image."+ext,{type:mime})}
 const url=image?.currentSrc||image?.src||"";
 const match=url.match(/^data:(image\/(?:png|jpeg|webp|gif|avif));base64,([A-Za-z0-9+/=\s]+)$/i);
 if(!match)return null;
 const base64=match[2].replace(/\s/g,"");
 if(base64.length>16000000)throw Error("图片超出本机处理上限，请长按图片保存");
 const binary=atob(base64),bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 const mime=match[1].toLowerCase(),extension=mime==="image/jpeg"?"jpg":mime.slice(6);
 return new File([bytes],"IMAI-image."+extension,{type:mime});
}
function messageNativeFileShare(file,title){
 if(!navigator.share||!navigator.canShare)return null;
 try{if(navigator.canShare({files:[file]}))return navigator.share({files:[file],title})}catch{}
 return null;
}
function messageSaveFile(file,remoteUrl=""){
 const a=node("a");a.style.display="none";
 const objectURL=file?URL.createObjectURL(file):null;
 a.href=objectURL||remoteUrl;a.download=file?.name||"IMAI-image";
 document.body.append(a);a.click();a.remove();
 if(objectURL)window.setTimeout(()=>URL.revokeObjectURL(objectURL),30000);
}
function messageDownload(row,content,format="auto"){
 const image=row.querySelector("img.chat-generated-image");
 let file;
 try{file=image?messageImageFile(image):messageTextFile(content,format)}
 catch(e){flashError(humanError(e));return}
 // On iOS/PWA, use the native share sheet's "Save to Files" target.
 // Call navigator.share synchronously, before the user-activation window closes.
 if(messageIsIOS()&&file){
  const request=messageNativeFileShare(file,image?"保存 IMAI 图片":"保存 IMAI 消息");
  if(request){
   void request.catch(error=>{
    if(error?.name==="AbortError")return;
    try{messageSaveFile(file);flashError("系统文件菜单不可用，已尝试浏览器下载")}
    catch(e){flashError(humanError(e))}
   });
   return;
  }
 }
 try{
  if(file)messageSaveFile(file);
  else if(image){
   const url=image.currentSrc||image.src;
   if(!url)throw Error("图片内容尚未加载");
   messageSaveFile(null,url);
   if(messageIsIOS())flashError("若没有出现下载，请长按图片保存");
  }else flashError("消息内容为空");
 }catch(e){flashError(humanError(e))}
}
async function messageShare(row,content,button){
 const image=row.querySelector("img.chat-generated-image");
 if(image){
  let file;
  try{file=messageImageFile(image)}catch(e){flashError(humanError(e));return}
  // A fetch-before-share loses the mobile browser's user gesture. Decode the
  // already loaded in-chat image synchronously instead.
  if(file){
   const request=messageNativeFileShare(file,"IMAI 图片");
   if(request){
    try{await request;return}
    catch(e){if(e?.name==="AbortError")return}
   }
   messageDownload(row,content);return;
  }
  const imageUrl=image.currentSrc||image.src;
  if(navigator.share&&/^https?:/i.test(imageUrl)){
   try{await navigator.share({title:"IMAI 图片",url:new URL(imageUrl,location.href).href});return}
   catch(e){if(e?.name==="AbortError")return}
  }
  messageDownload(row,content);return;
 }
 const value=String(content||"");
 if(!value.trim()){flashError("没有可以分享的消息");return}
 if(navigator.share){
  try{
   const file=value.length>1800?messageTextFile(value):null;
   const request=file?messageNativeFileShare(file,"IMAI 回复"):null;
   if(request){await request;return}
   await navigator.share({title:"IMAI 回复",text:value});return;
  }catch(e){if(e?.name==="AbortError")return}
 }
 if(await copyMessageText(value,button))flashError("系统分享未能打开，已复制消息内容");
}
async function messageSetAction(row,type,value,button){
 const id=row?.dataset.messageId;
 if(!id){flashError("消息尚未完成保存，请稍后再操作");return}
 if(button.disabled)return;
 button.disabled=true;
 try{
  const r=await api("/api/messages/"+id+"/action",{type,value});
  if(type==="bookmark")row.dataset.saved=r.saved?"1":"0";
  else row.dataset.feedback=String(r.feedback||0);
  for(const b of row.querySelectorAll(".message-copy-bar [data-action]")){
   const k=b.dataset.action,selected=k==="bookmark"?row.dataset.saved==="1":k==="up"?row.dataset.feedback==="1":k==="down"?row.dataset.feedback==="-1":false;
   b.classList.toggle("is-active",selected);
   if(k==="bookmark"){b.title=selected?"取消收藏":"保存消息";b.setAttribute("aria-label",b.title)}
  }
 }catch(e){flashError(humanError(e))}
 finally{button.disabled=false}
}
function messageTokenText(row){
 let usage=null;
 try{usage=JSON.parse(row.dataset.usage||"null")}catch{}
 if(!usage||typeof usage!=="object"||![usage.input,usage.output,usage.total].some(Number.isSafeInteger))return "未提供 Token 用量";
 const fmt=x=>Number.isSafeInteger(x)&&x>=0?x.toLocaleString():"—";
 let text="输入 "+fmt(usage.input)+" · 输出 "+fmt(usage.output)+" · 合计 "+fmt(usage.total);
 if(Number.isSafeInteger(usage.reasoning)&&usage.reasoning>=0)text+=" · 推理 "+fmt(usage.reasoning);
 return text+" tokens";
}
// One anchored non-modal menu; opening does not participate in message layout.
let activeMessageMore=null;
function setMessageMoreOpen(menu,open){
 if(open&&activeMessageMore&&activeMessageMore!==menu)setMessageMoreOpen(activeMessageMore,false);
 menu.panel.hidden=!open;
 menu.trigger.setAttribute("aria-expanded",String(Boolean(open)));
 menu.trigger.classList.toggle("is-active",Boolean(open));
 if(open){
  activeMessageMore=menu;
  const anchor=menu.trigger.getBoundingClientRect(),bar=menu.panel.parentElement.getBoundingClientRect(),viewport=$("conversation").getBoundingClientRect();
  const width=menu.panel.offsetWidth;
  menu.panel.style.setProperty("--message-menu-left",Math.max(viewport.left+8,Math.min(anchor.right-width,viewport.right-width-8))-bar.left+"px");
  menu.panel.style.setProperty("--message-menu-height",Math.max(48,bar.top-Math.max(viewport.top,0)-12)+"px");
 }else if(activeMessageMore===menu)activeMessageMore=null;
}
function wireMessageMore(trigger,panel){
 const menu={trigger,panel};
 panel.hidden=true;trigger.type="button";
 trigger.addEventListener("click",()=>setMessageMoreOpen(menu,panel.hidden));
 return menu;
}
function closeOutsideMessageMore(event){
 const menu=activeMessageMore;if(!menu)return;
 if(!menu.trigger.isConnected||(!menu.trigger.contains(event.target)&&!menu.panel.contains(event.target)))setMessageMoreOpen(menu,false);
}
function closeMessageMore(){
 if(activeMessageMore)setMessageMoreOpen(activeMessageMore,false);
}
async function fullUserMessageText(row,fallback){
 if(typeof row._longInputText==="string")return row._longInputText;
 const source=row.dataset.sourceText||fallback,match=String(source||"").match(/\n\[超长消息预览，原文已完整保存\]\n\[文件：长消息原文\.txt\]\((\/api\/files\/[0-9a-f-]{36})\)/i);
 if(!match)return source;
 const owner=S.user?.id,r=await fetch(match[1],{credentials:"same-origin",cache:"no-store"});if(!r.ok)throw Error("完整长消息读取失败");
 const value=await r.text();if(owner!==S.user?.id)throw Error("账号已切换");return value;
}
// The original media composer handles generation, consent, saved jobs and retries.
function replyDrawPrompt(row,content){
 if(!row?.classList.contains("assistant")||row.dataset.messageKind||row.dataset.incomplete==="1"||row.querySelector(".chat-prompt-generate, img.chat-generated-image"))return "";
 if(typeof selectedChatMode!=="undefined"&&(selectedChatMode==="free"||selectedChatMode==="auto")){
  const vision=freeVisionReplyParts(content);
  if(vision?.prompt)return imageDrawingPayload(freeVisionDrawText(vision.prompt,messageQuestion(row)));
  if(vision)return "";
 }
 if(splitNumberedVisionFence(content).some(section=>section.observation))return "";
 return imagePromptPayload(content);
}
function appendMessageTime(bar,row){
 const stamp=Number(row.dataset.createdAt);if(!(stamp>0))return;
 const time=node("time","message-time",new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",hour:"2-digit",minute:"2-digit",hour12:false}).format(stamp));
 time.dateTime=new Date(stamp).toISOString();time.title=new Date(stamp).toLocaleString("zh-CN",{timeZone:"Asia/Shanghai",hour12:false});bar.append(time);
}
function appendMessageCopy(row,content){
 if(row?.dataset.localChat==="1"){appendLocalMessageActions(row,String(content||""));return}
 if(!row?.classList?.contains("message"))return;
 if(messageReader?.row===row)stopMessageReader();
 if(activeMessageMore&&row.contains(activeMessageMore.trigger))closeMessageMore();
 row.querySelector(":scope > .message-copy-bar")?.remove();
 row.querySelector(":scope > .message-continuation")?.remove();
 const text=String(content||""),image=row.querySelector("img.chat-generated-image");
 if(row.dataset.messageKind==="video")return;
 if(!text.trim()&&!image)return;
 const user=row.classList.contains("user"),bar=node("div",image&&!user?"message-copy-bar image-result-bar":"message-copy-bar");
 if(!image)bar.append(messageTool("copy","复制",async b=>{try{await copyMessageText(user?await fullUserMessageText(row,text):text,b)}catch(e){flashError(humanError(e))}}));
 if(user)bar.append(messageTool("square-pen","编辑消息",async()=>{try{messageDraft(await fullUserMessageText(row,text))}catch(e){flashError(humanError(e))}}));
 const translatable=messageTranslationSource(row,user?row.dataset.sourceText||text:text);
 if(translatable){
  const toggle=messageTool("languages","翻译",b=>toggleMessageTranslation(row,translatable,b));
  toggle.dataset.action="translate";
  const open=Boolean(messageTranslations.get(row)&&!messageTranslations.get(row).panel.hidden);
  toggle.classList.toggle("is-active",open);
  toggle.setAttribute("aria-pressed",String(open));
  bar.append(toggle);
 }
 bar.append(messageTool("share","分享",async b=>{try{await messageShare(row,user?await fullUserMessageText(row,text):text,b)}catch(e){flashError(humanError(e))}}));
 bar.append(messageTool("download","下载",async()=>{try{messageDownload(row,user?await fullUserMessageText(row,text):text)}catch(e){flashError(humanError(e))}}));
 if(!image&&row.dataset.messageId){
  const bm=messageTool("bookmark",row.dataset.saved==="1"?"取消收藏":"保存消息",b=>messageSetAction(row,"bookmark",row.dataset.saved!=="1",b));
  bm.dataset.action="bookmark";bm.classList.toggle("is-active",row.dataset.saved==="1");bar.append(bm);
 }
 if(!user){
  const drawPrompt=replyDrawPrompt(row,text);
  if(drawPrompt)bar.append(messageTool("image","使用此回复作图",()=>drawFromReply(row,drawPrompt)));
  if(!retiredImageMessage(row))bar.append(messageTool("refresh-cw","重新生成",()=>retryMessage(row)));
  if(MESSAGE_READ_ALOUD_ENABLED&&!image){
   const play=messageTool("volume-2","朗读回复",b=>startMessageReader(row,text,b));
   play.setAttribute("aria-pressed","false");bar.append(play);
  }
 }
 if(image&&!user){
  const model=image.closest(".bubble")?.dataset.imageModel;
  if(model){const caption=node("small","image-model-caption",model);caption.title=model;bar.append(caption)}
  appendMessageTime(bar,row);row.append(bar);return;
 }
 const trigger=node("button","message-copy-btn message-more-trigger"),panel=node("div","message-more-panel");
 trigger.setAttribute("aria-label","更多消息操作");trigger.setAttribute("aria-expanded","false");trigger.title="更多消息操作";trigger.append(iconSlot("ellipsis"));
 const more=wireMessageMore(trigger,panel);
 if(!user){
  if(!image)panel.append(messageTool("file-text","下载 TXT",()=>{setMessageMoreOpen(more,false);messageDownload(row,text,"txt")}));
  const reported=node("div","message-token-report",messageTokenText(row));
  reported.title="仅展示服务商实际报告的 Token；未返回则不估算";
  panel.append(reported);
   if(row.dataset.usedModel){const modelReport=node("div","message-token-report","回复模型："+row.dataset.usedModel);modelReport.title="服务端记录的回复模型；不改变当前选定模型";panel.append(modelReport);}
  const current=Number(row.dataset.feedback||0);
  if(!image&&row.dataset.messageId){
   for(const [score,icon,name] of [[1,"thumbs-up","有帮助"],[-1,"thumbs-down","没有帮助"]]){
    const feedback=messageTool(icon,name,b=>{
     setMessageMoreOpen(more,false);
     messageSetAction(row,"feedback",Number(row.dataset.feedback)===score?0:score,b);
    });
    feedback.dataset.action=score===1?"up":"down";feedback.classList.toggle("is-active",current===score);
    panel.append(feedback);
   }
   if(messageQuestion(row)){
    panel.append(messageTool("layers","换模型重问",()=>{
     setMessageMoreOpen(more,false);if(messageDraft(messageQuestion(row)))openModels();
    }));
   }
   if(!retiredImageMessage(row)&&text.trim()&&text.length<480000&&!row.dataset.messageKind&&!/^!\[/.test(text)){
    const next=messageTool("continue-write","继续生成",b=>continueTextReply(row,text,b));
    next.classList.add("message-continue-btn");next.dataset.chatContinue="";next.hidden=!canContinueChatReply(row,S.provider);
    if(row.dataset.incomplete==="1"){const line=node("div","message-continuation");line.append(node("span","","回复未完成"),next);next.append(node("span","","继续生成"));appendWorkHandoffControls(line,row,text);appendConnectedWorkHandoffControls(line,row,text);row.append(line);}else bar.append(next);
   }
  }
 }
 if(!user){bar.append(trigger);renderIcons(trigger);appendMessageTime(bar,row);bar.append(panel)}
 const translated=row.querySelector(":scope > .message-translation");
 if(translated)row.append(bar,translated);else row.append(bar);
}




// Fold presentation only; sourceText and message actions keep the full message.
const USER_MESSAGE_PREVIEW_LINES=5;
function setUserMessageExpanded(row,expanded){
 const body=row.querySelector(".user-message-text"),toggle=row.querySelector(".user-message-toggle");
 if(!body||!toggle)return;
 row.dataset.userMessageExpanded=expanded?"1":"0";
 body.classList.toggle("is-collapsed",!expanded);
 toggle.setAttribute("aria-expanded",String(expanded));
 toggle.textContent=expanded?"收起":"展开全文";
}
function updateUserMessageFold(row){
 const body=row.querySelector(".user-message-text"),toggle=row.querySelector(".user-message-toggle");
 if(!body||!toggle||!body.isConnected||!body.clientWidth)return;
 const lineHeight=parseFloat(window.getComputedStyle(body).lineHeight);
 const overflow=Number.isFinite(lineHeight)&&body.scrollHeight>lineHeight*USER_MESSAGE_PREVIEW_LINES+1;
 toggle.hidden=!overflow;
 if(!overflow&&row.dataset.userMessageExpanded==="1")setUserMessageExpanded(row,false);
}
function refreshUserMessageFolds(){
 for(const row of document.querySelectorAll("#messageList .message.user"))updateUserMessageFold(row);
}
function attachUserMessageText(row,bubble,textBody){
 if(!textBody.childNodes.length)return;
 textBody.classList.add("is-collapsed");
 const toggle=node("button","user-message-toggle","展开全文");
 toggle.type="button";toggle.hidden=true;
 toggle.setAttribute("aria-expanded","false");
 row.dataset.userMessageExpanded="0";
 toggle.addEventListener("click",()=>{setUserMessageExpanded(row,row.dataset.userMessageExpanded!=="1");updateUserMessageFold(row)});
 textBody.addEventListener("focusin",event=>{
  if(event.target.matches?.(":focus-visible")&&row.dataset.userMessageExpanded!=="1"){
   setUserMessageExpanded(row,true);updateUserMessageFold(row);
  }
 });
 bubble.prepend(textBody,toggle);
}
function markImageMessage(row,active){
 if(!row)return;let tag=row.querySelector(":scope > .image-message-tag");
 if(active&&!tag){tag=node("span","image-message-tag","作图");row.append(tag)}
 else if(!active&&tag)tag.remove();
}
function syncReplyNote(row,show){
 row.querySelector(":scope > .message-reply-note")?.remove();
 if(!show)return;
 const text=document.querySelector(".composer-note")?.textContent.trim();
 if(text)row.append(node("small","message-reply-note",text));
}
function appendMessage(role,content,model,existingRow=null,incomplete=false,messageId=null,saved=false,feedback=0,usage=null,createdAt=null,replyImages=[],mount=$("messageList")){
 const row=existingRow||node("div","message "+role),bubble=existingRow?.querySelector(".bubble")||node("div","bubble");
 if(selectedChatMode==="local"){
  row.dataset.localChat="1";row.dataset.createdAt=String(createdAt||Date.now());
  if(!existingRow){if(role==="assistant")row.append(makeAssistantPortrait());row.append(bubble);mount.append(row)}
  if(role==="assistant"){row.dataset.usedModel=model||"本地模型";updateAssistantText(bubble,content,true)}
  else{row.dataset.sourceText=String(content||"");bubble.textContent=String(content||"")}
  appendLocalMessageActions(row,String(content||""));return row;
 }
 const stablePersonalFrame=existingRow&&role==="assistant"&&bubble.querySelector(":scope > .personal-image-result");
 if(existingRow){
  syncReplyNote(row,false);
  row.querySelector(":scope > .message-copy-bar")?.remove();
  row.querySelector(":scope > .message-translation")?.remove();
  messageTranslations.delete(row);
  delete bubble.dataset.imageFinalizing;
 }
 const detachedMount=!existingRow&&mount!==$("messageList");
 if(detachedMount)mount.append(row);
 if(messageId)row.dataset.messageId=messageId;
 if(Number(createdAt)>0)row.dataset.createdAt=String(createdAt);else if(!row.dataset.createdAt&&!existingRow&&String(content||"").trim())row.dataset.createdAt=String(Date.now());
 row.dataset.saved=saved?"1":(row.dataset.saved||"0");
 row.dataset.feedback=String(Number(feedback)||0);
 row.dataset.usage=typeof usage==="string"?usage:usage?JSON.stringify(usage):(row.dataset.usage||"");
 bubble.classList.remove("chat-image-task");
 if(role==="user")row.dataset.sourceText=String(content||"");
 if(!stablePersonalFrame)delete bubble.dataset.imageModel;
 if(!stablePersonalFrame&&(role!=="assistant"||!assistantTextState.has(bubble)))bubble.textContent=String(content||"");
 if(role==="assistant"){
  if(!existingRow)row.append(makeAssistantPortrait(),bubble);
  else if(!row.querySelector(":scope > .avatar-ai"))row.prepend(makeAssistantPortrait());
  restoreWorkTrace(row,usage);
  if(model==="kado"){
   // Managed sponsored replies are text with clickable links only: never
   // auto-load image/link previews or interpret model text as a task marker.
   row.dataset.usedModel=model;row.dataset.incomplete=incomplete?"1":"0";
   updateAssistantText(bubble,content,true);
   markImageMessage(row,false);appendMessageCopy(row,content);
   if(!existingRow&&!detachedMount)mount.append(row);
   return row;
  }
  if(stablePersonalFrame){
   row.dataset.messageKind="image";
   row.dataset.usedModel=typeof model==="string"?model:"";
   row.dataset.incomplete=incomplete?"1":"0";
   for(const src of replyImages.slice(1))appendReplyImage(bubble,src);
   markImageMessage(row,false);if(bubble.querySelector("img.chat-generated-image"))showImageModel(bubble,model);appendMessageCopy(row,content);return row;
  }
  if(model==="GIF动图")row.dataset.mediaFormat="gif";else if(model==="贴纸")row.dataset.mediaFormat="sticker";
  const agentTask=String(content||"").match(/^\[\[aigzt:agent-task:([a-f0-9-]{36})\]\]$/i);
  if(agentTask){row.dataset.usedModel="Manus Lite";renderChatAgentTask(bubble,agentTask[1]);if(!existingRow&&!detachedMount)mount.append(row);return row}
  const pending=String(content||"").match(/^\[\[aigzt:image-job:([0-9a-f-]{36})\]\]$/i);
  if(pending){const kind=CHAT_VIDEO_MODELS.has(model)?"video":"image";row.dataset.messageKind=kind;row.dataset.usedModel=typeof model==="string"?model:"";bubble.replaceChildren();if(model==="贴纸")void restoreDeviceMedia(bubble,messageId||pending[1],"image","",pending[1]).then(found=>{if(!found&&bubble.isConnected)row.remove()});else if(existingRow)renderImageJob(bubble,pending[1]);else void restoreDeviceMedia(bubble,messageId||pending[1],kind,"",pending[1]).then(found=>{if(!found&&bubble.isConnected)renderImageJob(bubble,pending[1])})}
  const picture=String(content||"").match(/^!\[生成图片\]\((\/api\/files\/[0-9a-f-]{36})\)$/);
  if(picture){row.dataset.messageKind="image";void restoreDeviceMedia(bubble,messageId,"image",picture[1])}
  const videoPending=String(content||"").match(/^\[\[aigzt:video-job:([0-9a-f-]{36})\]\]$/i);
  const paidVideo=String(content||"").match(/^\[\[aigzt:paid-video:(grok|runway|luma|vidu):([A-Za-z0-9_-]{4,160})\]\]$/);
  if(paidVideo){row.dataset.messageKind="video";void restoreDeviceMedia(bubble,messageId,"video").then(found=>{if(!found&&bubble.isConnected)row.remove()});}
  const videoDone=String(content||"").match(/^\[\[aigzt:video:([0-9a-f-]{36})\]\]$/i);
  if(videoPending){const kind=model==="GIF动图"?"image":"video";row.dataset.messageKind=kind;void restoreDeviceMedia(bubble,messageId||videoPending[1],kind).then(found=>{if(!found&&bubble.isConnected)row.remove()});}
  if(videoDone){row.dataset.messageKind="video";void restoreDeviceMedia(bubble,messageId||videoDone[1],"video","/api/video/media/"+videoDone[1]);}
  if(!pending&&!picture&&!videoPending&&!videoDone&&!paidVideo&&/^(?:视频、GIF 和贴纸生成已下线|图生图已下线(?:，仍可识别图片)?|(?:图生图|贴纸生成|视频生成|生成服务)已下线(?:，原有记录保留)?)$/.test(String(content||"").trim())){row.remove();return row}
  const localDone=/^(图片已生成[（(]|图生图已生成[（(]|视频已生成[（(])/.test(String(content||""));
  if(localDone){const kind=String(content).startsWith("视频")?"video":"image";row.dataset.messageKind=kind;void restoreDeviceMedia(bubble,messageId,kind,"","",kind==="image"?model:"")}
  if(!pending&&!picture&&!videoPending&&!videoDone&&!paidVideo&&!localDone&&String(content||"").trim()){
   updateAssistantText(bubble,content,true);
   // Keep the answer clean; all actions are in the compact toolbar.
   row.dataset.usedModel=typeof model==="string"?model:"";
   row.dataset.incomplete=incomplete?"1":"0";
  }
  if(Array.isArray(replyImages)&&replyImages.length){for(const src of replyImages)appendReplyImage(bubble,src);if(bubble.querySelector("img.chat-generated-image"))showImageModel(bubble,model)}
  else if(!existingRow&&messageId&&!pending&&!picture&&!localDone&&!videoPending&&!videoDone&&!paidVideo)void restoreReplyImages(bubble,messageId,false,model).then(restored=>{if(restored&&row.isConnected)appendMessageCopy(row,content)});
  markImageMessage(row,row.dataset.messageKind==="image"&&!row.dataset.mediaFormat||!!bubble.querySelector(".chat-image-prompt")||!!replyImages?.length);
  if(!pending&&!videoPending&&!videoDone&&!paidVideo&&!picture&&!localDone){
   appendMessageCopy(row,content);
   syncReplyNote(row,Boolean(messageId&&!incomplete&&!row.dataset.messageKind&&String(content||"").trim()));
  }
 }else{
  const lines=String(content||"").split(/\n(?=\[文件：)/);
   bubble.replaceChildren();
   const textBody=node("div","user-message-text");
  const marker=/^\[文件：([^\]]+)\]\((\/api\/files\/[0-9a-f-]{36})\)$/i;
  const parts=lines.map(line=>({line,file:line.match(marker)}));
  if(parts.some(part=>part.file)){
   const imageGroup=node("div","chat-user-image-group");
   for(const part of parts){
    if(!part.file){if(part.line.trim()){if(textBody.childNodes.length)textBody.append(document.createTextNode("\n"));appendChatLinks(textBody,part.line)}continue;}
    const [,name,url]=part.file;
    const isImage=/\.(jpe?g|png|webp|gif|heic|heif)$/i.test(name)||name==="参考图";
    if(isImage){
     const frame=node("div","chat-user-image-attachment");
     const img=node("img","chat-upload-image");img.src=url;img.alt=name;img.loading="lazy";
     img.addEventListener("error",()=>{frame.replaceChildren();const link=node("a","chat-file","图片无法预览 · 点击打开");link.href=url;link.target="_blank";link.rel="noopener";frame.append(link)},{once:true});
     frame.append(img);imageGroup.append(frame);
    }else{
     const link=node("a","chat-file",name);link.href=url;link.target="_blank";link.rel="noopener";bubble.append(link);
    }
   }
   if(imageGroup.childElementCount)bubble.append(imageGroup);
  }else appendChatLinks(textBody,content);
   attachUserMessageText(row,bubble,textBody);
   row.append(bubble);
  // Keep the sent-message copy action below its bubble, not inside the text background.
  appendMessageCopy(row,content);
 }
 if(!existingRow&&!detachedMount)mount.append(row);
  if(role==="user")updateUserMessageFold(row);
  const viewport=mount===$("messageList")?$("conversation"):null;
 if(viewport&&!viewport.hidden){
  const nearBottom=viewport.scrollHeight-viewport.scrollTop-viewport.clientHeight<150;
  if(row.dataset.readFromStart!=="1"&&(nearBottom||role==="user"))viewport.scrollTop=viewport.scrollHeight;
 }
 return row;
}
let chatOpenEpoch=0,chatOpenLoading=false,cancelOpenedChatAnchor=null;
function showQueuedReply(result,row,owner){
 const bubble=row.querySelector(".bubble");
 const stop=node("button","chat-image-stop","停止");
 stop.type="button";bubble.replaceChildren(stop);setPortraitState(row,"thinking");
 const url="/api/chat/receipt/"+encodeURIComponent(result.requestId);
 let timer,closed=false;
 const current=()=>!closed&&row.isConnected&&S.user?.id===owner&&S.chatId===result.chatId;
 const schedule=next=>{clearTimeout(timer);timer=setTimeout(()=>void check(false),Math.max(15000,Math.min(90000,(next||Date.now()+30000)-Date.now()+5000)))};
 async function check(cancel){
  if(!current())return;
  if(!cancel&&document.hidden){schedule();return}
  if(cancel)stop.disabled=true;
  try{
   const data=await api(url,cancel?{}:undefined,12000);
   if(!current())return;
   if(data.state==="complete"){
    closed=true;clearTimeout(timer);
    const r=data.result;
    appendMessage("assistant",r.reply,r.usedModel||r.model,row,!!r.incomplete,r.assistantMessageId,false,0,r.usage,r.createdAt);
    setPortraitState(row,"finished");void fetchChats();return;
   }
   if(data.state!=="queued"&&data.state!=="pending"){
    closed=true;clearTimeout(timer);setPortraitState(row,"idle");bubble.textContent=cancel?"已停止回复。":"这次没收到回复，原消息已保留。";return;
   }
   schedule(data.result?.nextAt);
  }catch(error){
   if(!current())return;
   if([400,401,403,404,410].includes(error.httpStatus)){
    closed=true;clearTimeout(timer);setPortraitState(row,"idle");
    bubble.textContent=error.httpStatus===401?"登录已过期，请重新登录后查看回复。":"暂时无法读取回复，原消息已保留。";
   }else schedule();
  }finally{stop.disabled=false}
 }
 stop.onclick=()=>void check(true);
 schedule(result.nextAt);
}
function appendStoredChatMessage(m,mount){
 let incomplete=false;try{incomplete=Boolean(JSON.parse(m.usage_json||"null")?.incomplete)}catch{}
 return appendMessage(m.role,m.body,m.model,null,incomplete,m.id,Boolean(m.saved),m.feedback,m.usage_json,m.created_at,[],mount);
}
function chatMessagesPath(id,cursor=null,messageId=null){
 const params=new URLSearchParams();
 if(cursor)params.set("before",cursor);
 if(messageId)params.set("focusMessage",messageId);
 const query=params.toString();
 return "/api/chats/"+encodeURIComponent(id)+(query?"?"+query:"");
}
function olderChatMessagesButton(id,owner,epoch,cursor){
 const button=node("button","history-select older-chat-messages","加载更早消息");
 button.type="button";
 let before=cursor;
 button.addEventListener("click",async()=>{
  const current=()=>button.isConnected&&epoch===chatOpenEpoch&&S.user?.id===owner&&S.chatId===id;
  if(!current()||button.disabled||!before)return;
  button.disabled=true;
  try{
   const data=await api(chatMessagesPath(id,before),undefined,12000);
   if(!current())return;
   cancelOpenedChatAnchor?.();
   const list=$("messageList"),viewport=$("conversation"),height=viewport.scrollHeight,top=viewport.scrollTop;
   const seen=new Set(Array.from(list.querySelectorAll(".message[data-message-id]"),row=>row.dataset.messageId));
   const fragment=document.createDocumentFragment();
   const added=[];
   for(const m of data.messages||[])if(!seen.has(m.id)){added.push(appendStoredChatMessage(m,fragment));seen.add(m.id)}
   button.after(fragment);for(const row of added)if(row.classList.contains("user"))updateUserMessageFold(row);
   before=typeof data.olderCursor==="string"&&data.olderCursor!==before?data.olderCursor:null;
   if(!before)button.remove();
   viewport.scrollTop=Math.max(0,top+viewport.scrollHeight-height);
  }catch(e){if(current())flashError("更早消息读取失败："+humanError(e))}
  finally{button.disabled=false}
 });
 return button;
}
function newChat(keepDrawer=false,preserveDraft=false){
 const leftLegacy=legacyHistoryView;legacyHistoryView=false;legacyChatOpen=false;
 if(selectedChatMode==="local")clearLocalPreviews();
 resetPublicSearchSelection();
 stopWorkAnimation();closeChatToolsPanel();chatTools.taskId="";chatTools.taskChatId=null;
 cancelOpenedChatAnchor?.();++chatOpenEpoch;chatOpenLoading=false;
 stopDictation(true);
 closeMessageMore();
 stopMessageReader();if(voiceSession.active||voiceSession.reading){voiceStop();hide("voiceDialog")}
 S.creativeMode=null;
 S.code=false;$("codeToggle").classList.remove("active");$("codeToggle").setAttribute("aria-pressed","false");
 if(S.freeToolsMode)setFreeToolsMode(false);
 
 if(history.state?.aigztWorkspace)history.replaceState({...history.state,aigztWorkspace:false},"",location.pathname+location.search);
 S.chatId=null;S.attachments=[];renderAttachments();setComposerMode("text");disposeChatAgentCards();$("messageList").replaceChildren();showWelcome();
 if(!preserveDraft){setComposerDraft("");saveNormalDraft()}$("prompt").placeholder="向 AI 提问…";flashError("");renderHistory();if(leftLegacy&&!preserveDraft){S.chats=[];void fetchChats()}if(keepDrawer!==true)closeMenu();
}
function startCoding(){
 if(S.busy)return;
 newChat();
 S.code=true;$("codeToggle").classList.add("active");$("codeToggle").setAttribute("aria-pressed","true");
 setComposerDraft("请帮我完成以下编程需求，提供完整可运行的代码、错误处理和验证步骤：\n");
 $("prompt").focus();
}
function placeOpenedChatAtBottom(id,owner,epoch,localMode=false){
 cancelOpenedChatAnchor?.();
 const viewport=$("conversation"),messages=$("messageList"),listeners=new AbortController();
 let active=true,observer,lastHeight,lastViewportHeight,lastTop,touchY;
 const valid=()=>epoch===chatOpenEpoch&&S.chatId===id&&(localMode?selectedChatMode==="local"&&localProfileKey()===owner:S.user?.id===owner&&!S.busy);
 const stop=()=>{
  active=false;observer?.disconnect();listeners.abort();
  if(cancelOpenedChatAnchor===stop)cancelOpenedChatAnchor=null;
 };
 const follow=()=>{
  if(!active)return;
  if(!valid()){stop();return}
  if(viewport.hidden||!viewport.clientHeight)return;
  viewport.scrollTop=viewport.scrollHeight;
  lastHeight=viewport.scrollHeight;lastViewportHeight=viewport.clientHeight;lastTop=viewport.scrollTop;
 };
 cancelOpenedChatAnchor=stop;
 const opts={passive:true,signal:listeners.signal};
 // Geometry can change well after the first frame when a reply image is restored or decoded.
 // Stay at the latest message until the reader intentionally scrolls away.
 viewport.addEventListener("scroll",()=>{
  if(!valid()||(viewport.scrollHeight===lastHeight&&viewport.clientHeight===lastViewportHeight&&viewport.scrollTop<lastTop-2))stop();
 },opts);
 viewport.addEventListener("wheel",e=>{if(e.deltaY<0)stop()},opts);
 viewport.addEventListener("touchstart",e=>{touchY=e.touches.length===1?e.touches[0].clientY:null},opts);
 viewport.addEventListener("touchmove",e=>{if(touchY!=null&&e.touches.length===1&&e.touches[0].clientY>touchY+5)stop()},opts);
 if(typeof ResizeObserver==="function"){
  observer=new ResizeObserver(follow);
  observer.observe(messages);observer.observe(viewport);
 }
 follow();
 requestAnimationFrame(()=>{
  if(viewport.scrollTop<lastTop-2&&viewport.scrollHeight-viewport.clientHeight-viewport.scrollTop>2)stop();
  else follow();
 });
}
async function loadChat(id,{messageId=null}={}){
 if(selectedChatMode==="local"){return openLocalChat(id)}
 if(S.busy)return;
 resetPublicSearchSelection();
 stopWorkAnimation();closeChatToolsPanel();
 
 cancelOpenedChatAnchor?.();
 let epoch=++chatOpenEpoch;const owner=S.user?.id;chatOpenLoading=true;
 stopDictation(true);
 closeMessageMore();
 stopMessageReader();if(voiceSession.active||voiceSession.reading){voiceStop();hide("voiceDialog")}
 S.creativeMode=null;
 if(S.freeToolsMode)setFreeToolsMode(false);
 
 try{
  const v=await api(chatMessagesPath(id,null,messageId),undefined,12000);
  if(epoch!==chatOpenEpoch||S.user?.id!==owner||S.busy)return;
  const storedMode=v.chat?.history_mode||"legacy";
  if(["auto","free","personal"].includes(storedMode)&&storedMode!==selectedChatMode){switchChatMode(storedMode);epoch=++chatOpenEpoch;chatOpenLoading=true}
  const wasLegacy=legacyHistoryView;legacyChatOpen=storedMode==="legacy";legacyHistoryView=legacyChatOpen;
  if(wasLegacy!==legacyHistoryView){S.chats=[];void fetchChats()}
  S.chatId=id;chatTools.taskId="";chatTools.taskChatId=null;for(const m of v.messages){const t=String(m.body||"").match(/^\[\[aigzt:agent-task:([a-f0-9-]{36})\]\]$/i);if(m.role==="assistant"&&t){chatTools.taskId=t[1];chatTools.taskChatId=id}}restoreChatInputMode();disposeChatAgentCards();$("messageList").replaceChildren();hideWelcome();
  const list=$("messageList");
  for(const m of v.messages)appendStoredChatMessage(m);
  if(v.queued)showQueuedReply(v.queued,appendMessage("assistant",""),owner);
  if(v.olderCursor){
   const older=olderChatMessagesButton(id,owner,epoch,v.olderCursor);
   if(v.focused)list.prepend(older);
   else{
    older.textContent="当前显示最新 "+v.messages.length+" 条，更早的消息仍在记录中 · 加载更早消息";
    older.addEventListener("click",()=>{
     if(!older.isConnected)return;
     const viewport=$("conversation"),top=viewport.scrollTop;
     list.prepend(older);older.textContent="加载更早消息";viewport.scrollTop=top;
    },{once:true,capture:true});
    list.append(older);
   }
  }
  if(v.focused){const latest=node("button","history-select latest-chat-messages","返回最新消息");latest.type="button";latest.addEventListener("click",()=>void loadChat(id));list.append(latest)}
  // Existing project chats stay in the normal history; do not filter new chats into old projects.
  S.activeProjectId=null;
  // A chat's saved provider is historical; viewing it must not overwrite the active selection.
  updateModelTitle();
  renderHistory();closeMenu();
  if(!messageId)placeOpenedChatAtBottom(id,owner,epoch);
  return true;
 }catch(e){if(epoch===chatOpenEpoch&&S.user?.id===owner)flashError("会话读取失败："+humanError(e))}
 finally{if(epoch===chatOpenEpoch)chatOpenLoading=false}
}
function isAutoChatModel(){return S.provider==="free"&&S.model==="free:auto"}
// Mode restoration is based on real successful calls, not the last catalog click.
function pickModeModel(mode,records,allowed,freeChoice=()=>false){
 if(mode!=="free"&&mode!=="personal")return null;
 const candidates=[];
 for(const [key,row] of Object.entries(records||{})){
  const [provider,model]=key.split("\0");
  if(!provider||provider==="free"||!model||!Number.isFinite(row.success)||row.success<=0||row.failure>row.success)continue;
  if(mode==="free"&&!freeChoice(provider,model))continue;
  if(allowed(provider,model))candidates.push({provider,model,at:row.success});
 }
 return candidates.sort((a,b)=>b.at-a.at)[0]||null;
}
function modeModelAllowed(provider,model){
 if(cloudflarePaidOnly(provider,model)||groqModerationModel(provider,model))return false;
 if(!provider||provider==="free"||provider==="replicate"||!model||!connected(provider)||retiredVideoModel(provider,model)||unavailableChatModel(provider,model))return false;
 const known=allModels().find(m=>modelRoute(m)===provider&&m.id===model);
 return !known||known.type==="text"||known.custom===true&&known.type==="image"&&known.outputImages===true&&S.savedProviders[provider]?.verified===true;
}
function modeCandidate(mode,successfulOnly=false){
 if(mode==="free"){
  const prior=readModelPref(modeStorageKey(S.user?.id||"")+":free");
  return dedicatedFreeCandidate(prior);
 }
 ensureModelHistory();
 const allowed=(provider,model)=>!personalHfImageSelected(provider,model)&&modeModelAllowed(provider,model)&&!dedicatedFreeChoice(provider,model)
  &&(!successfulOnly||allModels().some(m=>modelRoute(m)===provider&&m.id===model&&m.type==="text"));
 const chosen=readModelPref(modeStorageKey(S.user?.id||"")+":"+mode);if(chosen&&allowed(chosen.provider,chosen.model))return chosen;
 const last=readModelPref(chatModelStorageKey(S.user?.id||"")+":success:"+mode);
 if(last&&allowed(last.provider,last.model)&&modelHealth(last.provider,last.model).success)return last;
 const history=pickModeModel(mode,modelHistoryRecords,allowed,personalFreeChoice);
 if(history||successfulOnly)return history;
 // With no successful history, use a previously verified, already bound account.
 const saved=Object.entries(S.savedProviders).filter(([,v])=>v.verified).sort((a,b)=>(b[1].updatedAt||0)-(a[1].updatedAt||0));
 for(const [provider,entry] of saved){
  if(allowed(provider,entry.model))return {provider,model:entry.model};
  const row=allModels().find(m=>modelRoute(m)===provider&&m.type==="text"&&allowed(provider,m.id));
  if(row)return {provider,model:row.id};
 }
 return null;
}
function restoreSuccessfulMode(mode,successfulOnly=false){
 if(mode==="auto"){modelPrefSync.versions.chat++;setFreeDefault(false);rememberChatModelSelection();updateModelTitle();return true}
 if(!["free","personal"].includes(mode))return false;
 setChatModeScope(mode);
 const selected=modeCandidate(mode,successfulOnly);
 if(!selected){S.provider="";S.model="";S.modelTitle="";S.allowPaid=false;S.selectedFree=false;freeModeChoosing=false;saveModeIdentity();updateModelTitle();return false}
 const {provider,model}=selected;
 const known=allModels().find(m=>modelRoute(m)===provider&&m.id===model);
 S.provider=provider;S.model=model;S.modelTitle=known?.name||model;
 S.allowPaid=Boolean(S.savedProviders[provider]?.consent);S.selectedFree=isFreeModel(provider,model);
 freeModeChoosing=false;chatModelPreferenceReady=true;modelPrefSync.versions.chat++;
 rememberChatModelSelection();updateModelTitle();return true;
}
function restoreLegacyHfChat(){
 const owner=S.user?.id;
 if(restoreSuccessfulMode("personal",true)||!owner)return;
 const serial=modeSwitchSerial;
 void loadModelHistory().then(()=>{
  if(S.user?.id===owner&&modeSwitchSerial===serial&&selectedChatMode==="personal"&&!S.model&&!S.busy)restoreSuccessfulMode("personal",true);
 });
}
function scopeTextRouteFailure(status,mode,current){
 status.dataset.textRouteFailureMode=mode;
 status.hidden=mode!==current;
}
function syncTextRouteFailures(mode){
 for(const status of $("conversation")?.querySelectorAll("[data-text-route-failure-mode]")||[])
  status.hidden=status.dataset.textRouteFailureMode!==mode;
}
// Local mode uses the existing model hall, composer, history list and reply renderer.
// The local model selection and conversations are separate from the cloud preferences.
const LOCAL_CHAT_MODELS=Object.freeze([
 {id:"qwen3_06b",name:"Qwen3 0.6B",bytes:626820231,skills:["聊天","思考","编程","翻译"],vision:false},
 {id:"qwen3_06b_q4",name:"Qwen3 0.6B Q4",bytes:396705472,skills:["聊天","思考","编程","翻译"],vision:false,gguf:true,lowerMemory:true},
 {id:"josiefied_qwen3_17b",name:"Josiefied Qwen3 1.7B",bytes:1054423072,skills:["聊天","思考","编程","翻译"],vision:false,gguf:true},
 {id:"josiefied_qwen3_4b",name:"Josiefied Qwen3 4B",bytes:2497280640,skills:["聊天","思考","编程","翻译"],vision:false,gguf:true},
 {id:"dolphin_llama_1b",name:"Dolphin Llama 3.2 1B",bytes:955452704,skills:["聊天","翻译"],vision:false,gguf:true,llama:true},
 {id:"dolphin_llama_3b",name:"Dolphin Llama 3.2 3B",bytes:2241014240,skills:["聊天","翻译"],vision:false,gguf:true,llama:true},
 {id:"qwen3vl_2b",name:"Qwen3-VL 2B",bytes:1552463168,skills:["识图"],vision:true,gguf:true},
 {id:"smolvlm256",name:"SmolVLM 256M",bytes:263440588,skills:["识图"],vision:true,englishVision:true},
 {id:"ocr",name:"PaddleOCR 中文",bytes:59514515,skills:["识图"],vision:true,ocr:true},
 {id:"mandarin",name:"Sherpa 普通话识别",bytes:37194911,skills:["语音"],audio:true},
 {id:"kokoro",name:"Kokoro 中文配音",bytes:365671917,skills:["语音"],tts:true}
]);
let localChoice="",localSession=null,localProfile=null,localRunner=null,localOCRRunner=null,localGGUFRunner=null,localTTSRunner=null,localCatalogFilter="全部",localModelStatus=new Map(),localCatalogEpoch=0,localDownload=null,localStatusFlight=null,localThinking=false;const localVerifiedSessions=new Set(),localDownloadErrors=new Map();
const localPreviewUrls=new Set(),localComposerPreviewUrls=new Set();
function clearLocalPreviews(){for(const url of localPreviewUrls)URL.revokeObjectURL(url);localPreviewUrls.clear()}
const localModel=()=>LOCAL_CHAT_MODELS.find(m=>m.id===localChoice);
function localDevicePossible(){return !!(isSecureContext&&typeof WebAssembly==="object"&&typeof Worker==="function"&&typeof caches!=="undefined")}
function localProfileKey(){return String(S.user?.id||(!navigator.onLine&&readModelPref("aigzt:local-offline-profile"))||"guest")}
async function prepareLocalOfflineShell(){
 if(!navigator.serviceWorker||!navigator.onLine)return;
 try{
  const owner=localProfileKey();
  const registration=await navigator.serviceWorker.register("/local-offline-sw.js",{type:"module",scope:"/"});
  const worker=registration.installing||registration.waiting||registration.active;
  if(!worker)throw Error("离线组件未启动");
  if(worker.state!=="activated"){await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{cleanup();reject(Error("离线组件安装超时"))},60000);const cleanup=()=>{clearTimeout(timer);worker.removeEventListener("statechange",check)};const check=()=>{if(worker.state==="activated"||worker.state==="redundant"){cleanup();worker.state==="activated"?resolve():reject(Error("离线组件安装失败"))}};worker.addEventListener("statechange",check);check()})}
  if(selectedChatMode!=="local"||localProfileKey()!==owner)return;
  writeModelPref("aigzt:local-offline-profile",localProfileKey());
  writeModelPref("aigzt:local-offline-enabled",true);
 }catch(e){flashError("本机模式可在当前页面使用，但离线重开准备失败："+humanError(e))}
}

function localAppleMobile(){return /iPhone|iPad|iPod/i.test(navigator.userAgent||"")||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)}
function localQwenCrashKey(key="qwen3_06b"){return "aigzt:qwen-local-running:"+localProfileKey()+(key==="qwen3_06b"?"":":"+key)}
function localQwenRecoveryRequired(key="qwen3_06b"){return Boolean(readModelPref(localQwenCrashKey(key)))}
function localQwenTracked(key){return key==="qwen3_06b"||key==="qwen3_06b_q4"}
function localQwenQ4VerifiedKey(){return "aigzt:qwen-q4-verified:"+localProfileKey()}
async function selectLocalVisionTranslator(signal){
 const q4="qwen3_06b_q4",onnx="qwen3_06b";
 const q4Proven=localVerifiedSessions.has(q4)||readModelPref(localQwenQ4VerifiedKey())===true;
 const mobile=localAppleMobile()||/Android|Mobile/i.test(navigator.userAgent||"");
 const candidates=[];
 if(navigator.storage?.getDirectory&&!localQwenRecoveryRequired(q4)&&(!mobile||q4Proven))candidates.push([q4,"Qwen3 0.6B Q4"]);
 if(!localQwenRecoveryRequired(onnx)&&(!localAppleMobile()||localVerifiedSessions.has(onnx)))candidates.push([onnx,"Qwen3 0.6B"]);
 for(const [key,name] of candidates){
  signal.throwIfAborted();
  const runner=await getLocalRunner(key).catch(()=>null);signal.throwIfAborted();
  if(!runner)continue;
  const state=await runner.run(key,{action:"status"},{signal}).catch(()=>null);signal.throwIfAborted();
  if(state?.ready)return {runner,key,name};
 }
 return null;
}

function localThinkingPreferenceKey(){return "aigzt:local-thinking:"+localProfileKey()}
function localModePreferenceKey(){return "aigzt:local-mode-choice:"+localProfileKey()}
async function initLocalSession(){
 const owner=localProfileKey();
 if(localSession&&localProfile===owner)return localSession;
 const module=await import("/local-models/v4/chat-session.mjs");
 if(selectedChatMode!=="local"||localProfileKey()!==owner)throw Error("本机模式已切换");
 localProfile=owner;localSession=module.createLocalChatSession({owner});return localSession;
}
async function getLocalRunner(key=localChoice){
 if(!localDevicePossible())throw Error("当前浏览器缺少本地 WASM 或缓存支持");
 if(key==="kokoro"){
  if(!navigator.serviceWorker)throw Error("当前浏览器不支持本机语音缓存");
  if(!localTTSRunner){const {createLocalRunner}=await import("/local-models/v4/runner.mjs");localTTSRunner=createLocalRunner({makeWorker:()=>new Worker("/local-models/v4/worker.mjs?tool=chat-tts&rev=download2",{type:"module"}),allowed:["kokoro"],idleMs:30000,timeoutMs:3600000})}
  localRunner?.release();localOCRRunner?.release();localGGUFRunner?.release();return localTTSRunner;
 }
 localTTSRunner?.release();
 if(LOCAL_CHAT_MODELS.find(m=>m.id===key)?.gguf){
  if(!navigator.storage?.getDirectory)throw Error("当前设备不支持 GGUF 模型文件存储");
  if(!localGGUFRunner){const {createLocalRunner}=await import("/local-models/v4/runner.mjs");localGGUFRunner=createLocalRunner({makeWorker:()=>new Worker("/local-models/v4/gguf-worker.mjs?rev=mobileq4"+(localAppleMobile()?"&profile=apple-mobile":""),{type:"module"}),allowed:LOCAL_CHAT_MODELS.filter(m=>m.gguf).map(m=>m.id),idleMs:30000,timeoutMs:3600000})}
  localRunner?.release();localOCRRunner?.release();return localGGUFRunner;
 }
 localGGUFRunner?.release();
 if(key==="ocr"){
  if(!localOCRRunner){const {createLocalRunner}=await import("/local-models/v4/runner.mjs");localOCRRunner=createLocalRunner({makeWorker:()=>new Worker("/local-models/v4/worker.mjs?tool=chat-ocr&rev=download2",{type:"module"}),allowed:["ocr"],idleMs:30000,timeoutMs:3600000})}
  localRunner?.release();return localOCRRunner;
 }
 if(!localRunner){
  const {createLocalRunner}=await import("/local-models/v4/runner.mjs");
  localRunner=createLocalRunner({makeWorker:()=>new Worker("/local-models/v4/worker.mjs?tool=chat&rev=cpu1"+(localAppleMobile()?"&profile=apple-mobile":""),{type:"module"}),allowed:LOCAL_CHAT_MODELS.filter(m=>m.id!=="ocr"&&!m.gguf&&!m.tts).map(m=>m.id),idleMs:30000,timeoutMs:3600000});
 }
 localOCRRunner?.release();return localRunner;
}
function releaseLocalRunner(){localDownload?.abort();localRunner?.release();localOCRRunner?.release();localGGUFRunner?.release();localTTSRunner?.release();localRunner=localOCRRunner=localGGUFRunner=localTTSRunner=null}
function enableLocalMode(){
 if(S.busy||S.uploading)return;
 resetPublicSearchSelection();closeChatToolsPanel();closeQuickModels();stopMessageReader();stopDictation(true);if(voiceSession.active||voiceSession.opening)voiceStop();
 composerCatalogMode="local";
 if(selectedChatMode!=="local"){
  setChatModeScope("local");++modeSwitchSerial;modelPrefSync.versions.chat++;
  S.chatId=null;S.activeProjectId=null;S.code=false;S.composerMode="text";S.creativeMode=null;
  localChoice=String(readModelPref(localModePreferenceKey())||"");localThinking=readModelPref(localThinkingPreferenceKey())===true;
 }
 $("shell").classList.add("local-chat-mode");void prepareLocalOfflineShell();updateModelTitle();void initLocalSession().then(()=>{if(selectedChatMode==="local")renderHistory()}).catch(e=>flashError(humanError(e)));
}
function leaveLocalMode(){
 saveNormalDraft();cancelOpenedChatAnchor?.();++chatOpenEpoch;releaseLocalRunner();clearLocalPreviews();++localCatalogEpoch;$("localThinkingMode")?.remove();$("shell").classList.remove("local-chat-mode");writeModelPref("aigzt:local-offline-enabled",false);
 S.chatId=null;S.creativeMode=null;S.composerMode="text";
 localSession=null;localProfile=null;composerCatalogMode=null;
 $("messageList").replaceChildren();renderAttachments();showWelcome();
}
function renderLocalComposer(){
 const label=$("composerModelName");
 $("composerModelLine").hidden=S.freeToolsMode;label.hidden=false;label.textContent=localModel()?.name||"选择本地模型";
 $("composerCurrentMode").textContent="本地模式";label.title=label.textContent;
 $("composerPersonalDrawControls").hidden=true;$("composerCloudImageSize")?.remove();
 let think=$("localThinkingMode");
 const syncThinking=()=>{const supported=!!localModel()?.skills.includes("思考"),enabled=supported&&localThinking;think.hidden=!supported;think.textContent=enabled?"思考·开":"思考·关";think.setAttribute("aria-pressed",String(enabled));think.title=think.textContent;think.classList.toggle("active",enabled)};
 if(!think){think=node("button","composer-model-switch");think.id="localThinkingMode";think.type="button";think.addEventListener("click",event=>{event.stopPropagation();if(!localModel()?.skills.includes("思考"))return;localThinking=!localThinking;writeModelPref(localThinkingPreferenceKey(),localThinking);syncThinking()});label.after(think)}
 syncThinking();
 closeQuickModels();syncChatToolsBadge();
}
async function renderLocalModels(){
 const root=$("modelList");if(localDownload&&root.querySelector(".local-model-row[data-downloading]"))return;
 const epoch=++localCatalogEpoch;refreshChatModeUI();
 $("modelDialog").dataset.catalogScope="local";
 $("modelHallFilters").hidden=true;$("modelHallSelects").hidden=true;$("modelHallActions").hidden=true;$("modelSearchPanel").hidden=$("modelSearchToggle").getAttribute("aria-expanded")!=="true";
 $("modelSearchToggle").disabled=false;$("moreModels").hidden=true;$("modelCatalogRetry").hidden=true;$("providerAuthorization").hidden=true;$("customModelEditor").hidden=true;root.hidden=false;
 delete root.dataset.renderSignature;delete root.dataset.viewKey;root.replaceChildren();
 const cats=$("localModelFilters");cats.hidden=false;cats.replaceChildren();for(const name of ["全部","聊天","思考","识图","编程","翻译","语音","作图"]){
  const b=node("button","chip"+(name===localCatalogFilter?" active":""),name);b.type="button";b.setAttribute("aria-pressed",String(name===localCatalogFilter));b.addEventListener("click",()=>{if(localDownload)return;localCatalogFilter=name;$("modelScroll").scrollTop=0;void renderLocalModels()});cats.append(b)
 }
 const query=$("modelSearch").value.trim().toLowerCase();
 const candidates=LOCAL_CHAT_MODELS.filter(m=>(localCatalogFilter==="全部"||m.skills.includes(localCatalogFilter))&&(!query||[m.name,m.id,...m.skills].join(" ").toLowerCase().includes(query)));
 if(!candidates.length){root.append(node("p","hint",query?"未找到匹配模型":"暂无通过本地运行验证的模型"));return}
 const statusTasks=[];
 for(const m of candidates){
 const ready=localDevicePossible()&&(!m.gguf||!!navigator.storage?.getDirectory)&&(!m.tts||!!navigator.serviceWorker);
  const row=node("article","model-row local-model-row"+(localChoice===m.id?" selected":""));row.dataset.localModel=m.id;
  const brand=/qwen/i.test(m.name)?modelBrandMark("qwen"):m.llama?modelBrandMark("meta"):skillIconMark(m.tts?"volume-2":m.audio?"mic":m.ocr?"scan":m.vision?"image":"brain-circuit");brand.classList.add("model-brand-mark");
  const info=node("div","model-info"),line=node("div","model-compact-line");
  line.append(node("span","",(m.bytes/1000000).toFixed(1)+" MB"),node("span","model-compact-skills",m.skills.join(" / ")+(m.englishVision?" · 英文视觉模型":m.lowerMemory?" · 低内存":"")));
  if(m.llama){const licence=node("a","model-detail-link","Built with Llama · 许可");licence.href="/local-models/v4/LLAMA-3.2-LICENSE.txt";licence.target="_blank";licence.rel="noopener";line.append(licence)}
  const status=node("span","local-model-status",ready?"检查本机文件…":"此设备不支持所需本地推理");line.append(status);status.setAttribute("role","status");info.append(node("strong","model-name",m.name),line);row.append(brand,info);
  const progress=node("progress","local-download-progress");progress.max=100;progress.hidden=true;progress.setAttribute("aria-label",m.name+" 下载进度");row.append(progress);
  const mb=n=>(n/1000000).toFixed(1)+" MB";
  const showProgress=(p,phase)=>{progress.hidden=false;const valid=Number.isFinite(p.loaded)&&Number.isFinite(p.total)&&p.total>0;
   if(!valid){progress.removeAttribute("value");status.textContent=phase;return}
   const loaded=Math.max(0,Math.min(p.total,p.loaded)),percent=Math.floor(loaded/p.total*1000)/10;progress.value=percent;status.textContent=phase+" "+percent.toFixed(1)+"% · "+mb(loaded)+" / "+mb(p.total);
  };
  const controls=node("div","local-model-actions"),button=node("button","model-action","下载"),del=node("button","model-action","删除"),cancel=node("button","model-action","取消");
  cancel.hidden=true;button.disabled=del.disabled=true;for(const control of [button,del,cancel])control.type="button";controls.append(button,del,cancel);row.append(controls);root.append(row);
  const current=()=>epoch===localCatalogEpoch&&row.isConnected&&$("modelDialog").open&&composerCatalogMode==="local";
  const apply=value=>{if(!current())return;localModelStatus.set(m.id,value);progress.hidden=true;
   status.textContent=value.ready?(localVerifiedSessions.has(m.id)?"已在本机运行":"已缓存 · 设备实际运行待验证"):"未下载";
   if(!value.ready&&value.loaded)showProgress(value,value.needsVerify?"待本机校验":"已保存断点");
   if(m.id==="qwen3_06b"&&value.modelReady&&value.engineMissingBytes>0){progress.hidden=true;status.textContent="模型已保存 · 更新引擎 "+mb(value.engineMissingBytes)}
   if(localQwenTracked(m.id)&&value.ready&&localQwenRecoveryRequired(m.id))status.textContent="本机加载失败 · 文件保留";
   if(!value.ready&&value.downloadSupported===false)status.textContent="设备不支持安全的大文件保存";
   if(!value.ready&&localDownloadErrors.has(m.id))status.textContent+=" · "+localDownloadErrors.get(m.id);
   button.textContent=value.ready?(localQwenTracked(m.id)&&localQwenRecoveryRequired(m.id)?"重试":localChoice===m.id?"当前使用":"使用"):value.modelReady&&value.engineMissingBytes>0?"更新引擎":value.needsVerify?"校验文件":value.loaded?"继续下载":"下载";button.disabled=!ready||!value.ready&&value.downloadSupported===false;del.disabled=!value.loaded;};
  button.addEventListener("click",async()=>{
   if(localDownload||S.busy)return;
   if(localModelStatus.get(m.id)?.ready){
    if(localQwenTracked(m.id)&&localQwenRecoveryRequired(m.id)){if(!confirm("本机上次加载异常退出。重试只使用已保存文件，不会重新下载。"))return;writeModelPref(localQwenCrashKey(m.id),null)}
    ++localCatalogEpoch;releaseLocalRunner();localChoice=m.id;writeModelPref(localModePreferenceKey(),localChoice);updateModelTitle();hide("modelDialog");return;
   }
   if(!ready||localModelStatus.get(m.id)?.downloadSupported===false)return;
   if(m.id==="qwen3_06b"&&navigator.storage?.persist)void Promise.resolve().then(()=>navigator.storage.persist()).catch(()=>{});
   const ctl=localDownload=new AbortController();row.dataset.downloading="true";localDownloadErrors.delete(m.id);cancel.hidden=false;button.hidden=true;button.disabled=del.disabled=true;showProgress(localModelStatus.get(m.id)||{},"连接下载源…");
   try{
    await localStatusFlight?.catch(()=>{});ctl.signal.throwIfAborted();
    const runner=await getLocalRunner(m.id),value=await runner.run(m.id,{action:"download"},{signal:ctl.signal,onProgress:p=>{if(epoch===localCatalogEpoch&&row.isConnected&&composerCatalogMode==="local")showProgress(p,p.ready?"已保存":p.phase==="verify"?"本机校验":p.phase==="engine"?"下载引擎":p.phase==="saved"||p.loaded===p.total?"已接收 · 保存校验":"下载中")}});
    apply(value);
   }catch(e){const error=e.name==="AbortError"?"已取消 · 可继续下载":humanError(e);localDownloadErrors.set(m.id,error);if(current())status.textContent=error}
   finally{if(localDownload===ctl)localDownload=null;delete row.dataset.downloading;cancel.hidden=true;button.hidden=false;if(current())void renderLocalModels()}
  });
  cancel.addEventListener("click",()=>localDownload?.abort());
  del.addEventListener("click",async()=>{
   if(localDownload||S.busy||!confirm("删除此模型的本地权重？聊天记录不删除。"))return;
   try{const runner=await getLocalRunner(m.id);await runner.run(m.id,{action:"remove"});if(localQwenTracked(m.id))writeModelPref(localQwenCrashKey(m.id),null);if(m.id==="qwen3_06b_q4"){writeModelPref(localQwenQ4VerifiedKey(),null);localVerifiedSessions.delete(m.id)}releaseLocalRunner();if(localChoice===m.id){localChoice="";writeModelPref(localModePreferenceKey(),null);updateModelTitle()}void renderLocalModels()}catch(e){status.textContent=humanError(e)}
  });
  if(ready)statusTasks.push(async()=>{if(!current()||localDownload||S.busy)return;try{const runner=await getLocalRunner(m.id);if(current()&&!localDownload){const value=await runner.run(m.id,{action:"status"});if(!localDownload)apply(value)}}catch(e){if(current())status.textContent=humanError(e)}});
 }
 for(const load of statusTasks){if(epoch!==localCatalogEpoch||!$("modelDialog").open||localDownload||S.busy)return;const flight=localStatusFlight=load();try{await flight}finally{if(localStatusFlight===flight)localStatusFlight=null}}
}
function renderLocalHistory(){
 const list=$("history"),pinned=$("pinnedHistory");pinned.replaceChildren();pinned.hidden=true;$("pinHeading").hidden=true;list.replaceChildren();$("historyToggle").hidden=true;$("historyLegacy").hidden=true;$("navChat").hidden=true;$("historyHeading").textContent="本地记录";
 const rows=localProfile===localProfileKey()?localSession?.history()||[]:[];$("chatCount").textContent=String(rows.length||"");
 for(const item of rows){
  const row=node("div","history-row"+(S.chatId===item.id?" active":"")),button=node("button","history-select");
  button.type="button";button.append(iconSlot("message-circle"),node("span","history-title",item.title));button.addEventListener("click",()=>void openLocalChat(item.id));row.append(button);list.append(row);renderIcons(row);
 }
 if(!rows.length)list.append(node("div","hint","暂无本地记录"));
}
async function openLocalChat(id){
 if(S.busy||selectedChatMode!=="local")return;
 cancelOpenedChatAnchor?.();const owner=localProfileKey(),epoch=++chatOpenEpoch;
 const session=await initLocalSession(),chat=session.get(id);if(!chat||epoch!==chatOpenEpoch||selectedChatMode!=="local"||localProfileKey()!==owner||S.busy)return;
 S.chatId=id;S.attachments=[];renderAttachments();$("messageList").replaceChildren();hideWelcome();
 clearLocalPreviews();for(const m of chat.messages)appendLocalRecord(m);
 renderHistory();closeMenu();placeOpenedChatAtBottom(id,owner,epoch,true);
}
function localModelAnswer(record){
 const content=String(record.content||"");
 if(record.role!=="assistant"||!/^SmolVLM(?: |$)/.test(record.model||""))return content;
 for(const note of ["（本机翻译未成功；可选择 Qwen3-VL 2B 中文识图。）","（SmolVLM 主要输出英文；选择 Qwen3-VL 2B 中文识图，或下载 Qwen3 0.6B 用于本机翻译。）"]){
  const suffix="\n\n"+note;if(content.endsWith(suffix))return content.slice(0,-suffix.length);
 }
 return content;
}
function appendLocalRecord(record){
 const row=appendMessage(record.role,localModelAnswer(record),record.model||localModel()?.name,null,false,null,false,0,null,record.createdAt);
 if(record.attachmentId)void appendLocalAttachment(row,record);
 return row;
}
async function appendLocalAttachment(row,record){
 const owner=localProfileKey(),blob=await deviceMediaGet("local-chat:"+owner+":"+record.attachmentId);
 if(!blob||selectedChatMode!=="local"||localProfileKey()!==owner||!row.isConnected)return;
 const bubble=row.querySelector(".bubble"),url=URL.createObjectURL(blob);localPreviewUrls.add(url);
 if(blob.type.startsWith("audio/")){
  const player=node("audio","local-chat-audio");player.controls=true;player.preload="metadata";player.src=url;bubble.append(player);
  const link=node("a","outline","保存音频");link.href=url;link.download=record.attachmentName||"aigzt-voice.wav";bubble.append(link);
 }else if(blob.type.startsWith("image/")){
  const image=node("img","chat-generated-image");image.src=url;image.alt=record.attachmentName||"本机图片";bubble.append(image);
 }else{const link=node("a","outline",record.attachmentName||"本机附件");link.href=url;link.download=record.attachmentName||"attachment.txt";bubble.append(link)}
}
async function attachLocalChatFiles(files){
 if(S.busy||S.uploading)return;
 const m=localModel();if(!m){flashError("请先选择本地模型");return}
 if(files.length!==1||S.attachments.length){flashError("一次添加一个本地附件");return}
 const file=files[0];if(!file)return;
 S.uploading=true;try{
  const selected=m.vision?await normalizeImageAttachment(file):file;
  if(selectedChatMode!=="local")return;
  if(m.audio){if(!/^audio\//.test(selected.type))throw Error("请选择本机音频")}
  else if(m.vision){if(!nativeAttachmentImage(selected.type))throw Error("请选择本机图片")}
  else{const {readLocalTextFile}=await import("/local-models/v4/chat-files.mjs");await readLocalTextFile(selected)}
  S.attachments.push({id:crypto.randomUUID(),name:selected.name,type:selected.type,localFile:selected});renderAttachments();
 }catch(e){flashError(humanError(e))}
 finally{S.uploading=false}
}
async function sendLocalChat(regenerate=false){
 if(S.busy||S.uploading||dictationCapture||selectedChatMode!=="local")return;
 const m=localModel();if(!m){openModels(false,"local");return}
 const inputFile=S.attachments[0]?.localFile,prompt=$("prompt").value.trim()||(m.ocr&&inputFile?"提取图片文字":m.audio&&inputFile?"识别语音":m.vision&&inputFile?"详细描述图片":m.skills.includes("聊天")&&inputFile?"分析这份文件":m.tts&&inputFile?"朗读附件":"");
 if(!regenerate&&!prompt)return;
 if(!regenerate&&(m.ocr||m.audio)&&!inputFile){flashError(m.audio?"请添加本机音频":"请添加本机图片");return}
 const thinking=Boolean(m.skills.includes("思考")&&localThinking);
 cancelOpenedChatAnchor?.();const owner=localProfileKey(),epoch=++chatOpenEpoch;
 const run=beginComposerRun(S.user?.id),signal=run.controller.signal;
 let output="",reply=null,chat=null,usedModel=m.name,qwenRunStarted=false,preservedVisionOriginal=null,session=null;
 try{
  const runner=await getLocalRunner(m.id);session=await initLocalSession();signal.throwIfAborted();
  if(!m.vision&&!m.audio&&inputFile){const {supportsLocalTextFile}=await import("/local-models/v4/chat-files.mjs");if(!supportsLocalTextFile(inputFile))throw Error("此模型支持文本附件")}
  const state=await runner.run(m.id,{action:"status"},{signal});
  if(!state.ready)throw Error(m.id==="qwen3_06b"&&state.modelReady?"模型已保存，请在模型大厅更新引擎（"+(state.engineMissingBytes/1000000).toFixed(1)+" MB），无需重新下载模型":"请先完整下载模型");
  if(localQwenTracked(m.id)&&localQwenRecoveryRequired(m.id))throw Error("本机上次加载异常，已保留模型文件。请在模型大厅选择其他已缓存模型或手动重试。");
  chat=S.chatId?session.get(S.chatId):null;
  let image=inputFile,priorAttachment=null;
  if(!image&&m.vision&&!m.ocr&&chat&&!regenerate){priorAttachment=[...chat.messages].reverse().find(v=>v.role==="user"&&v.attachmentId);if(priorAttachment)image=await deviceMediaGet("local-chat:"+localProfileKey()+":"+priorAttachment.attachmentId)}
  if(!regenerate&&m.vision&&!image)throw Error("请添加本机图片");
  if(regenerate){
   if(!chat)throw Error("找不到原本机对话");chat=session.regenerate(chat.id);
   if(m.vision||m.audio){const prior=chat.messages.at(-1);image=prior.attachmentId&&await deviceMediaGet("local-chat:"+localProfileKey()+":"+prior.attachmentId);if(!image)throw Error("原图片不在本机，请重新选择")}
  }else{
   if(!chat){chat=session.create(m.id);S.chatId=chat.id}
   const record={role:"user",content:prompt};
   if(image){if(priorAttachment){record.attachmentId=priorAttachment.attachmentId;record.attachmentName=priorAttachment.attachmentName;record.attachmentType=priorAttachment.attachmentType}else{record.attachmentId=crypto.randomUUID();record.attachmentName=S.attachments[0]?.name||"附件";record.attachmentType=image.type;if(!await deviceMediaPut("local-chat:"+localProfileKey()+":"+record.attachmentId,image))throw Error("附件无法保存到本机")}}
   chat=session.append(chat.id,record);
   hideWelcome();appendLocalRecord(chat.messages.at(-1));setComposerDraft("");saveNormalDraft();S.attachments=[];renderAttachments();renderHistory();
  }
  reply=appendMessage("assistant","",m.name);setPortraitState(reply,"thinking");
  placeOpenedChatAtBottom(chat.id,owner,epoch,true);
  let input={messages:chat.messages.map(record=>({role:record.role,content:localModelAnswer(record)})),thinking,maxNewTokens:m.skills.includes("聊天")?(thinking||replyLevel==="long"?1024:replyLevel==="short"?128:256):m.vision&&!m.ocr?(replyLevel==="long"?768:replyLevel==="short"?256:512):128,...(image&&m.vision?{image}:{})};
  const visionQuestion=chat.messages.at(-1).content;
  const zhVision=m.vision&&!m.ocr&&(/\p{Script=Han}/u.test(visionQuestion)||!/[a-z]/i.test(visionQuestion))&&!/(?:用英文|英文回答|answer in English)/i.test(visionQuestion);
  if(m.vision&&!m.ocr){
   const last=input.messages.at(-1);
   const generic=/^(?:请)?(?:详细)?(?:描述|分析|识别|看看|看)(?:一下|这张|这个|这幅|该)*图片[。！!？?]?$/u.test(visionQuestion.trim());
   if(m.englishVision){
    last.content=(generic?"Describe this image in detail.":last.content)+"\nAnswer the actual question. For a general description, explain the main subjects, visible features, colors, actions and surroundings in complete sentences. Do not invent details.";
   }else if(zhVision)last.content+="\n请用中文回答。若是整体识图，请描述主体、外观、颜色、动作、环境及可见细节；只描述能从图片判断的信息。";
  }
  if(m.skills.includes("聊天")&&!m.vision){
   const {readLocalTextFile,supportsLocalTextFile}=await import("/local-models/v4/chat-files.mjs");
   input.messages=await Promise.all(chat.messages.map(async rec=>{
    let content=localModelAnswer(rec);
    if(rec.role==="user"&&rec.attachmentId){
     const blob=await deviceMediaGet("local-chat:"+localProfileKey()+":"+rec.attachmentId);
     if(blob){const file=new File([blob],rec.attachmentName||"attachment.txt",{type:blob.type});if(supportsLocalTextFile(file))content+="\n\n[本机附件: "+file.name+"]\n"+await readLocalTextFile(file)}
    }
    return {role:rec.role,content};
   }));
  }
  if(m.ocr)input={image};
  if(m.tts){await prepareLocalOfflineShell();if(!navigator.serviceWorker.controller)throw Error("本机语音缓存尚未就绪，请重新打开本地模式");let text=chat.messages.at(-1).content;const rec=chat.messages.at(-1);if(rec.attachmentId){const blob=await deviceMediaGet("local-chat:"+localProfileKey()+":"+rec.attachmentId);if(blob){const {readLocalTextFile}=await import("/local-models/v4/chat-files.mjs");text=await readLocalTextFile(new File([blob],rec.attachmentName||"attachment.txt",{type:blob.type}))}}input={text}}
  if(m.audio){
   const wav=await voiceAsWav(image),buffer=await wav.arrayBuffer(),view=new DataView(buffer),pcm=new Float32Array((buffer.byteLength-44)/2);
   if(pcm.length>480000)throw Error("请选择30秒以内的普通话录音");
   for(let i=0;i<pcm.length;i++)pcm[i]=view.getInt16(44+i*2,true)/32768;
   input={pcm,language:"zh"};
  }
  if(localQwenTracked(m.id)){qwenRunStarted=true;writeModelPref(localQwenCrashKey(m.id),{at:Date.now()})}
  const value=await runner.run(m.id,input,{signal,onProgress:p=>{
   if(p.phase==="model-loading")updateAssistantText(reply.querySelector(".bubble"),"加载本机模型…",false);
   if(p.phase==="text-inference")updateAssistantText(reply.querySelector(".bubble"),thinking?"本机思考中…":"本机回复中…",false);
   if(p.phase==="delta"){setPortraitState(reply,"speaking");output+=p.text;updateAssistantText(reply.querySelector(".bubble"),output,false)}
  }});
  if(localQwenTracked(m.id))writeModelPref(localQwenCrashKey(m.id),null);
  let attachment=null;
  if(m.tts){
   if(!(value.audio instanceof Blob)||value.audio.type!=="audio/wav")throw Error("本机语音生成失败");
   attachment={attachmentId:crypto.randomUUID(),attachmentName:"aigzt-voice.wav",attachmentType:"audio/wav"};
   if(!await deviceMediaPut("local-chat:"+localProfileKey()+":"+attachment.attachmentId,value.audio))throw Error("语音无法保存到本机");
   output="语音生成成功";
  }else {
   output=value.text;
   if(m.englishVision&&zhVision&&!/\p{Script=Han}/u.test(output)){
    const original=output;
    if(regenerate)session.replaceLastReply(chat.id,original,m.name);
    else session.append(chat.id,{role:"assistant",content:original,model:m.name});
    preservedVisionOriginal=original;
    const translator=await selectLocalVisionTranslator(signal);
    if(translator){
     try{
      writeModelPref(localQwenCrashKey(translator.key),{at:Date.now()});
      output="";setPortraitState(reply,"thinking");
      updateAssistantText(reply.querySelector(".bubble"),"本机翻译中…",false);
      const translated=await translator.runner.run(translator.key,{messages:[{role:"user",content:"将下面的英文视觉描述完整翻译为简体中文。保持原有细节，不增加信息，只返回译文：\n"+original}],thinking:false,maxNewTokens:512},{signal,onProgress:p=>{if(p.phase==="delta"){setPortraitState(reply,"speaking");output+=p.text;updateAssistantText(reply.querySelector(".bubble"),output,false)}}});
      if(!/\p{Script=Han}/u.test(translated.text))throw Error("本地翻译未返回中文");
      output=translated.text;usedModel=m.name+" + "+translator.name+"（翻译）";
     }catch(e){signal.throwIfAborted();output=original}finally{writeModelPref(localQwenCrashKey(translator.key),null)}
    }else output=original;
   }
  }
  localVerifiedSessions.add(m.id);
  if(m.id==="qwen3_06b_q4"&&typeof output==="string"&&output.trim())writeModelPref(localQwenQ4VerifiedKey(),true);
  if(preservedVisionOriginal!==null){
   if(output!==preservedVisionOriginal||usedModel!==m.name)session.replaceLastReply(chat.id,output,usedModel);
   if(regenerate)await openLocalChatAfterRun(session.get(chat.id));else{appendMessage("assistant",output,usedModel,reply);renderHistory()}
  }else if(regenerate){session.replaceLastReply(chat.id,output,usedModel,attachment);await openLocalChatAfterRun(session.get(chat.id))}
  else{session.append(chat.id,{role:"assistant",content:output,model:usedModel,...(attachment||{})});const row=appendMessage("assistant",output,usedModel,reply);if(attachment)await appendLocalAttachment(row,attachment);renderHistory()}
 }catch(e){
  if(preservedVisionOriginal!==null&&reply){if(regenerate)await openLocalChatAfterRun(session.get(chat.id));else{appendMessage("assistant",preservedVisionOriginal,m.name,reply);renderHistory()}}
  else if(reply){if(output){appendMessage("assistant",output,m.name,reply,true);if(!regenerate&&chat)localSession?.append(chat.id,{role:"assistant",content:output,model:m.name})}else reply.remove()}
  flashError(signal.aborted?"已停止本机生成":humanError(e))
 }finally{if(reply?.isConnected)setPortraitState(reply,"finished");if(qwenRunStarted)writeModelPref(localQwenCrashKey(m.id),null);finishComposerRun(run)}
}
async function openLocalChatAfterRun(chat){
 $("messageList").replaceChildren();
 clearLocalPreviews();for(const m of chat.messages)appendLocalRecord(m);
 renderHistory();
}
function appendLocalMessageActions(row,text){
 row.querySelector(":scope > .message-copy-bar")?.remove();
 if(!String(text).trim()){if(row.classList.contains("assistant")&&row.dataset.usedModel){const bar=node("div","message-copy-bar"),label=node("small","image-model-caption local-reply-model",row.dataset.usedModel);bar.append(label);row.append(bar)}return}
 const bar=node("div","message-copy-bar");
 bar.append(messageTool("copy","复制",b=>copyMessageText(text,b)),messageTool("download","下载",()=>messageDownload(row,text,"txt")));
 if(row.classList.contains("user"))bar.append(messageTool("square-pen","编辑消息",()=>{if(!S.busy)setComposerDraft(text)}));
 else{
  bar.append(messageTool("refresh-cw","重新生成",()=>{if(row!==$("messageList").lastElementChild){flashError("仅能重做本机最后一次回复");return}void sendLocalChat(true)}));
  if(/SmolVLM|Qwen3-VL/.test(row.dataset.usedModel||""))bar.append(messageTool("image","以此作图",()=>{if(S.busy||S.uploading)return;switchChatMode("auto");if((S.attachments.length||$("prompt").value.trim()&&$("prompt").value.trim()!==text)&&!confirm("自动模式有未发送的内容，是否替换为本次作图？"))return;S.attachments=[];renderAttachments();setComposerMode("image");setComposerDraft(text);saveNormalDraft();$("prompt").focus()}));
 }
 if(row.classList.contains("assistant")&&row.dataset.usedModel){const modelLabel=node("small","image-model-caption local-reply-model",row.dataset.usedModel);modelLabel.title=row.dataset.usedModel;bar.append(modelLabel)}
 appendMessageTime(bar,row);row.append(bar);
}

function switchChatMode(mode){
 if(S.busy||S.uploading)return;
 if(mode==="local"){enableLocalMode();return}
 if(selectedChatMode==="local"){leaveLocalMode();}
 resetPublicSearchSelection();
 if((mode!==selectedChatMode&&(selectedImageProvider==="prexzy"||selectedChatMode==="free"&&S.composerMode==="image"))||(mode!=="personal"&&["cloudinary","lightcanvas","anoman","grex","aicreate"].includes(selectedImageProvider)))setComposerMode("text");
 if(mode!==selectedChatMode){stopDictation(true);stopMessageReader();if(voiceSession.active||voiceSession.opening||voiceSession.reading||voiceSession.request)voiceStop()}
 closeChatToolsPanel();chatTools.repositoryConsent=false;
 if(mode!=="personal"){chatTools.agent="";chatTools.ids=[];}
 const serial=++modeSwitchSerial,owner=S.user?.id;
 modelPrefSync.versions.chat++;
 if(restoreSuccessfulMode(mode)||mode==="auto"){if(mode==="personal")void loadZSkyBinding();return;}
 void (async()=>{
  if(mode==="free")await loadCatalog();
  else await Promise.all([loadModelHistory(),S.connectionsLoaded?Promise.resolve():fetchConnections()]);
  if(serial!==modeSwitchSerial||S.user?.id!==owner||S.busy||selectedChatMode!==mode||S.model)return;
  restoreSuccessfulMode(mode);
 })();
}
function chatModeLabel(){return selectedChatMode==="local"?"本地模式":selectedChatMode==="auto"?"自动模式":selectedChatMode==="free"?"自由模式":"个人模式"}
function composerDisplayMode(){return S.composerMode==="image"?selectedImageProvider==="aicreate"?"AICreate 作图":selectedImageProvider==="cloudinary"?"Cloudinary 作图":selectedImageProvider==="lightcanvas"?"轻画 AI 作图":selectedImageProvider==="anoman"?"Anoman 作图":selectedImageProvider==="prexzy"?(selectedChatMode==="free"?"作图2":"Prexzy 作图"):selectedImageProvider==="grex"?"GrexLabs 英文作图":"作图":chatModeLabel()}
function refreshChatModeUI(){
 syncTextRouteFailures(selectedChatMode);
 const current=$("chatModeCurrent"),auto=$("chatAutoChoice"),mark=$("chatAutoMark"),manual=$("chatBoundChoice"),manualMark=$("chatBoundMark"),personal=$("chatPersonalChoice"),personalMark=$("chatPersonalMark");
 if(!current||!auto||!mark||!manual||!manualMark)return;
 const selected=chatModeLabel()==="自动模式";current.textContent=chatModeLabel();current.title=freeModeChoosing?"请选择模型":chatSelectedName();
 if($("composerCurrentMode"))$("composerCurrentMode").textContent=composerDisplayMode();
 for(const b of $("composerModeMenu")?.querySelectorAll("[data-chat-mode]")||[]){const active=b.dataset.chatMode===selectedChatMode;b.setAttribute("aria-pressed",String(active));b.classList.toggle("selected",active);const mark=b.querySelector(".composer-mode-mark");if(mark)mark.textContent=active?"✓":"";}
 auto.classList.toggle("selected",selected);auto.setAttribute("aria-pressed",String(selected));mark.textContent=selected?"✓":"";
 const free=selectedChatMode==="free",own=selectedChatMode==="personal";
 manual.classList.toggle("selected",free);manual.setAttribute("aria-pressed",String(free));manualMark.textContent=free?"✓":"";
 if(personal){personal.classList.toggle("selected",own);personal.setAttribute("aria-pressed",String(own));personalMark.textContent=own?"✓":"";}
 const local=$("chatLocalChoice");if(local){local.classList.toggle("selected",selectedChatMode==="local");local.setAttribute("aria-pressed",String(selectedChatMode==="local"));$("chatLocalMark").textContent=selectedChatMode==="local"?"✓":"";}
}
function chooseFreeChatMode(){
 $("chatModeMenu").open=false;freeModeChoosing=true;modelPrefSync.versions.chat++;S.query="";$("modelSearch").value="";activateSource("all");updateModelTitle();$("modelScroll").scrollTop=0;void loadCatalog();
}
function chatSelectedName(){
 if(selectedChatMode==="local")return localModel()?.name||"选择本地模型";
 if(freeModeChoosing)return "自由模式 · 选择模型";
 if(S.provider==="free")return S.model==="free:auto"?"自动模式":(S.modelTitle||S.model);
 const raw=String(S.modelTitle||S.model||"").trim(),label=raw.startsWith(S.provider+" · ")?raw.slice(S.provider.length+3):raw;
 return providerRouteLabel(S.provider)+" · "+providerLabel(S.provider)+" · "+(label||S.model);
}
function compactModelName(title,id,provider){
 if(provider==="site-kado"&&id==="kado")return "Kado";
 const clean=v=>String(v||"").trim().replace(/^free:or\//,"").replace(/^[^/]+\//,"").replace(/^\[free\]\s*/i,"").replace(/:free$/i,"");
 let label=String(title||id||"").trim().replace(/^([^·]+)\s*·\s*/,"").replace(/^\[free\]\s*/i,"").replace(/^(?:Google|OpenAI|Anthropic|Meta|Alibaba|Microsoft|Mistral AI|DeepSeek|Qwen)\s*:\s*/i,"");
 if(label.includes("/"))label=clean(label);
 label=label.replace(/\s*\((?:free|preview|experimental)\)\s*/ig," ").replace(/\s+(?:Instruct|Instruction Tuned|Preview|Experimental|Chat Model|Free Tier)\b/ig,"").replace(/\s+/g," ").trim();
 if(label.length>28){const short=clean(id).replace(/[-_]20\d{2}[-_]\d{2}[-_]\d{2}$/,"").replace(/[-_](?:instruct|preview|experimental)$/i,"").replace(/[-_]/g," ");if(short&&short.length<label.length)label=short;}
 return label||clean(id)||"选择模型";
}
function closeQuickModels(){const menu=$("composerQuickModels"),trigger=$("composerModelName");if(menu){menu.hidden=true;delete menu.dataset.quickScope;delete menu.dataset.quickOwner}if(trigger)trigger.setAttribute("aria-expanded","false")}
function positionQuickModels(){
 const menu=$("composerQuickModels"),trigger=$("composerModelName");if(!menu||menu.hidden||!trigger)return;
 const viewport=window.visualViewport,width=viewport?.width||window.innerWidth,height=viewport?.height||window.innerHeight;
 const left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0;
 const margin=Math.min(12,height/12);
 const style=getComputedStyle(menu);
 const safeTop=parseFloat(style.getPropertyValue("--quick-safe-top"))||0,safeBottom=parseFloat(style.getPropertyValue("--quick-safe-bottom"))||0;
 const firstY=Math.ceil(Math.max(top,safeTop)+margin),lastY=Math.floor(top+height-safeBottom-margin);
 const triggerY=Math.floor(trigger.getBoundingClientRect().top-6);
 // A transient iOS viewport offset can put the trigger outside the visible rectangle.
 const bottom=Math.min(lastY,triggerY>firstY?triggerY:lastY);
 const panelHeight=Math.max(1,Math.min(Math.round(height*2/3),bottom-firstY));
 const wide=window.matchMedia?.("(min-width:768px) and (min-height:560px), (min-width:901px) and (pointer:fine), (orientation:landscape) and (min-width:568px)").matches===true;
 const prompt=wide?$("prompt")?.getBoundingClientRect():null;
 const panelWidth=prompt?.width||Math.min(36*parseFloat(getComputedStyle(document.documentElement).fontSize),width-2*margin);
 menu.style.setProperty("--quick-model-x",(prompt?prompt.left:Math.round(left+(width-panelWidth)/2))+"px");
 menu.style.setProperty("--quick-model-y",Math.max(firstY,bottom-panelHeight)+"px");
 menu.style.setProperty("--quick-model-height",panelHeight+"px");
 menu.style.setProperty("--quick-model-width",Math.max(1,prompt?panelWidth:Math.round(panelWidth))+"px");
}
let quickModelPositionFrame=0;
function queueQuickModelPosition(){
 if(quickModelPositionFrame||$("composerQuickModels")?.hidden!==false)return;
 quickModelPositionFrame=requestAnimationFrame(()=>{quickModelPositionFrame=0;positionQuickModels()});
}
function modelAcceptsNativeImage(provider,model,entry=null){
 if(!model||model==="openrouter/free")return false;
 if(provider==="site-zai")return model==="glm-4.6v-flash"&&S.siteZaiModels?.some(m=>m.id===model&&m.inputImages===true);
 if(provider==="site-gemini")return S.siteGeminiModels?.some(m=>m.id===model&&m.inputImages===true)===true;
 if(provider==="novai_pro")return model==="glm-4.6v-flash";
 if(provider==="openrouter")return entry?.inputImages===true;
 if(provider==="doubao")return model==="doubao-seed-2-1-turbo-260628";
 if(provider==="deepseek")return deepVisionModel(model);
 if(provider==="groq")return model==="qwen/qwen3.8-27b";
 if(provider==="gemini")return model==="gemma-4-26b-a4b-it";
 if(typeof provider==="string"&&provider.startsWith("custom-")){
  const row=S.savedProviders?.[provider];
  return Boolean(row?.verified&&row.custom&&row.protocol==="openai"&&(/^https:\/\/api\.cloudflare\.com\/client\/v4\/accounts\/[a-f0-9]{32}\/ai\/v1$/.test(row.baseUrl)&&model==="@cf/google/gemma-4-26b-a4b-it"||row.baseUrl==="https://integrate.api.nvidia.com/v1"&&row.internalTest===true&&row.model===model&&model==="nvidia/nemotron-3-nano-omni-30b-a3b-reasoning"||row.baseUrl==="https://api.prod.adaptionlabs.ai/api/v1"&&row.model===model&&row.inputImages===true||row.baseUrl==="https://api.xkiro.com/v1"&&(Array.isArray(row.catalog)?row.catalog.some(m=>m.id===model&&m.inputImages===true):row.model===model&&model==="qwen/qwen3.5-flash:free")));
 }
 if(provider==="openai")return /^(?:gpt-4o(?:-mini)?|gpt-4\.1(?:-mini|-nano)?|gpt-5(?:-mini|-nano|-pro|\.(?:1|2|3|4|5|6)(?:-pro|-mini|-nano)?)?|gpt-6(?:-(?:astra|sol|luna)|\.[12]-(?:astra|sol|terra))|o3(?:-pro)?|o4-mini)(?:-20\d{2}-\d{2}-\d{2})?$/i.test(model);
 return false;
}
function dedicatedFreeVisionTurn({chatMode,provider,model,attachments,retry,continuation,video}){
 if(chatMode!=="free"||retry||continuation||video||!attachments.length||
    !attachments.every(a=>a.type?.startsWith("image/"))||modelAcceptsNativeImage(provider,model))return null;
 return [...(S.siteZaiModels||[]),S.siteModel].find(row=>row?.siteProvided===true&&row.free===true&&row.inputImages===true&&
   dedicatedFreeChoice(row.provider,row.id)&&quickModelRouteSelectable(row.provider)&&
   modelAcceptsNativeImage(row.provider,row.id,row)&&!unavailableChatModel(row.provider,row.id))||null;
}
function arrangeModelsByCapability(models){
 const vision=[],text=[],other=[];
 for(const m of models){
  if(m.type!=="text"){other.push(m);continue}
  if(modelAcceptsNativeImage(modelRoute(m),m.id,m)){vision.push(m);continue}
  text.push({m,score:modelCapability(m).score});
 }
 text.sort((a,b)=>b.score-a.score);
 return [...vision,...text.map(row=>row.m),...other];
}
function autoServiceLabel(m){return ({groq:"Groq",openrouter:"OpenRouter",huggingface:"Hugging Face",vexa:"Vexa",sleepyai:"SleepyAI",apisfreellm:"APIsFreeLLM"})[m.autoService]||(m.shared?"OpenRouter":"自动调度")}
function modelListStatus(m){
 const route=modelRoute(m),saved=S.savedProviders[route],site=route==="free"||route==="site-gemini"||m.siteProvided===true;
 const linked=m.siteProvided===true&&dedicatedFreeChoice(route,m.id)?connected(route)&&quickModelRouteSelectable(route):!site&&saved?.verified===true,usedAt=modelHealth(route,m.id).last;
 return {linked,usedAt,label:m.autoRoute?(m.unlisted?"不在当前目录":""):site?"站点线路":linked?(m.free===true&&m.catalogOnly&&!usedAt?"目录可选":"已连接"):saved?"待验证":"未连接"};
}
function modelStatusMatches(status,source){
 return source==="connected"?status.linked:source==="recent"?status.usedAt>0:true;
}
function modelsWithUsageHistory(scope,models){
 const known=new Set(models.map(m=>modelRoute(m)+"\0"+m.id)),rows=[...models];
 for(const [key,record] of Object.entries(modelHistoryRecords)){
  if(!record.success||known.has(key))continue;
  const [provider,id]=key.split("\0");
  if(!provider||!id||/^custom-[a-f0-9]{28}$/.test(provider)||retiredVideoModel(provider,id))continue;
  const row={id,name:id,provider,type:"text",free:provider==="free",unlisted:true};
  if(modelCatalogScope(row)===scope){rows.push(row);known.add(key)}
 }
 return rows;
}
function quickModelRouteSelectable(provider){if(provider==="site-kado")return connected(provider);if(provider==="site-grex")return connected(provider);if(provider==="site-aether"||provider==="site-aion"||provider==="site-ovh")return connected(provider);return provider==="site-zai"?Boolean(S.siteZaiModels?.length):provider!=="site-gemini"||S.siteModel?.provider===provider&&geminiRouteAccepted()}
function quickModelRank({vision,favorite,last}){return vision?(favorite?0:1):last>0?2:3}
function personalQuickModelEligible({m,route,saved,status,blocked,health,boundModels}){
 if(saved?.verified!==true||!status.linked||blocked||health.recentFailure||m.siteProvided||route==="free"||route==="replicate"||saved.personalHfImage)return false;
 if(m.type!=="text"&&!(m.custom===true&&m.type==="image"&&m.outputImages===true))return false;
 if(status.usedAt>0)return true;
 if(saved.custom)return saved.model===m.id;
 if(route==="novai_pro"&&["glm-4.7-flash","glm-4.1v-thinking-flash","glm-4.6v-flash"].includes(m.id))return true;
 return !m.unlisted&&saved.model!==m.id&&boundModels?.some(item=>item.id===m.id&&item.catalogOnly!==true)===true;
}
function quickModelBadge(icon,title){
 const badge=iconSlot(icon);badge.classList.add("quick-model-badge");
 badge.title=title;badge.setAttribute("role","img");badge.setAttribute("aria-label",title);renderIcons(badge);return badge;
}
// Group by the actual credential route, never by the upstream model author's brand.
function fixedPersonalCatalogKind(saved){
 const base=saved?.baseUrl||"";
 return saved?.custom&&saved.verified?(base.startsWith("https://api.cloudflare.com/")?"cloudflare":base==="https://api.you.com/v1"?"you":""):"";
}
// Official Workers AI pricing list (2026-12-09): these models require paid billing.
const CF_PAID_ONLY_MODELS=new Set(["@cf/moonshotai/kimi-k2.6","@cf/moonshotai/kimi-k2.7-code","@cf/zai-org/glm-5.2","@cf/zai-org/glm-5.3","@cf/zai-org/glm-5.3-flash","@cf/deepseek-ai/deepseek-v4-flash-0731","@cf/deepseek-ai/deepseek-v4.1-flash-1017","@cf/deepseek-ai/deepseek-v4-pro-0813","@cf/thinkingmachines/inkling-2-small"]);
function cloudflarePaidOnly(provider,model){return !!S.savedProviders?.[provider]?.baseUrl?.startsWith("https://api.cloudflare.com/")&&CF_PAID_ONLY_MODELS.has(model)}
const CF_KLEIN_4B="@cf/black-forest-labs/flux-2-klein-4b";
const CF_IMAGE_TIERS=Object.freeze({
 [CF_KLEIN_4B]:{label:"FLUX.2 Klein 4B",cost:"1024×1024，估算 104.2 Neurons；超出免费额度约 $0.00115/张",max:1920,maxCost:"1920×1920，估算 416.8 Neurons；超出免费额度约 $0.00459/张"},
 "@cf/black-forest-labs/flux-1-schnell":{label:"极速 · FLUX.1 Schnell",cost:"按原分辨率和 4 步计费"},
 "@cf/leonardo/lucid-origin":{label:"高清 · Leonardo Lucid Origin",cost:"1024×1024，28 步，估算 2,880 Neurons；超出免费额度约 $0.0317/张",max:2500,maxCost:"2500×2500，28 步，估算 16,236 Neurons；全量计费约 $0.1786/张"},
 "@cf/black-forest-labs/flux-2-dev":{label:"精细 · FLUX.2 Dev",cost:"1024×1024，25 步，估算 3,750 Neurons；超出免费额度约 $0.0413/张",max:1920,maxCost:"1920×1920，25 步，估算 15,000 Neurons；全量计费约 $0.165/张"}
});
async function readCloudflareImagePlan(payload){
 try{
  const data=await api("/api/connections/custom",{...payload,action:"image-plan"},5200);
  return data?.plan==="free"?"free":"unknown";
 }catch{return "unknown"}
}
function confirmCloudflareImage(model,action="生成",size){
 const option=CF_IMAGE_TIERS[model];
 return Boolean(option&&window.confirm(option.label+"\n"+(size==="max"?option.maxCost:option.cost)+"\n仅使用你绑定的 Cloudflare 账号，剩余额度以 Cloudflare 为准。确认"+action+"一张？"));
}
function cloudflareCatalogImage(provider,model){
 return fixedPersonalCatalogKind(S.savedProviders?.[provider])==="cloudflare"&&Object.hasOwn(CF_IMAGE_TIERS,model);
}
const QUICK_MODEL_FAMILIES=[["gpt","GPT",/gpt|(?:^|\/)openai\/|(?:^|\/)o[1-9](?:[-_]|$)/i,"openai"],["claude","Claude",/claude|anthropic/i,"claude"],["gemini","Gemini",/gemini|google\//i,"gemini"],["grok","Grok",/grok|x-ai\//i,"grok"],["deepseek","DeepSeek",/deepseek/i,"deepseek"],["qwen","千问",/qwen|tongyi|alibaba/i,"qwen"],["kimi","Kimi",/kimi|moonshot/i,"kimi"],["llama","Llama",/llama|meta-llama/i,""],["mimo","MiMo",/mimo|xiaomi/i,"xiaomi"],["glm","GLM",/glm|zhipu/i,"zhipu"],["minimax","MiniMax",/minimax/i,"minimax"],["mistral","Mistral",/mistral|mixtral/i,"mistral"],["doubao","豆包",/doubao|bytedance/i,"doubao"]];
function quickModelFamily(m,id){
 const family=QUICK_MODEL_FAMILIES.find(x=>x[0]===id);
 return Boolean(family&&(family[2].test([m.id,m.name,m.author].filter(Boolean).join(" "))||family[3]&&modelRoute(m)===family[3]));
}
function quickProviderCategory(m){
 const route=modelRoute(m),saved=S.savedProviders?.[route],base=saved?.baseUrl||"";
 if(saved?.custom&&base.startsWith("https://api.cloudflare.com/"))return {key:"fixed:cloudflare",label:"Cloudflare"};
 if(saved?.custom&&base==="https://api.you.com/v1")return {key:"fixed:you",label:"You.com"};
 if(saved?.custom&&base)return {key:"custom:"+base,label:providerLabel(route)};
 return {key:route,label:providerLabel(route)};
}
// Current means the selected model's actual route and family, not a one-row selection.
function currentQuickModelGroup(current,m){
 const route=modelRoute(current),other=modelRoute(m);
 if(!route||!current.id)return false;
 const saved=S.savedProviders?.[route];
 if(fixedPersonalCatalogKind(saved)){
  const candidate=S.savedProviders?.[other];
  return Boolean(candidate?.verified&&candidate.baseUrl===saved.baseUrl&&fixedPersonalCatalogKind(candidate)===fixedPersonalCatalogKind(saved));
 }
 if(route!==other)return false;
 // Direct official providers own their full catalog. Aggregators narrow to the selected model's family.
 if(!["openrouter","groq","cerebras","novai","novai_pro","siliconflow"].includes(route))return true;
 const family=QUICK_MODEL_FAMILIES.find(x=>quickModelFamily(current,x[0]));
 if(family)return quickModelFamily(m,family[0]);
 const author=String(current.id).split("/")[0];
 return current.id.includes("/")?String(m.id).startsWith(author+"/"):m.id===current.id;
}
// Display preferences only: keep actual routes and selection untouched.
function quickModelPinsKey(scope,owner){return "aigzt:quick-model-pins:v1:"+JSON.stringify([owner,scope])}
function readQuickModelPins(scope,owner){
 try{
  const keys=JSON.parse(localStorage.getItem(quickModelPinsKey(scope,owner))||"[]");
  return new Set(Array.isArray(keys)?keys.filter(key=>typeof key==="string"):[]);
 }catch{return new Set()}
}
function setModelPinned(scope,owner,key,pinned){
 const pins=readQuickModelPins(scope,owner);
 if(pinned)pins.add(key);else pins.delete(key);
 localStorage.setItem(quickModelPinsKey(scope,owner),JSON.stringify([...pins]));
}
function rankPinnedModels(rows,pins,key){
 return [...rows.filter(row=>pins.has(key(row))),...rows.filter(row=>!pins.has(key(row)))];
}
function showHallModelPin(item,scope,owner,pins){
 const key=modelRoute(item)+"\0"+item.id,pinned=pins.has(key),pin=node("button","model-pin");
 pin.type="button";pin.dataset.modelPin=key;
 pin.setAttribute("aria-pressed",String(pinned));
 pin.title=pinned?"取消置顶":"置顶";pin.setAttribute("aria-label",pin.title+" "+(item.name||item.id));
 pin.append(iconSlot("pin"));renderIcons(pin);
 pin.addEventListener("click",()=>{
  if((composerCatalogMode||selectedChatMode)!==scope||String(S.user?.id||"")!==owner)return;
  try{setModelPinned(scope,owner,key,!pinned)}
  catch{window.alert("置顶未保存，请检查浏览器存储权限。");return}
  renderModels();
  const replacement=[...$("modelList").querySelectorAll("[data-model-pin]")].find(el=>el.dataset.modelPin===key);
  replacement?.focus({preventScroll:true});
 });
 return pin;
}
function renderQuickModels(){
 const menu=$("composerQuickModels");if(!menu||menu.hidden)return;
 const scope=selectedChatMode,owner=String(S.user?.id||"");
 if(menu.dataset.quickScope!==undefined){
  if(menu.dataset.quickScope!==scope||menu.dataset.quickOwner!==owner)closeQuickModels();
  return;
 }
 menu.dataset.quickScope=scope;menu.dataset.quickOwner=owner;
 ensureModelHistory();
 function collectRanked(){
 const catalog=scope==="free"?dedicatedFreeAvailableModels():allModels().filter(m=>(m.type==="text"||scope==="personal"&&m.custom===true&&m.type==="image"&&m.outputImages===true)&&modelCatalogScope(m)===scope);
 if(S.provider&&S.model&&scope==="personal"&&quickModelRouteSelectable(S.provider)&&modeModelAllowed(S.provider,S.model)&&!catalog.some(m=>modelRoute(m)===S.provider&&m.id===S.model))catalog.unshift({provider:S.provider,id:S.model,name:S.modelTitle,type:"text"});
 const favorites=new Set(readFavorites("models").map(item=>item.key)),seen=new Set();
 const ranked=[];
 for(const m of scope==="free"?catalog:modelsWithUsageHistory(scope,catalog)){
  const route=modelRoute(m),key=route+"\0"+m.id;
  if(seen.has(key))continue;
  const blocked=unavailableChatModel(route,m.id),status=modelListStatus(m),selectable=!m.unlisted&&quickModelRouteSelectable(modelRoute(m))&&route!=="free"&&route!=="replicate"&&connected(route)&&!blocked;
  if(scope==="personal"&&!personalQuickModelEligible({m,route,saved:S.savedProviders[route],status,blocked,health:modelHealth(route,m.id),boundModels:S.connected[route]}))continue;
  if(scope!=="personal"&&!selectable)continue;
  seen.add(key);
  const vision=modelAcceptsNativeImage(route,m.id,m),favorite=favorites.has(modelFavoriteKey(m)),last=status.usedAt;
  ranked.push({m,vision,favorite,status,selectable:scope==="personal"?true:selectable,category:quickProviderCategory(m),group:quickModelRank({vision,favorite,last}),score:modelCapability(m).score,key});
 }
 ranked.sort((a,b)=>(scope==="personal"?(Number(modelIsSelected(b.m))-Number(modelIsSelected(a.m))||b.status.usedAt-a.status.usedAt||Number(b.favorite)-Number(a.favorite)):0)||a.group-b.group||b.score-a.score||(a.key<b.key?-1:a.key>b.key?1:0));
 return ranked;
 }
 let ranked=collectRanked();const pins=readQuickModelPins(scope,owner);
 positionQuickModels();
 const header=node("div","quick-model-header"),categories=node("div","quick-model-categories");categories.setAttribute("role","group");categories.setAttribute("aria-label","模型系列与服务商分类");
 const filters=node("div","quick-model-filters");filters.setAttribute("role","group");filters.setAttribute("aria-label","模型筛选");
 const list=node("div","quick-model-list");
 const view=[["pinned","置顶"],["current","当前模型"],["favorites","收藏模型"],["recent","使用历史"],["connected","已连接模型"],["all","全部模型"]],tabs=new Map(),providerTabs=new Map();
 let activeProvider="",activeSource="all",categoryNotice="";
 const current=()=>ranked.find(x=>modelRoute(x.m)===S.provider&&x.m.id===S.model)?.m||{provider:S.provider,id:S.model,name:S.modelTitle};
 function showRows(source){
  activeSource=source;categories.hidden=source==="current"||source==="pinned"||providerTabs.size===0;
  for(const [key,tab] of tabs)tab.setAttribute("aria-pressed",String(key===source));
  for(const [key,tab] of providerTabs)tab.setAttribute("aria-pressed",String(key===activeProvider));
  const options=[];
  let ordered=scope!=="personal"&&source==="current"?[...ranked].sort((a,b)=>Number(modelIsSelected(b.m))-Number(modelIsSelected(a.m))):ranked;
  if(source==="all"||source==="connected")ordered=rankPinnedModels(ordered,pins,row=>row.key);
  for(const {m,vision,favorite,status,selectable,category,key} of ordered){
   const pinned=pins.has(key);
   if(source==="pinned"&&!pinned)continue;
   if(activeProvider&&(activeProvider.startsWith("family:")?!quickModelFamily(m,activeProvider.slice(7)):activeProvider!==category.key))continue;
   if(source==="current"&&!currentQuickModelGroup(current(),m)||source==="favorites"&&!favorite||!modelStatusMatches(status,source))continue;
   const button=node("button","quick-model-option");button.type="button";button.disabled=!selectable;
   const selected=modelIsSelected(m);button.setAttribute("aria-pressed",String(selected));button.classList.toggle("selected",selected);
   const label=node("span","quick-model-label");
   const display=scope==="auto"?m.id:(m.name||m.id);
   const name=node("span","",display);name.title=m.id;
   const subtitle=scope==="personal"?providerLabel(modelRoute(m)):[providerLabel(modelRoute(m)),m.catalogOnly&&status.linked?"账号已连接 · 模型待验证":status.label,m.custom&&m.outputImages?"文生图":"",status.usedAt?"已用过":"",!selectable&&(status.linked||m.provider==="site-gemini")?"暂不可选":""].filter(Boolean).join(" · ");
   label.append(name,node("small","quick-model-meta",subtitle));
   button.append(modelLogo(m),label,node("span","composer-mode-mark",selected?"✓":""));
   const badges=node("span","quick-model-badges");
   if(favorite)badges.append(quickModelBadge("star","已收藏"));
   if(status.usedAt>0)badges.append(quickModelBadge("history","已成功使用"));
   if(vision)badges.append(quickModelBadge("scan","支持识图"));
   if(scope==="personal"&&m.custom&&m.outputImages)badges.append(quickModelBadge("image","文生图"));
   if(badges.children.length)button.append(badges);
   button.addEventListener("click",()=>{if(S.busy||selectedChatMode!==scope||String(S.user?.id||"")!==owner)return;closeQuickModels();composerCatalogMode=scope;setModel(m)});
   options.push(button);
  }
  if(categoryNotice&&scope!=="personal")options.unshift(node("p","quick-model-empty",categoryNotice));
  if(scope==="personal"){list.title=categoryNotice;list.setAttribute("aria-description",categoryNotice)}
  list.replaceChildren(...(options.length?options:[node("p","quick-model-empty",source==="pinned"?"暂无可用的置顶模型":source==="current"?"暂无当前模型":source==="favorites"?"暂无收藏模型":activeProvider?"该分类暂无符合条件的模型":source==="connected"?(scope==="personal"?"暂无可用的已绑定模型":"本模式暂无已连接模型"):source==="recent"?"暂无成功使用记录":"暂无可选模型")]));
  menu.scrollTop=0;
 }
 function refreshQuickDirectory(route,source,categoryKey,loadPublic=false){
  if(scope!=="auto"||typeof refreshConnectedModelCatalog!=="function")return;
  const update=async()=>{
   let result;
   if(route&&S.savedProviders?.[route]?.verified&&route!=="openrouter")result=await refreshConnectedModelCatalog(route,true);
   if(loadPublic&&S.savedProviders?.openrouter?.verified&&typeof loadCatalog==="function"&&typeof catalogRefreshAt==="number"&&Date.now()-catalogRefreshAt>=15*60000)await loadCatalog();
   return result;
  };
  void update().then(result=>{
   if(menu.hidden||menu.dataset.quickOwner!==owner||menu.dataset.quickScope!==scope||activeSource!==source||activeProvider!==categoryKey)return;
   categoryNotice=result?.error?"目录暂不可用："+result.error:result?.partial?"服务商目录仅返回部分模型；已显示实际收到的 ID":"";
   ranked=collectRanked();renderProviderTabs();showRows(activeSource);
  });
 }
 function selectSource(key){
  activeProvider="";categoryNotice="";showRows(key);
  if(key==="current"&&S.provider&&S.model)refreshQuickDirectory(S.provider,key,"",S.provider==="openrouter");
 }
 for(const [key,label] of view){
  const tab=node("button","quick-model-filter",label);tab.type="button";tab.addEventListener("click",()=>selectSource(key));tabs.set(key,tab);filters.append(tab);
 }
 function renderProviderTabs(){
 const providers=new Map(ranked.map(row=>[row.category.key,row.category.label]));
 const families=QUICK_MODEL_FAMILIES.filter(([id])=>ranked.some(({m})=>quickModelFamily(m,id)));
 const familyLabels=new Set(families.map(x=>x[1]));
 const providerViews=[...families.map(([id,label])=>["family:"+id,label]),...[...providers].sort((a,b)=>a[1].localeCompare(b[1],"zh-CN")).map(([key,label])=>[key,familyLabels.has(label)?label+" 直连":label])];
 if(activeProvider&&!providerViews.some(([key])=>key===activeProvider))activeProvider="";
 if(providerViews.length===providerTabs.size&&providerViews.every(([key,label])=>providerTabs.get(key)?.textContent===label))return;
 providerTabs.clear();categories.replaceChildren();
 for(const [key,label] of providerViews){
  const tab=node("button","quick-model-category",label);tab.type="button";
  tab.addEventListener("click",()=>{
   activeProvider=activeProvider===key?"":key;categoryNotice="";showRows(activeSource);
   if(!activeProvider||activeSource==="current"||activeSource==="favorites"||activeSource==="recent")return;
   const family=key.startsWith("family:")?QUICK_MODEL_FAMILIES.find(x=>x[0]===key.slice(7)):null;
   const route=family?family[3]:key.startsWith("fixed:")||key.startsWith("custom:")?Object.keys(S.savedProviders||{}).sort().find(p=>quickProviderCategory({provider:p}).key===key&&S.savedProviders[p]?.verified):key;
   refreshQuickDirectory(route,activeSource,key,Boolean(family)||route==="openrouter");
  });providerTabs.set(key,tab);categories.append(tab);
 }
 }
 renderProviderTabs();
 header.append(filters,categories);menu.replaceChildren(header,list);
 selectSource(ranked.some(row=>pins.has(row.key))?"pinned":scope==="personal"?"connected":scope==="free"?"all":S.provider&&S.model?"current":"all");
 if(scope==="personal"&&!S.connectionsLoaded&&owner)void fetchConnections().then(ok=>{
  if(!ok||!header.isConnected||menu.hidden||selectedChatMode!==scope||String(S.user?.id||"")!==owner)return;
  delete menu.dataset.quickScope;renderQuickModels();
 });
}
const personalDrawSettingFields={model:"composerPersonalDrawModel",ratio:"composerPersonalHfRatio",style:"composerPersonalHfStyle"};
function personalDrawSettingsLabel(ratio){
 return ratio&&!ratio.hidden&&ratio.value?ratio.value:"";
}
function syncPersonalDrawMenu(){
 const controls=$("composerPersonalDrawControls"),panel=$("personalDrawSettingsPanel");
 if(controls.hidden){closePersonalDrawSettings();return}
 const label=personalDrawSettingsLabel($("composerPersonalHfRatio"));
 $("personalDrawSettingsLabel").textContent=label;
 $("personalDrawSettingsToggle").setAttribute("aria-label",label?"图片设置，当前比例："+label:"图片设置");

 if(!panel.hidden)renderPersonalDrawOptions();
}
function renderPersonalDrawOptions(){
 const panel=$("personalDrawSettingsPanel");
 for(const column of panel.querySelectorAll("[data-draw-setting]")){
  const setting=column.dataset.drawSetting,options=column.querySelector("[data-draw-list]"),select=$(personalDrawSettingFields[setting]);
  const items=select&&!select.hidden?Array.from(select.options).filter(item=>!item.disabled):[];
  const hfTasks=setting==="model"&&selectedChatMode==="personal"&&S.savedProviders[personalReplyDrawProvider("personal",true)]?.personalHfImage;
  const signature=JSON.stringify([items.map(item=>[item.value,item.textContent]),Boolean(hfTasks)]);
  if(options.dataset.signature!==signature){
   const top=options.scrollTop;options.replaceChildren();options.dataset.signature=signature;
   if(!items.length)options.append(node("p","personal-draw-unavailable",setting==="ratio"?"模型默认":"暂无选项"));
   for(const item of items){
    const button=node("button","",item.textContent);button.type="button";button.dataset.value=item.value;
    const check=node("span","","✓");check.setAttribute("aria-hidden","true");button.append(check);
    button.addEventListener("click",()=>{
     const current=$(personalDrawSettingFields[setting]);
     if(!current||current.hidden||!Array.from(current.options).some(o=>!o.disabled&&o.value===item.value))return;
     current.value=item.value;current.dispatchEvent(new Event("change",{bubbles:true}));syncPersonalDrawMenu();
    });
    options.append(button);
   }
   if(hfTasks){
    options.append(node("p","personal-draw-task-label","用途"));
    for(const task of ["文生图","图生图","文生视频","图生视频","首尾帧视频","视频转视频"]){
     const button=node("button","",task);button.type="button";
     button.onclick=()=>{
      if(selectedChatMode!=="personal"||S.busy||S.uploading)return;
      closePersonalDrawSettings();
      const input=$("prompt"),value=input.value.replace(/^(?:文生图|图生图|文生视频|图生视频|首尾帧视频|视频转视频)[：:]\s*/,"");
      if(S.composerMode==="image")restoreChatInputMode();
      input.value=task+"："+value;input.dispatchEvent(new Event("input",{bubbles:true}));input.focus();
     };
     options.append(button);
    }
   }
   options.scrollTop=top;
  }
  for(const button of options.querySelectorAll("button[data-value]")){
   const selected=Boolean(select&&!select.hidden&&button.dataset.value===select.value);
   button.setAttribute("aria-pressed",String(selected));button.querySelector("span").style.visibility=selected?"visible":"hidden";
  }
 }
}
function closePersonalDrawSettings(returnFocus=false){
 const panel=$("personalDrawSettingsPanel"),toggle=$("personalDrawSettingsToggle");
 if(!panel||panel.hidden)return;
 panel.hidden=true;toggle.setAttribute("aria-expanded","false");
 if(returnFocus)toggle.focus({preventScroll:true});
}
function wirePersonalDrawSettings(){
 const controls=$("composerPersonalDrawControls"),panel=$("personalDrawSettingsPanel"),toggle=$("personalDrawSettingsToggle");
 toggle.addEventListener("click",()=>{
  if(!panel.hidden){closePersonalDrawSettings();return}
  closeQuickModels();panel.hidden=false;toggle.setAttribute("aria-expanded","true");syncPersonalDrawMenu();
 });
 document.addEventListener("pointerdown",event=>{if(!controls.contains(event.target))closePersonalDrawSettings()});
 controls.addEventListener("keydown",event=>{if(event.key==="Escape"&&!panel.hidden){event.preventDefault();event.stopPropagation();closePersonalDrawSettings(true)}});
}
function selectPersonalDrawAccount(id,owner){
 if(S.user?.id!==owner||!personalDrawAccounts().some(([key])=>key===id))return;
 if(id==="site-image:aicreate"){chooseAICreateDraw();return}
 writeModelPref("aigzt:personal-draw-model:"+owner,id);selectedImageProvider="free";
 if(personalSiteDrawChoice(id)||cloudflareCatalogImage(id,S.savedProviders?.[id]?.model)){
  setComposerMode("image");return;
 }
 updateComposerModel();
}
function updateComposerModel(){
 if(selectedChatMode==="local"){renderLocalComposer();return}
 syncWorkAnimation();syncWorkHandoffActions();syncChatContinuationActions();
 const line=$("composerModelLine"),name=$("composerModelName"),switcher=$("composerSwitchModel"),drawControls=$("composerPersonalDrawControls");
 if(!line||!name||!switcher)return;
 line.hidden=S.freeToolsMode;
 const active=chatTools.agent==="manus"&&selectedChatMode==="personal"?"Manus Lite":selectedChatMode==="auto"?"":String(S.modelTitle||S.model||"").trim();
 const label=chatTools.agent==="manus"&&selectedChatMode==="personal"?"Manus Lite":active?compactModelName(active,S.model,S.provider):"选择模型";
 const geminiBlocked=selectedChatMode==="free"&&S.provider==="site-gemini"&&unavailableChatModel(S.provider,S.model);
 name.textContent=geminiBlocked?"Gemini 3.5 Flash-Lite 暂不可用":label;name.title=geminiBlocked?.message||active||"选择模型";
 const catalog=$("composerModelCatalog"),activeModel=active?allModels().find(m=>modelRoute(m)===S.provider&&m.id===S.model):null,brand=chatTools.agent==="manus"&&selectedChatMode==="personal"?"manus":active?modelBrand(activeModel||{provider:S.provider,id:S.model,name:active}):"free";
 if(catalog&&catalog.dataset.brandKey!==brand){setBrandSlot(catalog,modelBrandMark(brand),brand)}
 syncRepoBrand();
 name.hidden=selectedChatMode==="auto"||S.composerMode==="image";
 const imageTier=selectedChatMode==="personal"&&!name.hidden&&!chatTools.agent&&cloudflareCatalogImage(S.provider,S.model)?CF_IMAGE_TIERS[S.model]:null;
 let imageSize=$("composerCloudImageSize");
 if(imageTier?.max&&!line.hidden&&S.model===CF_KLEIN_4B){
  if(!imageSize){imageSize=node("select","composer-model-switch");imageSize.id="composerCloudImageSize";imageSize.setAttribute("aria-label","Cloudflare 原生分辨率");name.after(imageSize)}
  if(imageSize.dataset.model!==S.model){
   imageSize.dataset.model=S.model;
   const standard=node("option","","1024 × 1024");standard.value="standard";
   const largest=node("option","",imageTier.max+" × "+imageTier.max);largest.value="max";
   imageSize.replaceChildren(standard,largest);
  }
 }else imageSize?.remove();
 let hfRatio=$("composerPersonalHfRatio"),hfStyle=$("composerPersonalHfStyle");
 if(hfStyle&&hfStyle.dataset.owner!==S.user?.id){hfStyle.remove();hfStyle=null}
 if(hfRatio&&hfRatio.dataset.owner!==S.user?.id){hfRatio.remove();hfRatio=null}
 const drawOwner=S.user?.id||"",drawAccounts=selectedChatMode==="personal"&&drawOwner?personalDrawAccounts():[];
 const showDrawControls=!line.hidden&&drawAccounts.length>0;
 let drawPicker=$("composerPersonalDrawModel");
 if(drawPicker&&drawPicker.dataset.owner!==drawOwner){drawPicker.remove();drawPicker=null}
 if(showDrawControls&&!drawPicker){
  drawPicker=node("select","composer-model-switch");drawPicker.id="composerPersonalDrawModel";drawPicker.dataset.owner=drawOwner;
  drawPicker.setAttribute("aria-label","个人作图模型");
  drawPicker.addEventListener("change",()=>selectPersonalDrawAccount(drawPicker.value,drawOwner));
  $("personalDrawSettingsInputs").append(drawPicker);
 }
 const chosenDraw=personalReplyDrawProvider(selectedChatMode,true);
 if(drawPicker&&showDrawControls){
  const signature=JSON.stringify(drawAccounts.map(([id,item])=>[id,item.model,item.name]));
  if(drawPicker.dataset.signature!==signature){
   const placeholder=node("option","","选作图模型");placeholder.value="";placeholder.disabled=true;
   drawPicker.replaceChildren(placeholder,...drawAccounts.map(([id,item])=>{
    const label=item.siteImage?item.model:item.mediaKind?item.model+" · "+({image:"作图",edit:"改图",video:"视频"}[item.mediaKind]):item.personalHfImage?"Hugging Face · 作图 / 改图 / 视频":CF_IMAGE_TIERS[item.model].label;
    const opt=node("option","",drawAccounts.filter(([,x])=>x.model===item.model).length>1?label+" · "+(item.name?item.name+" ":"")+"账号 "+(drawAccounts.filter(([,x])=>x.model===item.model).findIndex(([key])=>key===id)+1):label);opt.value=id;return opt;
   }));
   drawPicker.dataset.signature=signature;
  }
  drawPicker.value=chosenDraw;drawPicker.title=drawPicker.selectedOptions[0]?.textContent||"选择作图模型";
 }

 drawControls.hidden=!showDrawControls;
 if(showDrawControls){
  if(!hfRatio){
   hfRatio=node("select","composer-model-switch");hfRatio.id="composerPersonalHfRatio";hfRatio.title="Z-Image Turbo · 回复作图比例";hfRatio.setAttribute("aria-label","回复作图比例");
   for(const ratio of PERSONAL_HF_IMAGE_RATIOS){const opt=node("option","",ratio);opt.value=ratio;hfRatio.append(opt)}
   const owner=String(S.user?.id||"");
   const stored=readModelPref("aigzt:hf-reply-draw-ratio:"+owner);
   hfRatio.value=PERSONAL_HF_IMAGE_RATIOS.includes(stored)?stored:"3:4";
   hfRatio.addEventListener("change",()=>{if(S.user?.id===owner&&Array.from(hfRatio.options).some(o=>o.value===hfRatio.value))writeModelPref("aigzt:hf-reply-draw-ratio:"+owner,hfRatio.value)});
   hfRatio.dataset.owner=owner;$("personalDrawSettingsInputs").append(hfRatio);
  }
  if(!hfStyle){
   hfStyle=node("select","composer-model-switch");hfStyle.id="composerPersonalHfStyle";hfStyle.title="回复作图摄影风格";hfStyle.setAttribute("aria-label","回复作图摄影风格");
   const original=node("option","","原风格");original.value="none";hfStyle.append(original);
   for(const style of $("drawStyle")?.querySelectorAll("button[data-value]")||[]){
    if(style.dataset.value==="none")continue;
    const opt=node("option","",style.textContent);opt.value=style.dataset.value;hfStyle.append(opt);
   }
   const owner=String(S.user?.id||""),pref="aigzt:hf-reply-draw-style:"+owner;
   const saved=readModelPref(pref);
   hfStyle.value=Array.from(hfStyle.options).some(x=>x.value===saved)?saved:"none";
   hfStyle.dataset.owner=owner;
   hfStyle.addEventListener("change",()=>{if(S.user?.id===owner)writeModelPref(pref,hfStyle.value)});
   hfRatio.after(hfStyle);
  }
  const siteDraw=personalSiteDrawChoice(chosenDraw),ratios=siteDraw?.ratios||PERSONAL_HF_IMAGE_RATIOS;
  const signature=ratios.join(",");
  if(hfRatio.dataset.ratios!==signature){
   const previous=readModelPref("aigzt:hf-reply-draw-ratio:"+drawOwner)||hfRatio.value;hfRatio.replaceChildren(...ratios.map(r=>{const opt=node("option","",r);opt.value=r;return opt}));
   hfRatio.value=ratios.includes(previous)?previous:ratios.includes("3:4")?"3:4":ratios[0];hfRatio.dataset.ratios=signature;
  }
  hfRatio.hidden=!!chosenDraw&&!siteDraw&&!S.savedProviders[chosenDraw]?.personalHfImage;
 }else{hfRatio?.remove();hfStyle?.remove();drawPicker?.remove()}
 syncPersonalDrawMenu();
 $("composerCurrentMode").textContent=composerDisplayMode();
 syncFreeDrawDefaultMarks();
 switcher.setAttribute("aria-label","切换模式");switcher.title="切换模式";
 if(line.hidden||name.hidden)closeQuickModels();else renderQuickModels();
 syncChatToolsBadge();void primeChatTools();
}
function updateModelTitle(){
 updateComposerModel();refreshChatModeUI();
}
let geminiConsentOwner="";
function geminiConsentKey(owner){return "aigzt:gemini-free:18plus-media-v2:"+owner}
function geminiRouteAccepted(){
 const owner=String(S.user?.id||"");if(!owner)return false;
 if(geminiConsentOwner===owner)return true;
 const key=geminiConsentKey(owner);
 try{if(localStorage.getItem(key)==="1"){geminiConsentOwner=owner;return true}}catch{}
 try{if(sessionStorage.getItem(key)==="1")return acceptGeminiRoute()}catch{}
 return false;
}
function acceptGeminiRoute(){
 const owner=String(S.user?.id||"");if(!owner)return false;
 geminiConsentOwner=owner;const key=geminiConsentKey(owner);
 try{localStorage.setItem(key,"1")}catch{}
 try{sessionStorage.setItem(key,"1")}catch{}
 return true;
}
function setModel(row){
 if(personalHfImageSelected(modelRoute(row),row.id)||cloudflarePaidOnly(modelRoute(row),row.id)||groqModerationModel(modelRoute(row),row.id))return;
 if(row.autoRoute||row.type==="video"||retiredVideoModel(row.provider,row.id)||catalogModeRestriction(row))return;
 if(row.provider==="replicate"){chooseReplicateImage();return}
 const route=row.availableWith==="openrouter-key"?"openrouter":row.provider;
 if(!quickModelRouteSelectable(route))return;
 if(unavailableChatModel(route,row.id)?.code==="MODEL_RETIRED"){flashError("该模型已下线");return}
 if(row.type!=="text"&&!(row.type==="image"&&(row.availableWith==="openrouter-key"||row.custom)&&row.outputImages)){
  if(row.type==="audio")return;
  freeModeChoosing=false;hide("modelDialog");
  if(row.type==="image"){setComposerMode("image");$("prompt").focus({preventScroll:true})}
  
  return;
 }
 setComposerMode("text");freeModeChoosing=false;chatModelPreferenceReady=true;
 // Models returned by the OpenRouter catalog must use OpenRouter authentication, not the model author's API.
 const via=row.availableWith==="openrouter-key"?"openrouter":row.provider;
 chatTools.agent="";chatTools.ids=[];chatTools.repositoryConsent=false;closeChatToolsPanel();syncChatToolsBadge();
 if(via==="free"){switchChatMode("auto");hide("modelDialog");return}
 modeSwitchSerial++;
 if(composerCatalogMode==="free"&&!dedicatedFreeChoice(via,row.id))return;
 setChatModeScope(dedicatedFreeChoice(via,row.id)?"free":"personal");
 S.provider=via;S.model=row.id;S.modelTitle=row.name||row.id;
 S.allowPaid=Boolean(S.savedProviders[via]?.consent);S.selectedFree=isFreeModel(via,S.model);
 rememberChatModelSelection();
 if(via!=="free"&&!connected(via)){
  updateModelTitle();$("manualModel").value="";openKeyPanel(via,"modelDialog");
  $("keyStatus").textContent="已选定 "+row.id+"，请保存该服务商 API Key";
  return;
 }
 if(S.savedProviders[via]&&!customProviderId(via))void api("/api/connections/"+via+"/selected",{model:row.id}).catch(e=>flashError(humanError(e)));
 updateModelTitle();hide("modelDialog");flashError("");
}

let viewportLayoutFrame=0,composerViewportBaseline=0,composerViewportWidth=0,installedStableWidth=0;
function composerViewportMetrics(height,offsetTop,baseline,focused,wasVisible){
 const h=Math.max(0,Math.round(height));
 const keyboardVisible=(focused||wasVisible)&&baseline-h>100;
 return {keyboardVisible,height:h,top:Math.max(0,Math.round(offsetTop||0))};
}
/* Use the real installed viewport rather than a potentially shorter dvh.
   Keyboard geometry remains owned by composerViewportMetrics. */
function installedViewportMetrics(inner,client,visual,offset,screenHeight){
 const values=[inner,client,visual+Math.max(0,offset||0)].filter(n=>Number.isFinite(n)&&n>0);
 const h=Math.round(Math.max(0,...values));
 const screen=Number(screenHeight);
 const missing=Number.isFinite(screen)&&screen>=h&&screen-h<160?Math.round(screen-h):0;
 // A standalone iOS window can report a shortened layout after keyboard dismissal.
 // Restore only a plausible portrait screen gap; never use an unrelated screen size.
 return {height:missing>0&&missing<=96?Math.round(screen):h,missing:0};
}
function stableInstalledHeight(previous,candidate,orientationChanged){
 return orientationChanged||!previous?candidate:Math.max(previous,candidate);
}
function syncMobileHeight(){
 // IM owns the parent visual viewport; an iframe must never independently pan it.
 if(document.documentElement.classList.contains("aigzt-im-embedded"))return;
 if(viewportLayoutFrame)return;
 viewportLayoutFrame=requestAnimationFrame(()=>{
  viewportLayoutFrame=0;
  const root=document.documentElement,vv=window.visualViewport,prompt=$("prompt"),area=$("composerArea");
  const focused=document.activeElement===prompt&&!area.hidden;
  const mobile=window.matchMedia("(max-width:900px)").matches;
  const width=Math.round(vv?.width||window.innerWidth),height=vv?.height||window.innerHeight;
  const previous=root.classList.contains("aigzt-keyboard-visible");
  if(!composerViewportBaseline||Math.abs(width-composerViewportWidth)>80){
   composerViewportBaseline=Math.max(height,window.innerHeight);
   composerViewportWidth=width;
  }
  if(!focused&&!previous)composerViewportBaseline=Math.max(height,window.innerHeight);
  const metrics=composerViewportMetrics(height,vv?.offsetTop||0,composerViewportBaseline,focused,previous);
  const active=mobile&&metrics.keyboardVisible&&(!document.querySelector("dialog[open]"))&&!area.hidden;
  if(previous!==active)root.classList.toggle("aigzt-keyboard-visible",active);
  if(active){
   if(root.style.getPropertyValue("--aigzt-visible-height")!==metrics.height+"px")root.style.setProperty("--aigzt-visible-height",metrics.height+"px");
   if(root.style.getPropertyValue("--aigzt-visible-top")!==metrics.top+"px")root.style.setProperty("--aigzt-visible-top",metrics.top+"px");
  }else{
   root.style.removeProperty("--aigzt-visible-height");
   root.style.removeProperty("--aigzt-visible-top");
   if(!focused)composerViewportBaseline=Math.max(height,window.innerHeight);
   if(root.classList.contains("aigzt-ios-pwa")&&!focused&&!metrics.keyboardVisible){
    // Exclude the CSS-controlled root height from viewport measurement.
    const pwa=installedViewportMetrics(window.innerHeight,0,height,0,window.screen?.height);
    const layoutWidth=Math.round(window.innerWidth),changed=installedStableWidth>0&&Math.abs(layoutWidth-installedStableWidth)>80;
    installedStableWidth=layoutWidth;
    const prior=parseInt(root.style.getPropertyValue("--aigzt-pwa-height"),10)||0;
    const stable=stableInstalledHeight(prior,pwa.height,changed);
    if(stable>0&&stable!==prior)root.style.setProperty("--aigzt-pwa-height",stable+"px");
   }
  }
  positionQuickModels();
 });
}


function restoreChatInputMode(){
 S.code=false;$("codeToggle").classList.remove("active");$("codeToggle").setAttribute("aria-pressed","false");
 setComposerMode("text");
}
let selectedImageProvider="free";
// Free drawing starts with the original route; only explicit user choices change it.
function freeDrawPreference(){
 const owner=S.user?.id;
 if(!owner)return "free";
 const value=readModelPref("aigzt:free-draw-provider:"+owner);
 return value==="prexzy"?"prexzy":"free";
}
function syncFreeDrawDefaultMarks(){
 const choice=selectedChatMode==="free"?freeDrawPreference():"";
 for(const [id,provider,name,title] of [["imageMode","free","作图","作图"],["prexzyImage","prexzy","作图2","Prexzy · GenImage"]]){
  const button=$(id),label=button?.querySelector("span:last-child");
  if(label)label.textContent=name+(choice===provider?" ✓":"");
  if(button)button.title=title+(choice===provider?" · 默认":"");
 }
}
function chooseFreeDrawProvider(provider){
 if(selectedChatMode!=="free"||!(provider==="free"||provider==="prexzy"&&S.user?.id))return;
 const active=S.composerMode==="image"&&selectedImageProvider===provider;
 if(S.user?.id)writeModelPref("aigzt:free-draw-provider:"+S.user.id,provider);
 setComposerMode(active?"text":"image",provider);
 $("prompt").focus({preventScroll:true});
}
function chooseReplicateImage(){
 hide("modelDialog");
 if(!S.user){show("authDialog");return}
 if(!S.savedProviders.replicate?.verified||!S.savedProviders.replicate?.consent){openKeyPanel("replicate","modelDialog");return}
 setComposerMode("image");selectedImageProvider="replicate";$("prompt").focus({preventScroll:true});
}
function setComposerMode(mode,originalFreeDraw=""){
 resetPublicSearchSelection();
 selectedImageProvider="free";
 if(mode==="image"&&selectedChatMode==="free"){
  const choice=originalFreeDraw||freeDrawPreference();
  if(choice==="free"||choice==="prexzy"&&S.user?.id)selectedImageProvider=choice;
  else mode="text";
 }
 $("cloudinaryImage")?.setAttribute("aria-pressed","false");$("lightcanvasImage")?.setAttribute("aria-pressed","false");$("anomanImage")?.setAttribute("aria-pressed","false");$("prexzyImage")?.setAttribute("aria-pressed","false");$("grexImage")?.setAttribute("aria-pressed","false");
 mode=mode==="image"?"image":"text";S.composerMode=mode;
 
 if(mode!=="text"&&S.code){S.code=false;$("codeToggle").classList.remove("active");$("codeToggle").setAttribute("aria-pressed","false")}
 const primary=mode==="image"&&!(selectedChatMode==="free"&&selectedImageProvider==="prexzy");
 $("imageMode").classList.toggle("active",primary);
 $("imageMode").setAttribute("aria-pressed",String(primary));
 if(selectedChatMode==="free")$("prexzyImage")?.setAttribute("aria-pressed",String(mode==="image"&&selectedImageProvider==="prexzy"));
 $("prompt").placeholder=mode==="image"?"描述想画的内容…":S.code?"描述编程任务…":"向 AI 提问…";
 updateComposerModel();
}
const PRODUCT_IMAGE_TEMPLATES=Object.freeze({
 white:"背景改成纯白，商品居中，四周留出空白。使用均匀柔光，仅保留淡淡的自然接触阴影。",
 studio:"背景改成暖米色和磨砂石面，使用斜侧窗光和柔和阴影；构图简洁，突出商品质地。",
 cover:"背景改成雾蓝到深蓝灰的渐变，使用柔和轮廓光；商品略靠右，左侧留出干净空间，不添加标题。"
});
function productImageTemplatePrompt(key){
 if(!Object.hasOwn(PRODUCT_IMAGE_TEMPLATES,key))return "";
 return "编辑这一张商品照片："+PRODUCT_IMAGE_TEMPLATES[key]+"保留商品原有外形、颜色、材质、比例和可见标签，不添加文字、标志、人物、人体或额外商品。";
}
function wireProductImageTemplates(closeAttachmentActions){
 const id="imageTemplatesDialog",picker=$("imageTemplatePhoto"),draft=$("prompt"),list=$("imageTemplateList"),modeButton=$("imageTemplateSwitch");
 let selection=null;
 const sync=()=>{const auto=selectedChatMode==="auto";modeButton.hidden=auto;for(const button of list.querySelectorAll("button"))button.disabled=!auto};
 const canUse=()=>selectedChatMode==="auto"&&!S.busy&&!S.uploading&&!chatOpenLoading&&!draft.value.trim();
 const oneImage=()=>S.attachments.length===1&&S.attachments[0].type?.startsWith("image/");
 const generate=key=>{
  const prompt=productImageTemplatePrompt(key);
  if(!prompt||!canUse()||!oneImage())return;
  setComposerMode("image");
  draft.value=prompt;draft.dispatchEvent(new Event("input",{bubbles:true}));
  void sendMessage();
 };
 $("imageTemplates").addEventListener("click",()=>{
  closeAttachmentActions();
  if(!S.user){show("authDialog");return}
  if(S.busy||S.uploading||chatOpenLoading)return;
  if(draft.value.trim()||S.attachments.length&&!oneImage()){flashError("请先处理当前草稿，再做同款");return}
  sync();show(id);
 });
 modeButton.addEventListener("click",()=>{if(!S.busy){switchChatMode("auto");sync();list.querySelector("button")?.focus()}});
 for(const b of list.querySelectorAll("[data-image-template]"))b.addEventListener("click",()=>{
  if(!canUse()||!S.user)return;
  const key=b.dataset.imageTemplate;
  if(oneImage()){hide(id);generate(key);return}
  if(S.attachments.length)return;
  selection={key,owner:S.user.id,epoch:chatOpenEpoch};
  hide(id);picker.click();
 });
 picker.addEventListener("cancel",()=>{selection=null});
 picker.addEventListener("change",async()=>{
  const file=picker.files?.[0],chosen=selection;
  picker.value="";selection=null;
  const current=()=>chosen&&S.user?.id===chosen.owner&&chatOpenEpoch===chosen.epoch;
  if(!file||!current()||!canUse()||S.attachments.length)return;
  if(chatVideoFile(file)||chatVideoCaption(file)||file.type&&!file.type.startsWith("image/")){flashError("请选择一张商品照片");return}
  await uploadSelected([file]);
  if(current())generate(chosen.key);
 });
}
function renderAttachments(){
 const el=$("attachmentPreview");if(!el)return;el.replaceChildren();
 for(const url of localComposerPreviewUrls)URL.revokeObjectURL(url);localComposerPreviewUrls.clear();
 for(const item of S.attachments){
  const badge=node("span","attachment-item"),title=node("span","",item.name),del=node("button");del.append(iconSlot("x"));del.setAttribute("aria-label","移除附件："+item.name);renderIcons(del);
  del.type="button";del.title="取消附件";
  del.addEventListener("click",()=>{S.attachments=S.attachments.filter(x=>x.id!==item.id);renderAttachments()});
  const localImage=selectedChatMode==="local"&&item.localFile instanceof Blob&&item.type?.startsWith("image/");
  if(localImage||item.type?.startsWith("image/")&&/^\/api\/files\/[0-9a-f-]{36}$/i.test(item.url||"")){
   badge.classList.add("attachment-image-item");
   const thumb=node("img","attachment-thumb");if(localImage){const url=URL.createObjectURL(item.localFile);localComposerPreviewUrls.add(url);thumb.src=url;thumb.alt=item.name||"本机图片"}else{thumb.src=item.url;thumb.alt=""}thumb.loading="lazy";
   const rememberAspect=()=>{const ratio=referenceMediaPreviewRatio(thumb);if(ratio)item.previewRatio=ratio};
   thumb.addEventListener("load",rememberAspect,{once:true});if(thumb.complete)rememberAspect();
   thumb.addEventListener("error",()=>thumb.replaceWith(node("span","attachment-image-error","图片不可预览")),{once:true});
   badge.append(thumb,del);
  }else badge.append(title,del);
  el.append(badge);

 }
}
function attachmentImageEncoding(a){
 if(!a||a.length<12)return "";
 const ascii=(s,e)=>String.fromCharCode(...a.subarray(s,e));
 if(a[0]===137&&ascii(1,4)==="PNG"&&a[4]===13&&a[5]===10&&a[6]===26&&a[7]===10)return "image/png";
 if(a[0]===255&&a[1]===216&&a[2]===255)return "image/jpeg";
 if(ascii(0,4)==="RIFF"&&ascii(8,12)==="WEBP")return "image/webp";
 if(/^GIF8[79]a$/.test(ascii(0,6)))return "image/gif";
 if(ascii(4,8)==="ftyp"){
  const brands=[ascii(8,12)];for(let i=16;i+4<=Math.min(a.length,64);i+=4)brands.push(ascii(i,i+4));
  if(brands.some(x=>x==="avif"||x==="avis"))return "image/avif";
  if(brands.some(x=>["heic","heix","hevc","hevx","heim","heis","hevm","hevs"].includes(x)))return "image/heic";
  if(brands.some(x=>x==="mif1"||x==="msf1"))return "image/heif";
 }
 if(ascii(0,2)==="BM")return "image/bmp";
 if((ascii(0,2)==="II"&&a[2]===42&&a[3]===0)||(ascii(0,2)==="MM"&&a[2]===0&&a[3]===42))return "image/tiff";
 return "";
}
function nativeAttachmentImage(type){return ["image/jpeg","image/png","image/webp"].includes(type)}
function attachmentImageName(name,type){
 const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[type];
 if(!ext)return name;
 const current=String(name||"").match(/\.([^.]+)$/)?.[1]?.toLowerCase();
 if(current===ext||type==="image/jpeg"&&current==="jpeg")return name;
 return (String(name||"image").replace(/\.[^.]+$/,"")||"image")+"."+ext;
}


async function normalizeImageAttachment(file){
 const actual=attachmentImageEncoding(new Uint8Array(await file.slice(0,64).arrayBuffer()));
 const type=String(file.type||"").toLowerCase(),imageName=/\.(jpe?g|png|webp|gif|heic|heif|avif|bmp|tiff?)$/i.test(file.name||"");
 if(!actual&&!type.startsWith("image/")&&!imageName)return file;
 if(nativeAttachmentImage(actual)){
  const name=attachmentImageName(file.name,actual);
  if(type===actual&&name===file.name)return file;
  return new File([file],name,{type:actual,lastModified:file.lastModified});
 }
 // Browser decodes unsupported photo encodings, then generates a standard JPEG.
 // Original bytes stay on the user's device and existing R2 objects are never replaced.
 let bitmap=null,preview=null,url="";
 const input=actual&&actual!==type?new Blob([file],{type:actual}):file;
 try{
  if(typeof createImageBitmap==="function"){try{bitmap=await createImageBitmap(input)}catch{}}
  if(!bitmap){
   url=URL.createObjectURL(input);
   preview=await new Promise((resolve,reject)=>{
    const img=new Image();const timer=setTimeout(()=>{img.onload=null;img.onerror=null;reject(Error("图片解码超时"))},15000);
    img.onload=()=>{clearTimeout(timer);resolve(img)};
    img.onerror=()=>{clearTimeout(timer);reject(Error("当前设备无法解码 "+(actual||type||"此图片")+"，原图未修改"))};
    img.src=url;
   });
  }
  const source=bitmap||preview,width=bitmap?bitmap.width:preview.naturalWidth,height=bitmap?bitmap.height:preview.naturalHeight;
  if(!width||!height)throw Error("图片尺寸无效");
  // Only unsupported encodings are converted. Use the entire frame exactly once;
  // never resize or split an original silently to fit a provider.
  if(width>8192||height>8192||width*height>24000000)throw Error("图片尺寸超出浏览器整图转换上限，原图未修改；可选择 JPEG、PNG 或 WebP");
  const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d",{alpha:false});if(!ctx)throw Error("浏览器无法处理图片");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,width,height);ctx.drawImage(source,0,0,width,height);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("图片转换失败")),"image/jpeg",.92));
  if(attachmentImageEncoding(new Uint8Array(await blob.slice(0,64).arrayBuffer()))!=="image/jpeg")throw Error("图片转换未返回有效 JPEG");
  if(blob.size>24000000)throw Error("整图转换超过24MB附件上限，原图未修改");
  return new File([blob],attachmentImageName(file.name,"image/jpeg"),{type:"image/jpeg"});
 }finally{bitmap?.close?.();if(url)URL.revokeObjectURL(url)}
}
async function uploadChatAttachment(file,stillCurrent=()=>true){
 const owner=S.user?.id,selected=await normalizeImageAttachment(file);
 if(!stillCurrent())throw new DOMException("聊天或账户已切换","AbortError");
 if(!selected.size||selected.size>24000000)throw Error((!selected.size?"空文件：":"单文件最大24MB：")+file.name);
 const body=new FormData();body.append("file",selected);
 const r=await fetch("/api/files/upload",{method:"POST",credentials:"same-origin",body});
 const d=await r.json().catch(()=>null);if(!r.ok||!d?.ok)throw Error(d?.error||"HTTP "+r.status);
 // Keep the exact source on this device only if the model required conversion.
 if(owner&&stillCurrent()&&selected!==file&&!nativeAttachmentImage(attachmentImageEncoding(new Uint8Array(await file.slice(0,64).arrayBuffer())))){
  await deviceMediaPut(owner+":"+d.id+":upload-original",file);
 }
 return d;
}
async function repairSavedImageAttachments(items,owner){
 const result=[];
 for(const item of items){
  if(S.user?.id!==owner)throw Error("账户已切换");
  if(!item.type?.startsWith("image/")){result.push(item);continue}
  if(!/^\/api\/files\/[0-9a-f-]{36}$/i.test(item.url||""))throw Error("原图路径无效");
  const r=await fetch(item.url,{credentials:"same-origin",cache:"no-store"});
  if(!r.ok)throw Error("原图读取失败");
  const blob=await r.blob(),file=new File([blob],item.name,{type:blob.type||item.type});
  const actual=attachmentImageEncoding(new Uint8Array(await file.slice(0,64).arrayBuffer()));
  // Valid original bytes need no re-upload, even if legacy MIME metadata was wrong.
  if(nativeAttachmentImage(actual)){result.push(item);continue}
  const normalized=await normalizeImageAttachment(file);
  if(S.user?.id!==owner)throw Error("账户已切换");
  result.push(await uploadChatAttachment(normalized,()=>S.user?.id===owner));
 }
 return result;
}

async function uploadInSelectionOrder(files,concurrency,current,upload,accept,reject){
 let next=0,visible=0;const settled=[];
 async function consume(){
  while(current()&&next<files.length){
   const index=next++;
   let outcome;try{outcome={file:await upload(files[index])}}catch(error){outcome={error}}
   if(!current())return;
   settled[index]=outcome;
   while(current()&&settled[visible]){
    const item=settled[visible++];
    if(item.file)accept(item.file);else reject(item.error);
   }
  }
 }
 await Promise.all(Array.from({length:Math.min(concurrency,files.length)},consume));
}
const chatVideoFile=file=>String(file.type||"").startsWith("video/")||/\.(?:mp4|m4v|mov|webm|ogv|mkv|avi)$/i.test(file.name||"");
const chatVideoCaption=file=>/\.(?:srt|vtt)$/i.test(file.name||"");
const localChatVideoEvidence=new WeakMap();
async function uploadSelected(files){
 if(selectedChatMode==="local"){return attachLocalChatFiles(files)}
 if(!S.user){show("authDialog");return}
 if(S.uploading)return;
 if(!files.length)return;
 const videoSelection=files.some(chatVideoFile)||S.attachments.some(x=>x.videoInput);
 if(videoSelection){
  if(S.busy||S.composerMode==="image"||S.attachments.some(x=>!x.videoInput&&!x.videoCaption)||files.some(f=>!chatVideoFile(f)&&!chatVideoCaption(f))||
    files.filter(chatVideoFile).length+S.attachments.filter(x=>x.videoInput).length!==1||
    files.filter(chatVideoCaption).length+S.attachments.filter(x=>x.videoCaption).length>1){
   flashError("视频分析请在聊天模式选择一段视频，可附一份 SRT 或 VTT 字幕");return;
  }
  for(const file of files)S.attachments.push({id:crypto.randomUUID(),name:file.name,localFile:file,videoInput:chatVideoFile(file),videoCaption:chatVideoCaption(file)});
  renderAttachments();return;
 }
 if(S.composerMode==="image"&&S.attachments.length+files.length>4){flashError("一次最多上传4个附件");return}
 const owner=S.user.id,view=chatOpenEpoch;const current=()=>S.user?.id===owner&&chatOpenEpoch===view;
 S.uploading=true;$("attachmentInput").disabled=true;flashError("");
 try{
 const concurrency=S.composerMode==="image"?1:2;
 await uploadInSelectionOrder(files,concurrency,current,file=>uploadChatAttachment(file,current),d=>{
  S.attachments.push(d);renderAttachments();
 },e=>flashError("上传失败："+humanError(e)));
 }finally{S.uploading=false;$("attachmentInput").disabled=false}
}




const CURATED_FREE_TOOLS=[{"provider":"PromptHero","name":"PromptHero · 提示词库","category":"作图","categories":["作图","视频","搜索","写作"],"url":"https://prompthero.com/","features":["图片提示词","视频提示词","创作灵感"],"access":"free","note":"公开提示词免费浏览；高级功能收费。","verified":true,"aliases":["Prompt Hero","提示词"]},{"provider":"Unlimited AI","name":"Unlimited AI · 中文聊天","category":"聊天","categories":["聊天","综合","写作"],"url":"https://app.unlimitedai.chat/zh","features":["中文对话","故事创作"],"access":"free","guest":true,"login":"原站标注免登录","note":"标准模型免费入口；VIP 另计。","verified":true,"aliases":["Unlimited AI Chat","无限AI"]},{"provider":"Venice AI","name":"Venice Agent · 智能体","category":"聊天","categories":["聊天","智能体","角色"],"url":"https://venice.ai/chat/agent/B2AcOHq","features":["智能体对话"],"access":"daily","login":"以原站为准","note":"专属智能体直达链接；额度未核实。","aliases":["Venice","B2AcOHq"]},{"provider":"Venice AI","name":"Venice · 自由聊天","category":"聊天","categories":["聊天","角色","综合"],"url":"https://venice.ai/ai-tools/ai-chat","features":["私密聊天","开放创作","多模型"],"access":"daily","login":"需登录","note":"免费档约10次文本提问/天，部分模型功能收费。","featured":true,"verified":true,"policy":"开放创作"},{"provider":"Venice AI","name":"Venice · AI 作图","category":"作图","categories":["作图","综合"],"url":"https://venice.ai/ai-tools/ai-image-generator","features":["文生图","私密作图","开放创作"],"access":"daily","login":"需登录","note":"免费档约15次图片提示/天，高级功能可能收费。","featured":true,"verified":true,"policy":"开放创作"},{"provider":"Venice AI","name":"Venice · 图片编辑","category":"图生图","categories":["图生图","修图"],"url":"https://venice.ai/ai-tools/ai-photo-editor","features":["图生图","提示词修图","开放创作"],"access":"daily","login":"需登录","note":"共用免费图片额度，部分图片编辑能力需要订阅。","featured":false,"verified":true,"policy":"开放创作"},{"provider":"Mage","name":"Mage · 多模型作图","category":"作图","categories":["作图","综合"],"url":"https://www.mage.space/ai-image-generator","features":["多模型","文生图","写实与动漫"],"access":"trial","login":"按官网要求","note":"可使用初始免费Gems，不同模型费用不同。","featured":true,"verified":true},{"provider":"Mage","name":"Mage · 图生图","category":"图生图","categories":["图生图","修图"],"url":"https://www.mage.space/ai-image-to-image-generator","features":["图像变体","上传参考图","图片重绘"],"access":"trial","login":"按官网要求","note":"免费开始，后续按模型消耗Gems。","featured":false,"verified":true},{"provider":"Viggle","name":"Viggle · 图片转视频","category":"视频","categories":["视频","图生图","角色"],"url":"https://viggle.ai/tools/image-to-video-ai/","features":["图生视频","动作迁移","角色动画"],"access":"daily","login":"需登录","note":"官网说明免费账号约5条视频/天，免费导出带水印。","featured":true,"verified":true},{"provider":"Viggle","name":"Viggle · 图片动画","category":"视频","categories":["视频","角色"],"url":"https://viggle.ai/tools/ai-image-animator/","features":["人物动效","动作模板","照片动画"],"access":"daily","login":"需登录","note":"免费额度每日刷新；高质量导出有限制。","featured":false,"verified":true},{"provider":"PixVerse","name":"PixVerse · AI 视频","category":"视频","categories":["视频","综合"],"url":"https://pixverse.ai/en/product/ai-video-generator","features":["文生视频","镜头控制","视频效果"],"access":"daily","login":"需登录","note":"有免费积分，复杂视频和部分模型可能需要付费。","featured":false,"verified":true},{"provider":"PixVerse","name":"PixVerse · 图生视频","category":"视频","categories":["视频"],"url":"https://pixverse.ai/en/product/image-to-video","features":["图生视频","照片运动","镜头动画"],"access":"daily","login":"需登录","note":"每天免费积分，生成门槛随模型变化。","featured":false,"verified":true},{"provider":"Recraft","name":"Recraft · 图片设计","category":"作图","categories":["作图","修图"],"url":"https://www.recraft.ai/ai-image-generator","features":["文生图","文字海报","创意设计"],"access":"daily","login":"需登录","note":"免费账户有每日积分，部分作品限非商业用途。","featured":false,"verified":true},{"provider":"Recraft","name":"Recraft · 图片编辑","category":"图生图","categories":["图生图","修图"],"url":"https://www.recraft.ai/ai-photo-editor","features":["上传照片","自然语言修图","局部编辑"],"access":"daily","login":"需登录","note":"免费图像编辑与生成共用每日积分。","featured":false,"verified":true},{"provider":"Recraft","name":"Recraft · SVG 矢量图","category":"作图","categories":["作图","修图"],"url":"https://www.recraft.ai/vector-editor","features":["矢量图","SVG","设计素材"],"access":"daily","login":"需登录","note":"每日免费积分；商用、导出依套餐。","featured":false,"verified":true},{"provider":"Leonardo AI","name":"Leonardo · 创意生图","category":"作图","categories":["作图","图生图"],"url":"https://leonardo.ai/","features":["艺术作图","图像变体","风格生成"],"access":"daily","login":"需登录","note":"官方免费档有每日Token，高级模型付费。","featured":false,"verified":true},{"provider":"Ideogram","name":"Ideogram · 文字海报","category":"作图","categories":["作图","修图"],"url":"https://ideogram.ai/","features":["文字入图","海报","LOGO"],"access":"daily","login":"需登录","note":"符合条件的账号可获每周免费积分，注册渠道可能影响资格。","featured":false,"verified":true},{"provider":"SeaArt","name":"SeaArt · 图片视频创作","category":"综合","categories":["综合" ,"作图","修图"],"url":"https://www.seaart.ai/","features":["AI作图","图生视频","图片处理"],"access":"daily","login":"需登录","note":"免费每日体力或积分，具体模型各有消耗。","featured":false,"verified":true},{"provider":"Tensor.Art","name":"Tensor.Art · 模型画廊","category":"作图","categories":["作图","图生图","视频"],"url":"https://tensor.art/","features":["LoRA","模型作图","图生图"],"access":"daily","login":"需登录","note":"每日免费Energy，视频免费活动可能临时变化。","featured":false,"verified":true},{"provider":"Qwen Studio","name":"千问 · 聊天与作图","category":"聊天","categories":["聊天","作图","综合"],"url":"https://chat.qwen.ai/","features":["中文聊天","图片生成","多模态"],"access":"free","login":"按官网要求","note":"提供基础免费体验，模型和地区可能设限。","featured":false,"verified":true},{"provider":"Qwen Studio","name":"千问 · 图片编辑","category":"图生图","categories":["图生图","修图"],"url":"https://chat.qwen.ai/?inputFeature=image_edit","features":["中文修图","图像编辑","上传图片"],"access":"free","login":"按官网要求","note":"千问官方图像编辑入口，登录要求按网页提示。","featured":false,"verified":true},{"provider":"Character.AI","name":"Character.AI · 角色聊天","category":"聊天","categories":["聊天","角色"],"url":"https://character.ai/","features":["角色扮演","人物互动","故事对话"],"access":"free","login":"需登录","note":"基础消息聊天免费，并非无审核服务。","featured":false,"verified":true},{"provider":"Janitor","name":"Janitor · 角色互动","category":"角色","categories":["角色","聊天"],"url":"https://jani.com/","features":["社区角色","情景对话","自建人物"],"access":"free","login":"需登录","note":"Janitor 官方站点，模型和付费条件依使用方式决定。","featured":false,"verified":true},{"provider":"KoboldAI","name":"KoboldAI Lite · 社区聊天","category":"聊天","categories":["聊天","角色","写作"],"url":"https://lite.koboldai.net/","features":["AI Horde","自由聊天","故事写作"],"access":"community","login":"可直接体验","note":"社区志愿者模型可能排队，私密内容不要直接提交。","featured":false,"verified":true},{"provider":"Marvis AI","name":"Marvis · 免费视频体验","category":"视频","categories":["视频"],"url":"https://ai.jxzhihi.com/","features":["文生视频","短视频","免注册"],"access":"trial","login":"可直接体验","note":"官方说明无需注册即可免费尝试，但个人GPU可能排队。","featured":false,"verified":true},{"provider":"Hugging Face","name":"Qwen · 图像编辑演示","category":"图生图","categories":["图生图","修图"],"url":"https://huggingface.co/spaces/Qwen/Qwen-Image-Edit","features":["Qwen修图","图像编辑","社区演示"],"access":"community","login":"按官网要求","note":"第三方Space可能休眠排队或要求登录。","featured":false,"verified":true},{"provider":"Hugging Face","name":"Real-ESRGAN · 图片增强","category":"修图","categories":["修图"],"url":"https://huggingface.co/spaces/akhaliq/Real-ESRGAN","features":["高清放大","照片增强","清晰化"],"access":"community","login":"按官网要求","note":"社区Space可能休眠或暂停推理。","featured":false,"verified":true},{"provider":"Runway","name":"Runway · 视频试用","category":"视频","categories":["视频","图生图"],"url":"https://app.runwayml.com/","features":["文生视频","图生视频","视频编辑"],"access":"trial","login":"需登录","note":"免费计划主要为一次性试用积分，很多模型不在免费档。","featured":false,"verified":true},{"provider":"Luma","name":"Luma · Dream Machine","category":"视频","categories":["视频","图生图"],"url":"https://lumalabs.ai/dream-machine","features":["图转视频","镜头运动","短片生成"],"access":"trial","login":"需登录","note":"免费档有限制；商用需核实。","featured":false,"verified":true}];
const VERIFIED_ADDITIONAL_FREE_TOOLS=[{"name":"ChatGPT · AI 对话","provider":"OpenAI","category":"聊天","categories":["聊天"],"url":"https://chatgpt.com/","features":["AI 对话"],"access":"free","note":"支持地区可免登录基础对话；有额度限制，历史及高级功能需登录。","verified":true,"guest":true,"login":"部分地区免登录","source":"https://help.openai.com/en/articles/9125172-the-chatgpt-home-page"},{"name":"Claude · AI 写作与分析","provider":"Anthropic","category":"聊天","categories":["聊天"],"url":"https://claude.ai/","features":["AI 写作与分析"],"access":"free","note":"免费版有额度及地区限制","verified":true},{"name":"Gemini · Google AI 助手","provider":"Google","category":"聊天","categories":["聊天"],"url":"https://gemini.google.com/app","features":["Google AI 助手"],"access":"free","note":"支持地区及设备可使用基础访客聊天；部分功能需账号。","verified":true,"guest":true,"login":"部分地区免登录","source":"https://support.google.com/gemini/answer/13275745"},{"name":"DeepSeek · 免费 AI 对话","provider":"DeepSeek","category":"聊天","categories":["聊天"],"url":"https://chat.deepseek.com/","features":["免费 AI 对话"],"access":"free","note":"提供免费网页聊天","verified":true},{"name":"Mistral Vibe · AI 聊天与工作","provider":"Mistral AI","category":"聊天","categories":["聊天"],"url":"https://chat.mistral.ai/","features":["AI 聊天与工作"],"access":"free","note":"原 Le Chat；免费版有限额","verified":true},{"name":"Mistral Vibe Code","provider":"Mistral AI","category":"编程","categories":["编程"],"url":"https://code.mistral.ai/","features":["网页编程"],"access":"public","note":"Mistral 账号权益。","verified":true},{"name":"Perplexity · AI 搜索问答","provider":"Perplexity","category":"综合","categories":["综合","聊天"],"url":"https://www.perplexity.ai/","features":["AI 搜索问答"],"access":"free","note":"免费基础搜索，访客可用性因地区及版本变化，可能需要登录。","verified":true,"login":"访客待核实"},{"name":"Microsoft Copilot · AI 搜索与聊天","provider":"Microsoft","category":"聊天","categories":["聊天"],"url":"https://copilot.microsoft.com/","features":["AI 搜索与聊天"],"access":"free","note":"部分功能需登录","verified":true},{"name":"Gemini Notebook · 资料研究助手","provider":"Google","category":"写作","categories":["写作"],"url":"https://notebooklm.google.com/","features":["资料研究助手"],"access":"free","note":"原 NotebookLM，额度有限","verified":true},{"name":"Hugging Face · AI 工具演示馆","provider":"Hugging Face","category":"目录","categories":["目录"],"url":"https://huggingface.co/spaces","features":["AI 工具演示馆"],"access":"community","note":"社区演示各有使用规则","verified":true},{"name":"Bing Image Creator · 免费 AI 生图","provider":"Microsoft","category":"作图","categories":["作图"],"url":"https://www.bing.com/images/create","features":["免费 AI 生图"],"access":"free","note":"登录微软账号，额度与速度受限","verified":true},{"name":"Canva · AI 设计与海报","provider":"Canva","category":"作图","categories":["作图"],"url":"https://www.canva.com/","features":["AI 设计与海报"],"access":"free","note":"免费设计与有限 AI 额度","verified":true},{"name":"Adobe Firefly · AI 图像创作","provider":"Adobe","category":"作图","categories":["作图"],"url":"https://firefly.adobe.com/","features":["AI 图像创作"],"access":"daily","note":"免费档每日生成额度；高级功能另计。","verified":true},{"name":"Photopea · 在线 PSD 修图","provider":"Photopea","category":"修图","categories":["修图"],"url":"https://www.photopea.com/","features":["在线 PSD 修图"],"access":"free","note":"在线免费编辑","verified":true},{"name":"Pixlr Editor · 高级图片编辑","provider":"Pixlr","category":"修图","categories":["修图"],"url":"https://pixlr.com/editor/","features":["高级图片编辑"],"access":"free","note":"免费基础功能","verified":true},{"name":"Pixlr Express · 快捷 AI 修图","provider":"Pixlr","category":"修图","categories":["修图"],"url":"https://pixlr.com/express/","features":["快捷 AI 修图"],"access":"free","note":"免费基础功能","verified":true},{"name":"remove.bg · 智能图片抠图","provider":"remove.bg","category":"修图","categories":["修图"],"url":"https://www.remove.bg/","features":["智能图片抠图"],"access":"free","note":"低清免费，高清需付费","verified":true},{"name":"Cleanup.pictures · 图片物体消除","provider":"Cleanup.pictures","category":"修图","categories":["修图"],"url":"https://cleanup.pictures/","features":["图片物体消除"],"access":"free","note":"免费版有分辨率限制","verified":true},{"name":"Upscale.media · AI 照片增强","provider":"Upscale.media","category":"修图","categories":["修图"],"url":"https://www.upscale.media/","features":["AI 照片增强"],"access":"free","note":"免费使用有次数限制","verified":true},{"name":"Pixelcut · AI 图片放大","provider":"Pixelcut","category":"修图","categories":["修图"],"url":"https://www.pixelcut.ai/image-upscaler","features":["AI 图片放大"],"access":"free","note":"提供免费放大","verified":true},{"name":"Pixelcut · AI 扩图","provider":"Pixelcut","category":"图生图","categories":["图生图"],"url":"https://www.pixelcut.ai/uncrop","features":["AI 扩图"],"access":"free","note":"每日免费额度有限","verified":true},{"name":"Pika · AI 视频创作","provider":"Pika","category":"视频","categories":["视频"],"url":"https://pika.art/","features":["AI 视频创作"],"access":"free","note":"每月免费积分有限","verified":true},{"name":"Clipchamp · 在线视频剪辑","provider":"Microsoft","category":"视频","categories":["视频"],"url":"https://clipchamp.com/en/video-editor/","features":["在线视频剪辑"],"access":"free","note":"基本视频编辑与1080p导出免费","verified":true},{"name":"CapCut · AI 视频剪辑","provider":"CapCut","category":"视频","categories":["视频"],"url":"https://www.capcut.com/features/free-ai-video-editor","features":["AI 视频剪辑"],"access":"free","note":"免费编辑，部分素材收费","verified":true},{"name":"Suno · AI 音乐生成","provider":"Suno","category":"音频","categories":["音频"],"url":"https://suno.com/","features":["AI 音乐生成"],"access":"free","note":"免费额度有限，不含商业使用权","verified":true},{"name":"ElevenLabs · AI 语音朗读","provider":"ElevenLabs","category":"音频","categories":["音频"],"url":"https://elevenlabs.io/text-to-speech","features":["AI 语音朗读"],"access":"free","note":"免费额度有限，商用需付费","verified":true},{"name":"TTSMaker · 免费文字转语音","provider":"TTSMaker","category":"音频","categories":["音频"],"url":"https://ttsmaker.com/","features":["免费文字转语音"],"access":"free","note":"有字数限制","verified":true},{"name":"ttsMP3 · 文字朗读 MP3","provider":"ttsMP3","category":"音频","categories":["音频"],"url":"https://ttsmp3.com/","features":["文字朗读 MP3"],"access":"free","note":"有每日字符限制","verified":true},{"name":"Gamma · AI 幻灯片","provider":"Gamma","category":"写作","categories":["写作"],"url":"https://gamma.app/","features":["AI 幻灯片"],"access":"free","note":"免费生成额度有限","verified":true},{"name":"Napkin AI · 文字转信息图","provider":"Napkin AI","category":"作图","categories":["作图"],"url":"https://www.napkin.ai/","features":["文字转信息图"],"access":"free","note":"免费额度有限","verified":true},{"name":"DeepL Write · AI 润色改写","provider":"DeepL","category":"写作","categories":["写作"],"url":"https://www.deepl.com/write","features":["AI 润色改写"],"access":"free","note":"免费版有功能限制","verified":true},{"name":"LanguageTool · 语法纠错","provider":"LanguageTool","category":"写作","categories":["写作"],"url":"https://languagetool.org/","features":["语法纠错"],"access":"free","note":"免费基础纠错","verified":true},{"name":"QuillBot · 文章改写","provider":"QuillBot","category":"写作","categories":["写作"],"url":"https://quillbot.com/paraphrasing-tool","features":["文章改写"],"access":"free","note":"免费基础改写","verified":true},{"name":"GitHub Copilot · AI 编程助手","provider":"GitHub","category":"编程","categories":["编程"],"url":"https://github.com/features/copilot","features":["AI 编程助手"],"access":"free","note":"免费版有月度额度限制","verified":true},{"name":"Google AI Studio · AI 模型试验","provider":"Google","category":"编程","categories":["编程"],"url":"https://aistudio.google.com/","features":["AI 模型试验"],"access":"free","note":"免费使用与地区限额","verified":true},{"name":"Excalidraw · 免费白板绘图","provider":"Excalidraw","category":"作图","categories":["作图"],"url":"https://excalidraw.com/","features":["免费白板绘图"],"access":"free","note":"无AI生成功能的免费白板","verified":true},{"name":"Figma · 在线 UI 设计","provider":"Figma","category":"作图","categories":["作图"],"url":"https://www.figma.com/","features":["在线 UI 设计"],"access":"free","note":"Starter 免费版有限制","verified":true},{"name":"Pixelcut · 免费 AI 文生图","provider":"Pixelcut","category":"作图","categories":["作图"],"url":"https://www.pixelcut.ai/ai-image-generator","features":["免费 AI 文生图"],"access":"free","note":"免费额度有限","verified":true}];
const ROLEPLAY_MEDIA_TOOLS=[{"provider":"Yollo AI","name":"Yollo · 角色聊天","category":"角色","categories":["角色","聊天","作图","视频"],"url":"https://www.yollo.ai/","features":["角色扮演","AI 图片","AI 视频"],"roleLabel":"聊天·图片·视频","access":"free","verified":true,"note":"聊天、图像和视频基础免费量。"},{"provider":"Bubio","name":"Bubio · 场景角色聊天","category":"角色","categories":["角色","聊天","作图","视频"],"url":"https://bubio.ai/roleplay-chat","features":["角色扮演","AI 图片","视频生成"],"roleLabel":"聊天·图视频积分","access":"trial","verified":true,"note":"注册可领取免费积分；图片、视频生成使用相应积分，免费额度有限。"},{"provider":"PolyBuzz","name":"PolyBuzz · 动态角色互动","category":"角色","categories":["角色","聊天","作图","视频"],"url":"https://www.polybuzz.ai/","features":["角色聊天","Live Photo","Live Video"],"roleLabel":"聊天·图片·视频","access":"trial","verified":true,"note":"官方活动称首张 Live Photo 和首个 Live Video 可免费；后续生成消耗 Coins，且需角色支持。"},{"provider":"DomoAI / Elymi","name":"Elymi · 场景角色互动","category":"角色","categories":["角色","聊天","作图","视频"],"url":"https://www.domoai.app/en/ai-tools/ai-character-chat","features":["角色聊天","角色生图","视频制作"],"roleLabel":"聊天免费·图视频积分","access":"free","verified":true,"note":"文字角色聊天免费；图片和视频消耗 Stars，可通过签到获得部分免费 Stars。"},{"provider":"Rabu AI","name":"Rabu · 故事角色聊天","category":"角色","categories":["角色","聊天","作图","视频"],"url":"https://rabu.ai/roleplay/ai-roleplay-chat","features":["角色聊天","角色图片","短视频"],"roleLabel":"聊天免费·媒体代币","access":"free","verified":true,"note":"广告支持的免费聊天每天约20条；生成图片和短视频消耗代币，不承诺媒体无限免费。"},{"provider":"Anione","name":"Anione · 动漫角色聊天","category":"角色","categories":["角色","聊天","作图","视频"],"url":"https://www.anione.me/","features":["动漫角色聊天","对话生图","图片动画"],"roleLabel":"聊天·图片·视频试用","access":"trial","verified":true,"note":"官网说明新账号有免费聊天和图片试用额度；视频动画可能需要额外积分或付费。"},{"provider":"Talkie","name":"Talkie · 角色语音聊天","category":"角色","categories":["角色","聊天","作图"],"url":"https://www.talkie-ai.com/","features":["角色聊天","角色图像","语音"],"roleLabel":"角色·图片·语音","access":"free","verified":true,"note":"免费角色聊天和人物创建；图像/视频额度未核实。"},{"provider":"Joyland","name":"Joyland · 剧情角色聊天","category":"角色","categories":["角色","聊天","作图"],"url":"https://www.joyland.ai/","features":["角色剧情聊天","聊天中生图"],"roleLabel":"聊天·免费角色图片","access":"free","verified":true,"note":"官方文档支持聊天中生成角色图片；不标称免费角色视频。"},{"provider":"SpicyChat","name":"SpicyChat · 自由角色聊天","category":"角色","categories":["角色","聊天","作图"],"url":"https://spicychat.ai/","features":["剧情角色聊天","有限图片生成"],"roleLabel":"角色聊天·有限图片","access":"free","verified":true,"note":"未登录用户可以有限文本和图片生成；部分内容面向成年人，视频不属于已证实的免费功能。"},{"provider":"Nomi","name":"Nomi · 记忆角色聊天","category":"角色","categories":["角色","聊天","作图"],"url":"https://nomi.ai/","features":["长期角色记忆","每日自拍"],"roleLabel":"聊天·每日免费图片","access":"free","verified":true,"note":"官网说明免费账号可获每日有限图片；视频生成属于付费功能。"}];
/* External destinations remain links; no unverified API integration or paywall bypass. */
const VERIFIED_FREE_MEDIA_TOOLS=[
 {provider:"Black Forest Labs",name:"FLUX.2 Klein 4B · 官方图生图",category:"图生图",categories:["图生图","修图"],url:"https://huggingface.co/spaces/black-forest-labs/FLUX.2-klein-4B",features:["上传参考图","提示词改图"],access:"community",guest:true,login:"可免登录试用",note:"跳转 Hugging Face 官方试玩；共享算力，可能排队或限额，不使用工作台额度。",verified:true,aliases:["FLUX","免费图生图","Black Forest Labs"]},
 {provider:"Moondream",name:"Moondream · 官网识图",category:"识图",categories:["识图"],url:"https://moondream.ai/playground",features:["图片问答","物体识别"],access:"daily",login:"需 Google 或 GitHub 登录",note:"官网限额体验，不用绑卡；不是本站 API。",source:"https://moondream.ai/"},
 {provider:"AICreate",name:"AICreate · 免费 AI 修图",category:"图生图",categories:["图生图","修图"],url:"https://aicreate.com/ai-photo-editor/",features:["参考图编辑","自然语言修图"],access:"free",login:"无需登录",note:"免费体验。",verified:true},
 {provider:"Upsampler",name:"Upsampler · Qwen 图像编辑",category:"图生图",categories:["图生图","修图"],url:"https://upsampler.com/free-image-editing-model-no-signup",features:["Qwen Image Edit","参考图重绘"],access:"community",login:"按来源要求",note:"使用公共 GPU 可能排队或耗尽免费额度",verified:true},
 {provider:"Clipaist",name:"Clipaist · 免费图生图",category:"图生图",categories:["图生图","修图"],url:"https://clipaist.com/image-to-image/",features:["上传照片","提示词改图"],access:"daily",login:"无需登录",note:"每网络每日约15次。",verified:true},
 {provider:"Free.ai",name:"Free.ai · AI 编辑图片",category:"图生图",categories:["图生图","修图"],url:"https://free.ai/image/edit/",features:["图片编辑","图生图"],access:"free",login:"网站规则",note:"免费池可能排队，部分模型需另购额度",verified:true},
 {provider:"ArtBot / AI Horde",name:"ArtBot · 社区免费绘图",category:"作图",categories:["作图","图生图"],url:"https://artbot.site/create",features:["文生图","参考图 img2img"],access:"community",login:"匿名可试",note:"志愿者算力，匿名优先级低并可能限流",verified:true},
 {provider:"Wan2.Video",name:"Wan2.Video · 免费视频",category:"视频",categories:["视频"],url:"https://wan2.video/free-ai-video-generator",features:["文生视频","图生视频"],access:"community",login:"无需登录",note:"公共 Hugging Face Space 可能排队或限额",verified:true},
 {provider:"Magic Hour",name:"Magic Hour · 图生视频",category:"视频",categories:["视频"],url:"https://magichour.ai/products/image-to-video",features:["图片动画","短视频"],access:"daily",login:"无需登录可体验",note:"官网提供有限免费生成次数",verified:true},
 {provider:"Free.ai",name:"Free.ai · 图生视频",category:"视频",categories:["视频"],url:"https://free.ai/video/image-to-video/",features:["上传图片","短视频"],access:"community",login:"按官网要求",note:"免费模型及排队情况可能变化",verified:true},
 {provider:"Magic Hour",name:"Magic Hour · 图生视频",category:"视频",categories:["视频"],url:"https://magichour.ai/products/image-to-video",features:["图生视频","短视频"],access:"daily",login:"按官网要求",note:"官方免费体验受每日生成次数和模型限制",verified:true}
];
const SITE_IMAGE_BACKEND_HOSTS=new Set([
 "krea-krea-2.hf.space","multimodalart-glm-image.hf.space","rioshiina-imagegen.hf.space",
 "vexa-ai.pages.dev","mrfakename-z-image-turbo.hf.space","qwen-qwen-image-edit-2511.hf.space",
 "akhaliq-qwen-image-edit-2511-lightning.hf.space",
]);
function isSiteImageBackend(url){
 try{return SITE_IMAGE_BACKEND_HOSTS.has(new URL(url).hostname)}
 catch{return false}
}
const ORIGINAL_GENERATION_SITES=[
 {provider:"PixGenia",name:"PixGenia · 免费文生图",category:"作图",categories:["作图"],url:"https://pixgenia.com/",features:["免登录","每天1张","1280×720 实测"],access:"daily",guest:true,login:"免登录",note:"实测1280×720 PNG；滚动24小时各AI工具共1张，网络共享限额。官方允许商用，仅官网手动使用。",source:"https://pixgenia.com/legal/terms",verified:true},
 {provider:"AICreate",name:"AICreate · 免费 FLUX 作图",category:"作图",categories:["作图"],url:"https://aicreate.com/text-to-image-generator/",features:["FLUX.2 Klein","512×512 实测","免登录"],access:"free",guest:true,login:"免登录",note:"文生图已实测；网页无每日固定额度，受共享算力及IP节流约束。原始提示词与生成图可能留存。",source:"https://aicreate.com/pricing/",verified:true,aliases:["AI Create","FLUX"]},
 {provider:"Hoodgen",name:"Hoodgen · 免费多模型作图",category:"作图",categories:["作图"],url:"https://hoodgen.com/tools/free-ai-image-generator",features:["7款模型","实测出图","免登录"],access:"free",guest:true,login:"免登录",note:"7款网页免费模型；实测768×768，官网有每小时及共享容量限制。商用遵循模型许可。",source:"https://hoodgen.com/tools/free-ai-image-generator",verified:true,aliases:["Hoodgen AI","FLUX Schnell","DreamShaper","SDXL","Z-Image Turbo"]},
 {provider:"FreeImgGen",name:"FreeImgGen · 免费中文作图",category:"作图",categories:["作图"],url:"https://freeimggen.com/zh-hans/",features:["Z-Image Turbo","排队较长","免登录","5种比例"],access:"community",guest:true,login:"免登录",note:"官网免费文生图无每日积分上限；实测已进入队列，约39分钟，尚未出图。",source:"https://freeimggen.com/",verified:true,aliases:["Free Img Gen","Z-Image Turbo"]},
 {provider:"PictoFlux",name:"PictoFlux · FLUX 免费作图",category:"作图",categories:["作图"],url:"https://pictoflux.com/",features:["FLUX.2 Klein 4B","需人机验证","0.5K","零积分"],access:"free",guest:true,login:"免登录 · 人机验证",note:"仅指定0.5K模型零积分，实测需人机验证；其他模型按官网计费。",source:"https://pictoflux.com/",verified:true,aliases:["PictoFlux AI","FLUX.2 Klein"]},
 {provider:"魔搭社区",name:"魔搭社区 · 官网作图与改图",category:"作图",categories:["作图","图生图"],url:"https://www.modelscope.cn/aigc/image-generation",features:["文生图","参考图编辑","中文海报"],access:"daily",login:"需魔搭账号",note:"官网免费魔粒按模型和任务消耗，不等同于出图张数。",verified:true},
 {provider:"Cloudinary",name:"Cloudinary · 官网文生图",category:"作图",categories:["作图"],url:"https://cloudinary.com/tools/ai-image-generator",features:["文生图","网页工具"],access:"daily",login:"按官网要求",note:"官网免费体验有额度，不使用本站模型额度。",verified:true},
 {provider:"Cloudinary",name:"Cloudinary · AI 局部改图",category:"图生图",categories:["图生图","作图"],url:"https://cloudinary.com/tools/ai-generative-fill",features:["生成式填充","局部修改","扩图"],access:"free",login:"无需注册",note:"官方网页工具，需在官网上传图片。",verified:true},
 {provider:"Dreamina",name:"Dreamina · 官网作图",category:"作图",categories:["作图"],url:"https://dreamina.capcut.com/tools/ai-image-generator",features:["文生图","参考图","人像"],access:"daily",login:"按官网要求",note:"每日免费积分可用于部分图像模型；地区、用量和档位看官网。",verified:true},
 {provider:"PicLumen",name:"PicLumen · 官网作图",category:"作图",categories:["作图"],url:"https://www.piclumen.com/ai-image-generator/",features:["文生图","写实人像","构图比例"],access:"daily",login:"按官网要求",note:"Basic 免费档每日 10 Lumens，张数取决于模型。",verified:true},
 {provider:"Google Flow",name:"Google Flow · 官网作图与视频",category:"作图",categories:["作图","视频"],url:"https://flow.google.com/",features:["文生图","图生视频","文生视频"],access:"daily",login:"需 Google 账号",note:"需在 Google Flow 官网使用。符合条件的无订阅账号每天有 50 网页积分，不是本站 API 额度。",source:"https://support.google.com/flow/answer/16526234?hl=en",verified:true},
 {provider:"Krea",name:"Krea · 官网作图",category:"作图",categories:["作图"],url:"https://www.krea.ai/image",features:["写实人像","文生图","Krea 3"],access:"daily",login:"按官网要求",note:"官网免费档每日 100 算力点，不等于 100 张；免费生成不含商用授权。",verified:true},
 {provider:"DeepAI",name:"DeepAI · 官网作图",category:"作图",categories:["作图"],url:"https://deepai.org/machine-learning-model/text2img",features:["文生图","HD 网页体验"],access:"free",note:"官网免费体验；非站内 API。",verified:true},
 {provider:"LightCanvas AI",name:"轻画 AI · 官网文字生图",category:"作图",categories:["作图"],url:"https://lightcanvasai.com/zh-hans/free-ai-image-generator/",features:["文生图","免注册","无每日上限"],access:"daily",guest:true,login:"免注册",note:"网页标准文生图滚动 60 分钟最多 20 张，无额外每日上限。图生图每天 3 张，API 额度独立。",source:"https://lightcanvasai.com/zh-hans/free-ai-image-generator/",verified:true,aliases:["LightCanvas","轻画","AI 文字生图"]},
 {provider:"FreeMaker",name:"FreeMaker · 官网免费文生图",category:"作图",categories:["作图"],url:"https://freemaker.net/ai-image-generator",features:["文生图","免登录","1024×1024 单次实测"],access:"free",guest:true,login:"免登录",note:"网页免费文生图，官网标无每日/积分限制，可能排队。1024×1024 PNG 单次实测出图；商用许可未核实。",source:"https://freemaker.net/ai-image-generator",verified:true},
 {"provider":"Magic Hour","name":"Magic Hour · Z-Image 作图","category":"作图","categories":["作图"],"url":"https://magichour.ai/products/text-to-image","features":["文生图","中文文字","写实商品图"],"access":"daily","login":"免登录","note":"官网每日10张；实测中文商品图免费出图，无水印。免费仅限个人非商业用途。","source":"https://magichour.ai/products/text-to-image","verified":true,"guest":true},
 {"provider":"BestPhoto","name":"BestPhoto · Z-Image Turbo","category":"作图","categories":["作图"],"url":"https://bestphoto.ai/free-tools/image-generation-z-turbo","features":["写实人像","商品摄影","中英文文字"],"access":"daily","login":"免费账号","note":"免费账号每日10次；个人体验，商用需核实。","source":"https://bestphoto.ai/free-tools/image-generation-z-turbo","verified":true},
 {"provider":"Veida AI","name":"Veida AI · 官网作图与改图","category":"作图","categories":["作图","图生图","修图"],"url":"https://veida.ai/image/free-ai-image-generator-no-sign-up","features":["文生图","自然语言改图","Veida Image v1"],"access":"free","login":"首张免登录","note":"官网v1首张免登录，登录免费不限张数（官方说明）；实测出图有水印，中文文字不准，其他模型另计。","source":"https://veida.ai/image/free-ai-image-generator-no-sign-up","verified":true,"guest":true},
 {"provider":"A2E","name":"A2E · Z-Image 作图","category":"作图","categories":["作图"],"url":"https://a2e.ai/z-image/","features":["Z-Image","写实人像","中英文文字"],"access":"daily","login":"免费账号签到","note":"官网每天签到30积分，Z-Image每张8积分，约3张；免费档可能有水印或排队，仅个人体验。","source":"https://video.a2e.ai/pricing","verified":true},
 {provider:"AI Horde",name:"AI Horde · 免费图生图",category:"图生图",categories:["图生图","作图"],url:"https://aihorde.net/",features:["社区算力","生成服务"],access:"community",note:"这是社区服务主页；使用网页生成器可打开 ArtBot"},
 {provider:"ArtBot",name:"ArtBot · 图生图工具",category:"图生图",categories:["图生图","作图"],url:"https://artbot.site/create",features:["上传参考图","AI Horde 网页生成"],access:"community",note:"AI Horde 的网页客户端；志愿者算力可能排队"},
 {provider:"LTX Video",name:"LTX · 免费文生视频",category:"视频",categories:["视频"],url:"https://lightricks-ltx-video-distilled.hf.space/",features:["文生视频","原始模型页面"],access:"community",note:"实际生成能力受上游 ZeroGPU 额度限制"},
 {provider:"Wan I2V",name:"Wan · 免费图生视频",category:"视频",categories:["视频"],url:"https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space/",features:["图生视频","原始模型页面"],access:"community",note:"共享 ZeroGPU 来源，可能无剩余额度"},
 {provider:"Wan Frame",name:"Wan · 免费首尾帧",category:"视频",categories:["视频"],url:"https://mcp-tools-wan-2-2-first-last-frame.hf.space/",features:["首尾帧生成","原始模型页面"],access:"community",note:"共享 ZeroGPU 来源，生成可能排队或失败"}
];
// Guest-access entries reflect published service information, not a live inference guarantee.
const GUEST_CHAT_TOOLS=[{"provider":"Lumo","name":"Lumo · 隐私聊天","category":"聊天","categories":["聊天"],"url":"https://lumo.proton.me/","features":["隐私聊天","写作"],"access":"free","login":"免注册体验","guest":true,"note":"官方支持免账号访客聊天，额度有限。","source":"https://proton.me/support/lumo-getting-started"},{"provider":"Brave","name":"Ask Brave · 联网问答","category":"聊天","categories":["聊天"],"url":"https://search.brave.com/","features":["联网问答","资料检索"],"access":"free","login":"免注册体验","guest":true,"note":"搜索首页切换 Ask，免费公开使用。","source":"https://brave.com/whats-new/ask-brave/"},{"provider":"Grok","name":"Grok · 访客聊天","category":"聊天","categories":["聊天"],"url":"https://grok.com/","features":["问答","联网搜索"],"access":"free","login":"免注册体验","guest":true,"note":"免登录；有地区限制。","source":"https://x.ai/legal/faq"},{"provider":"Venice AI","name":"Venice · 免登录体验","category":"聊天","categories":["聊天"],"url":"https://venice.ai/text-generation","features":["聊天","写作"],"access":"free","login":"免注册体验","guest":true,"note":"官方文字体验页可免注册试用，完整功能可能需账号。","source":"https://venice.ai/text-generation"},{"provider":"AskMe","name":"AskMe · 多语言问答","category":"聊天","categories":["聊天"],"url":"https://www.ask-me-ai.app/","features":["中文问答","写作","编程"],"access":"free","login":"免注册体验","guest":true,"note":"免登录聊天。","source":"https://www.ask-me-ai.app/"},{"provider":"ROK","name":"ROK · 聊天与代码","category":"聊天","categories":["聊天"],"url":"https://rok.rokteam.org/","features":["聊天","编程"],"access":"free","login":"免注册体验","guest":true,"note":"官网标示免注册基础聊天，进阶功能需账号。","source":"https://rok.rokteam.org/"},{"provider":"WKO AI","name":"WKO AI · 本地聊天","category":"聊天","categories":["聊天"],"url":"https://www.webkitonline.com/ai/chat/","features":["本地模型","Qwen","WebGPU"],"access":"free","login":"免注册体验","guest":true,"note":"浏览器本地运行，首次下载模型，需兼容设备及足够内存。","source":"https://webkitonline.com/free-llm-chat/"},{"provider":"Yiaho","name":"Yiaho · 免费问答","category":"聊天","categories":["聊天"],"url":"https://www.yiaho.com/en/ai/","features":["聊天","写作"],"access":"free","login":"免注册体验","guest":true,"note":"免注册聊天。","source":"https://www.yiaho.com/en/"}];
const MAINSTREAM_TOOL_ADDITIONS=[{"name":"Replit Agent","provider":"Replit","category":"编程","url":"https://replit.com/","access":"daily","categories":["编程","智能体"],"note":"原 Ghostwriter；Starter 免费额度有限","source":"https://replit.com/pricing","features":["编程","智能体"],"verified":true,"mainstream":true,"aliases":["Ghostwriter"]},{"name":"Tabnine","provider":"Tabnine","category":"编程","url":"https://www.tabnine.com/","access":"paid","categories":["编程"],"note":"原免费版不保证仍提供；按当前企业方案核实","source":"https://www.tabnine.com/pricing/","features":["编程"],"verified":true,"mainstream":true},{"name":"Jasper","provider":"Jasper","category":"写作","url":"https://www.jasper.ai/","access":"trial","categories":["写作","营销"],"note":"营销文案与品牌内容，试用后付费","source":"https://www.jasper.ai/pricing","features":["写作","营销"],"verified":true,"mainstream":true},{"name":"Grammarly","provider":"Grammarly","category":"写作","url":"https://www.grammarly.com/","access":"free","categories":["写作","办公"],"note":"基础拼写语法校正免费","source":"https://www.grammarly.com/plans","features":["写作","办公"],"verified":true,"mainstream":true},{"name":"DeepL 翻译","provider":"DeepL","category":"翻译","url":"https://www.deepl.com/translator","access":"free","categories":["翻译"],"note":"网页版基础翻译免费；API 与 Pro 独立计费","source":"https://www.deepl.com/translator","features":["翻译"],"verified":true,"mainstream":true},{"name":"Google 翻译","provider":"Google Translate","category":"翻译","url":"https://translate.google.com/","access":"free","categories":["翻译"],"note":"公开网页翻译；Cloud Translation API 独立计费","source":"https://translate.google.com/","features":["翻译"],"login":"基础文本翻译免注册","verified":true,"mainstream":true,"guest":true},{"name":"OpenAI Playground","provider":"OpenAI","category":"API/开发","url":"https://platform.openai.com/playground","access":"paid","categories":["API/开发","编程"],"note":"使用 API 账户额度，ChatGPT 订阅不等同 API 余额","source":"https://help.openai.com/en/articles/20001626-api-credits-benefit-for-eligible-chatgpt-subscriptions","features":["API/开发","编程"],"verified":true,"mainstream":true},{"name":"Copilot Studio","provider":"Microsoft","category":"智能体","url":"https://www.microsoft.com/en/copilot/microsoft-copilot-studio","access":"trial","categories":["智能体","办公"],"note":"原 Power Virtual Agents；试用。","source":"https://www.microsoft.com/en/copilot/pricing/copilot-studio","features":["智能体","办公"],"verified":true,"mainstream":true,"aliases":["Power Virtual Agents","PVA"]},{"name":"watsonx Assistant","provider":"IBM","category":"智能体","url":"https://cloud.ibm.com/catalog/services/watsonx-assistant","access":"trial","categories":["智能体","API/开发"],"note":"原 Watson Assistant；Lite 评估。","source":"https://cloud.ibm.com/docs/watson-assistant?topic=watson-assistant-watson-assistant-faqs","features":["智能体","API/开发"],"verified":true,"mainstream":true,"aliases":["IBM Watson Assistant","Watson Assistant Lite"]},{"name":"Brand Studio","provider":"Stability AI","category":"作图","url":"https://brandstudio.com/","access":"paid","categories":["作图","图生图","修图"],"note":"原 DreamStudio；旧域名已重定向，订阅额度不等于免费","source":"https://kb.stability.ai/knowledge-base/-fraud-alert-identifying-genuine-dream-studio-transactions-and-reporting-fraud","features":["作图","图生图","修图"],"verified":true,"mainstream":true,"aliases":["DreamStudio","Stable Diffusion"]},{"name":"Craiyon","provider":"Craiyon","category":"作图","url":"https://www.craiyon.com/en","access":"free","categories":["作图"],"note":"原 DALL-E Mini；基础文生图免费，付费功能另计","source":"https://www.craiyon.com/en","features":["作图"],"verified":true,"mainstream":true,"aliases":["DALL-E Mini","DALL·E Mini"]},{"name":"Copy.ai","provider":"Copy.ai","category":"写作","url":"https://www.copy.ai/","access":"paid","categories":["写作","营销","办公"],"note":"商业营销平台；当前免费试用资格待确认，不列作持续免费","source":"https://www.copy.ai/prices","features":["写作","营销","办公"],"verified":true,"mainstream":true},{"name":"Chatsonic","provider":"Writesonic","category":"聊天","url":"https://writesonic.com/chat","access":"free","categories":["聊天","写作","营销","搜索"],"note":"官方提供基础免费计划；高级功能付费","source":"https://writesonic.com/chat","features":["聊天","写作","营销","搜索"],"verified":true,"mainstream":true},{"name":"Poe","provider":"Quora Poe","category":"聊天","url":"https://poe.com/","access":"daily","categories":["聊天","作图"],"note":"多模型聊天；免费用户每日点数","source":"https://help.poe.com/hc/en-us/articles/19944206309524-Poe-FAQs","features":["聊天","作图"],"verified":true,"mainstream":true},{"name":"Elicit","provider":"Elicit","category":"搜索","url":"https://elicit.com/","access":"free","categories":["搜索","办公","写作"],"note":"论文检索与研究；Basic 免费，研究 Agent 有上限","source":"https://elicit.com/pricing","features":["搜索","办公","写作"],"verified":true,"mainstream":true},{"name":"Consensus","provider":"Consensus","category":"搜索","url":"https://consensus.app/","access":"free","categories":["搜索","办公"],"note":"论文循证问答；基础搜索免费","source":"https://help.consensus.app/en/articles/10087865-subscription-plans","features":["搜索","办公"],"verified":true,"mainstream":true},{"name":"ChatPDF","provider":"ChatPDF","category":"办公","url":"https://www.chatpdf.com/","access":"free","categories":["办公","聊天","搜索"],"note":"PDF、文件问答；基础功能有限","source":"https://www.chatpdf.com/","features":["办公","聊天","搜索"],"verified":true,"mainstream":true},{"name":"Cursor","provider":"Cursor","category":"编程","url":"https://cursor.com/","access":"free","categories":["编程","智能体"],"note":"AI 编程客户端；免费计划。","source":"https://cursor.com/pricing","features":["编程","智能体"],"verified":true,"mainstream":true},{"name":"Antigravity","provider":"Google","category":"编程","url":"https://antigravity.google/","access":"free","categories":["编程","智能体"],"note":"Google AI 编程工具；个人免费计划有周限额","source":"https://antigravity.google/pricing","features":["编程","智能体"],"verified":true,"mainstream":true},{"name":"Ollama","provider":"Ollama","category":"本地","url":"https://ollama.com/","access":"local","categories":["本地","编程","聊天"],"note":"本地开源模型推理；需要安装及设备算力，云服务另计","source":"https://ollama.com/","features":["本地","编程","聊天"],"login":"需下载/部署","verified":true,"mainstream":true},{"name":"LM Studio","provider":"LM Studio","category":"本地","url":"https://lmstudio.ai/","access":"local","categories":["本地","聊天","编程"],"note":"本地模型与客户端；需要下载和设备算力","source":"https://lmstudio.ai/","features":["本地","聊天","编程"],"login":"需下载/部署","verified":true,"mainstream":true},{"name":"StableStudio","provider":"Stability AI","category":"本地","url":"https://github.com/Stability-AI/StableStudio","access":"local","categories":["本地","作图","编程"],"note":"开源生成界面；需自行部署，推理 API 可能收费","source":"https://github.com/Stability-AI/StableStudio","features":["本地","作图","编程"],"login":"需下载/部署","verified":true,"mainstream":true},{"name":"Groq Cloud","provider":"Groq","category":"API/开发","url":"https://console.groq.com/keys","access":"api","categories":["API/开发","免费API"],"note":"免费 API 计划限速；注册后申请密钥","source":"https://console.groq.com/docs/rate-limits","features":["API/开发","免费API"],"login":"需账号/API Key","verified":true,"mainstream":true},{"name":"Gemini API","provider":"Google","category":"API/开发","url":"https://aistudio.google.com/apikey","access":"api","categories":["API/开发","免费API"],"note":"部分模型有免费 API 层；账号及地区限制适用","source":"https://ai.google.dev/gemini-api/docs/pricing","features":["API/开发","免费API"],"login":"需账号/API Key","verified":true,"mainstream":true},{"name":"OpenRouter 免费模型","provider":"OpenRouter","category":"API/开发","url":"https://openrouter.ai/collections/free-models","access":"api","categories":["API/开发","免费API"],"note":"仅免费模型路由；付费模型单独计费","source":"https://openrouter.ai/collections/free-models","features":["API/开发","免费API"],"login":"需账号/API Key","verified":true,"mainstream":true},{"name":"Workers AI","provider":"Cloudflare","category":"API/开发","url":"https://developers.cloudflare.com/workers-ai/","access":"api","categories":["API/开发","免费API"],"note":"每天免费算力额度；部分模型仅付费计划可用","source":"https://developers.cloudflare.com/workers-ai/platform/pricing/","features":["API/开发","免费API"],"login":"需账号/API Key","verified":true,"mainstream":true},{"name":"Cohere API","provider":"Cohere","category":"API/开发","url":"https://dashboard.cohere.com/","access":"trial","categories":["API/开发"],"note":"免费试验密钥限额，仅评估；生产使用收费","source":"https://docs.cohere.com/v2/docs/cohere-faqs","features":["API/开发"],"verified":true,"mainstream":true},{"name":"Google AI 开发文档","provider":"Google","category":"API/开发","url":"https://ai.google.dev/","access":"free","categories":["API/开发","编程"],"note":"免费阅读开发文档；实际调用按模型与账号计费","source":"https://ai.google.dev/","features":["API/开发","编程"],"verified":true,"mainstream":true},{"name":"Microsoft Designer","provider":"Microsoft","category":"作图","url":"https://designer.microsoft.com/","access":"free","categories":["作图","修图","办公"],"note":"网页设计与图片工具；AI 额度随账号而变","source":"https://designer.microsoft.com/","features":["作图","修图","办公"],"verified":true,"mainstream":true},{"name":"Writesonic","provider":"Writesonic","category":"营销","url":"https://writesonic.com/","access":"trial","categories":["营销","写作"],"note":"SEO 与内容营销，免费试用后按计划收费","source":"https://writesonic.com/pricing","features":["营销","写作"],"verified":true,"mainstream":true},{"name":"IBM watsonx.ai","provider":"IBM","category":"API/开发","url":"https://www.ibm.com/products/watsonx-ai","access":"trial","categories":["API/开发","智能体"],"note":"Lite 及试用资源限额，生产服务可能收费","source":"https://www.ibm.com/products/watsonx-ai/pricing","features":["API/开发","智能体"],"verified":true,"mainstream":true}];
const MAINSTREAM_TOOL_META={"https://chatgpt.com/":{"mainstream":true,"aliases":["OpenAI","ChatGPT"],"categories":["聊天","写作","办公","作图"],"access":"free"},"https://claude.ai/":{"mainstream":true,"categories":["聊天","写作","编程","办公"]},"https://gemini.google.com/app":{"mainstream":true,"categories":["聊天","搜索","写作","编程","作图","办公","识图"],"features":["图片问答","附件分析"],"access":"daily","login":"识图需 Google 登录","note":"官网限额免费，与 AI Studio API 无关。","source":"https://support.google.com/gemini/answer/14903178"},"https://www.perplexity.ai/":{"mainstream":true,"categories":["聊天","搜索","办公"]},"https://copilot.microsoft.com/":{"mainstream":true,"aliases":["Bing Chat","必应"],"categories":["聊天","搜索","办公"]},"https://github.com/features/copilot":{"mainstream":true,"categories":["编程","智能体"],"note":"Copilot Free 与符合资格的学生计划；用量有限"},"https://huggingface.co/spaces":{"mainstream":true,"categories":["目录","编程","作图","聊天"]},"https://aistudio.google.com/":{"mainstream":true,"categories":["编程","API/开发","聊天"]},"https://notebooklm.google.com/":{"mainstream":true,"categories":["写作","办公","搜索"]},"https://www.deepl.com/write":{"mainstream":true,"categories":["写作","办公"]},"https://chat.deepseek.com/":{"mainstream":true,"categories":["聊天","写作","编程"]},"https://www.canva.com/":{"mainstream":true,"categories":["作图","办公"]},"https://duck.ai/":{"mainstream":true,"categories":["聊天"],"access":"free"}};
const PERCHANCE_ADDITIONS=[{"provider":"Perchance","name":"Astra AI","category":"角色","categories":["角色","聊天"],"url":"https://perchance.org/astra-ai","features":["AI 陪伴","角色对话"],"access":"community","note":"入口已核对，生成未验证。","aliases":["Astra","阿斯特拉","Астра"]},{"provider":"Perchance","name":"AI Chat 社区版","category":"聊天","categories":["聊天"],"url":"https://perchance.org/arkisbaj83","features":["AI 对话"],"access":"community","guest":true,"login":"页面标注免注册","note":"入口已核对，生成未验证。"},{"provider":"Perchance","name":"SageSupport","category":"角色","categories":["角色","聊天"],"url":"https://perchance.org/sagesupport-chatbot","features":["角色聊天"],"access":"community","guest":true,"login":"页面标注免注册","note":"入口已核对，生成未验证。"},{"provider":"Perchance","name":"Character Make","category":"作图","categories":["作图","角色创建"],"url":"https://perchance.org/charctermake","features":["角色图片"],"access":"community","guest":true,"login":"页面标注免注册","note":"入口已核对，生成未验证。"},{"provider":"Perchance","name":"AI Logo Generator","category":"作图","categories":["作图"],"url":"https://perchance.org/ai-logo-generator","features":["Logo 设计"],"access":"community","note":"入口已核对，生成未验证。"},{"provider":"Perchance","name":"AI Landscape","category":"作图","categories":["作图"],"url":"https://perchance.org/ai-landscape-generator","features":["风景生成"],"access":"community","guest":true,"login":"页面标注免注册","note":"入口已核对，生成未验证。"},{"provider":"Perchance","name":"Pretty AI Art","category":"作图","categories":["作图"],"url":"https://perchance.org/43ho1oqd9l","features":["人物绘画"],"access":"community","guest":true,"login":"页面标注免注册","note":"入口已核对，生成未验证。"},{"provider":"Perchance","name":"Nekonome Chan","category":"角色","categories":["角色","聊天"],"url":"https://perchance.org/nekonome-chan","features":["角色对话"],"access":"community","guest":true,"login":"页面标注免注册","note":"入口已核对，生成未验证。"},{"provider":"Perchance","name":"AI Chat 社区版 2","category":"聊天","categories":["聊天"],"url":"https://perchance.org/7h81gglxqf","features":["AI 对话"],"access":"community","guest":true,"login":"页面标注免注册","note":"入口已核对，生成未验证。"},{"provider":"Perchance","name":"ASChat · 高级角色代码","category":"角色","categories":["角色","聊天","角色创建","编程"],"url":"https://perchance.org/aschat","features":["自定义 JavaScript","角色编辑器","社区代码库"],"note":"社区生成器。"},{"provider":"Perchance","name":"高级角色创建器 Enhanced","category":"角色","categories":["角色","角色创建","作图"],"url":"https://perchance.org/enhanced-character-generator","features":["角色卡","角色导出","人物图像"],"note":"社区生成器。"},{"provider":"Perchance","name":"Unseen Scribe · 社区角色库","category":"角色","categories":["角色","角色创建","目录"],"url":"https://perchance.org/unseen-scribe-library","features":["社区角色","JSON 与 PNG 角色卡","搜索导出"],"note":"社区生成器。"},{"provider":"Perchance","name":"Unseen Scribe · 创作者工具集","category":"目录","categories":["目录","角色","角色创建"],"url":"https://perchance.org/unseen-scribe","features":["社区工具合集","角色创作"],"note":"社区生成器。"},{"provider":"Perchance","name":"Unseen Scribe · 图像实验室","category":"作图","categories":["作图","角色"],"url":"https://perchance.org/unseen-scribe-image-lab","features":["人物图像","多风格"],"note":"社区生成器。"},{"provider":"Perchance","name":"Custom Code · 自定义代码","category":"编程","categories":["编程","角色创建"],"url":"https://perchance.org/custom-code","features":["自定义代码","生成器编辑"],"note":"社区生成器。"},{"provider":"Perchance","name":"角色聊天开发文档","category":"编程","categories":["编程","角色","角色创建"],"url":"https://perchance.org/ai-character-chat-docs","features":["角色代码","记忆","世界观"],"note":"社区生成器。"},{"provider":"Perchance","name":"高级人物生成器","category":"角色","categories":["角色","角色创建"],"url":"https://perchance.org/adv-char-gen","features":["人物设定","角色创建"],"note":"社区生成器。"},{"provider":"Perchance","name":"Jerms · 人物生成器","category":"角色","categories":["角色","角色创建"],"url":"https://perchance.org/jermsgen","features":["角色生成"],"note":"社区生成器。"},{"provider":"Perchance","name":"人物外貌生成器","category":"角色","categories":["角色","角色创建"],"url":"https://perchance.org/appearance-generator","features":["外貌设定"],"note":"社区生成器。"},{"provider":"Perchance","name":"故事生成扩展版","category":"写作","categories":["写作"],"url":"https://perchance.org/ai-story-generator-extended","features":["故事创作","扩展工具"],"note":"社区生成器。"},{"provider":"Perchance","name":"AS Ghost Writer","category":"写作","categories":["写作","角色"],"url":"https://perchance.org/as-ghost-writer","features":["人物故事","AI 写作"],"note":"社区生成器。"},{"provider":"Perchance 社区","name":"角色卡与自定义代码库","category":"角色","categories":["角色","角色创建","编程","目录"],"url":"https://github.com/nosfertm/perchance-character-database","features":["共享角色","自定义代码","导入文档"],"note":"社区 GitHub 资源库，不是独立聊天服务。"}];
const PERCHANCE_COMMUNITY_TOOLS=[{"provider":"Perchance","name":"R.M Photo Generator","category":"作图","url":"https://perchance.org/rm-photo-generator","features":["写实摄影"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"专业摄影 2","category":"作图","url":"https://perchance.org/prpg2","features":["写实摄影","图片放大"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"专业摄影 1","category":"作图","url":"https://perchance.org/prpg","features":["写实摄影","风格控制"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"AI Image Studio","category":"作图","url":"https://perchance.org/w07bbo48qj","features":["图像工作室"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"BadGrampy 绘图","category":"作图","url":"https://perchance.org/badgrampy-simple-ai-image-generator","features":["简洁作图"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"想象王国","category":"作图","url":"https://perchance.org/tkoi","features":["多风格绘图"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"You Are THE BEST","category":"作图","url":"https://perchance.org/you-are-the-best","features":["多风格摄影"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"批量提示词测试","category":"作图","url":"https://perchance.org/mspt","features":["多提示词对比"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"图片提示词优化","category":"作图","url":"https://perchance.org/image-prompt-optimizer","features":["提示词优化","图像生成"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"Daveed 图片提示词","category":"作图","url":"https://perchance.org/daveeds-image-prompt-generator","features":["图片提示词"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"Multi-Flux 绘图","category":"作图","url":"https://perchance.org/ufo-flux1s-flux-upscaled","features":["图像生成"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"Real Image Editor","category":"修图","url":"https://perchance.org/ried","features":["图片编辑"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"互动拼图制作","category":"修图","url":"https://perchance.org/icollage","features":["拼图"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"Story AI","category":"写作","url":"https://perchance.org/story-ai","features":["故事创作"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"Burg 故事生成","category":"写作","url":"https://perchance.org/burgs-take-ai-story-generator","features":["故事创作"],"note":"社区工具；生成未验证。"},{"provider":"Perchance","name":"代码项目生成","category":"编程","url":"https://perchance.org/code-project-generator-public-use","features":["项目代码"],"note":"社区工具；生成未验证。"}];
// Official external office destinations. No API credentials or inferred free quotas.
const VERIFIED_CN_OFFICE_TOOLS=[{"name":"千问办公","provider":"阿里","url":"https://qwenwork.cn/app","category":"智能体","categories":["智能体","办公","编程"],"features":["办公文档","表格","PPT","网页发布"],"access":"daily","note":"网页版免费档。","source":"https://qwenwork.cn/pricing?audience=individual&billing=monthly","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"腾讯 WorkBuddy","provider":"腾讯","url":"https://www.workbuddy.cn/work/","category":"智能体","categories":["智能体","办公","编程"],"features":["办公自动化","电脑操作","代码"],"access":"trial","note":"电脑客户端；限时免费。","source":"https://www.workbuddy.cn/announcement/","verified":true,"mainstream":true,"login":"按原站要求","roleLabel":"客户端入口"},{"name":"豆包工作","provider":"字节跳动","url":"https://www.doubao.com/work","category":"智能体","categories":["智能体","办公","编程"],"features":["文档表格","网页应用","飞书协作"],"access":"paid","note":"官方电脑客户端下载入口，也可通过豆包或飞书使用；免费额度待核。","source":"https://www.bytedance.com/newsroom/introducing-doubao-work?locale=zh","verified":true,"mainstream":true,"login":"按原站要求","roleLabel":"客户端入口"},{"name":"百度搭子 DuMate","provider":"百度","url":"https://dumate.cn/","category":"智能体","categories":["智能体","办公","编程"],"features":["电脑操作","本地文件","办公自动化"],"access":"paid","note":"官方客户端；免费权益待核。","source":"https://cloud.baidu.com/discover/dumate-official-manual.html","verified":true,"mainstream":true,"login":"按原站要求","roleLabel":"客户端入口"},{"name":"WPS 灵犀","provider":"金山办公","url":"https://lingxi.cn/","category":"办公","categories":["办公","智能体","写作"],"features":["Word","Excel","PPT"],"access":"paid","note":"Web / 客户端。","source":"https://lingxi.cn/","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"讯飞 Loomy","provider":"科大讯飞","url":"https://loomy.xunfei.cn/","category":"智能体","categories":["智能体","办公"],"features":["文件处理","多智能体","自动化"],"access":"paid","note":"工作助手；开放情况待核。","source":"https://loomy.xunfei.cn/","verified":true,"mainstream":true,"login":"按原站要求","roleLabel":"客户端入口"},{"name":"有道 LobsterAI","provider":"网易有道","url":"https://lobsterai.youdao.com/","category":"智能体","categories":["智能体","办公","本地"],"features":["本地智能体","技能","远程任务"],"access":"local","note":"本地客户端；模型供应商调用可能收费，非本站内置执行。","source":"https://lobsterai.youdao.com/","verified":true,"mainstream":true,"login":"按原站要求","roleLabel":"客户端入口"},{"name":"Kimi","provider":"月之暗面","url":"https://www.kimi.com/","category":"聊天","categories":["聊天","办公","写作","搜索"],"features":["问答","文档分析","调研"],"access":"daily","note":"网页版；个人账号。","source":"https://www.kimi.com/help/new-user-guide/overview","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"千问（通义千问）","provider":"阿里","url":"https://www.qianwen.com/","category":"聊天","categories":["聊天","办公","写作"],"features":["问答","文档","创作"],"access":"free","note":"国内官方助手。","source":"https://www.qianwen.com/","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"百度文心助手（文心一言）","provider":"百度","url":"https://wenxin.baidu.com/","category":"聊天","categories":["聊天","办公","写作"],"features":["问答","办公","内容创作"],"access":"free","note":"文心助手（原文心一言）。","source":"https://yiyan.baidu.com/","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"腾讯元宝","provider":"腾讯","url":"https://yuanbao.tencent.com/","category":"聊天","categories":["聊天","办公","搜索"],"features":["问答","文档","搜索"],"access":"free","note":"腾讯官方助手。","source":"https://yuanbao.tencent.com/","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"智谱清言","provider":"智谱","url":"https://chatglm.cn/","category":"聊天","categories":["聊天","智能体","办公"],"features":["AI问答","云端Agent","文档"],"access":"paid","note":"","source":"https://chatglm.cn/legal/agreement","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"讯飞星火","provider":"科大讯飞","url":"https://xinghuo.xfyun.cn/","category":"聊天","categories":["聊天","办公","写作"],"features":["问答","办公","创作"],"access":"paid","note":"官方入口；具体免费档及登录权益待核。","source":"https://xinghuo.xfyun.cn/","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"AiPPT","provider":"AiPPT","url":"https://www.aippt.cn/","category":"办公","categories":["办公","写作"],"features":["PPT生成","文档转演示"],"access":"trial","note":"官网有免费开始入口；生成和导出权限按账户方案执行。","source":"https://www.aippt.cn/help-center/","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"ChatPPT","provider":"必优科技","url":"https://www.chat-ppt.com/","category":"办公","categories":["办公","写作"],"features":["PPT生成","智能排版"],"access":"paid","note":"Office/WPS 插件。","source":"https://www.chat-ppt.com/","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"酷表 ChatExcel","provider":"元空智能","url":"https://www.chatexcel.com/","category":"办公","categories":["办公","智能体"],"features":["Excel处理","数据分析","PPT"],"access":"trial","note":"试用或注册积分。","source":"https://chatexcel.com/","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"360 苏打办公","provider":"360","url":"https://bangong.360.cn/","category":"办公","categories":["办公","写作"],"features":["文档工具","办公服务"],"access":"paid","note":"官网可能要求使用360安全浏览器；移动端和免费权益待核。","source":"https://bangong.360.cn/","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"讯飞听见","provider":"科大讯飞","url":"https://www.iflyrec.com/","category":"音频","categories":["音频","办公","翻译"],"features":["会议转写","录音转文字","纪要"],"access":"paid","note":"语音转写。","source":"https://www.iflyrec.com/","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"讯飞智文","provider":"科大讯飞","url":"https://zhiwen.xfyun.cn/","category":"办公","categories":["办公","写作"],"features":["PPT","Word"],"access":"paid","note":"官方文档生成工具；生成与导出免费权益待核。","source":"https://zhiwen.xfyun.cn/","verified":true,"mainstream":true,"login":"按原站要求"},{"name":"通义听悟","provider":"阿里云","url":"https://tingwu.aliyun.com/","category":"音频","categories":["音频","办公","翻译"],"features":["音视频转写","会议纪要"],"access":"trial","note":"官网提供免费体验入口；具体额度及API计费另行核实。","source":"https://tingwu.aliyun.com/","verified":true,"mainstream":true,"login":"按原站要求"}];
// External-only personal agents belong to the existing tool directory, not to the model hall.
const EXTERNAL_PERSONAL_AGENT_TOOLS=[
 {name:"GPT Dots",provider:"OpenAI",url:"https://chatgpt.com/dots",category:"智能体",categories:["智能体","办公"],features:["个人智能体","持续任务"],access:"paid",note:"ChatGPT 官方入口；非站内任务 API。",source:"https://help.openai.com/en/articles/20001530-getting-started-with-your-dot",verified:true,mainstream:true,login:"需登录；手机使用 ChatGPT App"},
 {name:"千问 Go!",provider:"阿里",url:"https://www.qianwen.com/chat/workbench",category:"智能体",categories:["智能体","办公"],features:["个人智能体","多步骤任务"],note:"官方工作台入口；免费额度未核实，不调用个人网页版积分。",source:"https://www.qianwen.com/chat/workbench",verified:true,mainstream:true,login:"按原站要求",aliases:["千问Go","Qwen Go"]},
 {name:"Dola",provider:"Dola",url:"https://www.dola.com/chat/",category:"智能体",categories:["智能体","办公","聊天","作图"],features:["多模态助手","办公创作"],note:"官方网页入口；免费额度未核实，无已核实任务提交 API。",source:"https://www.dola.com/about/trust_center",verified:true,mainstream:true,login:"按原站要求"}
];
const VERIFIED_PRODUCTIVITY_TOOLS=[{"name":"Fizzdoc · OCR 图片转文字","provider":"Fizzdoc","category":"识图","url":"https://fizzdoc.com/image-to-text/","categories":["识图","办公","修图","本地"],"features":["OCR","截图文字","扫描件"],"access":"local","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"Fizzdoc · 视频转文字","provider":"Fizzdoc","category":"视频","url":"https://fizzdoc.com/video-to-text/","categories":["视频","音频","办公","本地"],"features":["视频转录","字幕","Whisper"],"access":"local","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"Fizzdoc · Office 文件阅读","provider":"Fizzdoc","category":"办公","url":"https://fizzdoc.com/view/","categories":["办公","本地"],"features":["Word","Excel","PDF","CSV","文件查看"],"access":"local","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"Fizzdoc · 办公与音视频工具","provider":"Fizzdoc","category":"办公","url":"https://fizzdoc.com/","categories":["办公","本地","音频","视频","修图","识图"],"features":["Word","Excel","PPT","OCR","去背景","音频转文字"],"access":"local","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"WaveSpeed · AI 高清放大","provider":"WaveSpeed","category":"修图","url":"https://wavespeed.ai/free-tools/image-upscaler","categories":["修图","本地"],"features":["超分辨率","2倍","4倍","高清修复"],"access":"local","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"WaveSpeed · 图片尺寸转换","provider":"WaveSpeed","category":"修图","url":"https://wavespeed.ai/free-tools/image-resizer","categories":["修图","本地"],"features":["图片缩放","批量图片处理"],"access":"local","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"WaveSpeed · 本地免费工具箱","provider":"WaveSpeed","category":"综合","url":"https://wavespeed.ai/free-tools","categories":["综合","办公","识图","音频","视频","修图","本地"],"features":["背景移除","语音转文字","PDF转Word","图片增强"],"access":"local","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"WaveSpeed · 本地音乐生成","provider":"WaveSpeed","category":"音频","url":"https://wavespeed.ai/free-tools/ai-music-generator","categories":["音频","音乐","本地"],"features":["文字生成伴奏","原创器乐"],"access":"local","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"Mermaid · 流程图和思维导图","provider":"Mermaid","category":"办公","url":"https://mermaid.live/edit","categories":["办公","编程","思维导图"],"features":["流程图","思维导图","时序图","SVG"],"access":"free","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"draw.io · 免费图表编辑","provider":"draw.io","category":"办公","url":"https://app.diagrams.net/","categories":["办公","思维导图"],"features":["流程图","架构图","组织图"],"access":"free","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"Ezgif · 多图合成GIF","provider":"Ezgif","category":"动图","url":"https://ezgif.com/maker","categories":["动图","视频","修图"],"features":["GIF","多图合成","动态表情包"],"access":"free","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"Ezgif · GIF缩放与处理","provider":"Ezgif","category":"动图","url":"https://ezgif.com/resize","categories":["动图","修图","视频"],"features":["GIF缩放","动图压缩","批量处理"],"access":"free","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"DuckDuckGo · 网页搜索","provider":"DuckDuckGo","category":"搜索","url":"https://duckduckgo.com/","categories":["搜索"],"features":["网页搜索","实时检索"],"access":"free","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"MusicGen · 社区音乐演示","provider":"Meta","category":"音频","url":"https://huggingface.co/spaces/facebook/MusicGen","categories":["音频","音乐"],"features":["文字生成音乐","开源模型演示"],"access":"community","verified":true,"guest":false,"login":"社区演示或下载模型；可能需登录和算力","note":"模型演示或本地模型；不代表可直接调用的免费API。"},{"name":"AudioGen · 开源音效模型","provider":"Meta","category":"音频","url":"https://huggingface.co/facebook/audiogen-medium","categories":["音频","音乐","本地"],"features":["文字生成音效","本地GPU模型"],"access":"local","verified":true,"guest":false,"login":"社区演示或下载模型；可能需登录和算力","note":"模型演示或本地模型；不代表可直接调用的免费API。"},{"name":"Wasm Tools · 本地文件工具","provider":"Wasm Tools","category":"综合","url":"https://wasmtools.dev/","categories":["综合","本地","办公","音频","视频","修图","识图"],"features":["OCR","Word","Excel","PPT","背景移除","转录"],"access":"local","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"BrowseryTools · 本地AI工具","provider":"BrowseryTools","category":"综合","url":"https://browserytools.com/","categories":["综合","本地","办公","翻译","音频","视频","修图","识图"],"features":["语音转文字","字幕","图片增强","翻译","OCR"],"access":"local","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"PixelTools · 批量媒体和文件处理","provider":"PixelTools","category":"综合","url":"https://pixeltools.io/","categories":["综合","修图","音频","视频","办公","识图"],"features":["图片批量处理","文件转换","OCR","音频处理"],"access":"free","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"name":"Toolvy · 音视频字幕编辑","provider":"Toolvy","category":"视频","url":"https://toolvy.net/","categories":["视频","音频","本地","修图"],"features":["字幕","视频处理","音频处理"],"access":"local","verified":true,"guest":true,"login":"公开网页基础工具","note":"公开功能已核对；实际操作待验证。"},{"provider":"Thinkfree","name":"Thinkfree · Office 在线制作","category":"办公","categories":["办公"],"url":"https://onlineoffice.thinkfree.com/","features":["Word","Excel","PowerPoint","在线编辑"],"access":"free","verified":true,"note":"免费编辑器。"},{"provider":"Chaxus","name":"Chaxus · 本地 Office 编辑","category":"办公","categories":["办公","本地"],"url":"https://edit.chaxus.com/","features":["创建文档","DOCX","XLSX","PPTX","本地编辑"],"access":"local","verified":true,"guest":true,"login":"无需账号","note":"公开说明为浏览器本地编辑，可创建空白文件；兼容性取决于设备。"},{"provider":"jsfxr","name":"jsfxr · 游戏音效生成","category":"音频","categories":["音频","音乐","本地"],"url":"https://sfxr.me/","features":["复古游戏音效","音效合成","WAV"],"access":"local","verified":true,"guest":true,"login":"无需账号","note":"浏览器音效合成，不是大模型文字生成音效。"}];
const PERCHANCE_IMAGE_CHAT_TOOLS=[{"provider":"Perchance","name":"Better AI Image Generator","category":"作图","categories":["作图"],"url":"https://perchance.org/better-ai-image-generator","features":["文字生成图片"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["better-ai-image-generator"],"source":"https://perchance.org/better-ai-image-generator"},{"provider":"Perchance","name":"AI Image Generator · Image URL","category":"作图","categories":["作图"],"url":"https://perchance.org/ai-image-url","features":["图片生成"],"access":"community","verified":true,"note":"入口已核对，生成未验证。","aliases":["ai-image-url"],"source":"https://perchance.org/ai-image-url"},{"provider":"Perchance","name":"AI Image Generator · 3ghr7wjn8e","category":"作图","categories":["作图"],"url":"https://perchance.org/3ghr7wjn8e","features":["文字生成图片"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["3ghr7wjn8e"],"source":"https://perchance.org/3ghr7wjn8e"},{"provider":"Perchance","name":"AI Image Generator · umgz4xz2xn","category":"作图","categories":["作图"],"url":"https://perchance.org/umgz4xz2xn","features":["文字生成图片"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["umgz4xz2xn"],"source":"https://perchance.org/umgz4xz2xn"},{"provider":"Perchance","name":"AI Image Generator · l7wjej7gt4","category":"作图","categories":["作图"],"url":"https://perchance.org/l7wjej7gt4","features":["文字生成图片"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["l7wjej7gt4"],"source":"https://perchance.org/l7wjej7gt4"},{"provider":"Perchance","name":"Fast Free AI Image Generator","category":"作图","categories":["作图"],"url":"https://perchance.org/new-image-gen","features":["文字生成图片"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["new-image-gen"],"source":"https://perchance.org/new-image-gen"},{"provider":"Perchance","name":"Imgevo · 批量提示词作图","category":"作图","categories":["作图"],"url":"https://perchance.org/imgevo","features":["批量提示词、种子、ZIP 下载"],"access":"community","verified":true,"note":"入口已核对，生成未验证。","aliases":["imgevo"],"source":"https://perchance.org/imgevo"},{"provider":"Perchance","name":"AI Image Generator · azkiohdwcj","category":"作图","categories":["作图"],"url":"https://perchance.org/azkiohdwcj","features":["文字生成图片"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["azkiohdwcj"],"source":"https://perchance.org/azkiohdwcj"},{"provider":"Perchance","name":"AI Image Generator · df7qgnkgxo","category":"作图","categories":["作图"],"url":"https://perchance.org/df7qgnkgxo","features":["文字生成图片"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["df7qgnkgxo"],"source":"https://perchance.org/df7qgnkgxo"},{"provider":"Perchance","name":"My AI Image Generator","category":"作图","categories":["作图"],"url":"https://perchance.org/uus69max0w","features":["文字生成图片、多风格"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["uus69max0w"],"source":"https://perchance.org/uus69max0w"},{"provider":"Perchance","name":"Stunning Images","category":"作图","categories":["作图"],"url":"https://perchance.org/stunning-images","features":["图片生成"],"access":"community","verified":true,"note":"入口已核对，生成未验证。","aliases":["stunning-images"],"source":"https://perchance.org/stunning-images"},{"provider":"Perchance","name":"Free The Vibe Arts","category":"作图","categories":["作图"],"url":"https://perchance.org/ftvaiart","features":["AI 艺术绘图"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["ftvaiart"],"source":"https://perchance.org/ftvaiart"},{"provider":"Perchance","name":"AI Image Generator · R&D","category":"作图","categories":["作图"],"url":"https://perchance.org/r-and-d","features":["图片生成"],"access":"community","verified":true,"note":"入口已核对，生成未验证。","aliases":["r-and-d"],"source":"https://perchance.org/r-and-d"},{"provider":"Perchance","name":"AI Image Generator · ImageGenAndCaption","category":"作图","categories":["作图"],"url":"https://perchance.org/imagegenandcaptionfromimagegen","features":["文字生成图片"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["imagegenandcaptionfromimagegen"],"source":"https://perchance.org/imagegenandcaptionfromimagegen"},{"provider":"Perchance","name":"Text to Image with Negative Prompt","category":"作图","categories":["作图"],"url":"https://perchance.org/text-to-image-with-neg","features":["正向及负向提示词"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["text-to-image-with-neg"],"source":"https://perchance.org/text-to-image-with-neg"},{"provider":"Perchance","name":"AI Chat · aq7t07461n","category":"聊天","categories":["聊天"],"url":"https://perchance.org/aq7t07461n","features":["AI 对话"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["aq7t07461n"],"source":"https://perchance.org/aq7t07461n"},{"provider":"Perchance","name":"Mr S's AI Chat","category":"聊天","categories":["聊天"],"url":"https://perchance.org/csm2b5489r","features":["AI 对话"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["csm2b5489r"],"source":"https://perchance.org/csm2b5489r"},{"provider":"Perchance","name":"AI Character Chat · 5pwegbx6om","category":"角色","categories":["角色","聊天"],"url":"https://perchance.org/5pwegbx6om","features":["角色聊天"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["5pwegbx6om"],"source":"https://perchance.org/5pwegbx6om"},{"provider":"Perchance","name":"AI Character Chat · zqk8zrlhwc","category":"角色","categories":["角色","聊天"],"url":"https://perchance.org/zqk8zrlhwc","features":["角色聊天"],"access":"community","verified":true,"guest":true,"login":"原站标注免注册","note":"入口已核对，生成未验证。","aliases":["zqk8zrlhwc"],"source":"https://perchance.org/zqk8zrlhwc"}];
const EXTERNAL_IMAGE_EDIT_SITES=[{"provider":"Nifkit","name":"Nifkit · 照片去杂物","category":"修图","categories":["修图"],"url":"https://nifkit.com/en/object-remover/","features":["涂抹去杂物","免登录"],"access":"free","guest":true,"login":"无需注册","note":"在原站的浏览器页面处理，照片不上传。","verified":true},{"provider":"Free Image to Image","name":"Free Image to Image · 免费图生图","category":"图生图","categories":["图生图","修图"],"url":"https://freeimagetoimage.com/","features":["上传参考图","提示词换装","场景修改"],"access":"daily","guest":true,"login":"无需注册","note":"每日3次免费。","verified":true},{"provider":"FastImg","name":"FastImg · AI 图片编辑","category":"图生图","categories":["图生图","修图"],"url":"https://fastimg.ai/","features":["参考图编辑","连续修改"],"access":"free","guest":true,"login":"无需注册","note":"免费基础编辑。","verified":true},{"provider":"Turner AI","name":"Turner AI · 免费图生图","category":"图生图","categories":["图生图","修图"],"url":"https://turner.art/","features":["上传原图","自然语言修改","连续编辑"],"access":"free","guest":true,"login":"无需注册","note":"免费基础编辑。","verified":true},{"provider":"HivePic","name":"HivePic · AI 图生图","category":"图生图","categories":["图生图","修图"],"url":"https://hivepic.com/image-to-image","features":["参考图重绘","场景","风格"],"access":"daily","guest":true,"login":"免费额度免注册","note":"原站提供每日免费积分；用完后受限。","verified":true},{"provider":"Seedream4Free","name":"Seedream · 免费图片编辑","category":"图生图","categories":["图生图","修图"],"url":"https://www.seedream4free.com/photo-editor","features":["参考图编辑","风格转换"],"access":"free","guest":true,"login":"无需注册","note":"免费使用。","verified":true},{"provider":"ImageHub","name":"ImageHub · AI 图生图","category":"图生图","categories":["图生图","修图"],"url":"https://imagehub.ai/free-ai-image-to-image-generator/","features":["上传参考图","提示词修改"],"access":"daily","guest":true,"login":"免登录免费体验","note":"高清下载权益待核。","verified":true},{"provider":"Hugging Face","name":"FLUX.2 Klein · 图片编辑","category":"图生图","categories":["图生图","修图"],"url":"https://huggingface.co/spaces/prithivMLmods/Flux.2-Klein-Edit-Ultra-Fast","features":["原图编辑","多图参考","场景修改"],"access":"community","login":"按原站额度","note":"真实编辑测试通过；共享 GPU 有排队及额度限制。","verified":true}];
const RUNNINGHUB_TOOL_SITES=[{"provider":"RunningHub","name":"RunningHub · 作图","category":"作图","categories":["作图"],"url":"https://www.runninghub.ai/features/ai-image-generator-online","features":["文生图","图片生成"],"access":"trial","login":"原站账号","note":"","verified":true},{"provider":"RunningHub","name":"RunningHub · 图生图","category":"图生图","categories":["图生图"],"url":"https://www.runninghub.ai/features/image-to-image","features":["上传原图","参考图编辑"],"access":"trial","login":"原站账号","note":"","verified":true},{"provider":"RunningHub","name":"RunningHub · 视频","category":"视频","categories":["视频"],"url":"https://www.runninghub.ai/features/ai-video-generator","features":["视频生成","文生视频"],"access":"trial","login":"原站账号","note":"","verified":true}];
const EXTRA_CREATION_TOOL_SITES=[{"provider":"RunningHub","name":"RunningHub · 图片转视频","category":"视频","categories":["视频"],"url":"https://www.runninghub.ai/features/image-to-video-ai","features":["图生视频","照片动画"],"access":"trial","login":"按原站要求","note":"","verified":true},{"provider":"RunningHub","name":"RunningHub · 高清放大","category":"修图","categories":["修图"],"url":"https://www.runninghub.ai/features/ai-image-upscaler","features":["图片增强","高清放大"],"access":"trial","login":"按原站要求","note":"","verified":true},{"provider":"RunningHub","name":"RunningHub · 动作迁移","category":"视频","categories":["视频"],"url":"https://www.runninghub.ai/features/ai-motion-transfer","features":["参考动作","角色动画"],"access":"trial","login":"按原站要求","note":"","verified":true},{"provider":"RunningHub","name":"RunningHub · 视频去除物体","category":"视频","categories":["视频"],"url":"https://www.runninghub.ai/features/remove-objects-from-video","features":["视频编辑","移除物体"],"access":"trial","login":"按原站要求","note":"","verified":true},{"provider":"Pollo AI","name":"Pollo AI · 作图","category":"作图","categories":["作图"],"url":"https://pollo.ai/ai-image-generator","features":["文生图","多模型作图"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"Pollo AI","name":"Pollo AI · 图生图","category":"图生图","categories":["图生图"],"url":"https://pollo.ai/image-to-image-ai","features":["上传参考图","提示词改图"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"Pollo AI","name":"Pollo AI · 视频生成","category":"视频","categories":["视频"],"url":"https://pollo.ai/ai-video","features":["文生视频","视频生成"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"Pollo AI","name":"Pollo AI · 图片转视频","category":"视频","categories":["视频"],"url":"https://pollo.ai/image-to-video","features":["图生视频","照片动画"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"Pollo AI","name":"Pollo AI · 图片编辑","category":"修图","categories":["修图"],"url":"https://pollo.ai/ai-photo-editor","features":["提示词修图","图片编辑"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"Vidu","name":"Vidu · 视频生成","category":"视频","categories":["视频"],"url":"https://www.vidu.com/ai-video-generator","features":["文生视频","图生视频","参考生视频"],"access":"daily","login":"按原站要求","note":"每月40免费积分。","verified":true},{"provider":"Vidu","name":"Vidu · 图片动画","category":"视频","categories":["视频"],"url":"https://go.vidu.com/ai-image-animator","features":["图生视频","照片动画"],"access":"daily","login":"按原站要求","note":"与原站免费积分共用。","verified":true},{"provider":"Pixlr","name":"Pixlr · AI 作图","category":"作图","categories":["作图"],"url":"https://pixlr.com/ai/ai-image-generator/","features":["文生图","图片生成"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"Pixlr","name":"Pixlr · 局部重绘","category":"图生图","categories":["图生图"],"url":"https://pixlr.com/ai/ai-generative-fill/","features":["上传图片","局部重绘","生成式填充"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"Pixlr","name":"Pixlr · 视频生成","category":"视频","categories":["视频"],"url":"https://pixlr.com/video-generator/","features":["文生视频","图生视频"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"SeaArt","name":"SeaArt · 作图","category":"作图","categories":["作图"],"url":"https://www.seaart.ai/create/image","features":["文生图","多模型作图"],"access":"community","login":"按原站要求","note":"部分模型支持免费创作；特定模型及高优先级可能消耗算力。","verified":true},{"provider":"SeaArt","name":"SeaArt · 图生图","category":"图生图","categories":["图生图"],"url":"https://www.seaart.ai/features/image-to-image-generator","features":["参考图编辑","多图合成"],"access":"daily","login":"按原站要求","note":"官网提供每日免费算力；具体模型及额度按账户。","verified":true},{"provider":"SeaArt","name":"SeaArt · 视频生成","category":"视频","categories":["视频"],"url":"https://www.seaart.ai/ai-video","features":["文生视频","图生视频"],"access":"trial","login":"按原站要求","note":"官网提供免费体验；具体模型及额度按账户。","verified":true},{"provider":"Fotor","name":"Fotor · 作图","category":"作图","categories":["作图"],"url":"https://www.fotor.com/ai-image-generator/","features":["文生图","多模型生成"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"Fotor","name":"Fotor · 图片编辑","category":"图生图","categories":["图生图"],"url":"https://www.fotor.com/ai-photo-editor/?content_language=English","features":["参考图编辑","图片增强"],"access":"trial","login":"按原站要求","note":"基础编辑免费，生成式编辑依原站积分。","verified":true},{"provider":"Fotor","name":"Fotor · 视频生成","category":"视频","categories":["视频"],"url":"https://www.fotor.com/ai-video-generator/","features":["文生视频","参考视频","首尾帧"],"access":"daily","login":"按原站要求","note":"注册赠送积分，官网说明可每日签到领取。","verified":true},{"provider":"Fotor","name":"Fotor · 图片转视频","category":"视频","categories":["视频"],"url":"https://www.fotor.com/ai-video-generator/image-to-video/","features":["图生视频","照片动画"],"access":"daily","login":"按原站要求","note":"与原站视频积分共用；按模型扣减。","verified":true},{"provider":"Fotor","name":"Fotor · 图片反推提示词","category":"识图","categories":["识图"],"url":"https://www.fotor.com/features/image-to-prompt/","features":["识图","反推提示词"],"access":"free","login":"按原站要求","note":"","verified":true},{"provider":"insMind","name":"insMind · 作图","category":"作图","categories":["作图"],"url":"https://www.insmind.com/ai-image-generator","features":["文生图","参考图作图"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"insMind","name":"insMind · 局部重绘","category":"图生图","categories":["图生图"],"url":"https://www.insmind.com/image-tools/ai-image-inpainting","features":["上传原图","局部修复"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"insMind","name":"insMind · 图片增强","category":"修图","categories":["修图"],"url":"https://www.insmind.com/image-tools/ai-image-enhancer","features":["画质增强","高清放大"],"access":"trial","login":"按原站要求","note":"高清输出权益待核。","verified":true},{"provider":"insMind","name":"insMind · 物体擦除","category":"修图","categories":["修图"],"url":"https://www.insmind.com/image-tools/magic-eraser","features":["移除物体","图片修复"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"insMind","name":"insMind · 文生视频","category":"视频","categories":["视频"],"url":"https://www.insmind.com/text-to-video","features":["文字生成视频"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"insMind","name":"insMind · 图生视频","category":"视频","categories":["视频"],"url":"https://www.insmind.com/image-to-video","features":["上传图片","生成视频"],"access":"trial","login":"按原站要求","note":"免费体验。","verified":true},{"provider":"Magnific","name":"Magnific · 作图","category":"作图","categories":["作图"],"url":"https://www.freepik.com/ai/image-generator","features":["文生图","参考图"],"access":"daily","login":"按原站要求","note":"原 Freepik；免费档每日有限额度。","verified":true},{"provider":"Magnific","name":"Magnific · 图生图","category":"图生图","categories":["图生图"],"url":"https://www.magnific.com/ai/photo-editor","features":["提示词编辑","参考图修改"],"access":"trial","login":"按原站要求","note":"原 Freepik；免费档工具有限。","verified":true},{"provider":"Magnific","name":"Magnific · 高清增强","category":"修图","categories":["修图"],"url":"https://www.freepik.com/ai/image-enhancer","features":["图片增强","放大"],"access":"trial","login":"按原站要求","note":"原 Freepik。","verified":true},{"provider":"Magnific","name":"Magnific · 视频生成","category":"视频","categories":["视频"],"url":"https://www.freepik.com/ai/video-generator","features":["文生视频","图生视频"],"access":"trial","login":"按原站要求","note":"原 Freepik；模型按积分扣除。","verified":true},{"provider":"Vidnoz","name":"Vidnoz · 免登录图生视频","category":"视频","categories":["视频"],"url":"https://www.vidnoz.com/image-to-video-ai-free-without-watermark-online.html","features":["图片转视频","文字转视频"],"access":"daily","login":"无需登录","guest":true,"note":"免注册；每日免费生成。","verified":true}];
const COMMUNITY_VIDEO_TOOL_SITES=[
 {provider:"Ima Studio",name:"Ima Studio · 官网免费视频",category:"视频",categories:["视频"],url:"https://www.imastudio.com/ai-video-generator",features:["合资格每日1条","540p · 5秒 · 无声"],access:"daily",login:"原站账户资格",note:"合资格账号每日1条5秒540p，带水印且无声。其他模型及MCP按IMA积分，网页免费不等于API免费。",source:"https://www.imastudio.com/ai-video-generator",verified:true},
 {provider:"LoreMotion",name:"LoreMotion · 官网免费视频",category:"视频",categories:["视频"],url:"https://loremotion.com/generate/",features:["LTX 2.5 / MiniMax H3","文生 / 图生视频"],access:"free",guest:true,login:"首条免登录，之后免费账号",note:"官网免费广告支持，排队生成，无水印；免费 LTX 2.5 / MiniMax H3，分辨率和时长以当时队列为准。仅官网，不是站内 API。",source:"https://loremotion.com/pricing/",verified:true},
 {"provider":"ZSky","name":"ZSky · 720p 短视频","category":"视频","categories":["视频"],"url":"https://zsky.ai/create","features":["文生/图生","720p · 5 秒"],"access":"free","login":"需原站账号，不用绑卡","note":"免费档带水印，逐条排队；1080p 和开发者 API 另收费。","source":"https://zsky.ai/pricing","verified":true},
 {provider:"Pickshot",name:"Pickshot · 720p 免费视频",category:"视频",categories:["视频"],url:"https://pickshot.ai/en/video",features:["文生/图生","720p · 每天3条"],access:"daily",login:"需原站账号，不用绑卡",note:"网页免费单条 2～5 秒，北京时间 23:00 恢复；API 另计费。",verified:true},
 {provider:"Raphael",name:"Raphael · 免费 AI 视频",category:"视频",categories:["视频"],url:"https://raphael.app/ai-video-generator",features:["文生/图生","480p · 仅非商用"],access:"daily",login:"可免登录体验",guest:true,note:"免费片段 4 秒，登录后每天最多 10 条；仅限非商用。",verified:true},
 {provider:"Agnes Video",name:"Agnes Video · 社区视频",category:"视频",categories:["视频"],url:"https://video.lichuanyang.top/zh/studio",features:["720p","额度待核"],login:"按原站要求",note:"限时免费，可能排队；非站内 API。",verified:true},
 {provider:"RunningHub",name:"RunningHub · 云端 ComfyUI 视频",category:"视频",categories:["视频"],url:"https://www.runninghub.ai/post/2072999634521595904",features:["云工作流","按原站积分"],login:"需原站账号",note:"社区工作流；渲染积分待核，API 另计。",verified:true},
];
const VERIFIED_CREATION_LINKS=new Set([...RUNNINGHUB_TOOL_SITES,...EXTRA_CREATION_TOOL_SITES,...COMMUNITY_VIDEO_TOOL_SITES].map(site=>site.url).concat(["https://pixverse.ai/en/product/ai-video-generator","https://pixverse.ai/en/product/image-to-video"]));
const EXTERNAL_FREE_TOOLS=[{"provider":"Prexzy","name":"Prexzy · 免费作图 API","category":"API/开发","categories":["API/开发","免费API","作图"],"url":"https://docs.prexzyapis.com/","features":["文生图 API","暂不可用"],"access":"api","guest":true,"login":"免注册","note":"官方接口文档；上游暂未恢复。","source":"https://docs.prexzyapis.com/","verified":true,"aliases":["GenImage","作图2"]},{"provider":"Upsampler","name":"Upsampler · AI 生图","category":"作图","categories":["作图"],"url":"https://upsampler.com/free-image-generator-no-signup","features":["文生图","写实人像"],"access":"daily","guest":true,"login":"免注册","note":"免注册；每日限额。","source":"https://upsampler.com/free-image-generator-no-signup","verified":true},{"provider":"SeedMotion","name":"SeedMotion · AI 生图","category":"作图","categories":["作图"],"url":"https://seedmotionai.com/image/free-ai-image-generator","features":["文生图","写实人像"],"access":"community","guest":true,"login":"免注册","note":"免注册，使用原站访客共享算力。","source":"https://seedmotionai.com/image/free-ai-image-generator","verified":true},{"provider":"Dezgo","name":"Dezgo · AI 生图","category":"作图","categories":["作图"],"url":"https://dezgo.com/app/text2image","features":["文生图","免费排队"],"access":"free","guest":true,"login":"免注册","note":"免注册，标准版需排队；Power Mode 另收费。","source":"https://dezgo.com/app/text2image","verified":true},{"provider":"fimg","name":"fimg · AI 生图","category":"作图","categories":["作图","图生图"],"url":"https://fimg.app/","features":["文生图","参考图改图"],"access":"daily","guest":true,"login":"免注册","note":"免费网页，每日限额。","source":"https://fimg.app/","verified":true},{"provider":"3D Valley","name":"3D Valley · 3D 人物生成","category":"角色创建","categories":["角色创建","角色"],"url":"https://3dvalley.com/tools/create/character-creator","features":["3D 捏人","骨骼动画","GLB 导出"],"access":"free","guest":true,"login":"免注册","note":"打开原站，可调整脸型、体型、发型和服装，导出带骨骼与动画的 GLB。","aliases":["人物建模","MakeHuman","3D Character Creator"],"verified":true},{"provider":"MiriCanvas","name":"MiriCanvas · 海报与PPT","category":"作图","categories":["作图","办公"],"url":"https://www.miricanvas.com/en/features/ai-presentation-maker","features":["海报设计","PPT"],"access":"free","note":"基础免费，高级素材及功能可能收费。","source":"https://www.miricanvas.com/en/pricing","verified":true},{"provider":"Readray","name":"Readray · 文档与视频分析","category":"办公","categories":["办公","搜索"],"url":"https://readray.ai/en/","features":["文档分析","视频总结"],"access":"free","note":"原 LilysAI，免费方案有限额。","source":"https://help.lilys.ai/en/articles/12094911-plans-at-a-glance","verified":true},{"provider":"PDF24","name":"PDF24 · PDF 工具台","category":"办公","categories":["办公"],"url":"https://tools.pdf24.org/zh/","features":["PDF转换","合并拆分","压缩编辑"],"access":"free","note":"免费在线工具；文件由第三方服务器处理。","source":"https://tools.pdf24.org/zh/faq","verified":true},{"provider":"OpenPlan3D","name":"OpenPlan3D · 户型与3D设计","category":"办公","categories":["办公","作图"],"url":"https://app.openplan3d.com/","features":["户型设计","3D预览","DXF导出"],"access":"free","note":"免费开源，浏览器编辑，无需账号。","source":"https://openplan3d.com/zh/features","verified":true},{"provider":"OpenCalque","name":"OpenCalque · 建筑平面图","category":"办公","categories":["办公","作图"],"url":"https://opencalque.com/","features":["建筑平面图","尺寸标注","DXF"],"access":"free","note":"免费开源二维建筑编辑器。","source":"https://opencalque.com/about/","verified":true},{"provider":"OpenPlan","name":"OpenPlan · CAD制图","category":"办公","categories":["办公","作图"],"url":"https://app.openplan.am/","features":["二维CAD","建筑制图"],"access":"free","note":"免费使用，可免注册，图纸可留在浏览器。","source":"https://openplan.am/terms.html","verified":true},{"provider":"Archsplace","name":"Archsplace Atelier · BIM建筑设计","category":"办公","categories":["办公","作图"],"url":"https://www.archsplace.com/atelier","features":["BIM","DXF","IFC","PDF"],"access":"free","note":"官方提供免费BIM工具。","source":"https://www.archsplace.com/atelier/documentation","verified":true},{"provider":"Planimity","name":"Planimity · 户型设计","category":"办公","categories":["办公","作图"],"url":"https://www.planimity.com/editor/","features":["二维制图","3D设计","CAD导出"],"access":"free","note":"核心编辑及本地导出免费，可选AI功能另需密钥。","source":"https://planimity.com/about/","verified":true},{"provider":"Kyutai","name":"Kyutai · 语音合成体验","category":"音频","categories":["音频"],"url":"https://kyutai.org/next/tts/","features":["文字转语音"],"access":"community","note":"官方研究演示。","source":"https://kyutai.org/next/tts/","verified":true},{"provider":"Felo","name":"Felo · AI 搜索","category":"搜索","categories":["搜索","聊天","办公"],"url":"https://felo.ai/search","features":["多语言搜索","AI问答"],"access":"free","note":"基础网页搜索免费；模型API需要正余额，免费模型仅供评估测试。","source":"https://felo.ai/zh-hans/pricing","verified":true},{"provider":"PixAI","name":"PixAI · 动漫绘图","category":"作图","categories":["作图","图生图"],"url":"https://pixai.art/generator/image","features":["动漫绘图","角色创作"],"access":"daily","login":"需登录","note":"网页每日免费积分；商业API需申请，不使用本站公共额度。","source":"https://docs.pixai.art/docs/pricing/credits-earn","verified":true},{"provider":"NightCafe","name":"NightCafe · AI 作图","category":"作图","categories":["作图"],"url":"https://creator.nightcafe.studio/","access":"daily","features":["文生图","社区创作"],"note":"官方每日免费积分；高级模型可能收费。","source":"https://nightcafe.studio/","verified":true,"login":"按原站要求"},{"provider":"starryai","name":"starryai · AI 作图","category":"作图","categories":["作图"],"url":"https://starryai.com/en/text-to-image-ai","access":"daily","features":["文生图","艺术风格"],"note":"每日免费生成。","source":"https://starryai.com/en/text-to-image-ai","verified":true,"login":"按原站要求"},{"provider":"Picsart","name":"Picsart · AI 作图","category":"作图","categories":["作图"],"url":"https://picsart.com/ai-image-generator/","access":"daily","features":["文生图","多模型"],"note":"官方提供每日有限免费生成。","source":"https://picsart.com/ai-image-generator/","verified":true,"login":"按原站要求"},{"provider":"Picsart","name":"Picsart · 去除背景","category":"修图","categories":["修图"],"url":"https://picsart.com/background-remover/","access":"free","features":["背景去除","透明背景"],"note":"官方免费基础背景去除；高级功能可能收费。","source":"https://picsart.com/background-remover/","verified":true,"login":"按原站要求"},{"provider":"Picsart","name":"Picsart · AI 换背景","category":"图生图","categories":["图生图","修图"],"url":"https://picsart.com/background-changer/","access":"free","features":["上传图片","替换背景"],"note":"基础背景编辑免费；AI 生成背景可能有额度。","source":"https://picsart.com/background-changer/","verified":true,"login":"按原站要求"},{"provider":"Picsart","name":"Picsart · 图片编辑","category":"修图","categories":["修图"],"url":"https://picsart.com/photo-editor/","access":"free","features":["图片增强","图像编辑"],"note":"基础网页编辑免费；高级 AI 功能可能收费。","source":"https://picsart.com/photo-editor/","verified":true,"login":"按原站要求"},{"provider":"Otter","name":"Otter · 语音转写","category":"音频","categories":["音频","办公"],"url":"https://otter.ai/start-for-free","access":"free","features":["会议转写","语音摘要"],"note":"Basic 每月最多300分钟、单次30分钟；需账号。","source":"https://help.otter.ai/hc/en-us/articles/360047538094-Conversation-import-and-app-limits-on-the-Basic-free-plan","verified":true,"login":"按原站要求"},{"provider":"Descript","name":"Descript · 音频与视频编辑","category":"音频","categories":["音频","办公"],"url":"https://www.descript.com/","access":"free","features":["转写","录音编辑"],"note":"官方长期免费计划；处理时长与高级 AI 功能有限。","source":"https://www.descript.com/pricing","verified":true,"login":"按原站要求"},{"provider":"Cleanvoice","name":"Cleanvoice · 音频降噪","category":"音频","categories":["音频","试用/付费"],"url":"https://cleanvoice.ai/audio-enhancer/","access":"trial","features":["人声增强","去除噪声"],"note":"注册赠30分钟试用积分，非每月免费。","source":"https://help.cleanvoice.ai/en/articles/5-do-i-get-free-credits-to-try-cleanvoice","verified":true,"login":"按原站要求"},{"provider":"Adobe Podcast","name":"Adobe Podcast · 语音增强","category":"音频","categories":["音频"],"url":"https://podcast.adobe.com/en/enhancespeech","access":"daily","features":["语音降噪","音质增强"],"note":"免费计划每日最多1小时增强语音；需原站账号。","source":"https://podcast.adobe.com/en/plans","verified":true,"login":"按原站要求"},{"provider":"Draw Things","name":"Draw Things · 本地 AI 绘画","category":"本地","categories":["本地","作图"],"url":"https://drawthings.ai/","access":"local","features":["iPhone/iPad/Mac","离线绘图"],"note":"官方支持免费本地推理；云计算、高级套餐另有额度。","source":"https://drawthings.ai/pricing/","verified":true,"login":"本地安装/系统功能"},{"provider":"Whisper.cpp","name":"Whisper.cpp · 本地语音转写","category":"本地","categories":["本地","音频","编程"],"url":"https://github.com/ggml-org/whisper.cpp","access":"local","features":["开源转写","离线语音识别"],"note":"开源项目，需自行安装或编译，不是网页直接转写。","source":"https://github.com/ggml-org/whisper.cpp","verified":true,"login":"本地安装/系统功能"},{"provider":"Apple","name":"Apple · 快捷指令","category":"办公","categories":["办公","本地"],"url":"https://support.apple.com/zh-hans/guide/shortcuts/welcome/ios","access":"local","features":["iPhone/iPad","系统自动化"],"note":"系统快捷指令免费；第三方 API 独立计费。此入口为官方使用指南。","source":"https://support.apple.com/zh-hans/guide/shortcuts/welcome/ios","verified":true,"login":"本地安装/系统功能"},{"provider":"You.com","name":"You.com · 免费联网搜索 MCP","category":"API/开发","categories":["API/开发","免费API","搜索"],"url":"https://you.com/mcp","access":"api","features":["网页搜索","MCP 接入文档"],"note":"官方无密钥档每日最多100次查询；此处为接入入口，不代表本站已集成。","source":"https://you.com/mcp","verified":true,"login":"官方无密钥档"},{"provider":"GigaChat","name":"GigaChat · AI 聊天","category":"聊天","categories":["聊天","写作","综合","编程"],"url":"https://giga.chat/","features":["AI 对话","写作","代码辅助"],"access":"free","login":"可能需要 Sber ID","note":"个人 API 待验证。Studio 可邮箱注册；创建 GigaChat API 项目 → API 设置 → 获取授权密钥。海外开通及 Workers 调用尚未实测。","source":"https://developers.sber.ru/docs/ru/gigachat/individuals-quickstart","aliases":["GigaChat","Giga Chat","ГигаЧат"]},...RUNNINGHUB_TOOL_SITES,...EXTRA_CREATION_TOOL_SITES,...COMMUNITY_VIDEO_TOOL_SITES,...EXTERNAL_IMAGE_EDIT_SITES,...PERCHANCE_IMAGE_CHAT_TOOLS,...VERIFIED_PRODUCTIVITY_TOOLS,...VERIFIED_CN_OFFICE_TOOLS,...EXTERNAL_PERSONAL_AGENT_TOOLS,...MAINSTREAM_TOOL_ADDITIONS,...ORIGINAL_GENERATION_SITES,...GUEST_CHAT_TOOLS,...VERIFIED_FREE_MEDIA_TOOLS,...CURATED_FREE_TOOLS,...ROLEPLAY_MEDIA_TOOLS,...VERIFIED_ADDITIONAL_FREE_TOOLS,...PERCHANCE_ADDITIONS,...PERCHANCE_COMMUNITY_TOOLS,{"provider":"FurAI · Perchance.org","name":"FurAI 综合创作助手","category":"综合","categories":["综合","聊天","角色","作图","修图","视频","写作"],"url":"https://perchance.org/fur-ai","featured":true,"features":["多角色聊天","AI 作图","提示词优化","图生图编辑","图片增强","去除背景","图片转视频","图片压缩","图片工作室","角色记忆"],"note":"进入 FurAI 后选择其内部工具。部分图像与视频功能使用第三方服务，可能需要排队、授权或受额度限制。"},{"provider":"Duck.ai","name":"Duck.ai · 多模型聊天","category":"聊天","url":"https://duck.ai/","guest":true,"login":"免注册","features":["多模型聊天","隐私"],"access":"free","note":"官方免费匿名聊天；有使用额度。","source":"https://duckduckgo.com/duckduckgo-help-pages/duckai","verified":true},{"provider":"Duck.ai","name":"免费 AI 作图与修改","category":"作图","url":"https://duck.ai/"},{"provider":"Perchance","name":"Perchance · 角色聊天","category":"聊天","url":"https://perchance.org/ai-character-chat","categories":["聊天","角色"],"guest":true,"login":"免注册","note":"官方页面标示免注册角色聊天。"},{"provider":"Perchance","name":"AI 文生图","category":"作图","url":"https://perchance.org/ai-text-to-image-generator"},{"provider":"Perchance","name":"写实照片","category":"作图","url":"https://perchance.org/ai-photo-generator"},{"provider":"Perchance","name":"角色形象","category":"角色","url":"https://perchance.org/ai-character-generator"},{"provider":"Perchance","name":"动漫作图","category":"作图","url":"https://perchance.org/ai-anime-generator"},{"provider":"Perchance","name":"人像生成","category":"作图","url":"https://perchance.org/ai-portrait-generator"},{"provider":"Perchance","name":"剧情场景","category":"写作","url":"https://perchance.org/ai-scenario-generator"},{"provider":"Perchance","name":"图片提示词","category":"作图","url":"https://perchance.org/ai-image-prompt"},{"provider":"Perchance","name":"Flux 提示词","category":"作图","url":"https://perchance.org/ai-image-prompt-generator"},{"provider":"Perchance","name":"Perchance · AI 聊天","category":"聊天","url":"https://perchance.org/ai-chat","guest":true,"login":"免注册","note":"官方页面标示免注册免费聊天。"},{"provider":"Perchance","name":"故事生成","category":"写作","url":"https://perchance.org/ai-story-generator"},{"provider":"Perchance","name":"文字冒险 RPG","category":"互动","url":"https://perchance.org/ai-rpg"},{"provider":"Perchance","name":"社区视频生成","category":"视频","url":"https://perchance.org/ai-video-generator"},{"provider":"PerchanceAI","name":"文生图","category":"作图","url":"https://perchanceai.com/t/text-to-image"},{"provider":"PerchanceAI","name":"图生图","category":"修图","url":"https://perchanceai.com/t/img2img"},{"provider":"PerchanceAI","name":"照片编辑","category":"修图","url":"https://perchanceai.com/t/photo-editor"},{"provider":"PerchanceAI","name":"照片增强","category":"修图","url":"https://perchanceai.com/t/ai-photo-enhancer"},{"provider":"PerchanceAI","name":"图片转文字","category":"修图","url":"https://perchanceai.com/t/photo-to-text"},{"provider":"PerchanceAI","name":"故事写作","category":"写作","url":"https://perchanceai.com/t/story"},{"provider":"PerchanceAI","name":"AI 助手","category":"聊天","url":"https://perchanceai.com/c/askbuddy"},{"provider":"PerchanceAI","name":"角色扮演聊天","category":"聊天","url":"https://perchanceai.com/c/ai-roleplay-chat","categories":["聊天","角色"]},{"provider":"PerchanceAI","name":"对话训练","category":"聊天","url":"https://perchanceai.com/c/crush-chat","categories":["聊天","角色"]},{"provider":"PerchanceAI","name":"专业图片生成","category":"作图","url":"https://perchanceai.com/ai/en/generate/ai-image-professional"},{"provider":"PerchanceAI","name":"摄影图片生成","category":"作图","url":"https://perchanceai.com/ai/en/generate/ai-photo"},{"provider":"PerchanceAI","name":"像素画生成","category":"作图","url":"https://perchanceai.com/ai/en/generate/ai-pixel-art-generator"},{"provider":"PerchanceAI","name":"无缝纹理生成","category":"作图","url":"https://perchanceai.com/ai/en/generate/texture-generator"},{"provider":"PerchanceAI","name":"角色参考图","category":"角色","url":"https://perchanceai.com/ai/en/generate/character-reference-sheet"},{"provider":"PerchanceAI","name":"产品创意","category":"写作","url":"https://perchanceai.com/t/product-idea-generator"},{"provider":"PerchanceAI","name":"简笔人物画","category":"作图","url":"https://perchanceai.com/t/stick-figure-generator"},{"provider":"PerchanceAI","name":"角色姓名","category":"写作","url":"https://perchanceai.com/t/1920s-name-generator"},{"provider":"PerchanceAI","name":"角色创建","category":"角色","url":"https://perchanceai.com/c/character-creator"},{"provider":"PerchanceAI","name":"故事协作","category":"写作","url":"https://perchanceai.com/c/story-weaver"},{"provider":"PerchanceAI","name":"剧情互动","category":"互动","url":"https://perchanceai.com/c/dating-sim-text-game"},{"provider":"PerchanceAI","name":"图片变换","category":"修图","url":"https://perchanceai.com/t/image-transform-with-seed"},{"provider":"PerchanceAI","name":"艺术图像","category":"作图","url":"https://perchanceai.com/ai/en/generate/ai-art-generator"},{"provider":"PerchanceAI","name":"图像变体","category":"作图","url":"https://perchanceai.com/ai/en/generate/image-to-image"},{"provider":"PerchanceAI","name":"AI 绘图","category":"作图","url":"https://perchanceai.com/ai/en/generate/ai-drawing-generator"},{"provider":"PerchanceAI","name":"真假 AI 游戏","category":"互动","url":"https://perchanceai.com/c/bot-or-human"},{"provider":"PerchanceAI","name":"魔法灯互动","category":"互动","url":"https://perchanceai.com/c/ask-a-genie"},{"provider":"PerchanceAI","name":"照片工具库","category":"修图","url":"https://perchanceai.com/ai/en/image"},{"provider":"PerchanceAI","name":"所有免费工具","category":"目录","url":"https://perchanceai.com/explore?focus=1"},{"provider":"PerchanceAI","name":"热门工具","category":"目录","url":"https://perchanceai.com/explore/list/top"},{"provider":"PerchanceAI","name":"图像生成目录","category":"目录","url":"https://perchanceai.com/explore?category=image-generators"},{"provider":"PerchanceAI","name":"照片编辑目录","category":"目录","url":"https://perchanceai.com/explore?category=photo-editing"},{"provider":"PerchanceAI","name":"肖像工具目录","category":"目录","url":"https://perchanceai.com/explore?category=portrait"},{"provider":"PerchanceAI","name":"动漫工具目录","category":"目录","url":"https://perchanceai.com/explore?category=anime"},{"provider":"PerchanceAI","name":"长篇写作目录","category":"目录","url":"https://perchanceai.com/explore?category=prose_writing"},{"provider":"PerchanceAI","name":"写作工具目录","category":"目录","url":"https://perchanceai.com/explore?category=writing"},{"provider":"PerchanceAI","name":"角色互动目录","category":"目录","url":"https://perchanceai.com/explore?category=roleplay"},{"provider":"PerchanceAI","name":"AI 助手目录","category":"目录","url":"https://perchanceai.com/explore?type=assistants"},{"provider":"PerchanceAI","name":"命名工具目录","category":"目录","url":"https://perchanceai.com/explore?category=name_generator"},{"provider":"Perchance","name":"更多社区生成器","category":"目录","url":"https://perchance.org/generators"},{"provider":"FURAI","name":"Velorum 世界观","category":"互动","url":"https://furai.space/"},{"provider":"Perchance","name":"角色聊天扩展版","category":"聊天","url":"https://perchance.org/ai-character-chat-extended","categories":["聊天","角色"]},{"provider":"Perchance","name":"AI 现代聊天","category":"聊天","url":"https://perchance.org/ai-chat-modern"},{"provider":"Perchance","name":"AI 群组聊天","category":"聊天","url":"https://perchance.org/ai-group-chat","categories":["聊天","角色"]},{"provider":"Perchance","name":"角色扮演聊天 V2","category":"聊天","url":"https://perchance.org/ai-chat-roleplay-v2","categories":["聊天","角色"]},{"provider":"Perchance","name":"自由提问 AI","category":"聊天","url":"https://perchance.org/ask-ai"},{"provider":"Perchance","name":"人物性格与背景","category":"角色","url":"https://perchance.org/ai-character-description"},{"provider":"Perchance","name":"AI 人物照片","category":"作图","url":"https://perchance.org/ai-human-generator"},{"provider":"Perchance","name":"世界观生成","category":"写作","url":"https://perchance.org/ai-generated-hierarchical-world"},{"provider":"Perchance","name":"故事大纲","category":"写作","url":"https://perchance.org/ai-story-outline"},{"provider":"Perchance","name":"剧情情节生成","category":"写作","url":"https://perchance.org/ai-plot-generator"},{"provider":"Perchance","name":"文章改写","category":"写作","url":"https://perchance.org/ai-text-rewriter"},{"provider":"Perchance","name":"AI 文本生成","category":"写作","url":"https://perchance.org/ai-text-generator"},{"provider":"Perchance","name":"睡前故事","category":"写作","url":"https://perchance.org/ai-bedtime-story"},{"provider":"Perchance","name":"同人故事","category":"写作","url":"https://perchance.org/ai-fanfic-generator"},{"provider":"Perchance","name":"电影剧本","category":"写作","url":"https://perchance.org/ai-script-generator"},{"provider":"Perchance","name":"标题创作","category":"写作","url":"https://perchance.org/ai-title-generator"},{"provider":"Perchance","name":"诗歌创作","category":"写作","url":"https://perchance.org/ai-poem-generator"},{"provider":"Perchance","name":"歌词创作","category":"写作","url":"https://perchance.org/ai-lyrics-generator"},{"provider":"Perchance","name":"说唱歌词","category":"写作","url":"https://perchance.org/ai-rap-lyrics-generator"},{"provider":"Perchance","name":"AI 代码生成","category":"编程","url":"https://perchance.org/ai-code-generator"},{"provider":"Perchance","name":"AI 文字冒险","category":"互动","url":"https://perchance.org/ai-text-adventure"},{"provider":"Perchance","name":"高级 AI 绘图","category":"作图","url":"https://perchance.org/ai-art-generator-advanced"},{"provider":"Perchance","name":"多风格对比","category":"作图","url":"https://perchance.org/multiple-style-tester"},{"provider":"Perchance","name":"图片构图工具","category":"作图","url":"https://perchance.org/imageconstructor"},{"provider":"Perchance","name":"文本转音频","category":"音频","url":"https://perchance.org/ai-text-to-audio"},{"provider":"Perchance","name":"图片重绘","category":"修图","url":"https://perchance.org/urvillain-imagine"},{"provider":"Perchance","name":"兽人角色生成","category":"角色","url":"https://perchance.org/ai-furry-generator"},{"provider":"Perchance","name":"AI 互动问答","category":"互动","url":"https://perchance.org/question-this"},{"provider":"Perchance","name":"Story Forge 创作","category":"写作","url":"https://perchance.org/c0d3-story-forge"},{"provider":"Perchance","name":"最近更新工具","category":"目录","url":"https://perchance.org/recently-updated-generators-megalist"},{"provider":"Perchance","name":"Perchance 完整精选目录","category":"目录","url":"https://perchance.org/perlist"},{"provider":"Perchance AI","name":"智能更换背景","category":"修图","url":"https://perchanceai.com/t/background-changer"},{"provider":"Perchance AI","name":"车辆外观重设计","category":"修图","url":"https://perchanceai.com/t/car-redesigner"},{"provider":"Perchance AI","name":"AI 提示词生成","category":"写作","url":"https://perchanceai.com/t/prompt"},{"provider":"Perchance AI","name":"照片动漫化","category":"修图","url":"https://perchanceai.com/t/anime-me"},{"provider":"Perchance AI","name":"照片雪景效果","category":"修图","url":"https://perchanceai.com/t/snow-effect-photo-editor"},{"provider":"Perchance AI","name":"虚拟陪伴对话","category":"聊天","url":"https://perchanceai.com/c/virtual-mom","categories":["聊天","角色"]},{"provider":"Perchance AI","name":"Mean Girl 角色对话","category":"聊天","url":"https://perchanceai.com/c/mean-girl","categories":["聊天","角色"]},{"provider":"Perchance AI","name":"Kayla 角色对话","category":"聊天","url":"https://perchanceai.com/c/kayla","categories":["聊天","角色"]},{"provider":"Perchance AI","name":"Verity 角色对话","category":"聊天","url":"https://perchanceai.com/c/verity","categories":["聊天","角色"]},{"provider":"Perchance AI","name":"互动语言老师","category":"互动","url":"https://perchanceai.com/c/unhinged-language-teacher"},{"provider":"Perchance AI","name":"毛利文化 AI 聊天","category":"互动","url":"https://perchanceai.com/c/maori-culture-chat"},{"provider":"Perchance AI","name":"Nico 角色对话","category":"聊天","url":"https://perchanceai.com/c/nico","categories":["聊天","角色"]}];
const FREE_TOOL_CATEGORIES=["全部","收藏","最近使用","本地","Perchance","P作图","P聊天","P修图","角色创建","P编程","P写作","聊天","免注册","免费API","翻译","搜索","编程","作图","图生图","视频","修图","写作","办公","智能体","营销","API/开发","试用/付费","综合","角色","互动","音频","识图","音乐","思维导图","目录"];
const FREE_ACCESS_LABELS={free:"基础免费",daily:"限额免费",trial:"试用额度",limited:"限时免费",community:"社区共享",paid:"套餐待核",local:"本地运行",api:"限额免费"};

const NATIVE_FREE_TOOLS=[
 {id:"local-media",name:"本机视频与字幕",localGroup:"视频",localAlso:["音频","格式转换"],localKeywords:["音频","WAV","关键帧","SRT","VTT","音轨"],category:"本地",categories:["本地"],icon:"film",path:"/tools/local/media",tool:"local-media"},
 {id:"local-image-edit",name:"本机图片批处理",localGroup:"图片",localAlso:["格式转换","隐私安全"],localKeywords:["压缩","格式转换","裁剪","元数据","EXIF","ComfyUI"],category:"本地",categories:["本地"],icon:"image",path:"/tools/local/image-edit",tool:"image-browser"},
 {id:"local-pdf",name:"本机 PDF 合并与拆分",localGroup:"文档",localKeywords:["PDF","提取页面"],category:"本地",categories:["本地"],icon:"file-text",path:"/tools/local/pdf",tool:"pdf"},
 {id:"local-text-diff",name:"本机文本对比",localGroup:"文档",localKeywords:["文本","差异","对照"],category:"本地",categories:["本地"],icon:"list-checks",path:"/tools/local/text-diff",tool:"text-diff"},
 {id:"local-ocr",localGroup:"本地 AI",name:"本机中文图片取字",category:"本地",categories:["本地"],icon:"scan",path:"/tools/local/ocr",tool:"ocr"},{id:"local-mandarin",localGroup:"本地 AI",name:"本机普通话转文字",category:"本地",categories:["本地"],icon:"mic",path:"/tools/local/mandarin",tool:"translate"},{id:"local-upscale",localGroup:"本地 AI",name:"本机图片放大",category:"本地",categories:["本地"],icon:"image",path:"/tools/local/upscale",tool:"ocr"},{id:"local-chinese-search",localGroup:"本地 AI",name:"本机中文段落检索",category:"本地",categories:["本地"],icon:"search",path:"/tools/local/chinese-search",tool:"search"},{id:"ocr",name:"图片文字识别",category:"识图",categories:["识图","办公"],prompt:"提取图片中的全部文字，保留原文与顺序。",tool:"ocr"},{id:"search",name:"百科联网查询",category:"搜索",categories:["搜索"],prompt:"联网查询：",tool:"search"},{id:"translate",name:"多语种翻译",category:"翻译",categories:["翻译"],prompt:"翻译成中文：",tool:"translate"}];
// Favorites are independent from recent activity, scoped to the signed-in account on this device.
const FAVORITE_LIMIT=40;
function favoriteScope(kind){return "aigzt:favorites:v1:"+kind+":"+String(S.user?.id||"guest")}
function normalizeFavorites(value){
 const out=[],seen=new Set();for(const item of Array.isArray(value)?value:[]){
  if(!item||typeof item.key!=="string"||!item.key||seen.has(item.key))continue;
  seen.add(item.key);out.push(item);if(out.length===FAVORITE_LIMIT)break;
 }return out;
}
const favoriteFlights=new Map(),favoriteAgain=new Set(),favoriteLastSync=new Map(),favoriteBackupTail=new Map();
function favoriteRecord(scope){
 try{
  const value=JSON.parse(localStorage.getItem(scope)||"null");
  if(value&&!Array.isArray(value))return {items:normalizeFavorites(value.items),seeded:value.seeded===true,ops:Array.isArray(value.ops)?value.ops.filter(x=>x&&typeof x.id==="string"&&typeof x.entry?.key==="string"&&typeof x.active==="boolean"):[]};
  const legacy=JSON.parse(localStorage.getItem(scope+":sync")||"null");
  return {items:normalizeFavorites(value),seeded:legacy?.seeded===true,ops:Array.isArray(legacy?.ops)?legacy.ops.filter(x=>x&&typeof x.id==="string"&&typeof x.entry?.key==="string"&&typeof x.active==="boolean"):[]};
 }catch{return {items:[],seeded:false,ops:[]}}
}
function readFavorites(kind){return favoriteRecord(favoriteScope(kind)).items}
function saveFavoriteRecord(scope,state){
 const raw=JSON.stringify(state);localStorage.setItem(scope,raw);
 if(typeof deviceMediaPut==="function"&&typeof Blob!=="undefined"){
  const previous=favoriteBackupTail.get(scope)||Promise.resolve();
  const next=previous.catch(()=>{}).then(()=>deviceMediaPut("favorites:"+scope,new Blob([raw],{type:"application/json"})));
  favoriteBackupTail.set(scope,next);void next.finally(()=>{if(favoriteBackupTail.get(scope)===next)favoriteBackupTail.delete(scope)}).catch(()=>{});
 }
}
function favoriteOp(entry,active){return {id:crypto.randomUUID(),entry,active}}
function prepareFavoriteRecord(record,owner){
 if(owner&&!record.seeded){
  const edited=new Set(record.ops.map(x=>x.entry.key));
  record.ops=[...record.items].reverse().filter(x=>!edited.has(x.key)).map(x=>favoriteOp(x,true)).concat(record.ops);
  record.seeded=true;
 }
 return record;
}
function overlayFavoriteOps(items,ops){
 let rows=normalizeFavorites(items);
 for(const op of ops)if(!op.active)rows=rows.filter(x=>x.key!==op.entry.key);
 for(const op of ops)if(op.active&&!rows.some(x=>x.key===op.entry.key)&&rows.length<FAVORITE_LIMIT)rows.unshift(op.entry);
 return rows;
}
function refreshFavoriteView(kind,scope){
 if(favoriteScope(kind)!==scope)return;
 if(kind==="models"){if($("modelDialog").open)renderModels();renderQuickModels()}
 if(kind==="tools"&&S.freeToolsMode)renderFreeTools();
}
async function syncCatalogFavorites(kind,force=false){
 const owner=S.user?.id,scope=favoriteScope(kind);
 if(favoriteFlights.has(scope)){if(force)favoriteAgain.add(scope);return favoriteFlights.get(scope)}
 let synced=false;
 const flight=(async()=>{
  try{
   if(localStorage.getItem(scope)===null&&typeof deviceMediaGet==="function"){
    const backup=await deviceMediaGet("favorites:"+scope);
    if(backup&&localStorage.getItem(scope)===null&&favoriteScope(kind)===scope){localStorage.setItem(scope,await backup.text());refreshFavoriteView(kind,scope)}
   }
   if(!owner||S.user?.id!==owner||favoriteScope(kind)!==scope)return;
   const state=prepareFavoriteRecord(favoriteRecord(scope),owner);
   if(!force&&!state.ops.length&&Date.now()-(favoriteLastSync.get(scope)||0)<60000)return;
   saveFavoriteRecord(scope,state);
   const ops=state.ops.slice(0,80),result=await api("/api/catalog-favorites",{owner,kind,seed:null,ops},12000);
   if(S.user?.id!==owner||favoriteScope(kind)!==scope)return;
   const rejected=new Set(result.rejected||[]),completed=new Set(ops.filter(x=>!rejected.has(x.id)).map(x=>x.id)),latest=favoriteRecord(scope);
   latest.ops=latest.ops.filter(x=>!completed.has(x.id));
   latest.items=overlayFavoriteOps(result.items,latest.ops);latest.seeded=true;
   saveFavoriteRecord(scope,latest);favoriteLastSync.set(scope,Date.now());refreshFavoriteView(kind,scope);synced=true;
   if(rejected.size){flashError("另一设备的收藏已满，未同步项目已保留；取消收藏后可继续同步")}
   else if(latest.ops.length)favoriteAgain.add(scope);
  }catch{/* Preserve local data and pending operations when offline. */}
 })().finally(()=>{favoriteFlights.delete(scope);if(favoriteAgain.delete(scope)&&S.user?.id===owner&&favoriteScope(kind)===scope)void syncCatalogFavorites(kind,true)});
 favoriteFlights.set(scope,flight);return flight;
}
function toggleFavorite(kind,entry){
 const scope=favoriteScope(kind),record=favoriteRecord(scope),rows=record.items,exists=rows.some(x=>x.key===entry.key);
 if(!exists&&rows.length>=FAVORITE_LIMIT)return "full";
 try{
  prepareFavoriteRecord(record,S.user?.id);record.items=exists?rows.filter(x=>x.key!==entry.key):[entry,...rows];
  if(S.user?.id){record.ops=record.ops.filter(x=>x.entry.key!==entry.key);record.ops.push(favoriteOp(entry,!exists))}
  saveFavoriteRecord(scope,record);if(S.user?.id)void syncCatalogFavorites(kind,true);return exists?"removed":"added";
 }catch{return "storage"}
}
function modelFavoriteKey(m){return modelRoute(m)+"\0"+m.id}
function modelFavoriteEntry(m){
 const model={};for(const k of ["provider","id","name","type","free","freeTier","availableWith","shared","sharedModel","ownKey","requiresPersonalKey","inputImages","inputFiles","outputImages","inputPrice","outputPrice","author","autoService","autoRoute","visionOnly","imageEdit","singleReference"])if(m[k]!==undefined)model[k]=m[k];
 return {key:modelFavoriteKey(m),model};
}
function syncFavoriteButton(button,active){
 button.classList.toggle("is-favorite",active);button.setAttribute("aria-pressed",String(active));
 button.title=active?"取消收藏":"收藏";button.setAttribute("aria-label",button.title);
}
function favoriteButton(kind,entry,onChange,active=readFavorites(kind).some(x=>x.key===entry.key)){
 const b=node("button","catalog-favorite");b.type="button";
 b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.5 6.3-.9L12 3Z"/></svg>';
 syncFavoriteButton(b,active);
 b.onclick=e=>{e.preventDefault();e.stopPropagation();const result=toggleFavorite(kind,entry);
  if(result==="full"){window.alert("收藏已满（40个），请先取消一个收藏。");return}
  if(result==="storage"){window.alert("收藏未保存，请检查浏览器存储权限。");return}
  syncFavoriteButton(b,result==="added");onChange();
 };return b;
}
function wrapFreeToolCard(card,key,active){
 const tile=node("div","free-tool-tile");tile.dataset.freeToolKey=key;
 tile.append(card,favoriteButton("tools",{key},renderFreeTools,active));return tile;
}
// Account-scoped durable launch history; 24 most recently used, newest first.
const FREE_TOOL_RECENT_LIMIT=24,freeToolRecentMemory=new Map(),freeToolRecentHydrating=new Map();
function freeToolRecentKey(){return "aigzt:free-tools:recent:v1:"+String(S.user?.id||"guest")}
function normalizeFreeToolRecent(keys){
 return Array.isArray(keys)?Array.from(new Set(keys.filter(key=>typeof key==="string"&&(key.startsWith("site:")||key.startsWith("model:"))))).slice(0,FREE_TOOL_RECENT_LIMIT):[];
}
function freeToolRecentRead(scope=freeToolRecentKey()){
 if(freeToolRecentMemory.has(scope))return freeToolRecentMemory.get(scope);
 let keys=[];try{keys=normalizeFreeToolRecent(JSON.parse(localStorage.getItem(scope)||"[]"))}catch{}
 freeToolRecentMemory.set(scope,keys);return keys;
}
function freeToolRecentSave(scope,keys){
 keys=normalizeFreeToolRecent(keys);freeToolRecentMemory.set(scope,keys);
 try{localStorage.setItem(scope,JSON.stringify(keys))}catch{}
 // The existing device IndexedDB provides an independent persistent backup.
 void deviceMediaPut("free-tools:"+scope,new Blob([JSON.stringify(keys)],{type:"application/json"}));
 return keys;
}
function freeToolRecentRefresh(scope){
 if(S.freeToolsMode&&S.freeToolsCategory==="最近使用"&&freeToolRecentKey()===scope)renderFreeTools();
}
async function freeToolRecentHydrate(scope=freeToolRecentKey()){
 if(freeToolRecentHydrating.has(scope))return freeToolRecentHydrating.get(scope);
 const task=(async()=>{
  const initial=freeToolRecentRead(scope);
  const blob=await deviceMediaGet("free-tools:"+scope);
  let backup=[];try{if(blob)backup=normalizeFreeToolRecent(JSON.parse(await blob.text()))}catch{}
  const current=freeToolRecentRead(scope);
  // Existing local data is authoritative; restore backup only when it was missing.
  // A click made while restoring stays at the front of the recovered history.
  if(!initial.length&&backup.length){freeToolRecentSave(scope,[...current,...backup]);freeToolRecentRefresh(scope)}
  else if(current.length){freeToolRecentSave(scope,current)}
 })().finally(()=>freeToolRecentHydrating.delete(scope));
 freeToolRecentHydrating.set(scope,task);return task;
}
function freeToolRemember(key){
 const scope=freeToolRecentKey();
 // Start recovery before writing, so a missing local record cannot erase the backup.
 void freeToolRecentHydrate(scope);
 const keys=normalizeFreeToolRecent([key,...freeToolRecentRead(scope).filter(value=>value!==key)]);
 freeToolRecentSave(scope,keys);
 if(S.freeToolsMode&&S.freeToolsCategory==="最近使用")setTimeout(()=>freeToolRecentRefresh(scope),0);
}
function freeToolsFilters(){
 const list=$("freeToolFilters");
 if(list.children.length!==FREE_TOOL_CATEGORIES.length){
  const fragment=document.createDocumentFragment();
  for(const label of FREE_TOOL_CATEGORIES){
   const b=node("button","free-filter");b.type="button";b.textContent=label;b.dataset.category=label;
   b.setAttribute("aria-label",label.startsWith("P")&&label!=="Perchance"?"Perchance "+label.slice(1):label);
   b.addEventListener("click",()=>{S.freeToolsCategory=label;renderFreeTools();b.scrollIntoView({block:"nearest",inline:"nearest"})});fragment.append(b);
  }
  list.replaceChildren(fragment);
 }
 for(const b of list.children){const selected=b.dataset.category===S.freeToolsCategory;b.classList.toggle("active",selected);b.setAttribute("aria-pressed",String(selected));if(b.dataset.category==="收藏")b.textContent="收藏 "+readFavorites("tools").length+"/40"}
}
// Reuse decoded logos and permanent local category icons, including when a remote icon fails.
const freeToolCards=new Map();
const FREE_TOOL_OFFICIAL_ICONS=Object.freeze({"perchance.org":"https://perchance.org/apple-touch-icon.png","fizzdoc.com":"https://fizzdoc.com/favicon.svg","wavespeed.ai":"https://static.wavespeed.ai/api-dashboard/public/main-138de49087545c20de984d04ed99ea2ffebac1c2/favicon.svg","mermaid.live":"https://mermaid.live/favicon.svg","app.diagrams.net":"https://app.diagrams.net/favicon.ico","ezgif.com":"https://ezgif.com/favicon.ico","duckduckgo.com":"https://duckduckgo.com/static-assets/favicons/favicon.ico","wasmtools.dev":"https://wasmtools.dev/favicon.svg","browserytools.com":"https://browserytools.com/favicon.ico?4e76f8c6d4198396","pixeltools.io":"https://pixeltools.io/favicon.ico","toolvy.net":"https://toolvy.net/favicon.ico","onlineoffice.thinkfree.com":"https://onlineoffice.thinkfree.com/favicon.ico","edit.chaxus.com":"https://edit.chaxus.com/icons/document.svg","sfxr.me":"https://sfxr.me/icon.png","replit.com":"https://replit.com/public/icons/favicon-prompt-192-rebrand.png","www.jasper.ai":"https://cdn.prod.website-files.com/6807ee8d73c233fb82842313/681e121b52f97ed0b2098aab_Favicon.png","www.grammarly.com":"https://static-web.grammarly.com/cms/master/public/favicon.ico","www.deepl.com":"https://www.deepl.com/favicon.ico?favicon.2q65ixsfts1dv.ico","www.microsoft.com":"https://www.microsoft.com/favicon.ico?v2","brandstudio.com":"https://workos.imgix.net/app-branding/environment_01KZ3PRMAV33JVQ898FE10B96T/01M5J4TZH7WMFEEASNE95C2D7G","www.craiyon.com":"https://www.craiyon.com/favicon-32x32.png","www.copy.ai":"https://cdn.prod.website-files.com/628288c5cd3e8411b90a36a4/6793eea386b5ac27242bb8eb_favicon_32x32px%20(1).png","writesonic.com":"https://writesonic.com/favicon.ico?favicon.08._zjtz2nb2v.ico?dpl=dpl_snYsnCjSFnv1zUfF5gbRBq7hbeAz","elicit.com":"https://framerusercontent.com/images/GBpaTmhagvahuZIt8uDryBpioi4.png","www.chatpdf.com":"https://www.chatpdf.com/icon.svg","cursor.com":"https://cursor.com/marketing-static/favicon-light.ico","antigravity.google":"https://antigravity.google/favicon.svg","ollama.com":"https://ollama.com/public/icon-16x16.png","lmstudio.ai":"https://lmstudio.ai/assets/marketing/logo-192x192.png","github.com":"https://github.githubassets.com/favicons/favicon.png","console.groq.com":"https://console.groq.com/favicon.ico?cache=rounded-bolt","openrouter.ai":"https://openrouter.ai/favicon/glyph.png","developers.cloudflare.com":"https://developers.cloudflare.com/favicon.ico","ai.google.dev":"https://www.gstatic.com/images/branding/googleg_gradient/svg/googleg_gradient_standard_48px.svg","www.ibm.com":"https://www.ibm.com/content/dam/adobe-cms/default-images/icon-16x16.png","krea-krea-2.hf.space":"https://krea-krea-2.hf.space/favicon.ico","aihorde.net":"https://aihorde.net/favicon-32x32.png","lightricks-ltx-video-distilled.hf.space":"https://lightricks-ltx-video-distilled.hf.space/favicon.ico","zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space":"https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space/favicon.ico","mcp-tools-wan-2-2-first-last-frame.hf.space":"https://mcp-tools-wan-2-2-first-last-frame.hf.space/favicon.ico","lumo.proton.me":"https://lumo.proton.me/assets/favicon.ico","search.brave.com":"https://cdn.search.brave.com/serp/v3/_app/immutable/assets/favicon-96x96.whEolsYu.png","grok.com":"https://grok.com/images/favicon.svg","venice.ai":"https://venice.ai/favicon.png","www.ask-me-ai.app":"https://www.ask-me-ai.app/favicon.ico","rok.rokteam.org":"https://rok.rokteam.org/icon.png?icon.284gpnmf4c76p.png","www.webkitonline.com":"https://webkitonline.com/favicon.svg","www.yiaho.com":"https://www.yiaho.com/favicon-32x32.png","aicreate.com":"https://aicreate.com/favicon.ico?favicon.2vob68tjqpejf.ico","upsampler.com":"https://upsampler.com/favicon.ico","www.clipaist.com":"https://clipaist.com/favicon.png","free.ai":"https://free.ai/static/favicon.ico","wan2.video":"https://wan2.video/favicon.ico","raphael.app":"https://raphael.app/favicon/favicon-16x16.png","magichour.ai":"https://magichour.ai/favicon-32x32.png","prompthero.com":"https://prompthero.com/icon-32x32.png","app.unlimitedai.chat":"https://app.unlimitedai.chat/favicon.ico","www.mage.space":"https://www.mage.space/favicon.ico","viggle.ai":"https://viggle.ai/favicon.svg","pixverse.ai":"https://cdn.pixverse.ai/media/pixverse/favicon.svg","www.recraft.ai":"https://www.recraft.ai/apps/icon.png","leonardo.ai":"https://leonardo.ai/images/leonardo_favicon.png","ideogram.ai":"https://ideogram.ai/favicon.ico?v=new-brand-20261020","www.seaart.ai":"https://www.seaart.ai/favicon.ico","tensor.art":"https://images.tensorartassets.com/system/global_site_logo_square_version.png","chat.qwen.ai":"https://assets.alicdn.com/g/qwenweb/qwen-chat-fe/0.3.54/favicon.png","jani.com":"https://ella.janitorai.com/hotlink-ok/favicon-32x32.png","ai.jxzhihi.com":"https://ai.jxzhihi.com/favicon.ico","lumalabs.ai":"https://lumalabs.ai/favicons/favicon-black.ico","bubio.ai":"https://bubio.ai/favicon.png","www.polybuzz.ai":"https://www.polybuzz.ai/favicon.png","www.domoai.app":"https://www.domoai.app/favicon.ico","rabu.ai":"https://rabu.ai/favicon.ico","www.anione.me":"https://www.anione.me/circle_icon.ico","www.talkie-ai.com":"https://cdn.talkie-ai.com/public-cdn-s3-us-west-2/talkie-op-img/image/2061210108_1760683805149_icon-96.png","www.joyland.ai":"https://www.joyland.ai/favicon.ico","spicychat.ai":"https://spicychat.ai/Assets/siteicons/1.1.0/spicychat/favicon.ico","nomi.ai":"https://i0.wp.com/nomi.ai/wp-content/uploads/2024/03/nomi-transparent-logo-3.png?fit=32%2C32&ssl=1","chatgpt.com":"https://chatgpt.com/favicon.ico","gemini.google.com":"https://www.gstatic.com/lamda/images/gemini_sparkle_4g_512_lt_f94943af3be039176192d.png","copilot.microsoft.com":"https://res.cdn.office.net/officehub/images/content/images/unauth-copilotcom/favicon-copilot-brand-refresh-23392c1f66.ico","notebooklm.google.com":"https://www.gstatic.com/tailwind/_/static/branding/v6/light_mode/favicon/favicon.svg","www.bing.com":"https://www.bing.com/sa/simg/favicon-trans-bg-blue-mg-png.png","www.canva.com":"https://static.canva.com/domain-assets/canva/static/images/favicon-1.ico","firefly.adobe.com":"https://firefly.adobe.com/releases/55eb6cc8bf0f3b562c7419a820487216b2fb559b/assets/fi_favicon-B5cV7Wia.ico","www.photopea.com":"https://www.photopea.com/promo/icon512.png","pixlr.com":"https://pixlr.com/favicon-32x32.png","www.remove.bg":"https://www.remove.bg/favicon-32x32.png?v=fc0bfce6e1310f1539afec9729716721","cleanup.pictures":"https://cleanup.pictures/favicon.svg","www.upscale.media":"https://cdn.pixelbin.io/v2/dummy-cloudname/original/upscalemedia_assets/logo/upscale_light_favicon.png?f_auto=true","www.pixelcut.ai":"https://www.pixelcut.ai/favicon.ico","pika.art":"https://pika.art/favicon.ico?favicon.03qzqgaru0by8.ico","clipchamp.com":"https://clipchamp.com/favicon.ico?favicon.0890v04dwhypd.ico","www.capcut.com":"https://sf16-web-tos-buz.capcutcdn-us.com/obj/capcut-web-buz-tx/common/images/lv_web-2.ico","suno.com":"https://cdn-o.suno.com/favicon.ico","elevenlabs.io":"https://elevenlabs.io/favicon.ico?9c55860cee08706b","ttsmaker.com":"https://ttsmaker.com/static/v3_theme_01_asset/logo/favicon.ico?version=3","ttsmp3.com":"https://ttsmp3.com/images/favicon/favicon.ico?v=3","gamma.app":"https://static.gamma.app/favicons/favicon_light.ico","www.napkin.ai":"https://www.napkin.ai/favicon-32x32.png?v=2","languagetool.org":"https://languagetool.org/images/favicons/favicon-16x16.png","excalidraw.com":"https://excalidraw.com/favicon-32x32.png","www.figma.com":"https://static.figma.com/app/icon/2/icon-128.png","duck.ai":"https://duck.ai/favicon-96x96.png","perchanceai.com":"https://perchanceai.com/favicon.svg?v=5","furai.space":"https://furai.space/icons/favicon-32.png","aistudio.google.com":"https://www.gstatic.com/images/branding/productlogos/ai_studio/v1/web-32dp/logo_ai_studio_color_1x_web_32dp.png","designer.microsoft.com":"https://res.public.onecdn.static.microsoft/designer/client/prod/static/media/favicon-16.png","chat.deepseek.com":"https://www.deepseek.com/favicon.ico","platform.openai.com":"https://platform.openai.com/favicon-platform.png","www.yollo.ai":"https://www.yollo.ai/favicon.ico","lite.koboldai.net":"https://lite.koboldai.net/niko.png","www.tabnine.com":"https://raw.githubusercontent.com/codota/tabnine-vscode/master/small_logo.png"});
function isPerchanceTool(item){
 try{return new URL(item.url).hostname==="perchance.org"||item.provider==="Perchance 社区"}catch{return false}
}
const PERCHANCE_CREATOR_PATHS=new Set(["/fur-ai","/ai-character-chat","/ai-character-chat-extended","/ai-character-generator","/ai-chat-roleplay-v2","/ai-character-description"]);
// Same-origin, cached official website images. No drawn substitutes.

const freeToolLogoCache=new Map(),freeToolLogoQueue=[];
const FREE_TOOL_LOGO_CONCURRENCY=16;
let freeToolLogoActive=0,freeToolLogosStarted=false;



// Original GZT 3D application icon artwork; one local 6x3 sprite.
const FREE_TOOL_CATEGORY_ART=Object.freeze({"视频":"general","图生图":"edit","作图":"image","聊天":"chat","写作":"writing","编程":"code","修图":"edit","角色":"character","识图":"vision","办公":"office","综合":"general","音频":"audio","搜索":"search","翻译":"translate","API/开发":"api","智能体":"agent","本地":"local","营销":"marketing","目录":"directory","互动":"interactive"});
const FREE_TOOL_CATEGORY_ONLY_HOSTS=new Set(["perchance.org","vexa-ai.pages.dev","prompthero.com","tensor.art","www.yollo.ai","www.polybuzz.ai","quillbot.com","lightcanvasai.com","freemaker.net"]);
function freeToolCategoryArt(item){
 const category=item.category==="音乐"?"音频":item.category==="思维导图"?"办公":item.category;
 return FREE_TOOL_CATEGORY_ART[category]||"general";
}
// First-party icons declared by each service’s official page.
const FREE_TOOL_OFFICIAL_MARKS=Object.freeze({
 // https://dezgo.com/favicon.png
 "dezgo.com":"data:image/png;base64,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",
 // https://seedmotionai.com/apple-touch-icon.png
 "seedmotionai.com":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAL3ElEQVRo3qWZe6wc1X3HP2dm9r17HzZ+gB1jHONATAOEphIkUdMohbhCiVBAVLXapjRCqZqmkaq+3KpQobZqFamVIvoIlaJWTdrSkEiQVA0hBCLTqMXYDSYEAsZvbOzr+9y9uzsz5/frH2dmd2Z39l7TrrR3957Zmfn+zvn+vuf7+415pfeIKoJiURUEQRFU00/rPpMxGYzp4JzxY5I7R7GICiCIjh/TzJikY+jwWrnj+bFAEWTkIgOAyY9ljYDyN5WJ4PNALKqaDzwbUO5+6fH8ZLlPJdAx8JLMrowBzR3LnjO4hk44Z+T3KXjGJ6P4nMz1M+BFlKD4RDsOdOxio+M6efaKaDMxuJFVzE7cgD4OvCoE/2fOZ6kzgdeyFrgx+l0e57PgVdTlwP+L8wUrNJnzRUIxifMyHtAAvKJCkgOj3Lpczue4vAZ/NVUgHQIbpd7b4HwWvGhuBbKzO5nzkrng6OxZsYhYMIrxBGMUY8AAIoJRRUUQmwRl3Du3uutwPgveUShDG8aS+PJ03toYRajUfYKyT78X0utZwn5MrxsSRzGliiEoG/wyVFsefuDRXQ3pd20SiF4WbVLgqprK6OVwvkDjEax147VWgKrw8qFzHHrmNMd+OM/cmx0unV+l24kAMAbqUyU2bq2ybXeTHde12HvbLDtvaNDtWKIwxvj6tsCLKOaFzp/o+rTJ6rz7HtuYat3HiuXIwTM8+a+v8L0nTtBdVowHfgl8HzwPABS3/DaGOHQBNWcNP/epHez71e3Mbi3RXgoRKaKN5mjjAsAF8Hz7IV1P5yWjIqklaEyXePnQmzzy0Pd54ZlzxBHUmuD7xqEbvBIQivtjzOCwjZVuG3ZcX+WDn9jCh/dvplwDa9NzHGBRHXzPBaajMrqOzosKnqdYEf7x8//FV/7qCMvzMY0pQ6WezhT0u0LUdzOOAT+AoATlikkAuACMB1MbDCdf7DGzaZ6f2X8FqsZdh6HajNImG1wwWeeL/Ycg/MVnn+LJLx+nPmtoTBvEKp7n6BH2ld3vabHjummaMwFRaJl7s8ubb7Q5+3rPBVJNzzG0F5WPf24r+/9oJ/2uxUYyAC8TwEs+iS9P5621NGdKfO3vf8CTXznO9BYPGwti3Uz2u1BvBdz3wLu5ff81BBWDX1JEhH4vot+NePrR03zjkROcPx7SmDa0F5Rb7pjmF/7wanqrMTZWR7p05jULnuHMZ97m+ysHtJg2Q50XsRgfVts9PvPRr3P+1AqlsqODMYYoVLbtavDbf3sru2+aob3UR2S4I2ME4ymVumH+QpfH/+YEjz98lr0faPG5L+4hKHvEsSTgxxN2lDbDnCBj5tbSebE0WiWefeIUZ46tUG8aRDQhMoiF+x64kRt+6grOnloiqBiMEYxxe4sgiAgrS5Zq0/CLD+ziPT89zZZdFSoNn/6qBcMQ3BqczwWmJPvAen5eLH5Q4vTrC9g+mCkDaQCqeD489tevsGVnjavf3aLfi4hCxcaOeumOazwhjoVw0XL9+1uEPUnAr52wWc4PVyA1czmlWdvP+0HiC7IiqVAqw4sH5zlw1/f42P272H3zNFuvqdHaEFCb9okjJewrcexyQlXoriS7gxmxB4N3Mec1A34oo+v4eWOUsB+y64ZZSjV38mgQ9aahvRjxpT9+lWodai2fq69vce17p3jnTU22X1dnapNPrWXABPS7lqgvLnFNfvaztBnuxMlqZMCrKubZpd/UcSfqkjhXaqrF+Mrv3/0UR/9zjsa0GahG+jIGjOckUgSivtt1K3WoNT2u2l1j254au25ssuvGBlt2VihVPTpLMep2ujXAaw58esw8s/gbYztxkbWwIpSrhjd+eIkDdz9DZzmiWh8PYhgNmGTXVVHEQhy5oPwAqk3Y+RMNPvTzm3jv7TOIKv2uDH8/yvmMtGZzwv/l33vfg4V+PjemYJSwH3HlNQ02v6PG4e+eo72olMrg+aY4iNRCJKsTlKFSM06CBS6cjPjvby4yd7bLjr11pjYEhD3rfFOO70Xg3bh5evHXNM/5CTVvIq/WWsp1w/lTbf7l8z/iucfP0W0r5ZqzC55vEuA6AD/pZTwwGLptpbXR494D27hl3wyry+vJ6lCd/F/63VsezJq0SfXtoGYwShhGtGYDbr1zKzd8cJZKHXqrMSsLMZ0lty+kHsjzzOQIkhUqVyHsKoe/tcwV20vs2Fsn7CYrMcJ5ZzGGK2KeWviUrt23sYU1rIjboSsNg/GV9lKf40eXOXpwnjdeXOHMj1eZOx1hYyjXwPPdO7UKRashMXiBx2f+7mqueleVsGsBcsk8SGTc/+bb8/fp5O7BpO7CUG6tCKIxng+lCvhlpduJ6LYtR56a5wffXeTESx0WL0R0267EdM51PAgvMHQWlFvvmmb/Q9toL8Ruk8to/2hNYL41/0ldC3zenRaUfIOCRxFNa2KXtOWaRxwJ7cWIxQsRx460OfjVOY4dWaVUTaqcgldQMtz/hR1ctadCv+saAgN3mtsvwCtuOo2CtznwksmJYblpE7vg+GmtA95txwRlw6YdZT5wz0Z+6x+u5f2fmCXqOtqMrYJvWL6kHP6PJfxguKeMyqokyuQV+X5JDVgReLEYb9iBWKuGHVReVon6wsp8hIjykU9upto0LtnHElvxA1hZiAn7MuB6+h51qV7e9xf1Koe9GRHBC6CzHFJpGEpVg7UumImtj8TUDDjrQWcpJo40X3mOWBNjTN7k5egzVCcvp/OFvcq8/p96dZk/uPMQj/zOq5x9rU19ylCpeYOLxpFznDZ2Pid9iyjVpkevY3niC+ddYV9AIYzLjc07y3jeUIGGtHFj6eSYb8zdU1zQZBpLrqBRojDmoXv/h9cOtwFoznq8b98GbrvrCt5xfY1y1aNcc7y1Nml7GBdAf9Vy6uVVvv6X53j9UJdqc1yJjHF2Y2ZzwP0Pb6fSNNgo70JHrXVwOb1KK0K9afjSA6/z6vNtWhsMqhD1haf/aY7nvjbH7NYS2/bU2P6uGtObS1TqHp4HqyuWc8d6nP7RKidf6hH1lVqTQWE/uhfEffjJO6eY2uTTWbTgFYDPrEowzvn8d2stjRmPw9+5yHe+fJ7GNAMDZww0Zlx1Nn8u4sLJiOf/fRk/cD0hjCv0xbqaoVR1e0AheOOM3uyVPjd9tEWvI5kcGJn51JmmFdlk8EK5bnjpuXke/uwrBMH4jcVqot1QKpsBh9X9SZKRgTJN2oVRF+i+X99Ic9an17FJQuuaFZlXJJWplGKEKIr45z89ztyJGL802dcMkivhfnbmxGoh8BS8jaC7And8egN7P9Sk114HvGRVqAg8ww1NVPmVP9vJHZ/eRBxC2HObjeePl5dv52WMu064Co1Zn3sf3MRt98zQXbED+5DzQCN1gaS90ccu7NNReyC5/rzFL0O5Zjj42EUe/fNTvHU8QgXKdec4jTGJ3ifuYNQiJLGa5I9YJQ6d4lx5bYm7D2xh+3WVjPcZr8gGDnSk2DFffet2zYPPtBpTGU1ksdrwWFmIOPztBY4+u8SPn19h6aIlDl0gfsk5TpNpj6Ybm4ijioqrxjbvLHPzHS1u/NkWpaoZVmPrcH60Zjb/9tZHNKUNWW9T8EzKxs7rVOquK3fxdJ/XXmhz8miHi2dCLp3ps3wpJg51kNxeYCjXPJozPhu3l7lqT4VdN9fYck2ZUs3Q69hE1dZooUyoyEQU8+j5D+tYQ2ud/ryNBSVp2iYN2/6qEPYs/a7QWYzptp29qLU8qk0Pz3fWwy9B2BOinmBtCjzbPszr/OgTmeLu9MADaeHMj/oR4wECcSj0u+mO66qvasOj2ixjjBu3cbIrWyHsKradypEmv0nVKn+PVOfHnwuMdKcnP5NiwLuJ/XnSVsqwtS4y3g4ZAEIzvx3O+Hqczz/UyK9ScDmPMif1KvMqMRwf0CLt9Y3MWo4al835YooF64GXAvBv/6ZFXWcKJmB9zq/RnS4ArwVAst585KZFfZvRFRz188P7TOI8OfC5awxXYEIxMmEGssBlUlBKfgIGgY6v4OgkjD7IG1OmzPX/Fw9jUZksoufbAAAAAElFTkSuQmCC",
 // https://upsampler.com/favicon.ico
 "upsampler.com":"data:image/png;base64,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",
 // https://fimg.app/site-assets/logo.svg
 "fimg.app":"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%0A%20%20%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2215%22%20fill%3D%22%234a7cf7%22%2F%3E%0A%20%20%3Cg%20fill%3D%22%23fff%22%20transform%3D%22matrix%281%200%20-.16%201%205%200%29%22%3E%0A%20%20%20%20%3Cpath%20d%3D%22M15%2049V27c0-8%204.7-12%2012.5-12H38c0%205.3-3.1%208.5-8.3%208.5h-2.1c-2.3%200-3.6%201.4-3.6%203.7V30h12c0%205.1-3.1%208.3-8.1%208.3H24V42c0%204.4-3%207-7.5%207Z%22%2F%3E%0A%20%20%20%20%3Cpath%20d%3D%22M41%2028h8.8v13.2c0%205-3%207.8-7.7%207.8H41Z%22%2F%3E%0A%20%20%3C%2Fg%3E%0A%20%20%3Ccircle%20cx%3D%2247.2%22%20cy%3D%2219.6%22%20r%3D%224.9%22%20fill%3D%22%23fff%22%2F%3E%0A%3C%2Fsvg%3E",
 // https://3dvalley.com/icon.svg
 "3dvalley.com":"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2214%22%20fill%3D%22%2314161a%22%2F%3E%3Cpolygon%20points%3D%2217%2C19.09%2032%2C10.43%2032%2C18.93%2017%2C27.59%22%20fill%3D%22%23ffc86e%22%2F%3E%3Cpolygon%20points%3D%2232%2C10.43%2047%2C19.09%2047%2C27.59%2032%2C18.93%22%20fill%3D%22%23c07a22%22%2F%3E%3Cpolygon%20points%3D%2247%2C19.09%2032%2C27.75%2032%2C36.25%2047%2C27.59%22%20fill%3D%22%23ffc86e%22%2F%3E%3Cpolygon%20points%3D%2232%2C27.75%2047%2C36.41%2047%2C44.91%2032%2C36.25%22%20fill%3D%22%23c07a22%22%2F%3E%3Cpolygon%20points%3D%2247%2C36.41%2032%2C45.07%2032%2C53.57%2047%2C44.91%22%20fill%3D%22%23ffc86e%22%2F%3E%3Cpolygon%20points%3D%2232%2C45.07%2017%2C36.41%2017%2C44.91%2032%2C53.57%22%20fill%3D%22%23c07a22%22%2F%3E%3C%2Fsvg%3E",
 "moondream.ai":"data:image/png;base64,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",
 "zsky.ai":"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2032%2032%22%3E%0A%20%20%3Cdefs%3E%0A%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%25%22%20y1%3D%220%25%22%20x2%3D%22100%25%22%20y2%3D%22100%25%22%3E%0A%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20style%3D%22stop-color%3A%2306b6d4%22%2F%3E%0A%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20style%3D%22stop-color%3A%238b5cf6%22%2F%3E%0A%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%2232%22%20height%3D%2232%22%20rx%3D%226%22%20fill%3D%22%230a0a1a%22%2F%3E%0A%20%20%3Ctext%20x%3D%2216%22%20y%3D%2223%22%20font-family%3D%22Arial%2Csans-serif%22%20font-size%3D%2220%22%20font-weight%3D%22bold%22%20fill%3D%22url(%23g)%22%20text-anchor%3D%22middle%22%3EZ%3C%2Ftext%3E%0A%3C%2Fsvg%3E",
 "nifkit.com":"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%223%203%2042%2042%22%3E%0A%20%20%3Cstyle%3E.i%7Bfill%3A%231f1f1f%7D%40media%20(prefers-color-scheme%3Adark)%7B.i%7Bfill%3A%23f2f0ee%7D%7D%3C%2Fstyle%3E%0A%20%20%3Cpath%20class%3D%22i%22%20d%3D%22M9%207h5a4%204%200%200%201%204%204v26a4%204%200%200%201-4%204H9a4%204%200%200%201-4-4V11a4%204%200%200%201%204-4Z%22%2F%3E%3Cpath%20d%3D%22M20.5%207H29A14%2014%200%200%201%2043%2021H20.5Z%22%20fill%3D%22%23ea580c%22%2F%3E%3Cpath%20class%3D%22i%22%20d%3D%22M34%2023.5h5a4%204%200%200%201%204%204v9.5a4%204%200%200%201-4%204h-5a4%204%200%200%201-4-4v-9.5a4%204%200%200%201%204-4Z%22%2F%3E%0A%3C%2Fsvg%3E",
 // https://cdn.prod.website-files.com/69df1fca97326e7d09608291/6a45fe39064fd39b459ce26d_Main%20Icon.png
 "www.miricanvas.com":"data:image/png;base64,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",
 // https://readray.ai/landing/readray/readray-favicon.svg
 "readray.ai":"data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20200%20200%22%3E%0A%20%20%3Ccircle%20cx%3D%22100%22%20cy%3D%22100%22%20r%3D%2280%22%20fill%3D%22%23D4F500%22%20stroke%3D%22%23111%22%20stroke-width%3D%223%22%20%2F%3E%0A%20%20%3CclipPath%20id%3D%22sokrai-fav-clip%22%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22100%22%20cy%3D%22100%22%20r%3D%2280%22%20%2F%3E%0A%20%20%3C%2FclipPath%3E%0A%20%20%3Cg%20clip-path%3D%22url%28%23sokrai-fav-clip%29%22%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22118%22%20cy%3D%22100%22%20r%3D%2240%22%20fill%3D%22%23111%22%20%2F%3E%0A%20%20%3C%2Fg%3E%0A%20%20%3Cpath%0A%20%20%20%20d%3D%22M90%2062%20L94.5%2077.5%20L110%2073%20L98.5%2084%20L110%2095%20L94.5%2090.5%20L90%20106%20L85.5%2090.5%20L70%2095%20L81.5%2084%20L70%2073%20L85.5%2077.5%20Z%22%0A%20%20%20%20fill%3D%22%23fff%22%0A%20%20%20%20stroke%3D%22%23111%22%0A%20%20%20%20stroke-width%3D%222.5%22%0A%20%20%20%20stroke-linejoin%3D%22round%22%0A%20%20%2F%3E%0A%3C%2Fsvg%3E%0A",
 // https://tools.pdf24.org/static/img/appIcons/v3/icon_192.png?v=5ca75609
 "tools.pdf24.org":"data:image/png;base64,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",
 // https://app.openplan3d.com/favicon.svg
 "app.openplan3d.com":"data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2032%2032%22%3E%0A%20%20%3Crect%20x%3D%222%22%20y%3D%222%22%20width%3D%2228%22%20height%3D%2228%22%20rx%3D%223%22%20fill%3D%22%231e293b%22%20stroke%3D%22%2364748b%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M6%208h20v16H6z%22%20fill%3D%22none%22%20stroke%3D%22%23f8fafc%22%20stroke-width%3D%222%22%2F%3E%0A%20%20%3Cline%20x1%3D%2216%22%20y1%3D%228%22%20x2%3D%2216%22%20y2%3D%2224%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%221.5%22%2F%3E%0A%20%20%3Cline%20x1%3D%226%22%20y1%3D%2216%22%20x2%3D%2226%22%20y2%3D%2216%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%221.5%22%2F%3E%0A%20%20%3Crect%20x%3D%2210%22%20y%3D%2211%22%20width%3D%223%22%20height%3D%222%22%20rx%3D%220.5%22%20fill%3D%22%2360a5fa%22%2F%3E%0A%20%20%3Crect%20x%3D%2219%22%20y%3D%2218%22%20width%3D%224%22%20height%3D%223%22%20rx%3D%220.5%22%20fill%3D%22%2360a5fa%22%2F%3E%0A%3C%2Fsvg%3E%0A",
 // https://opencalque.com/icon.svg
 "opencalque.com":"data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%0A%20%20%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2214%22%20fill%3D%22%230d99ff%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M32%2014%2052%2025%2032%2036%2012%2025Z%22%20fill%3D%22%23fff%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M12%2033%2032%2044%2052%2033M12%2041%2032%2052%2052%2041%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%223.5%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20opacity%3D%22.8%22%2F%3E%0A%3C%2Fsvg%3E%0A",
 // https://app.openplan.am/static_16/favicon.svg
 "app.openplan.am":"data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Crect%20width%3D%2224%22%20height%3D%2224%22%20rx%3D%226%22%20fill%3D%22%232a59e8%22%2F%3E%3Cpath%20d%3D%22M6%206.5h12v11H6z%20M12%206.5v6.5h6%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%222%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E%0A",
 // https://www.archsplace.com/favicon-192x192.png
 "www.archsplace.com":"data:image/png;base64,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",
 // https://www.planimity.com/apple-touch-icon.png
 "www.planimity.com":"data:image/png;base64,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",
 // https://kyutai.org/favicon.ico
 "kyutai.org":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAFWklEQVR42u2aX0wURxzHvzO73J33h+NEWFrUqhRDW3ygaoMiNSEgF9OiNU2bpopVEl6anBIeNPrgXdM0WKs8FAgPIBLiQ2uTFto0SFtD/2nTVtukCRqwiSm1wCknB3fL3Xm70wdSUrKrKdweWm9+yb7Md2Z3fp+d/e3vNxkCgCGFjSLFjQPgADgADoAD4AA4AA6AA+AAOAAOgAPgAFLQxKTenRCIGTbEJ0KabReTyQSn0wlCCBibESmlkGUZU1NTiwqBJeWilD3x9l628UYnW/lWNSOiMEcvKytjo6OjzO/3z16BQICdOnWKJW1OOlfSVoBj41o89uaLEOxLIO2rwMj7Pbh7a2JWN5vNkCRJM87pdD4aMUDaXwHBZgFUFeEr16EEQ3OXHWNQVVUzTq/tfxcDrE+twNIXisHiCpiqYqz9PNRYPHX+AtnV5UjLcoJQgtBPQ7jTdyV1/gLm5VlY9nIpWFwBCOA/8wXUSCx18oCs17bCvDIbIATywB+43X0pdfIAMdOBrNfLwFQVhBL4uy5AmQgZPumcnBydlIOAUoqRkZF5BVJDAWS+VIIlBcsBlSF6w4/bH35juPNHjx7FgQMHQCmdTaAIIRBFEW1tbThy5AhisdjiAxBsFkh7y0EAQBRw64OvEftr3FDn6+rq4PP5IAiCRmtvb4fX652X84YCyHCvh/3ZJ8FUhrj/Dsa6LhjqfG1tLRoaGnSdb21txcGDBxGNRh9MECRpAnL2VYKIAogoYLznEiJDNw1zfvfu3WhsbITJZNJozc3NC3beMADO0nVI3/I0mKIiPhHGWEefYc7v2rULLS0tsFqtGq2xsRF1dXULdt6YT4ASSDXbQK0WAMBE32WEfvndEOfdbjfa2trgcDg02smTJ3H48GHE44llmAmvAHtRHjIq1oPFFahyBGOn+wA18SMHpaWl6OzshMvl0mjHjx/HoUOHEnbekBUg7dsGMcMGMIbgdwMIfvtbQveLxWJYvXo1Ojo6kJ2drdEaGhrg8/kMK5oSAmDJz0Xmjk0zaS9jGO04D3ZXSWhCLpcLTU1NyMvL02j9/f04duzYw5MKS3vKkCa5ZoqeK9cx0Xs54QlVVVVh+/btulpxcTF27tz5cAAwPZ6JrFe3zpS8AMbOfAklHEl4Qjab7Z5aeno6mpqaUFhY+OABLHvleZhXSQAhmL72J8Y/+X5Ripfc3Fy0trbqBsdFAyBk2CHtKQNTGQiluHX2AuLjxm5kRqNR+Hw+DAwMaLSSkhKcOHFCNytciM17I1HaW8E2T3ezzXI32zB0mpmXZ837Hm63mymKwvRMlmVWW1s720+WZd1+Ho/HiI3R+Q2gS0xsXf+7rCTSw0pin7FV77yxoAffC0AwGGTV1dVz+nq9Xl0Ak5OTrLy8fHEBZFYVs01TH7PNcjd77uZZZi1YYSiArq4uTV+r1cp6e3t1IQwODrI1a9YsGMC8YgARBUj7K0FNIogoIPDpD5CvDRv67U9PT2vaZFmGx+PB8LD2Wfn5+WhpaYHdbk9+EEzf8gzStxbOFD2TsqFFz793dvRscHAQ9fX1uvV+ZWUlvF5v8gE4NqyFmOEAtZgQ/OpXhH4eSshRSrWP12v7x86dO4fm5mZdrb6+HjU1NclNhQOf/4ilOzaBWk24+d5HYMrC8/FIJILh4eE5DouiiEAgcN9xXq8XBQUFKCoqgqIoc8B5PB5cvHgRV69e/e8vAvM8LU6tZhBKoIQSy/rS0tI0ZS4hBJFIBOFw+P41iMUCm802uyc4m58IAsLhMGRZTh6AR834AQkOgAPgADgADoAD4AA4AA6AA+AAOAAOgANIPfsbyrEmuISRPWoAAAAASUVORK5CYII=",
 // https://felo.ai/icon-square.png
 "felo.ai":"data:image/png;base64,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",
 // https://pixai.art/favicon-96.png
 "pixai.art":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAEVklEQVR42u2bS0grZxTHfzPeJD6qYiMWBEXQpS/sIkVwk3oRhWKLGxe6qNiuBHUjuHAhLsSuxegqIBLoprb4oPW18LpQuqkPVNCFWlG85IW5MeYxM13UiFijk5oYk/EPh0BIvu87/zmv7wwH/osvgB+BJcAByICSpCIBF8Ac0AZ8zhN4D3wAAkmsdCS5An4Hvoqk/Pc3T1xJcfkb+Pa+8l8DTg0of5eEmrs+/0FDyoflV+AzgB9S1OefEg/wTRrwE1CG9qAHAgJgB4xoE7vCTZ4XNEqAXdSw8gCCiMbxLh6LFhYWUl5ejiA8blyKotx+hkWSJEKhEH6/H5/Ph8vlwm634/f7k4eAnp4eent7o/rPXTJkWUaSJILBIB6Ph4ODAxYXF5mbm2N7ezvm5415jp2YmFDigZOTE2V4eFgpLi6O1VntcSHAYrEo8cTm5qbS0NAQEwKSMghWVlYyOTlJW1vbs9dK2ixQUFDA6OgoLS0t2iQAIDc3l5GREaqqqrRJAEBpaSmDg4Okp6drkwCApqYmGhsbXw8B4Zz+UtDpdHR2dpKVlRXfQshgMGA2mzEajciy/KDiBoMBk8l0W8g8+86q1yOKTz8nk8lERUUF6+vr8SOgrKyMqakp8vLyIt8uBIGLiwtaW1s5OztTdfhICIVC1NbWMjQ0RGZm5qO/NRqN1NXVxZcAnU6HXq9/ssY/Pz9ndnaW6+vrZ1uA1+ulr6/vSQIAampqEAQhKhcUo/Xth0z/ISvQ6/Ux8W+DwaDaikpKSsjIyEitLCCK4pMWF0ZeXl7qESAIgmoC9Ho9Op0u9SxArQuEewopRUBaWppqC/D5fFE3TlLKAlwuFz6fL34ECIKg+jCBQCBmVaXaPY+Pj6PeN6o6IBgMPrqBoigIgkBRUREdHR2cn58/qxCSZRmz2aw6su/s7EQdA4SbzojqnFxfX09+fv6jpXBXVxfV1dWqagY1LqAGbreb5uZmVldXo1neEZeW2NjYmPLSWF5eVnJycl5HS0xt1I4VJEnCarVyeXmpzX7AysoK09PT2myInJycMDAwgNfr1R4BHo+H/v5+NjY2/n+QTVbl7XY73d3d2Gy252WZZFR+a2uL9vZ2rFbrs9d6l0yKHx0dYbPZsFgsnJ6exmTNhBMgSdKD30mSxPX1NU6nk/39fZaWllhYWGB3dzem+yeUgJmZGcbHx5Fl+bZ2kGWZQCDA1dUVl5eXOJ1OHA4HoVAoLmdIKAFra2vMz88n9raZ6Lt+wq/baBxvBLwR8EbAGwEJi+6vIQvEpQ7Y3Nxkb2/v9qXG/WaqKIqEQiEODw8TTkBUPcFoLCA7O/tW6Ydeb8myjNvtfrAUfkE44kJAEsHxFgQ1bgGKCLg0TMBHEfhLwwT8KQI/A0ENKv8J+AW0Ozb3Gzdjc/Dv4KQLbQ1OfnnfJDrQxujsKfBdJL94D6yRmoOUPuAPHhmeDiM8Pr9M8o/Py8BHYJ4I4/P/AN75f8eJFk0FAAAAAElFTkSuQmCC",
});
function freeToolLogoSources(item){
 let u=null;try{u=item.url?new URL(item.url):null}catch{}
 if(!u)return [SITE_BRAND_ICON];
 const sharedBrand=Object.hasOwn(HALL_BRAND_HOSTS,u.hostname)?HALL_BRAND_HOSTS[u.hostname]:"";
 if(sharedBrand)return [OFFICIAL_MODEL_MARKS[sharedBrand]];
 if(Object.hasOwn(FREE_TOOL_OFFICIAL_MARKS,u.hostname))return [FREE_TOOL_OFFICIAL_MARKS[u.hostname]];
 if(FREE_TOOL_CATEGORY_ONLY_HOSTS.has(u.hostname))return [];
 return ["/tool-icons/v1/"+encodeURIComponent(u.hostname)];
}
function loadFreeToolLogo(url){
 return new Promise(resolve=>{
  const img=new Image();img.referrerPolicy="no-referrer";img.decoding="async";
  let done=false;const finish=value=>{if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;if(!value)img.removeAttribute("src");resolve(value)};
  const timer=setTimeout(()=>finish(null),30000);
  img.onload=()=>finish(img.naturalWidth>1&&img.naturalHeight>1?img:null);
  img.onerror=()=>finish(null);img.src=url;
 });
}
function pumpFreeToolLogos(){
 while(freeToolLogoActive<FREE_TOOL_LOGO_CONCURRENCY&&freeToolLogoQueue.length){
  const job=freeToolLogoQueue.shift();freeToolLogoActive++;
  loadFreeToolLogo(job.url).then(img=>{if(!img)freeToolLogoCache.delete(job.url);job.resolve(img)},()=>{freeToolLogoCache.delete(job.url);job.resolve(null)}).finally(()=>{freeToolLogoActive--;pumpFreeToolLogos()});
 }
}
function freeToolLogoRequest(url){
 if(!freeToolLogoCache.has(url)){
  const task=new Promise(resolve=>freeToolLogoQueue.push({url,resolve}));
  freeToolLogoCache.set(url,task);pumpFreeToolLogos();
 }
 return freeToolLogoCache.get(url);
}
const freeToolDomainLogos=new Map();
function freeToolLogo(item){
 const candidates=freeToolLogoSources(item),key=candidates.join("\n");
 if(!freeToolDomainLogos.has(key)){
  const task=(async()=>{for(const url of candidates){const img=await freeToolLogoRequest(url);if(img)return img}return null})();
  freeToolDomainLogos.set(key,task);
  void task.then(img=>{if(!img&&freeToolDomainLogos.get(key)===task)freeToolDomainLogos.delete(key)});
 }
 return freeToolDomainLogos.get(key);
}
function preloadFreeToolLogos(){
 if(freeToolLogosStarted)return;
 freeToolLogosStarted=true;
 void freeToolLogoRequest("/tool-icons/category/v2/sprite.png");
 for(const item of EXTERNAL_FREE_TOOLS){
  if(["视频","动图","贴纸"].includes(item.category)&&!VERIFIED_CREATION_LINKS.has(item.url))continue;
  try{if(new URL(item.url).protocol==="https:"&&freeToolLogoSources(item).length)void freeToolLogo(item)}catch{}
 }
 void freeToolLogo({});
}
function freeToolGraphic(item){
 const graphic=node("span","free-tool-icon");graphic.setAttribute("aria-hidden","true");
 if(item.path?.startsWith("/tools/local/")){graphic.append(iconSlot(item.icon||"file-text"));renderIcons(graphic);return graphic}
 const fallback=node("span","free-tool-category-art category-art-"+freeToolCategoryArt(item));
 graphic.append(fallback);
 if(!freeToolLogoSources(item).length)return graphic;
 const img=node("img","free-tool-logo");img.alt="";img.width=32;img.height=32;img.loading="eager";img.decoding="async";img.referrerPolicy="no-referrer";graphic.append(img);
 let pending=false;
 const update=()=>{
  if(pending||graphic.classList.contains("has-logo"))return;
  pending=true;
  void freeToolLogo(item).then(loaded=>{
   pending=false;if(!loaded)return;
   img.onload=()=>graphic.classList.add("has-logo");
   img.onerror=()=>graphic.classList.remove("has-logo");
   img.src=loaded.src;if(img.complete&&img.naturalWidth>1)graphic.classList.add("has-logo");
  });
 };
 graphic.retryLogo=update;update();return graphic;
}
let managedToolSnapshot=null,managedToolFetch=null,managedToolSignature="",managedToolStaleAt=0,managedToolLoadError=false;
function managedToolDisabled(key){return managedToolSnapshot?.hidden.has(key)||false}
function managedToolView(key,item){
 const row=managedToolSnapshot?.updates.get(key);
 return row?{...item,...row.patch,adminRank:row.rank}:item;
}
function managedExternalTools(){
 const seed=EXTERNAL_FREE_TOOLS.map(item=>MAINSTREAM_TOOL_META[item.url]?{...item,...MAINSTREAM_TOOL_META[item.url]}:item);
 const known=new Set(seed.map(item=>"site:"+item.url));
 const out=seed.filter(item=>!managedToolDisabled("site:"+item.url)).map(item=>managedToolView("site:"+item.url,item));
 if(managedToolSnapshot)for(const [key,row] of managedToolSnapshot.updates){
  if(row.kind==="external"&&!known.has(key)&&typeof row.url==="string")out.push({...row.patch,url:row.url,adminRank:row.rank});
 }
 return out.filter(item=>!isSiteImageBackend(item.url));
}
function refreshManagedFreeTools(){
 if(managedToolFetch||Date.now()<managedToolStaleAt)return managedToolFetch;
 managedToolLoadError=false;
 managedToolFetch=api("/api/free-tools/overrides").then(data=>{
  if(!Array.isArray(data.updates)||!Array.isArray(data.hiddenKeys))throw Error("目录配置无效");
  const signature=JSON.stringify([data.updates,data.hiddenKeys]);
  if(signature!==managedToolSignature){freeToolCards.clear();managedToolSignature=signature;}
  managedToolSnapshot={hidden:new Set(data.hiddenKeys),updates:new Map(data.updates.map(row=>[row.key,row]))};
  managedToolStaleAt=Date.now()+15000;
 }).catch(()=>{managedToolLoadError=true;managedToolStaleAt=0;}).finally(()=>{managedToolFetch=null;if(S.freeToolsMode)renderFreeTools();});
 return managedToolFetch;
}
let localToolsGroup="全部",localCacheBusy=false;
function syncLocalToolsControls(){
 const host=$("localToolsControls");
 if(!host)return;
 host.hidden=S.freeToolsCategory!=="本地";
 if(host.hidden)return;
 const groups=$("localToolsGroups");
 if(!groups.childElementCount){
  for(const name of ["全部",...new Set(NATIVE_FREE_TOOLS.flatMap(t=>[t.localGroup,...(t.localAlso||[])]).filter(Boolean))]){
   const button=node("button","free-filter",name);button.type="button";
   button.dataset.group=name;button.addEventListener("click",()=>{localToolsGroup=name;renderFreeTools()});groups.append(button);
  }
  const showCache=$("localCacheView"),clearCache=$("localCacheClear"),status=$("localCacheStatus");
  async function readCache(clear){
   if(localCacheBusy)return;
   localCacheBusy=true;showCache.disabled=clearCache.disabled=true;
   try{
    const mod=await import("/local-models/v3/model-cache.mjs");
    if(clear)await mod.clearLocalModels();
    const result=await mod.cacheOverview();
    const size=result.bytes>=1048576?(result.bytes/1048576).toFixed(1)+" MB":Math.ceil(result.bytes/1024)+" KB";
    status.textContent=result.entries?size+" · "+result.entries+" 个资源"+(result.unknown?"（部分大小未知）":""):clear?"模型缓存已清理":"暂无模型缓存";
    clearCache.hidden=!result.entries;
   }catch(e){status.textContent=e.message;clearCache.hidden=true}
   finally{localCacheBusy=false;showCache.disabled=clearCache.disabled=false}
  }
  showCache.addEventListener("click",()=>void readCache(false));clearCache.addEventListener("click",()=>void readCache(true));
 }
 for(const button of groups.children){const active=button.dataset.group===localToolsGroup;button.classList.toggle("active",active);button.setAttribute("aria-pressed",String(active))}
}
function renderFreeTools(){
 freeToolsFilters();syncLocalToolsControls();
 if(!managedToolSnapshot&&S.freeToolsCategory!=="本地"){
  $("freeToolsList").replaceChildren();
  const empty=$("freeToolEmpty");empty.hidden=false;empty.replaceChildren();
  if(managedToolLoadError){
   empty.append(document.createTextNode("目录暂时无法加载 "));
   const retry=node("button","","重试");retry.type="button";retry.onclick=()=>{void refreshManagedFreeTools();renderFreeTools();};empty.append(retry);
  }else empty.textContent="正在加载工具目录…";
  return;
 }
 const search=$("freeToolsSearch").value.trim().toLowerCase(),category=S.freeToolsCategory,seen=new Set(),list=$("freeToolsList");
 const desired=[],recent=category==="最近使用",favorites=category==="收藏",favoriteKeys=new Set(readFavorites("tools").map(x=>x.key)),recentRank=new Map(recent?freeToolRecentRead().map((key,index)=>[key,index]):[]);
 const hits=category==="本地"?[]:managedExternalTools().filter(item=>{
  if(["视频","动图","贴纸"].includes(item.category)&&!VERIFIED_CREATION_LINKS.has(item.url))return false;
  const categories=Array.isArray(item.categories)?[...item.categories]:[item.category];
  if(category==="图生图"&&(!item.verified||!["free","daily","community"].includes(item.access))&&!VERIFIED_CREATION_LINKS.has(item.url))return false;
  if(isPerchanceTool(item)){
   categories.push("Perchance","骰子");
   if(categories.includes("作图"))categories.push("P作图");
   if(categories.includes("聊天"))categories.push("P聊天");
   if(item.category==="修图"||item.category==="图生图")categories.push("P修图");
   if(categories.includes("编程"))categories.push("P编程");
   if(categories.includes("写作"))categories.push("P写作");
   if(PERCHANCE_CREATOR_PATHS.has(new URL(item.url).pathname))categories.push("角色创建");
  }
  if(favorites?!favoriteKeys.has("site:"+item.url):recent?!recentRank.has("site:"+item.url):category==="免注册"?item.guest!==true:category==="试用/付费"?!["trial","paid"].includes(item.access):category!=="全部"&&!categories.includes(category))return false;
  if(search&&![item.name,item.provider,item.category,item.login,item.guest?"免注册 免登录 游客":null,FREE_ACCESS_LABELS[item.access],...(item.aliases||[]),...categories,...(item.features||[])].some(x=>String(x||"").toLowerCase().includes(search)))return false;
  // A directory entry is always a real HTTPS destination, never an internal chat action.
  let key;try{const u=new URL(item.url);if(u.protocol!=="https:")return false;key=u.href}catch{return false}
  if(seen.has(key))return false;
  seen.add(key);return true;
 });
 const originalRank=new Map(ORIGINAL_GENERATION_SITES.map((item,index)=>[item.url,index]));
 hits.sort((a,b)=>{
  const ap=a.adminRank??Infinity,bp=b.adminRank??Infinity;if(ap!==bp)return ap-bp;
  if(category==="P作图"||category==="P修图"){
   const rank=t=>{const i=PERCHANCE_COMMUNITY_TOOLS.findIndex(x=>x.url===t.url);return i<0?Infinity:i};
   const aRank=rank(a),bRank=rank(b);if(aRank!==bRank)return aRank-bRank;
  }
  if(category==="Perchance"||category==="角色创建"){
   const priority=t=>PERCHANCE_ADDITIONS.findIndex(x=>x.url===t.url);
   const ar=priority(a),br=priority(b);
   if(ar!==br&&(ar>=0||br>=0))return (ar<0?Infinity:ar)-(br<0?Infinity:br);
  }
  const ar=originalRank.get(a.url)??Infinity,br=originalRank.get(b.url)??Infinity;
  if(ar!==br)return ar-br;
  const paidRank=t=>["trial","paid"].includes(t.access)?1:0;
  if(category!=="试用/付费"&&paidRank(a)!==paidRank(b))return paidRank(a)-paidRank(b);
  if(Boolean(a.mainstream)!==Boolean(b.mainstream))return Number(Boolean(b.mainstream))-Number(Boolean(a.mainstream));
  if(["全部","聊天","免注册"].includes(category)&&Boolean(a.guest)!==Boolean(b.guest))return Number(Boolean(b.guest))-Number(Boolean(a.guest));
  return category==="角色"
   ?Number(Boolean(b.roleLabel))-Number(Boolean(a.roleLabel))||Number(Boolean(b.verified))-Number(Boolean(a.verified))
   :Number(Boolean(b.verified))-Number(Boolean(a.verified));
 });
 let nativeCount=0;
 const builtin=NATIVE_FREE_TOOLS.filter(item=>!managedToolDisabled("model:tool:"+item.id)).map(item=>{
  const view=managedToolView("model:tool:"+item.id,item);
  return item.path?.startsWith("/tools/local/")?{...view,category:"本地",categories:["本地"]}:view;
 }).sort((a,b)=>(a.adminRank??Infinity)-(b.adminRank??Infinity));
 for(const item of builtin){if(category==="本地"&&localToolsGroup!=="全部"&&item.localGroup!==localToolsGroup&&!item.localAlso?.includes(localToolsGroup))continue;const key="model:tool:"+item.id;if(favorites?!favoriteKeys.has(key):recent?!recentRank.has(key):category!=="全部"&&!item.categories.includes(category))continue;if(search&&![item.name,item.category,...item.categories,item.localGroup||"",...(item.localKeywords||[])].some(x=>x.toLowerCase().includes(search)))continue;if(freeToolCards.has(key)){desired.push(freeToolCards.get(key));nativeCount++;continue}const card=node(item.path?"a":"button","free-tool-card");if(item.path)card.href=item.path;else card.type="button";card.dataset.freeToolKey=key;card.append(freeToolGraphic(item),node("strong","free-tool-name",item.name),node("small","free-tool-function",item.path?(item.localGroup||"本站"):"本站工具"),node("small","free-tool-access",item.path?"本地运行":"站内限额"));card.onclick=()=>{if(item.path){freeToolRemember(key);return}if(S.busy)return;freeToolRemember(key);setFreeToolsMode(false);restoreChatInputMode();$("prompt").value=item.prompt;$("prompt").focus({preventScroll:true});if(item.tool==="ocr")$("attachmentInput").click()};const tile=wrapFreeToolCard(card,key,favoriteKeys.has(key));freeToolCards.set(key,tile);desired.push(tile);nativeCount++}
 for(const item of hits){
  const key="site:"+item.url;
  if(freeToolCards.has(key)){desired.push(freeToolCards.get(key));continue}
  const a=node("a","free-tool-card");
  a.href=item.url;a.target="_blank";a.rel="noopener noreferrer";
  a.dataset.freeToolKey=key;
  a.addEventListener("click",event=>{if(!event.defaultPrevented)freeToolRemember(key)});
  a.addEventListener("auxclick",event=>{if(event.button===1&&!event.defaultPrevented)freeToolRemember(key)});
  const functions=Array.isArray(item.features)&&item.features.length?item.features:[item.category];
  a.title=item.name+" · "+functions.join(" · ");
  a.setAttribute("aria-label",item.name+"，"+functions.join("、")+"，打开外部网站");
  const [brand,...tagline]=String(item.name||"").split(/\s*·\s*/);
  const feature=item.roleLabel||functions.filter(Boolean).slice(0,2).join(" / ")||tagline.join(" · ")||"功能待核";
  const access=FREE_ACCESS_LABELS[item.access]||"免费类型待核";
  a.append(freeToolGraphic(item),node("strong","free-tool-name",brand||item.name),node("small","free-tool-function",feature),node("small","free-tool-access",access));
  a.title=item.name+" · "+functions.join(" · ")+(FREE_ACCESS_LABELS[item.access]?"\n"+FREE_ACCESS_LABELS[item.access]:"")+(item.login?"\n"+item.login:"")+(item.note?"\n"+item.note:"");
  const tile=wrapFreeToolCard(a,key,favoriteKeys.has(key));freeToolCards.set(key,tile);desired.push(tile);
 }
 if(recent)desired.sort((a,b)=>recentRank.get(a.dataset.freeToolKey)-recentRank.get(b.dataset.freeToolKey));
 if(favorites){const rank=new Map([...favoriteKeys].map((key,i)=>[key,i]));desired.sort((a,b)=>rank.get(a.dataset.freeToolKey)-rank.get(b.dataset.freeToolKey))}
 for(const tile of desired){syncFavoriteButton(tile.querySelector(".catalog-favorite"),favoriteKeys.has(tile.dataset.freeToolKey));const logo=tile.querySelector(".free-tool-icon");if(logo?.classList.contains("logo-unavailable"))logo.retryLogo?.()}
 const keep=new Set(desired);
 for(const child of Array.from(list.children))if(!keep.has(child))child.remove();
 desired.forEach((card,i)=>{if(list.children[i]!==card)list.insertBefore(card,list.children[i]||null)});
 const empty=$("freeToolEmpty");empty.textContent=favorites&&!search?"暂无收藏":recent&&!search?"暂无最近使用的工具":"没有匹配的工具";empty.hidden=desired.length>0;
 if(category!=="本地")preloadFreeToolLogos();
}
let restoringWorkspace=false;
function currentWorkspace(){return S.freeToolsMode?"tools":""}
function syncWorkspaceRoute(name){
 if(restoringWorkspace)return;
 const hash=name?"#"+name:"";
 if(location.hash!==hash)history.replaceState({...history.state,aigztWorkspace:false},"",location.pathname+location.search+hash);
}
function enterWorkspace(name){
 const previous=currentWorkspace();
 if(previous===name){closeMenu();return}
 closeHistoryActions();const oldLayers=historyLayerPath(history.state);const state={...layerState([]),aigztWorkspace:true};
 if(oldLayers.length===1&&layerPath().length===0)history.replaceState(state,"",location.pathname+location.search+"#"+name);else history.pushState(state,"",location.pathname+location.search+"#"+name);
 restoreWorkspaceRoute();
}
function returnWorkspace(){
 if(history.state?.aigztWorkspace&&location.hash){
  history.back();
 }else{
  if(S.freeToolsMode)setFreeToolsMode(false);
 }
}

/* Normal chat drafts remain account scoped. */
let normalDraftOwner=null;
function sizeComposerPrompt(followCaret=false){
 const field=$("prompt");
 if(!field.clientWidth)return;
 const top=field.scrollTop;
 field.style.height="0px";
 field.style.height=field.scrollHeight+"px";
 field.scrollTop=followCaret&&field.selectionEnd===field.value.length?field.scrollHeight:top;
}
function setComposerDraft(value){$("prompt").value=value;sizeComposerPrompt()}
function modeDraftOwner(){return selectedChatMode==="local"?localProfileKey():S.user?.id||null}
function modeDraftKey(owner,mode){return "aigzt:chat-draft:v2:"+owner+":"+mode}
function syncNormalDraftOwner(force=false){
 const owner=modeDraftOwner(),key=owner?modeDraftKey(owner,selectedChatMode):null;
 if(!force&&key===normalDraftOwner)return;normalDraftOwner=key;
 let draft=key?readModelPref(key):null;
 if(draft===null&&owner&&selectedChatMode==="auto")draft=readModelPref("aigzt:chat-draft:v1:"+owner);
 setComposerDraft(typeof draft==="string"?draft:"");
}
function saveNormalDraft(){const owner=modeDraftOwner(),key=owner?modeDraftKey(owner,selectedChatMode):null;if(key&&normalDraftOwner===key)writeModelPref(key,$("prompt").value)}
function setFreeToolsMode(enabled){
 if(enabled)resetPublicSearchSelection();
 
 if(enabled){closeQuickModels();++chatOpenEpoch;chatOpenLoading=false;stopMessageReader()}
 S.freeToolsMode=!!enabled;$("shell").classList.toggle("free-tools-active",S.freeToolsMode);
 if(enabled){
  $("conversation").hidden=true;
  $("composerArea").hidden=true;
  $("navFreeTools").classList.add("active");void refreshManagedFreeTools();renderFreeTools();$("freeToolsBoard").hidden=false;void freeToolRecentHydrate();void syncCatalogFavorites("tools");syncWorkspaceRoute("tools");
 }else{
  $("freeToolsBoard").hidden=true;$("composerArea").hidden=false;$("navFreeTools").classList.remove("active");
  $("conversation").hidden=false;syncWorkspaceRoute("");
 }
 closeMenu();syncHomeAmbient();syncWorkAnimation();
}
function restoreWorkspaceRoute(){
 const local=location.hash==="#tools-local";
 const next=location.hash==="#tools"||local?"tools":"";
 if(local)S.freeToolsCategory="本地";
 if(location.hash==="#work")history.replaceState({...history.state,aigztWorkspace:false},"",location.pathname+location.search);
 if(currentWorkspace()===next){if(local)renderFreeTools();return}
 restoringWorkspace=true;
 try{
  if(S.freeToolsMode&&next!=="tools")setFreeToolsMode(false);
  if(next==="tools")setFreeToolsMode(true);
 }finally{restoringWorkspace=false}
}

const WORK_RECEIPT_POINTER_TTL=7*86400000;
const WORK_RECEIPT_ID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
let workReceiptOwner=null,workReceiptView=null,workReceiptEpoch=0;
function workReceiptPointer(owner){
 if(!owner)return null;
 try{
  const x=JSON.parse(localStorage.getItem("aigzt:last-work-receipt:"+owner)||"null");
  if(!WORK_RECEIPT_ID.test(x?.requestId||"")||!Number.isSafeInteger(x?.at)||x.at<Date.now()-WORK_RECEIPT_POINTER_TTL||x.at>Date.now()+60000)return null;
  return {requestId:x.requestId,chatId:WORK_RECEIPT_ID.test(x.chatId||"")?x.chatId:null,at:x.at};
 }catch{return null}
}
function rememberWorkReceipt(owner,requestId,chatId){
 if(owner!==S.user?.id||!WORK_RECEIPT_ID.test(requestId||""))return;
 const old=workReceiptPointer(owner),same=old?.requestId===requestId;
 const x={requestId,chatId:WORK_RECEIPT_ID.test(chatId||"")?chatId:same?old.chatId:null,at:same?old.at:Date.now()};
 try{localStorage.setItem("aigzt:last-work-receipt:"+owner,JSON.stringify(x))}catch{}
 workReceiptView={...x,state:"pending"};renderWorkReceiptPointer(owner);
}
function renderWorkReceiptPointer(owner){
 const button=$("recoverWorkButton");if(!button)return;
 const pointer=workReceiptPointer(owner),view=workReceiptView?.requestId===pointer?.requestId?workReceiptView:null;
 button.hidden=!pointer;
 if(pointer)$("recoverWorkLabel").textContent=view?.state==="complete"?"查看上次工作回复":view?.state==="retryable"?"查看未完成的工作":view?.state==="uncertain"?"查看未确认的工作":"查询上次工作任务";
}
function clearWorkReceipt(owner,requestId){
 if(owner!==S.user?.id||workReceiptPointer(owner)?.requestId!==requestId)return;
 try{localStorage.removeItem("aigzt:last-work-receipt:"+owner)}catch{}
 workReceiptView=null;++workReceiptEpoch;renderWorkReceiptPointer(owner);
}
async function syncWorkReceiptPointer(owner,open=false){
 const pointer=workReceiptPointer(owner);
 if(!pointer||owner!==S.user?.id)return;
 const epoch=++workReceiptEpoch;
 let record;
 try{record=await api("/api/chat/receipt/"+encodeURIComponent(pointer.requestId),undefined,6500)}
 catch{if(open&&S.user?.id===owner)flashError("暂时无法读取任务状态，不会重新执行");return}
 if(epoch!==workReceiptEpoch||owner!==S.user?.id||workReceiptPointer(owner)?.requestId!==pointer.requestId)return;
 const state=record.state;
 const found=record.result?.chatId||record.savedTurn?.chatId||pointer.chatId;
 const chatId=WORK_RECEIPT_ID.test(found||"")?found:null;
 if(!chatId&&(state==="missing"||state==="unavailable")){clearWorkReceipt(owner,pointer.requestId);return}
 workReceiptView={...pointer,chatId,state};renderWorkReceiptPointer(owner);
 if(!open)return;
 if(chatId&&!S.busy){await loadChat(chatId);if(S.chatId===chatId&&state==="complete")clearWorkReceipt(owner,pointer.requestId);}
 else flashError(state==="pending"?"原任务仍在处理，未重新执行":"原任务结果未确认，未重新执行");
}
function syncWorkReceiptOwner(owner){
 if(workReceiptOwner===owner)return;
 workReceiptOwner=owner;workReceiptView=null;++workReceiptEpoch;renderWorkReceiptPointer(owner);
 if(owner)void syncWorkReceiptPointer(owner);
}

/* One composer action owns the send/stop button until its local request settles. */
let activeComposerRun=null;
function beginComposerRun(owner,requestStop=null){
 const run={owner,controller:new AbortController(),requestStop};
 activeComposerRun=run;S.busy=true;
 const button=$("sendBtn");button.disabled=false;button.dataset.action="stop";
 button.setAttribute("aria-label","停止回复");button.title="停止回复";
 button.querySelector(".ui-icon").dataset.icon="stop-output";renderIcons(button);
 return run;
}
function stopComposerRun(){
 const run=activeComposerRun;if(!run||run.owner!==S.user?.id)return false;
 if(!run.controller.signal.aborted){
  if(run.requestStop)run.requestStop();
  run.controller.abort();
  const button=$("sendBtn");button.disabled=true;button.setAttribute("aria-label","正在停止");
 }
 return true;
}
function finishComposerRun(run){
 if(activeComposerRun!==run)return;
 activeComposerRun=null;S.busy=false;
 const button=$("sendBtn");button.disabled=false;delete button.dataset.action;
 button.setAttribute("aria-label","发送消息");button.title="发送消息";
 button.querySelector(".ui-icon").dataset.icon="arrow-up";renderIcons(button);
}
const userStoppedError=()=>Object.assign(Error("已停止接收回复"),{code:"USER_STOPPED"});
function waitForComposer(promise,signal){
 if(signal.aborted)return Promise.reject(userStoppedError());
 return new Promise((resolve,reject)=>{
  const abort=()=>reject(userStoppedError());
  signal.addEventListener("abort",abort,{once:true});
  promise.then(resolve,reject).finally(()=>signal.removeEventListener("abort",abort));
 });
}
function stopAwareDelay(ms,signal){
 if(signal?.aborted)return Promise.reject(userStoppedError());
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{signal?.removeEventListener("abort",abort);resolve()},ms);
  const abort=()=>{clearTimeout(timer);reject(userStoppedError())};
  signal?.addEventListener("abort",abort,{once:true});
 });
}
function freeTextReplyExpected(payload){
 return payload?.chatMode==="free"&&["general","code"].includes(payload.mode)&&!payload.outputImages&&!payload.imageOnly;
}
function freeReceiptQuery(payload,error){
 return freeTextReplyExpected(payload)&&!!payload.requestId&&(["REQUEST_PENDING","REQUEST_UNCERTAIN"].includes(error?.code)||payload.provider==="site-aether"&&error?.code==="UPSTREAM_NETWORK"&&!chatRetryState(error));
}
/* Recover the original request without issuing another model invocation. */
async function recoverChatReceipt(payload,owner,deadline=Date.now()+45000,stopSignal=null,maxAttempts=6){
 if(!payload.requestId||!owner||S.user?.id!==owner)throw Object.assign(Error("原请求状态未确认"),{code:"REQUEST_UNCERTAIN"});
 let last="missing",recovery=null;
 for(let attempt=0;attempt<maxAttempts&&Date.now()<deadline;attempt++){
  if(S.user?.id!==owner)throw Object.assign(Error("账号已切换，停止查询"),{code:"REQUEST_UNCERTAIN"});
  if(stopSignal?.aborted)throw userStoppedError();
  if(attempt)await stopAwareDelay(Math.min(3000*attempt,10000),stopSignal);
  if(S.user?.id!==owner)throw Object.assign(Error("账号已切换，停止查询"),{code:"REQUEST_UNCERTAIN"});
  try{recovery=await api("/api/chat/receipt/"+encodeURIComponent(payload.requestId),undefined,Math.min(7000,Math.max(1000,deadline-Date.now())),stopSignal)}catch{if(stopSignal?.aborted)throw userStoppedError();continue}
  if(stopSignal?.aborted)throw userStoppedError();
  if(S.user?.id!==owner)throw Object.assign(Error("账号已切换，停止查询"),{code:"REQUEST_UNCERTAIN"});
  last=recovery.state;
  if(last==="queued"&&recovery.result?.queued)return recovery.result;
  if(last==="complete"&&recovery.result?.chatId&&typeof recovery.result.reply==="string"){
   if(freeTextReplyExpected(payload)&&!recovery.result.reply.trim())throw Object.assign(Error("原请求没有可显示的回复，未重新发送"),{code:"REQUEST_UNCERTAIN"});
   return recovery.result;
  }
  if(last==="retryable")throw Object.assign(Error("原请求未完成，可手动继续"),{code:recovery.savedTurn?"SAVED_RETRYABLE":"REQUEST_RETRYABLE",savedTurn:recovery.savedTurn||null});
  if(last==="uncertain"||last==="unavailable")break;
 }
 throw Object.assign(Error(last==="pending"?"原任务仍在处理，已保留请求编号":"连接中断，原任务结果未确认"),{code:last==="pending"?"REQUEST_PENDING":"REQUEST_UNCERTAIN"});
}

function explicitCodeDeliverable(text){
 const value=String(text||"").trim();
 if(!value)return false;
 return /(?:完整|可运行|可执行|不要省略|全部)(?:的)?[\s\S]{0,18}(?:代码|脚本|程序|实现|code|script)/i.test(value)||/(?:编写|生成|写出|写一个|写一份|写个|帮我写|给我写|提供|输出|实现)[^。！？\n]{0,24}(?:代码|脚本|程序|shell|bash|powershell|python|javascript)/i.test(value)||/\b(?:write|generate|provide|create)\b[^.!?\n]{0,45}\b(?:script|code|program)\b/i.test(value);
}
function chatResponseError(details,message){
 const time=value=>Number.isSafeInteger(value)&&value>0?value:null;
 return Object.assign(Error(details?.error||message),{
  code:details?.code||null,upstreamStatus:Number.isInteger(details?.upstreamStatus)?details.upstreamStatus:null,
  retryState:details?.retryState||null,retrySource:details?.retrySource||null,
  savedTurn:details?.savedTurn||null,retryAt:time(details?.retryAt),
  providerRetryAt:time(details?.providerRetryAt),cooldownUntil:time(details?.cooldownUntil)
 });
}
function confirmedChatModelRate(error){
 return [429,413].includes(error?.upstreamStatus)&&["RATE_LIMIT","UPSTREAM_RATE_LIMIT"].includes(error.code)&&!["site","internal","github"].includes(error.retrySource);
}
function retryModelMatches(payload,mode,provider,model){
 if(!payload||payload.chatMode==="auto"||payload.agent||payload.deepWork||payload.mode==="image")return true;
 return payload.chatMode===mode&&payload.provider===provider&&payload.model===model;
}
function chatRetryState(error){
 return error?.retryState||(error?.code==="REQUEST_RETRYABLE"||error?.code==="SAVED_RETRYABLE"?error.code:null);
}
function chatRetainedError(cause,retained){
 const text=String(cause||"回复未完成").trim();
 return /(?:原图|原消息|原附件|消息|附件).{0,24}(?:已保留|未删除)/.test(text)?text:text+" · "+retained;
}
function chatRatePause(error,now=Date.now()){
 return [error?.cooldownUntil,error?.providerRetryAt].some(until=>Number.isSafeInteger(until)&&until>now);
}
/* Streaming transport; upstream tokens remain unchanged. */
async function apiChatStream(payload,onDelta,onActivity=null,stopSignal=null){
 const controller=new AbortController();let reader=null;const owner=S.user?.id;
 const extended=payload.replyLevel==="long"||payload.mode==="code"||explicitCodeDeliverable(payload.message)||/(?:提示词|image\s*prompts?)/i.test(payload.message||"")&&/(?:[2-9]|[1-9]\d|[二三四五六七八九十]+)\s*(?:套|组|个|条|sets?|prompts?)/i.test(payload.message||"");
 const largePersonal=payload.chatMode==="personal"&&(new TextEncoder().encode(payload.message||"").byteLength>128*1024||payload.attachments?.length>0||!!payload.chatId);
 const automatic=payload.provider==="free"&&payload.chatMode==="auto";
 const autoAttachment=automatic&&payload.attachments?.length>0;
 const unlink=relayRequestStop(stopSignal,controller);
 const deadline=setTimeout(()=>controller.abort(),payload.deepWork?375000:payload.chatMode==="personal"&&(payload.personalMedia==="edit"||payload.hfVideoTask)?265000:payload.hfImageRatio?125000:extended||payload.deepWork||largePersonal?210000:autoAttachment?135000:90000);
 try{
  if(stopSignal?.aborted)throw userStoppedError();
  const resp=await fetch("/api/chat/stream",{method:"POST",headers:{"content-type":"application/json",accept:"text/event-stream"},credentials:"same-origin",cache:"no-store",body:JSON.stringify(payload),signal:controller.signal});
  if(!resp.ok){const data=await resp.json().catch(()=>null);throw chatResponseError(data,"请求失败 HTTP "+resp.status)}
  if(!resp.body)throw Error("浏览器不支持流式传输");
  reader=resp.body.getReader();const decoder=new TextDecoder();let buffer="";
  for(;;){
   const {done,value}=await reader.read();if(stopSignal?.aborted)throw userStoppedError();if(done)break;
   buffer+=decoder.decode(value,{stream:true});if(buffer.length>8500000)throw Error("回复流格式异常");
   let end;while((end=buffer.indexOf("\n\n"))>=0){
    const packet=buffer.slice(0,end);buffer=buffer.slice(end+2);
    const data=packet.split("\n").find(line=>line.startsWith("data:"));if(!data){if(packet.startsWith(":"))onActivity?.({stage:"heartbeat"});continue;}
    let event;try{event=JSON.parse(data.slice(5).trim())}catch{continue}
    if(event.type==="delta"&&typeof event.text==="string"){onActivity?.({stage:"output"});onDelta(event.text);}
    else if(event.type==="activity")onActivity?.(event);
    else if(event.type==="error")throw chatResponseError(event,"回复中断");
    else if(event.type==="done"){
     if(!event.chatId||typeof event.reply!=="string"||(freeTextReplyExpected(payload)&&!event.reply.trim()))throw Object.assign(Error("回复中断，未收到完整结果"),{code:"STREAM_DISCONNECTED"});
     return event;
    }
   }
  }
  throw Object.assign(Error("回复流提前结束"),{code:"STREAM_DISCONNECTED"});
 }catch(e){
  if(stopSignal?.aborted)throw userStoppedError();
  if((payload.deepWork||largePersonal||payload.continueFrom||automatic||payload.chatMode==="free")&&(controller.signal.aborted||e?.name==="TypeError"||e?.code==="STREAM_DISCONNECTED"||e?.code==="REQUEST_PENDING"||/Load failed|Failed to fetch|network connection was lost/i.test(String(e?.message||"")))){
   clearTimeout(deadline);if(reader){void reader.cancel().catch(()=>{});reader=null}
   onActivity?.({stage:"recover"});return await recoverChatReceipt(payload,owner,undefined,stopSignal);
  }
  if(controller.signal.aborted)throw Object.assign(Error("回复等待超时，原消息已保留，请重试"),{code:"UPSTREAM_NETWORK"});
  if(e?.name==="TypeError"||/Load failed|Failed to fetch/i.test(String(e?.message||"")))throw Object.assign(Error("网络连接中断，原消息已保留"),{code:"UPSTREAM_NETWORK"});
  throw e
 }
 finally{unlink();clearTimeout(deadline);if(reader)void reader.cancel().catch(()=>{});invalidateUsageOverview(owner)}
}
// Reveal the activity in the existing scroll viewport, never underneath the composer.
function revealContinuationStatus(row){
 requestAnimationFrame(()=>{const viewport=$("conversation"),target=row.querySelector(":scope > .message-continuation")||row.querySelector(":scope > .message-copy-bar");if(!row.isConnected||!viewport||viewport.hidden||!target)return;const bounds=viewport.getBoundingClientRect(),area=$("composerArea"),bottom=area&&!area.hidden?Math.min(bounds.bottom,area.getBoundingClientRect().top):bounds.bottom,rect=target.getBoundingClientRect();if(rect.bottom>bottom-12)viewport.scrollTop+=rect.bottom-bottom+12;else if(rect.top<bounds.top+12)viewport.scrollTop+=rect.top-bounds.top-12;});
}
/* Chat work routing helpers */
function chatRepoWorkIntent(input,repos=[],allowImplicit=true){
 const text=String(input||"").trim();if(!text)return false;
 if(/^确认执行\s+[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(text))return true;
 if(/^(?:请)?(?:教我|解释|介绍|告诉我|如何|怎么|什么是|为什么|能不能介绍|有没有|是否|how\b|what\b|why\b|explain\b|describe\b)/i.test(text))return false;
 if(/^(?:工作任务|仓库任务|repo\s+task)\s*[:：]/i.test(text))return true;
 const action=/(?:检查|读(?:取)?|查看|排查|修复|修改|增加|删(?:除)?|移除|改(?:成|为)|整理|优化|测试|运行|构建|审(?:查|核)|验证|比较|列出|更新|发布|提交|部署|继续|\b(?:fix|check|inspect|review|read|test|build|deploy|commit|compare|update|run|add|remove|change)\b)/i;
 const repair=/^(?:(?:帮我|请(?:先|直接)?|麻烦(?:你)?|现在|直接|先|继续)\s*)?(?:修(?:复|好|一下|理)|排查|调试|定位|解决|复现|fix\b|debug\b|investigate\b)/i;
 const appArea=/(?:登录|注册|退登|登出|鉴权|验证码|(?:聊天|设置|管理|支付|注册|登录|首页)页面|工作台|输入框|发版|编译|构建|部署|单元测试|接口(?:返回|请求|错误|失败|报错)?|服务端|前端报错|HTTP\s*[45]\d\d|\b(?:API|login|auth(?:entication)?|sign[ -]?(?:in|up)|build failure|deployment error|unit test|backend|frontend)\b)/i;
 if(allowImplicit&&repos.length&&repair.test(text)&&appArea.test(text))return true;
 if(!action.test(text))return false;
 if(/(?:仓库|正式站|生产站|GitHub|\brepositor(?:y|ies)\b|(?:^|[\s`])main\s*分支)/i.test(text))return true;
 if(/^(?:https:\/\/github\.com\/)?[a-z\d][a-z\d-]{0,38}\/[a-z\d_.-]+(?=$|[^a-z\d_./-])|https:\/\/github\.com\/[a-z\d-]+\/[a-z\d_.-]+/i.test(text))return true;
 const tokens=text.toLowerCase().match(/[a-z0-9_.-]+(?:\/[a-z0-9_.-]+)?/g)||[];
 if(repos.some(repo=>{const full=String(repo?.full_name||"").toLowerCase();return full&&tokens.some(token=>token===full||token===full.split("/").at(-1))}))return true;
 return allowImplicit&&/^(?:帮我|请|麻烦|现在|直接|先|继续|完成后|请先|please\s+)?\s*(?:提交(?!格式|说明|建议)|部署(?!方法|的|教程|建议)|发布(?!文案|公告|说明)|跑(?:一遍|一下)?(?:测试|构建)|修复(?:构建|测试|部署)|(?:deploy|commit)\b)/i.test(text);
}
function deepContinuationContext(task,model){
 const scope=task?.scope;if(!scope||typeof scope.model!=="string"||!Array.isArray(scope.links)||scope.links.some(x=>typeof x?.id!=="string"))return null;
 const hasRepos=!!scope.repo||Array.isArray(scope.repos)&&scope.repos.length>0;
 if(scope.model!==model&&!(task.portableReadOnly===true&&hasRepos&&scope.links.length===0))return null;
 return {consent:true,autoRepo:true,links:scope.links.map(x=>x.id)};
}
/* End chat work routing helpers */

/* OpenRouter work handoff UI */
const WORK_HANDOFF_OPENROUTER_MODEL="particle-ai/particle-1:free";
const WORK_HANDOFF_DISCLOSURE="原指令和公开仓库证据将发送给 OpenRouter。只读分析，不修改仓库、不部署。";
function workHandoffPublicTask(task){
 const scope=task?.scope;
 if(task?.portableReadOnly!==true||task.pendingPlan||!scope||!Array.isArray(scope.links)||scope.links.length!==0)return false;
 const repos=scope.repos?.length?scope.repos:scope.repo?[scope.repo]:[];
 return Array.isArray(repos)&&repos.length>0&&repos.length<=4&&repos.every(repo=>typeof repo?.id==="string"&&repo.id&&!repo.private&&!repo.has_token&&!repo.ciphertext);
}
function workHandoffRequest(task,{personalView,verified,incomplete}){
 return null; // Shared free work lanes are not available.
}
const CONNECTED_WORK_HANDOFF_MODELS=Object.freeze([
 Object.freeze({id:"groq:openai/gpt-oss-20b",provider:"groq",providerName:"Groq",model:"openai/gpt-oss-20b",label:"Groq · GPT-OSS 20B"}),
 Object.freeze({id:"groq:openai/gpt-oss-120b",provider:"groq",providerName:"Groq",model:"openai/gpt-oss-120b",label:"Groq · GPT-OSS 120B"}),
 Object.freeze({id:"openai:gpt-4.1-mini",provider:"openai",providerName:"OpenAI",model:"gpt-4.1-mini",label:"OpenAI · GPT-4.1 mini"}),
 Object.freeze({id:"groq:qwen/qwen3.8-27b",provider:"groq",providerName:"Groq",model:"qwen/qwen3.8-27b",label:"Groq · Qwen 3.8 27B"}),
 Object.freeze({id:"groq:llama-3.3-70b-versatile",provider:"groq",providerName:"Groq",model:"llama-3.3-70b-versatile",label:"Groq · Llama 3.3 70B"}),
 Object.freeze({id:"groq:llama-3.1-8b-instant",provider:"groq",providerName:"Groq",model:"llama-3.1-8b-instant",label:"Groq · Llama 3.1 8B"}),
 Object.freeze({id:"openai:gpt-4.1",provider:"openai",providerName:"OpenAI",model:"gpt-4.1",label:"OpenAI · GPT-4.1"}),
 Object.freeze({id:"openai:gpt-4o",provider:"openai",providerName:"OpenAI",model:"gpt-4o",label:"OpenAI · GPT-4o"}),
 Object.freeze({id:"openai:gpt-4o-mini",provider:"openai",providerName:"OpenAI",model:"gpt-4o-mini",label:"OpenAI · GPT-4o mini"}),
 Object.freeze({id:"groq:minimaxai/minimax-m2.7",provider:"groq",providerName:"Groq",model:"minimaxai/minimax-m2.7",label:"Groq · MiniMax M2.7"}),
 Object.freeze({id:"groq:meta-models/muse-spark-open",provider:"groq",providerName:"Groq",model:"meta-models/muse-spark-open",label:"Groq · Muse Spark Open"})
]);
function workConnectedHandoffScope(task){
 const scope=task?.scope;
 if(!scope||!Array.isArray(scope.links)||scope.links.length!==0)return false;
 const repos=scope.repos?.length?scope.repos:scope.repo?[scope.repo]:[];
 return Array.isArray(repos)&&repos.length>0&&repos.length<=4&&repos.every(repo=>typeof repo?.id==="string"&&!!repo.id);
}
function workConnectedHandoffOptions(task,{personalView,incomplete,providers}){
 if(!personalView||!incomplete||!workConnectedHandoffScope(task))return [];
 return CONNECTED_WORK_HANDOFF_MODELS.filter(x=>providers?.[x.provider]?.verified===true&&providers[x.provider].consent===true);
}
function workConnectedHandoffRequest(task,context,id){
 const option=workConnectedHandoffOptions(task,context).find(x=>x.id===id);if(!option)return null;
 return {provider:option.provider,model:option.model,allowPaid:true,deepWork:{consent:true,autoRepo:true,links:[],handoff:"connected-work"}};
}
function workConnectedHandoffDisclosure(option){
 return "原指令和已授权代码（可能含私有仓库）将发送给 "+option.providerName+"，可能扣费。GitHub Token 不发送；修改、CI 和部署仍须单独确认。";
}
function workContinuationLane(payload){
 const method=payload?.deepWork?.handoff;
 if(method==="openrouter-free")return true;
 if(method==="connected-work")return CONNECTED_WORK_HANDOFF_MODELS.find(x=>x.provider===payload.provider&&x.model===payload.model)?.id??null;
 return method==null?false:null;
}
function workContinuationSameLane(payload,chatId,messageId,handoff){
 return !payload||(payload.chatId===chatId&&payload.continueFrom===messageId&&workContinuationLane(payload)===handoff);
}
function workContinuationTask(row){
 try{return JSON.parse(row.dataset.usage||"null")?.deepTask||null}catch{return null}
}
function workHandoffRowState(row){
 return {personalView:workAnimationVisible()&&!S.freeToolsMode&&!!S.user?.id&&chatTools.agent!=="manus",verified:S.savedProviders.openrouter?.verified===true,providers:S.savedProviders,incomplete:row.dataset.incomplete==="1"};
}
function appendWorkHandoffControls(line,row,text){
 if(!workHandoffRequest(workContinuationTask(row),workHandoffRowState(row)))return;
 const label="同意免费接替";
 const notice=node("span","",WORK_HANDOFF_DISCLOSURE);
 notice.dataset.workHandoffNotice="";notice.id="work-handoff-notice-"+row.dataset.messageId;
 const action=messageTool("continue-write",label,button=>continueTextReply(row,text,button,true));
 action.classList.add("message-continue-btn");action.dataset.workHandoff="";
 action.append(node("span","",label));action.setAttribute("aria-describedby",notice.id);
 line.append(notice,action);syncWorkHandoffRow(line,row);
}
function appendConnectedWorkHandoffControls(line,row,text){
 if(!workConnectedHandoffScope(workContinuationTask(row)))return;
 const picker=node("select");picker.dataset.connectedWorkPicker="";picker.setAttribute("aria-label","选择已授权接替模型");
 picker.addEventListener("change",()=>syncWorkHandoffRow(line,row));
 const notice=node("span");notice.dataset.connectedWorkNotice="";notice.id="connected-work-notice-"+row.dataset.messageId;
 const action=messageTool("continue-write","同意接替",button=>{const id=picker.value;if(id)return continueTextReply(row,text,button,id)});
 action.classList.add("message-continue-btn");action.dataset.workHandoff="connected";action.append(node("span","","同意接替"));
 action.setAttribute("aria-describedby",notice.id);
 line.append(picker,notice,action);syncWorkHandoffRow(line,row);
}
function syncConnectedWorkHandoff(line,row,task,context){
 const picker=line.querySelector(":scope > [data-connected-work-picker]");if(!picker)return;
 const notice=line.querySelector(":scope > [data-connected-work-notice]"),action=line.querySelector(':scope > [data-work-handoff="connected"]');
 const current=row._continuationPayload,lane=workContinuationLane(current),busy=line.dataset.continuationBusy==="1";
 const waiting=!!row._continuationPending&&typeof lane==="string";
 const options=workConnectedHandoffOptions(task,context);
 const retained=waiting&&context.personalView?CONNECTED_WORK_HANDOFF_MODELS.find(x=>x.id===lane):null;
 const choices=retained&&!options.some(x=>x.id===retained.id)?[...options,retained]:options;
 const signature=choices.map(x=>x.id).join("\n"),value=retained?.id||picker.value;
 if(picker.dataset.options!==signature){
  const placeholder=node("option","","选择已授权接替模型");placeholder.value="";picker.replaceChildren(placeholder);
  for(const item of choices){const option=node("option","",item.label);option.value=item.id;picker.append(option)}
  picker.dataset.options=signature;
 }
 const chosen=choices.find(x=>x.id===value);
 picker.value=chosen?.id||"";
 picker.hidden=!choices.length;picker.disabled=busy||!!current;
 const show=!!chosen&&(retained||options.includes(chosen));
 action.hidden=notice.hidden=!show;
 action.disabled=busy||!show||!!current&&lane!==chosen?.id;
 notice.textContent=chosen?workConnectedHandoffDisclosure(chosen):"";
 const label=waiting&&retained?"查询接替结果":"同意由 "+(chosen?.providerName||"该模型")+" 接替";
 action.setAttribute("aria-label",label);action.querySelector(":scope > span:last-child").textContent=label;
 if(!action.disabled)action.title=label;
}
function syncWorkHandoffActions(){
 $("messageList")?.querySelectorAll(".message-continuation:has(>[data-work-handoff])").forEach(line=>syncWorkHandoffRow(line,line.parentElement));
}
function syncWorkHandoffRow(line,row){
 if(!line)return;
 const action=line.querySelector(':scope > [data-work-handoff=""]'),picker=line.querySelector(":scope > [data-connected-work-picker]");
 if(!action&&!picker)return;
 const notice=line.querySelector(":scope > [data-work-handoff-notice]"),primary=line.querySelector(":scope > button:not([data-work-handoff])");
 const current=row._continuationPayload,locked=!!current,lane=workContinuationLane(current);
 const context=workHandoffRowState(row),task=workContinuationTask(row),busy=line.dataset.continuationBusy==="1";
 if(action){
  const pendingHandoff=lane===true,checking=!!row._continuationPending&&pendingHandoff,eligible=!!workHandoffRequest(task,context);
  action.hidden=notice.hidden=!(eligible||(checking&&context.personalView));
  action.disabled=busy||locked&&!pendingHandoff;
  const label=checking?"查询接替结果":"同意免费接替";
  action.setAttribute("aria-label",label);action.querySelector(":scope > span:last-child").textContent=label;
  if(!action.disabled)action.title=label;
 }
 if(primary)primary.disabled=busy||locked&&lane!==false;
 if(picker)syncConnectedWorkHandoff(line,row,task,context);
}
/* End OpenRouter work handoff UI */

function canContinueChatReply(row,provider){
 const pending=row._continuationPending&&row._continuationPayload;
 return (pending?.provider||provider)!=="site-gemini";
}
let lastChatContinuationProvider;
function syncChatContinuationActions(){
 if(lastChatContinuationProvider===S.provider)return;
 lastChatContinuationProvider=S.provider;
 $("messageList")?.querySelectorAll("[data-chat-continue]").forEach(button=>{const row=button.closest(".message");if(row)button.hidden=!canContinueChatReply(row,S.provider)});
}
// One user click, one continuation request; retain the original row and draft.
async function continueTextReply(row,original,button,handoff=false){
 const line=row.querySelector(":scope > .message-continuation"),statusLabel=line?.querySelector(":scope > span");
 const setStatus=text=>{if(statusLabel)statusLabel.textContent=text;button.title=text;};
 if(S.busy||chatOpenLoading){setStatus("当前请求尚在处理");return}
 if(!handoff&&!canContinueChatReply(row,S.provider))return;
 if(S.freeToolsMode||!S.chatId||!row.dataset.messageId){setStatus("请返回原聊天后继续");flashError("请返回原聊天后继续");return}
 // Resume only the original saved task using its authorized resources.
 const task=workContinuationTask(row);
 const isToolTask=!!task||String(original||"").includes("实际工具记录");
 if(chatTools.repositoryUnlocked&&!row._continuationPending&&(task?.scope?.repo||task?.scope?.repos?.length||repositoryRequestLocked(row._continuationPayload))){setStatus("仓库已解除锁定；重新选择原仓库后可继续");return}
 const chatId=S.chatId;
 const bound=row._continuationPayload;
 if(!workContinuationSameLane(bound,chatId,row.dataset.messageId,handoff)){setStatus("请先查询原续写结果，避免重复执行");return;}
 let taskContext=null;
 const checkingHandoff=handoff&&!!row._continuationPending&&!!bound;
 const route=handoff?(checkingHandoff?bound:handoff===true?workHandoffRequest(task,workHandoffRowState(row)):workConnectedHandoffRequest(task,workHandoffRowState(row),handoff)):null;
 if(handoff){
  if(!route){setStatus(handoff===true?"仅已授权 OpenRouter 的公开只读工作可免费接替":"接替需要已验证且同意使用个人额度的模型");return;}
  taskContext=route.deepWork;
 }else if(isToolTask){
  if(!task?.scope){flashError("旧工具回复没有任务绑定，请在正确仓库中明确发起新任务");return}
  taskContext=deepContinuationContext(task,S.model);
  if(!deepWorkSelected()||!taskContext){flashError("请使用原任务已授权的 DeepSeek 模型继续");return}
 }
 if(isToolTask&&!row._continuationPending&&$("prompt").value.trim()){flashError("输入框已有草稿，请发送或清空后再继续任务");return}
 const provider=route?.provider||S.provider,model=route?.model||S.model;
 if(!handoff&&provider!=="free"&&(!connected(provider)||(!isFreeModel(provider,model)&&!S.allowPaid))){setStatus("请检查模型连接及额度授权");openKeyPanel(provider);return}
 const owner=S.user?.id;
 const composerRun=beginComposerRun(owner),stopSignal=composerRun.controller.signal;button.disabled=true;
 if(line)line.dataset.continuationBusy="1";syncWorkHandoffRow(line,row);
 button.setAttribute("aria-busy","true");setStatus(row._continuationPending?"正在查询续写结果…":taskContext?"":"正在继续生成…");
 const bubble=row.querySelector(".bubble");
 let tail="";
 const workRun=taskContext&&!row._continuationPending?startWorkAnimation(row):null;
 if(!taskContext)setPortraitState(row,"thinking");
 revealContinuationStatus(row);
 try{
  const payload=row._continuationPayload||(row._continuationPayload={requestId:crypto.randomUUID(),chatId,provider,model,message:"请继续原任务，从中断处直接写，不重复已完成内容。",continueFrom:row.dataset.messageId,attachments:[],mode:S.code?"code":"general",chatMode:handoff?"personal":selectedChatMode,freeFallback:false,outputImages:false,imageOnly:false,replyLevel:"long",allowPaid:handoff?route.allowPaid===true:S.allowPaid,...(taskContext?{deepWork:taskContext}:{})});
  let frame=0;
  const showTail=()=>{if(!taskContext||frame)return;frame=requestAnimationFrame(()=>{frame=0;if(row.isConnected&&S.chatId===chatId&&S.user?.id===owner)updateAssistantText(bubble,original+(tail?"\n\n"+tail:""));})};
  let result;
  try{result=row._continuationPending?await recoverChatReceipt(payload,owner,undefined,stopSignal):await apiChatStream(payload,token=>{if(row.isConnected&&S.chatId===chatId&&token.trim()){if(!taskContext){setPortraitState(row,"speaking");setStatus("正在生成后续内容…")}}tail+=token;showTail()},event=>{updateWorkAnimation(workRun,event);if(row.isConnected&&S.chatId===chatId&&S.user?.id===owner){updateWorkTrace(row,event);if(event.stage==="work-output-reset"){tail="";showTail()}}if(event.stage==="recover")setStatus("正在恢复续写结果…");else if(event.stage==="save-reply"&&!taskContext)setStatus("正在保存续写…")},stopSignal);}
  finally{if(frame)cancelAnimationFrame(frame);finishWorkTrace(row);}
  stopWorkAnimation(workRun);
  if(!row.isConnected||S.chatId!==chatId)return;
  if(result.assistantMessageId!==row.dataset.messageId)throw Error("续写消息编号不一致");
  delete row._continuationPayload;delete row._continuationPending;
  delete row.dataset.usage;
  appendMessage("assistant",result.reply,result.usedModel||result.model||null,row,Boolean(result.incomplete),result.assistantMessageId,row.dataset.saved==="1",Number(row.dataset.feedback)||0,result.usage||null,result.createdAt);
  if(!taskContext)setPortraitState(row,"finished");void fetchChats();
 }catch(e){
  stopWorkAnimation(workRun);
  if(e?.code==="USER_STOPPED"){
   row._continuationPending=true;
   if(row.isConnected&&S.chatId===chatId&&S.user?.id===owner){
    // Keep the original saved reply and let the user copy the received continuation.
    if(bubble){
     updateAssistantText(bubble,original,true);
     bubble.querySelector(":scope > .continuation-unsaved")?.remove();
     if(tail.trim()){
      const notice=node("div","message-send-pending continuation-unsaved","已停止接收续写");
      notice.append(messageTool("copy","复制已收到的续写",b=>copyMessageText(tail,b)));bubble.append(notice);
     }
    }
    setStatus("已停止接收，原请求可查询");
   }
   return;
  }
  if(row.isConnected&&S.chatId===chatId){
   let saved=null;
   if(!["SITE_RATE_LIMIT","MODEL_COOLDOWN","RATE_LIMIT","LIMIT_UNKNOWN","SHARED_QUOTA","UPSTREAM_CONCURRENCY"].includes(e?.code))try{const data=await api(chatMessagesPath(chatId,null,row.dataset.messageId),undefined,7000);saved=data.messages?.find(m=>m.id===row.dataset.messageId&&m.body!==original)}catch{}
   if(saved){delete row._continuationPayload;delete row._continuationPending;let incomplete=false;try{incomplete=!!JSON.parse(saved.usage_json||"null")?.incomplete}catch{}delete row.dataset.usage;appendMessage("assistant",saved.body,saved.model,row,incomplete,saved.id,!!saved.saved,saved.feedback,saved.usage_json,saved.created_at)}
   else {
    if(chatRetryState(e)==="REQUEST_RETRYABLE"||handoff&&["WORK_HANDOFF_SCOPE","WORK_HANDOFF_NOT_READY","WORK_HANDOFF_NO_QUOTA","WORK_HANDOFF_PERMISSION"].includes(e?.code)){delete row._continuationPayload;delete row._continuationPending;}
    else if(["REQUEST_PENDING","REQUEST_UNCERTAIN","UPSTREAM_NETWORK","STREAM_DISCONNECTED"].includes(e?.code))row._continuationPending=true;
    const reason=String(e?.message||"续写未完成").slice(0,150);
    setStatus(row._continuationPending?"续写结果未确认，点击查询":reason);
    if(taskContext&&bubble)updateAssistantText(bubble,original,true);
    if(tail.trim()&&bubble){
     bubble.querySelector(":scope > .continuation-unsaved")?.remove();
     const notice=node("div","message-send-pending continuation-unsaved","续写未保存");
     notice.append(messageTool("copy","复制未保存的续写",b=>copyMessageText(tail,b)));
     bubble.append(notice);
    }
   }
  }
 }finally{stopWorkAnimation(workRun);finishComposerRun(composerRun);button.disabled=false;button.removeAttribute("aria-busy");if(line)delete line.dataset.continuationBusy;syncWorkHandoffRow(row.querySelector(":scope > .message-continuation"),row);if(row.isConnected&&S.chatId===chatId){const state=row.querySelector(":scope > .avatar-ai")?.dataset.state;if(state==="thinking"||state==="speaking")setPortraitState(row,"idle");revealContinuationStatus(row)}}
}
function automaticReferenceEdit(value){
 const p=String(value||"").trim().replace(/^[\s*#>]+/,"");
 if(!p||/^(?:(?:请|麻烦|帮我|请你|给我)\s*)*(?:如何|怎么|为什么|是否|什么是|分析|识别|检查|解释|评价|描述|推荐|比较|查找|寻找|介绍|写|提供|给出|整理|列出|查询|搜索|教我|what\b|why\b|how\b|explain\b|describe\b|analy[sz]e\b|compare\b)/i.test(p)||/(?:只|仅)(?:写|生成|输出|提供|给出).{0,20}提示词|(?:修改|优化|写|提供|给出|生成).{0,12}提示词/i.test(p))return false;
 const clauses=p.split(/[，。！？；,;!?\n]+/).map(x=>x.trim()).filter(Boolean);
 const subject="(?:发型|头发|刘海|发色|衣服|服装|穿搭|裙子|裤子|鞋子|帽子|背景|颜色|风格|姿势|动作|表情|妆容|光线|构图|人物|脸|图片|照片|参考图|原图|这张图|这张照片)";
 const action="(?:修改|编辑|调整|更换|替换|变换|改变|换|改|变|去掉|移除|删除|加上|添加|增加|重绘|重新生成)";
 const actionFirst=new RegExp("^"+action+".{0,36}"+subject+"|^"+subject+".{0,28}"+action+"|^(?:把|将|让|给|为|根据|按照|使用|用).{0,55}(?:"+subject+".{0,30}"+action+"|"+action+".{0,30}"+subject+")");
 return clauses.some(raw=>{
  const q=raw.replace(/^(?:(?:请|麻烦|帮我|给我|请你|直接|现在|再|继续|能不能|可以|能否|可不可以|为我|你)\s*){0,8}/," ").trim();
  if(/^(?:不要|不用|无需|别|禁止|先别|不需要|保持|保留|不改变|不修改|不换|don't\b|do not\b|no need to\b|keep\b|preserve\b)/i.test(q))return false;
  if(/^(?:图生图|重绘|改图|修图|(?:编辑|修改|调整|更换|换|改)(?:一下|下)?(?:这|原|图片|照片|参考图)|根据.{0,30}(?:重绘|重新生成))/.test(q)||actionFirst.test(q)||/^(?:把|将).{1,48}(?:改成|换成|变成|改为|换为).{1,48}$/.test(q))return true;
  return /^(?:please\s+|can you\s+|could you\s+)?(?:(?:edit|modify|redraw|restyle|transform|change|replace|remove|add|adjust)\b.{0,70}\b(?:image|photo|picture|background|portrait|hair|hairstyle|outfit|clothes|clothing|color|colour|dress|pose|lighting))\b/i.test(q);
 });
}
// Resolve each turn independently; the chosen chat model is never overwritten by media tools.
function resolveChatTurn({mode,provider,code,continueFrom,prompt,attachments}){
 if(code||continueFrom)return {mode:"text"};
 if(attachments.length)return {mode:"text"};
 if(mode==="image")return {mode:"image"};
 if(isDirectVideoRequest(prompt))return {mode:"text"};
 if(isDirectImageRequest(prompt)||(provider==="free"&&automaticImagePrompt(prompt)))return {mode:"image"};
 return {mode:"text"};
}
function selectedPersonalRouterImage({intent,replyDraw,personalReplyDraw,videoIntent,provider,model,models}){
 return Boolean(intent&&!replyDraw&&!personalReplyDraw&&!videoIntent&&provider==="openrouter"&&Array.isArray(models)&&models.some(row=>row.id===model&&row.outputText===true&&row.outputImages===true));
}
async function sendMessage(continueFrom=null,forceFreeOnce=false,voiceTurn=null,retryContext=null,forceText=false,replyDraw=false,personalReplyDraw=false){
 if(selectedChatMode==="local"){return sendLocalChat()}
 if(legacyHistoryView&&!legacyChatOpen&&!S.busy&&!S.uploading){legacyHistoryView=false;S.chats=[];void fetchChats()}
 const legacyWorkFollowup=legacyChatOpen&&selectedChatMode==="personal"&&chatTools.agent==="manus"&&chatTools.taskChatId===S.chatId&&!!chatTools.taskId;
 if(legacyChatOpen&&!legacyWorkFollowup&&!S.busy&&!S.uploading){
  if(continueFrom||retryContext){flashError("旧记录请复制到当前模式的新会话");return}
  const draft=$("prompt").value,attachments=S.attachments.slice(),mode=S.composerMode,draw=selectedImageProvider;
  newChat(true,true);setComposerDraft(draft);S.attachments=attachments;renderAttachments();setComposerMode(mode,draw);saveNormalDraft();
 }
 const videoFile=S.attachments.find(x=>x.videoInput),subtitleFile=S.attachments.find(x=>x.videoCaption);
 if(!videoFile&&subtitleFile&&!retryContext?.payload){flashError("请为字幕选择对应的视频");return}
 let videoSource=null;
 const input=$("prompt").value.trim();
 if(selectedChatMode==="free"&&S.composerMode==="text"&&!forceText&&!forceFreeOnce&&!retryContext&&!continueFrom&&voiceTurn===null&&!S.code&&!S.attachments.length&&input&&!isDirectVideoRequest(input)&&isDirectImageRequest(input)){
  setComposerMode("image",freeDrawPreference());
 }
 if(!videoFile&&!retryContext&&!continueFrom&&voiceTurn===null&&!forceFreeOnce&&!replyDraw&&!personalReplyDraw&&S.composerMode==="text"&&!S.code&&/https?:\/\//i.test(input)){
  const mod=await import("/local-models/v3/video-evidence.mjs");
  if($("prompt").value.trim()!==input||S.busy)return;
  videoSource=mod.videoChatSource(input);
 }
 const requestedHfVideo=selectedChatMode==="personal"&&!forceText&&!forceFreeOnce&&!S.code&&!continueFrom&&!videoSource&&!replyDraw&&!personalReplyDraw&&voiceTurn===null&&!retryContext?
  personalHfVideoTask(input,S.attachments):"";
 if(selectedChatMode==="personal"&&!retryContext&&!forceText&&(/^图生图[：:]/.test(input)&&!S.attachments.length||/^文生图[：:]/.test(input)&&S.attachments.length)){flashError("图生图需要参考图，文生图只需文字");return}
 if(selectedChatMode==="personal"&&/^(?:文生图|图生图|文生视频|图生视频|首尾帧视频|视频转视频)[：:]$/.test(input)){flashError("请填写生成要求");return}
 if(requestedHfVideo==="invalid"){flashError("图生视频请附一张图，首尾帧请附两张图，视频转视频请附一段 MP4");return}
 const videoTurn=Boolean(videoFile&&requestedHfVideo!=="clip"||videoSource||retryContext?.payload?.videoEvidence);
 if(videoTurn){
  if(videoSource&&S.attachments.length){flashError("请单独发送视频链接，或选择本地视频和字幕");return}
  if(videoSource&&videoSource.kind!=="media"){flashError("没有取得该链接的视频原件。请选取有权使用的原视频，不会只按标题回答");return}
  if(replyDraw||personalReplyDraw||continueFrom||voiceTurn!==null||forceFreeOnce||S.composerMode!=="text"||S.code||S.attachments.some(x=>!x.videoInput&&!x.videoCaption)){
   flashError("请用当前聊天模式分析视频，不与作图、续写或其他附件混发");return;
  }
  forceText=true;
 }
 const personalMediaIntent=!!requestedHfVideo||selectedChatMode==="personal"&&!forceText&&!S.code&&!continueFrom&&!videoTurn&&!retryContext&&selectedImageProvider!=="replicate"&&(S.composerMode==="image"||/^(?:文生图|图生图)[：:]/.test(input)||!S.attachments.length&&isDirectImageRequest(input)||S.attachments.length>0&&S.attachments.every(a=>a.type?.startsWith("image/"))&&automaticReferenceEdit(input)||isDirectVideoRequest(input));
 // Do not redirect an explicitly selected OpenRouter image model to another personal account.
 const selectedRouterImage=!personalSiteDrawChoice(personalReplyDrawProvider(selectedChatMode,true))&&selectedPersonalRouterImage({intent:personalMediaIntent&&!(/^(?:文生图|图生图)[：:]/.test(input)&&S.savedProviders[personalReplyDrawProvider(selectedChatMode,true)]?.personalHfImage),replyDraw,personalReplyDraw,videoIntent:!!requestedHfVideo||isDirectVideoRequest(input),provider:S.provider,model:S.model,models:S.remoteModels});
 const hfRequested=personalReplyDraw===true||personalMediaIntent&&!selectedRouterImage||retryContext?.payload?.personalMedia!==undefined||retryContext?.payload?.hfReplyDraw===true||retryContext?.payload?.cloudReplyDraw===true;
 const chosenPersonalDraw=personalReplyDrawProvider(selectedChatMode,hfRequested&&!forceFreeOnce,retryContext?.payload?.provider||"");
 const explicitSiteImage=selectedChatMode==="free"&&retryContext?.payload?(retryContext.payload.imageProvider||""):retryContext?.payload?.imageProvider||((S.composerMode==="image"&&selectedImageProvider!=="free")?selectedImageProvider:"");
 const freePrexzy=selectedChatMode==="free"&&!forceText&&!forceFreeOnce&&voiceTurn===null&&!continueFrom&&explicitSiteImage==="prexzy"&&!!S.user?.id;
 const siteDraw=freePrexzy?{provider:"prexzy",...PERSONAL_SITE_DRAW.prexzy}:selectedChatMode==="personal"&&!forceText&&!forceFreeOnce&&(hfRequested||explicitSiteImage)?personalSiteDrawChoice(explicitSiteImage||chosenPersonalDraw):null;
 const hfProvider=siteDraw?"":chosenPersonalDraw;
 if(retryContext?.payload?.cloudReplyDraw&&S.savedProviders?.[hfProvider]?.model!==retryContext.payload.model){flashError("原作图模型已变更，未调用其他模型");return}
 const personalDrawTurn=Boolean(hfProvider),mediaBinding=S.savedProviders?.[hfProvider];
 const hfEdit=!requestedHfVideo&&personalDrawTurn&&usePersonalHfEdit(selectedChatMode,mediaBinding,retryContext?.payload,personalMediaIntent,S.attachments,isDirectVideoRequest(input));
 const hfVideo=mediaBinding?.personalHfImage&&personalDrawTurn?(retryContext?.payload?.hfVideoTask||requestedHfVideo):"";
 if(requestedHfVideo==="clip"&&!hfVideo){flashError("请先在个人模式选择 Hugging Face 账号");return}
 if(retryContext?.payload?.hfVideoTask&&(!hfVideo||mediaBinding.updatedAt!==retryContext.payload.hfBindingRevision)){flashError("个人视频账号已变更，请重新选择");return}
 const personalMedia=hfVideo?"video":hfEdit?"edit":mediaBinding?.mediaKind||"";
 const mediaModel=hfVideo?(hfVideo==="frames"?"Wan2.2-FirstLast":"LTX-Video-Distilled"):hfEdit?"Qwen-Image-Edit-2511":mediaBinding?.model;
 const personalCfTurn=personalDrawTurn&&!personalMedia&&cloudflareCatalogImage(hfProvider,mediaBinding?.model),personalHfTurn=personalDrawTurn&&!personalCfTurn&&!personalMedia;
 if(retryContext?.payload?.personalMedia&&(personalMedia!==retryContext.payload.personalMedia||mediaModel!==retryContext.payload.model)){flashError("原生成模型已变更，未换用其他线路");return}
 if(siteDraw&&S.attachments.some(a=>!a.type?.startsWith("image/"))){flashError("请选择图片参考文件，原附件已保留");return}
 if(siteDraw&&(requestedHfVideo||isDirectVideoRequest(input))){flashError("请选择支持视频的个人模型，原内容已保留");return}
 if(hfRequested&&!personalDrawTurn&&!siteDraw){if(retryContext)flashError("原作图模型不可用，未切换账号");else requestPersonalDrawSelection();return}
 if(!personalDrawTurn&&selectedChatMode==="personal"&&personalHfImageSelected()){
  restoreLegacyHfChat();
  if(!S.model){openModels(false,"personal");return}
 }
 replyDraw=!personalDrawTurn&&!siteDraw&&(replyDraw===true||retryContext?.replyDraw===true||(!retryContext&&!forceText&&voiceTurn===null&&!continueFrom&&selectedChatMode==="free"&&S.composerMode==="image"));
 const originatingMode=retryContext?.originatingMode||selectedChatMode;
 if(replyDraw&&originatingMode!==selectedChatMode){flashError("请切回原模式继续作图");return}
 if(S.uploading){flashError("附件正在上传，请稍候再发送");return}
 
 if(S.busy||chatOpenLoading)return;
 if(selectedChatMode==="free"&&(forceFreeOnce||retryContext?.payload?.chatMode&&retryContext.payload.chatMode!=="free")&&!replyDraw){flashError("自由模式只使用已验证的独立免费线路；原内容已保留");return}
 syncChatToolsOwner();
 const agentTurn=!personalDrawTurn&&!siteDraw&&!selectedRouterImage&&!forceText&&voiceTurn===null&&!forceFreeOnce&&S.composerMode==="text"&&selectedChatMode==="personal"&&chatTools.agent==="manus";
 const repoTurn=!personalDrawTurn&&!siteDraw&&!selectedRouterImage&&selectedChatMode==="personal"&&!forceText&&voiceTurn===null&&!forceFreeOnce&&!continueFrom&&S.composerMode==="text";
 if((retryContext?.payload?.repositoryId||retryContext?.payload?.agent||retryContext?.payload?.deepWork)&&selectedChatMode!=="personal"){flashError("请切回个人模式，再继续原授权任务");return}
 if(selectedChatMode==="free"&&freeModeChoosing&&!agentTurn&&!forceFreeOnce&&!retryContext?.payload&&S.composerMode!=="image"){openModels();return}
 if(!S.model&&!personalDrawTurn&&!siteDraw&&!agentTurn&&!forceFreeOnce&&!retryContext?.payload&&S.composerMode!=="image"){
  if(selectedChatMode==="free")flashError("自由模式暂无可用线路");
  else if(selectedChatMode==="personal")openModels(false,"personal");
  return;
 }
 const prompt=$("prompt").value.trim();if(!prompt&&S.attachments.length===0)return;
 const mediaAttachments=retryContext?.attachments||S.attachments,mediaImages=mediaAttachments.filter(a=>a.type?.startsWith("image/"));
 if(personalDrawTurn&&(!prompt||continueFrom||voiceTurn!==null||(!personalMedia&&mediaAttachments.length)||(personalReplyDraw===true&&!(retryContext?.originalChatId||S.chatId))||personalMedia&&hfVideo!=="clip"&&mediaImages.length!==mediaAttachments.length||personalMedia==="image"&&mediaImages.length||personalMedia==="edit"&&!mediaImages.length||personalMediaIntent&&!retryContext&&isDirectVideoRequest(input)&&personalMedia!=="video"||personalMediaIntent&&mediaImages.length&&personalMedia==="video"&&!isDirectVideoRequest(input)&&S.composerMode!=="image")){
  flashError(personalMedia==="edit"?"请添加参考图和改图要求":"请选择适合这次请求的个人作图、改图或视频模型，原内容已保留");return
 }
 if(hfVideo&&!retryContext){
  const operation={text:"文生视频",image:"图生视频",frames:"首尾帧视频",clip:"视频转视频"}[hfVideo];
  if(hfVideo==="clip"&&(videoFile.localFile.type!=="video/mp4"||videoFile.localFile.size>24000000)){flashError("请选择 24 MB 以内的 MP4 视频");return}
  if(!window.confirm(operation+" · "+mediaModel+"\n将"+(hfVideo==="clip"?"原视频和":hfVideo==="text"?"":"参考图和")+"提示词发送至 Hugging Face，使用当前个人账号的 ZeroGPU 额度。继续吗？"))return;
 }
 if(hfEdit&&!retryContext&&!window.confirm("将参考图和要求发送到 Hugging Face 的 Qwen-Image-Edit-2511，使用当前个人账号的 ZeroGPU 额度。继续吗？"))return;
 const approvalCommand=/^确认执行\s+[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(prompt);
 const deepSelected=repoTurn&&deepWorkSelected();
 if(chatTools.repositoryUnlocked&&repositoryRequestLocked(retryContext?.payload)){flashError("仓库已解除锁定，重新选择原仓库后再重试；原任务已保留");return}
 const {autoRepo,manualRepo}=personalRepositoryTurn({enabled:repoTurn&&chatToolVisible("repo"),unlocked:chatTools.repositoryUnlocked,deep:deepSelected,selected:!!chatTools.repoId,approved:chatTools.repositoryConsent,approval:approvalCommand,matched:deepSelected&&chatRepoWorkIntent(prompt,chatTools.repos,chatTools.linkIds.length===0)});
 const deepTurn=deepSelected&&(autoRepo||manualRepo||approvalCommand||chatTools.linkIds.length>0);
 const useRepo=manualRepo||repoTurn&&!deepSelected&&!chatTools.repositoryUnlocked&&chatToolVisible("repo")&&!!chatTools.repoId;
 if(agentTurn&&!retryContext?.payload){if(S.attachments.length){flashError("Manus 聊天任务暂不接收附件，已保留附件");return}if(!confirm((chatTools.taskId&&chatTools.taskChatId===S.chatId?"续接当前 Manus 任务":"使用个人 Manus 执行新任务")+"？可能消耗个人积分，仅启用已勾选的连接器。"))return;}
 if(useRepo&&!agentTurn&&!retryContext?.payload&&!chatTools.repositoryConsent){flashError("请在仓库入口确认发送代码授权");return}
 if(agentTurn&&useRepo&&!chatTools.ids.includes("bbb0df76-66bd-4a24-ae4f-2aac4750d90b")){flashError("请先勾选已授权的 GitHub 连接器，或取消本轮仓库选择");return}
 closeChatToolsPanel();
 const submittedCode=!personalDrawTurn&&(retryContext?.payload?retryContext.payload.mode==="code":S.code);
 const autoMediaMode=selectedChatMode==="auto"&&!replyDraw&&!forceFreeOnce&&!forceText&&voiceTurn===null&&!submittedCode&&!continueFrom;
 const imageAttachments=S.attachments.filter(a=>a.type?.startsWith("image/"));
 const requestedVideo=isDirectVideoRequest(prompt);
 const originalMode=retryContext?.payload?.mode;
 const requestedEdit=(autoMediaMode||siteDraw?.edit)&&imageAttachments.length>0&&imageAttachments.length===S.attachments.length&&(S.composerMode==="image"||automaticReferenceEdit(prompt));
 const autoMedia=siteDraw&&requestedEdit?"edit":originalMode==="video"||originalMode==="edit"?originalMode:!originalMode&&requestedEdit&&(replyDraw||S.composerMode==="image")?"edit":!originalMode&&autoMediaMode?(requestedVideo?"video":requestedEdit?"edit":null):null;
 if(autoMedia&&selectedChatMode!=="auto"&&!(siteDraw?.edit&&autoMedia==="edit")){flashError("请切回自动模式后继续生成");return}
 if(autoMedia==="video"&&!originalMode&&(S.attachments.length!==imageAttachments.length||imageAttachments.length>1)){
  flashError("视频最多使用一张参考图");return;
 }
 if(!autoMedia&&!forceText&&voiceTurn===null&&originalMode==="image"&&(retryContext.payload.imageIds?.length||S.attachments.length)){flashError("请在作图模式重新发送参考图，原附件已保留");return}
 const turn=siteDraw?{mode:autoMedia==="edit"?"edit":"image"}:autoMedia?{mode:autoMedia}:retryContext?.payload?{mode:originalMode==="image"?"image":"text"}:forceText||voiceTurn!==null?{mode:"text"}:resolveChatTurn({mode:S.composerMode,provider:forceFreeOnce?"free":S.provider,code:submittedCode,continueFrom,prompt,attachments:S.attachments});
 if(approvalCommand&&!deepTurn&&!retryContext?.payload?.deepWork){flashError("请使用已授权的 DeepSeek 个人模型确认原任务");return}
 const submittedMode=personalDrawTurn||selectedRouterImage||agentTurn||deepTurn||retryContext?.payload?.agent||retryContext?.payload?.deepWork?"text":turn.mode;
 if(replyDraw&&(submittedMode!=="image"||S.attachments.length)){flashError("请先处理未发送附件，再使用回复作图");return}
 if(selectedChatMode==="free"&&submittedMode!=="text"&&!replyDraw&&!freePrexzy){flashError("请点击作图工具后发送；原内容已保留");return}
 const deepNative=submittedMode==="text"&&!personalDrawTurn&&!agentTurn&&!forceFreeOnce&&(retryContext?.payload?.provider||S.provider)==="deepseek";
 const deepImages=deepNative&&S.attachments.some(a=>a.type?.startsWith("image/"));
 if(deepNative&&S.attachments.some(a=>a.type==="application/pdf")){flashError("DeepSeek 当前不支持原生 PDF，请选择支持 PDF 的模型；附件已保留");return}
 let visionSwitch=false;
 if(deepImages&&!deepVisionModel(retryContext?.payload?.model||S.model)){
  if(retryContext?.payload){flashError("原请求的 DeepSeek Pro 不支持图片。请使用 Flash 重新发送，原附件仍保留");return}
  if(!confirm("DeepSeek Pro 不支持图片。本轮使用支持图片的 DeepSeek Flash，并消耗同一账户的个人额度？默认模型仍保留 Pro。"))return;
  visionSwitch=true;
 }
 const imageProvider=siteDraw?.provider||(replyDraw?"free":retryContext?.payload?.imageProvider||selectedImageProvider);
 const freePrimaryDraw=selectedChatMode==="free"&&replyDraw&&submittedMode==="image"&&imageProvider==="free"&&!S.attachments.length;
 if(imageProvider==="cloudinary"&&(selectedChatMode!=="personal"||!S.user?.cloudinaryImage||autoMedia==="video"||submittedMode==="text"||S.attachments.length>4||S.attachments.some(a=>!a.type?.startsWith("image/")))){flashError("Cloudinary 只在个人模式生成或编辑图片，请选择有效参考图");return}
 if(imageProvider==="lightcanvas"&&(selectedChatMode!=="personal"||!S.user?.lightcanvasImage||autoMedia==="video"||submittedMode==="text"||S.attachments.length>1||S.attachments.some(a=>!a.type?.startsWith("image/")))){flashError("轻画仅限个人模式，改图最多使用一张参考图");return}
 if(imageProvider==="prexzy"&&(!(freePrexzy||selectedChatMode==="personal"&&S.user?.prexzyImage)||!!autoMedia||submittedMode!=="image"||S.attachments.length)){flashError("Prexzy 仅支持文生图，不使用参考图");return}
 if(freePrexzy){const key="aigzt-prexzy-public-image-v1:"+S.user.id;let accepted=false;try{accepted=sessionStorage.getItem(key)==="1"}catch{}
  if(!accepted&&!retryContext?.payload?.prexzyPublicConsent){if(!window.confirm("作图2 使用 Prexzy，生成图片可能公开访问。不要输入私人资料。继续？"))return;try{sessionStorage.setItem(key,"1")}catch{}}
 }
 if(imageProvider==="aicreate"&&(selectedChatMode!=="personal"||!currentAICreateRecord()||!!autoMedia||submittedMode!=="image"||S.attachments.length)){flashError("AICreate 仅支持个人模式文生图，不能发送参考图");return}
 if(imageProvider==="grex"&&(selectedChatMode!=="personal"||!S.user?.grexImage||!!autoMedia||submittedMode!=="image"||S.attachments.length)){flashError("GrexLabs 仅支持个人模式文生图，不使用参考图");return}
 if(imageProvider==="anoman"&&(selectedChatMode!=="personal"||!S.user?.anomanImage||!!autoMedia||submittedMode!=="image"||S.attachments.length)){flashError("Anoman 仅支持个人模式文生图，不使用参考图");return}
 let grexTranslation="";
 if(imageProvider==="grex"&&!retryContext&&/\p{Script=Han}/u.test(prompt)){
  const owner=S.user.id,epoch=chatOpenEpoch,run=beginComposerRun(owner),signal=run.controller.signal;
  try{grexTranslation=await waitForComposer(grexEnglishPrompt(prompt,signal),signal)}
  catch{grexTranslation=""}
  finally{finishComposerRun(run)}
  if(signal.aborted||S.busy||S.user?.id!==owner||!S.user.grexImage||epoch!==chatOpenEpoch||selectedChatMode!=="personal"||$("prompt").value.trim()!==prompt||S.attachments.length||personalReplyDrawProvider("personal",true)!=="site-image:grex")return;
  if(!grexTranslation&&!window.confirm("本机无法翻译，GrexLabs 推荐英文。继续使用中文原文作图？"))return;
 }
 const pendingCloudImage=!personalDrawTurn&&submittedMode==="text"&&!forceFreeOnce&&!agentTurn&&(retryContext?.payload?.chatMode||selectedChatMode)==="personal"&&cloudflareCatalogImage(retryContext?.payload?.provider||S.provider,retryContext?.payload?.model||S.model);
 if(pendingCloudImage&&(S.attachments.length||useRepo||continueFrom)){flashError("Cloudflare 文生图只接受文字提示，不发送附件、仓库或续写");return}
 const cloudImageSize=pendingCloudImage?(retryContext?.payload?retryContext.payload.cloudImageSize:$("composerCloudImageSize")?.value==="max"?"max":undefined):undefined;
 let cloudImageFreeOnly=retryContext?.payload?.cloudImageFreeOnly===true;
 if(pendingCloudImage){
  const provider=retryContext?.payload?.provider||S.provider,model=retryContext?.payload?.model||S.model,owner=S.user?.id,saved=S.savedProviders?.[provider];
  if(!retryContext?.payload&&owner&&saved){
   const epoch=chatOpenEpoch,check=beginComposerRun(owner);
   try{cloudImageFreeOnly=await waitForComposer(readCloudflareImagePlan({owner,provider,revision:saved.updatedAt,baseUrl:saved.baseUrl,protocol:saved.protocol,model}),check.controller.signal)==="free"}
   catch{return}
   finally{finishComposerRun(check)}
   if(S.busy||S.user?.id!==owner||S.provider!==provider||S.model!==model||S.savedProviders?.[provider]!==saved||epoch!==chatOpenEpoch||selectedChatMode!=="personal"||$("prompt").value.trim()!==prompt||S.attachments.length||($("composerCloudImageSize")?.value==="max")!==(cloudImageSize==="max"))return;
  }
  if(!cloudImageFreeOnly&&!confirmCloudflareImage(model,"生成",cloudImageSize))return;
 }
 if(submittedMode==="image"&&imageProvider==="replicate"){
  if(!S.savedProviders.replicate?.verified||!S.savedProviders.replicate?.consent){openKeyPanel("replicate");return}
  if(S.attachments.length){flashError("ComfyUI 当前仅支持文生图，请前往免费工具的图生图分类");return}
  if(!window.confirm("使用 Replicate 个人额度生成一张图片？可能产生费用。"))return;
 }
 const requestId=retryContext?.requestId||crypto.randomUUID();
 let submittedPayload=null;
 cancelOpenedChatAnchor?.();++chatOpenEpoch;
 if(!S.user){show("authDialog");return}
 if(submittedMode!=="text"&&!prompt){flashError("请输入图片生成描述");return}
 // Request routing is independent of the selected model preference.
 let requestProvider=retryContext?.payload?.provider||S.provider,requestModel=visionSwitch?"deepseek-flash":retryContext?.payload?.model||S.model;
 const requestChatMode=replyDraw?(freePrimaryDraw?"free":"auto"):retryContext?.payload?.chatMode||(forceFreeOnce?"auto":selectedChatMode);
 if(requestChatMode!==selectedChatMode){flashError("请切换到对应模式后发送");return}
 if(replyDraw){requestProvider="free";requestModel="free:auto"}
 if(freePrexzy){requestProvider="site-prexzy-image";requestModel="GenImage"}
 if(personalHfTurn){requestProvider=hfProvider;requestModel=PERSONAL_HF_IMAGE_MODEL}
 if(personalMedia){requestProvider=hfProvider;requestModel=mediaModel}
 if(personalCfTurn){requestProvider=hfProvider;requestModel=retryContext?.payload?.model||S.savedProviders[hfProvider].model}
 if(requestProvider==="site-kado"&&(S.attachments.length||videoTurn||continueFrom||submittedMode!=="text"||S.activeProjectId)){flashError("Kado 仅支持独立文字聊天");return}
 const visionRoute=submittedMode==="text"&&!replyDraw?dedicatedFreeVisionTurn({chatMode:requestChatMode,provider:requestProvider,model:requestModel,attachments:S.attachments,retry:!!retryContext,continuation:!!continueFrom,video:videoTurn}):null;
 if(visionRoute){requestProvider=visionRoute.provider;requestModel=visionRoute.id}
 const siteFreeTurn=requestChatMode==="free"&&dedicatedFreeChoice(requestProvider,requestModel);
 if(requestProvider==="site-aion"&&(!connected("site-aion")||requestChatMode!=="free")){flashError("请选择已验证的自由模式文字线路，原内容已保留");return}
 if(requestChatMode==="free"&&!freePrexzy&&!freePrimaryDraw&&!dedicatedFreeChoice(requestProvider,requestModel)){flashError("请选择已验证的独立免费线路；原内容已保留");return}
 if(submittedMode==="text"&&requestChatMode!=="auto"&&groqModerationModel(requestProvider,requestModel)){flashError("此模型专用于内容审核，请选择对话模型");openModels(false,requestChatMode);return}
 if(submittedMode==="text"&&!personalDrawTurn&&!agentTurn&&requestChatMode!=="auto"&&!siteFreeTurn&&S.provider!=="free"&&!retryContext?.payload){
  if(S.provider!=="site-gemini"&&S.provider!=="site-zai"&&!S.connectionsLoaded&&!connected(S.provider)){
   const selectedProvider=S.provider,selectedModel=S.model,viewEpoch=chatOpenEpoch,owner=S.user?.id;
   const preflight=beginComposerRun(owner);
   try{
    if(!await waitForComposer(fetchConnections(),preflight.controller.signal)){flashError("个人模型连接暂未同步，可重试或切换自动模式");return}
   }catch(e){if(e?.code!=="USER_STOPPED")flashError("个人模型连接暂未同步，可重试或切换自动模式");return}
   finally{finishComposerRun(preflight)}
   if(S.busy||chatOpenLoading||viewEpoch!==chatOpenEpoch||owner!==S.user?.id||S.provider!==selectedProvider||S.model!==selectedModel||$("prompt").value.trim()!==prompt)return;
  }
  if(S.provider!=="site-gemini"&&S.provider!=="site-zai"&&(!connected(S.provider)||(!cloudImageFreeOnly&&!isFreeModel(S.provider,S.model)&&!S.allowPaid))){openKeyPanel(S.provider);return}
 }
 if(selectedRouterImage){
  if(requestModel==="openrouter/free"||requestModel.endsWith(":free")){flashError("该免费线路只支持对话和识图，不能作图。");return}
  if(!S.allowPaid||S.savedProviders.openrouter?.verified!==true||S.savedProviders.openrouter?.consent!==true){openKeyPanel("openrouter");return}
  if(!window.confirm("使用已选的 OpenRouter 个人模型作图？服务商可能收费。"))return;
 }
 if(siteFreeTurn&&requestProvider==="site-zai"&&!S.siteZaiModels?.some(m=>m.id===requestModel)){flashError("该免费线路暂不可选，原内容已保留");openModels(false,"free");return}
 if(submittedMode==="text"&&requestChatMode==="auto"&&!retryContext?.payload){requestProvider="free";requestModel="free:auto"}
 let publicTextConsent;
 if(submittedMode==="text"&&requestChatMode==="auto"&&!S.attachments.length&&!S.activeProjectId&&!videoTurn&&!continueFrom){try{if(sessionStorage.getItem("aigzt:public-text-consent:"+S.user.id)==="1")publicTextConsent="public-text-v1"}catch{}}
 let aetherFreeConsent;
 if(requestProvider==="site-aether"){
  if(!connected("site-aether")||!siteFreeTurn||S.attachments.length||videoTurn||submittedMode!=="text"||S.activeProjectId){flashError("Aether 仅支持独立文字聊天");return}
  const key="aigzt-aether-free-text-v1:"+S.user.id;let accepted=false;
  try{accepted=sessionStorage.getItem(key)==="1"}catch{}
  if(!accepted){if(!window.confirm("文字与本会话内容将交给 AetherComputee，服务商可能保留30天。是否继续？"))return;try{sessionStorage.setItem(key,"1")}catch{}}
  aetherFreeConsent="aether-free-text-v1";
 }
 let kadoFreeConsent;
 if(requestProvider==="site-kado"){
  if(!connected("site-kado")||!siteFreeTurn||S.attachments.length||videoTurn||continueFrom||submittedMode!=="text"||S.activeProjectId){flashError("Kado 仅支持自由模式独立文字聊天");return}
  const key="aigzt-kado-free-text-v1:"+S.user.id;let accepted=false;
  try{accepted=sessionStorage.getItem(key)==="1"}catch{}
  if(!accepted){if(!window.confirm("Kado 免费广告补贴：本轮及此前Kado文字会发送给服务商，回复可能包含赞助链接。请勿发送密码、私人或客户资料。继续？"))return;try{sessionStorage.setItem(key,"1")}catch{}}
  kadoFreeConsent="kado-free-text-v1";
 }
 let grexFreeConsent;
 if(requestProvider==="site-grex"){
  if(!connected("site-grex")||!siteFreeTurn||S.attachments.length||videoTurn||continueFrom||submittedMode!=="text"||S.activeProjectId){flashError("GrexLabs 仅支持独立文字聊天");return}
  const key="aigzt-grex-free-text-v1:"+S.user.id;let accepted=false;
  try{accepted=sessionStorage.getItem(key)==="1"}catch{}
  if(!accepted){if(!window.confirm("本会话文字将发送给 GrexLabs，继续？"))return;try{sessionStorage.setItem(key,"1")}catch{}}
  grexFreeConsent="grex-free-text-v1";
 }
 let ovhFreeConsent;
 if(requestProvider==="site-ovh"){
  if(!connected("site-ovh")||!siteFreeTurn||S.attachments.length||videoTurn||continueFrom||submittedMode!=="text"){flashError("Olala Mini 仅支持文字消息");return}
  const key="aigzt-ovh-free-text-v1:"+S.user.id;
  let accepted=false;try{accepted=sessionStorage.getItem(key)==="1"}catch{}
  if(!accepted){if(!window.confirm("本条文字将发送到 OVHcloud，不发送聊天记录。继续？"))return;try{sessionStorage.setItem(key,"1")}catch{}}
  ovhFreeConsent="ovh-free-text-v1";
 }
 let geminiFreeConsent;let geminiFreeBackupConsent;
 if(submittedMode==="text"&&requestChatMode==="free"&&["site-zai","site-aion"].includes(requestProvider)&&!continueFrom&&S.siteModel&&geminiRouteAccepted()){
  try{
   const key=geminiConsentKey(S.user.id)+":free-backup";
   const currentText=sessionStorage.getItem(key+":current-text-v1")==="1";
   const firstTurn=!S.chatId&&(currentText||sessionStorage.getItem(key)==="1");
   const laterText=S.chatId&&currentText&&!S.attachments.length&&!videoTurn;
   if(firstTurn||laterText){geminiFreeConsent="18plus-media-v2";geminiFreeBackupConsent=firstTurn?true:"current-text-v1"}
  }catch{}
 }
 if(submittedMode==="text"&&requestChatMode==="auto"&&S.siteModel&&S.siteGeminiAuto&&geminiRouteAccepted()){
  try{if(sessionStorage.getItem(geminiConsentKey(S.user.id)+":auto")==="1")geminiFreeConsent="18plus-media-v2"}catch{}
 }
 if(submittedMode==="text"&&requestProvider==="site-gemini"){

  if(!connected(requestProvider)){flashError("站点 Gemini 暂不可用，草稿已保留");return}
  if(continueFrom){flashError("Gemini 免费线路仅处理本轮内容，草稿已保留");return}
  if(!geminiRouteAccepted()){openModels(false,"free");return}
  geminiFreeConsent="18plus-media-v2";
 }
 if(submittedMode==="text"&&requestChatMode!=="auto"&&(imageAttachments.length||videoTurn)&&!agentTurn&&!personalMedia){
  const advertised=requestProvider==="openrouter"?S.remoteModels.find(m=>m.id===requestModel):null;
  if(!modelAcceptsNativeImage(requestProvider,requestModel,advertised)){
   flashError(videoTurn?"请选择支持识图的模型":"请选择支持识图的模型");
   const trigger=$("composerModelName"),picker=$("composerQuickModels");
   if(requestChatMode!=="personal"&&trigger&&!trigger.hidden&&picker?.hidden)trigger.click();
   return;
  }
 }
 let videoEvidence=retryContext?.payload?.videoEvidence;
 if(videoTurn&&!videoEvidence){
  if(requestChatMode==="personal"&&!(requestProvider==="openrouter"&&requestModel.endsWith(":free")||requestProvider.startsWith("custom-")&&(S.savedProviders?.[requestProvider]?.baseUrl==="https://api.xkiro.com/v1"&&isFreeModel(requestProvider,requestModel)||S.savedProviders?.[requestProvider]?.internalTest===true&&modelAcceptsNativeImage(requestProvider,requestModel)))){flashError("请选已标记免费的个人识图模型，本次不会启用付费模型");return}
  const owner=S.user.id,epoch=chatOpenEpoch,mode=selectedChatMode,selectedProvider=S.provider,selectedModel=S.model;
  const pending=beginComposerRun(owner),signal=pending.controller.signal;
  const stillCurrent=()=>S.user?.id===owner&&chatOpenEpoch===epoch&&selectedChatMode===mode&&S.provider===selectedProvider&&S.model===selectedModel&&$("prompt").value.trim()===prompt&&(!videoFile||S.attachments.includes(videoFile)&&S.attachments.find(x=>x.videoCaption)===subtitleFile);
  try{
   const cached=videoFile&&localChatVideoEvidence.get(videoFile);
   if(cached&&cached.subtitle===subtitleFile)videoEvidence=cached.evidence;
   else{
    const {readChatVideo}=await import("/local-models/v3/video-browser.mjs");signal.throwIfAborted();
    videoEvidence=await readChatVideo({file:videoFile?.localFile,url:videoSource?.url,subtitle:subtitleFile?.localFile,signal});
    if(videoFile&&stillCurrent())localChatVideoEvidence.set(videoFile,{subtitle:subtitleFile,evidence:videoEvidence});
   }
   signal.throwIfAborted();
  }catch(error){if(stillCurrent()&&error?.name!=="AbortError")flashError(humanError(error));return}
  finally{finishComposerRun(pending)}
  if(!stillCurrent())return;
  if(videoEvidence.audio==="unavailable"&&/(?:语音转录|口播原文|识别语音|提取字幕|生成字幕|完整台词|transcrib|extract captions)/i.test(prompt)){
   flashError("未读到可用的语音或字幕，没有调用模型。可附原片的 SRT 或 VTT 字幕再分析");return;
  }
 }
 let uploadedClip;
 if(hfVideo==="clip"&&!retryContext){
  const owner=S.user.id,epoch=chatOpenEpoch;
  S.uploading=true;
  try{
   const data=new FormData();data.append("file",videoFile.localFile);data.append("purpose","personal-hf-video-v1");
   const result=await fetch("/api/files/upload",{method:"POST",credentials:"same-origin",body:data,signal:AbortSignal.timeout(60000)});
   uploadedClip=await result.json();
   if(!result.ok||!uploadedClip.ok||uploadedClip.type!=="video/mp4")throw Error();
   if(S.user?.id!==owner||epoch!==chatOpenEpoch||S.busy||selectedChatMode!=="personal"||S.attachments.length!==1||S.attachments[0]!==videoFile||$("prompt").value.trim()!==prompt||personalReplyDrawProvider(selectedChatMode,true)!==hfProvider||S.savedProviders[hfProvider]?.updatedAt!==mediaBinding.updatedAt)return;
  }catch{flashError("视频上传未完成，未提交生成");return}
  finally{S.uploading=false}
 }
 hideWelcome();flashError("");
 const mediaOwner=S.user?.id;
 const requestChatId=retryContext&&"originalChatId" in retryContext?retryContext.originalChatId:S.chatId;
 const isNew=!S.chatId;
 const automaticTurn=forceFreeOnce||requestChatMode==="auto"&&requestProvider==="free"&&requestModel==="free:auto";
 const isFreeMessage=submittedMode==="text"&&requestProvider==="free";
 const isImageMessage=submittedMode!=="text";
 const dedicatedDrawSettings=freePrexzy?{shape:"square",style:"none"}:siteDraw?{shape:personalSiteDrawShape($("composerPersonalHfRatio")?.value),style:$("composerPersonalHfStyle")?.value||"none"}:null;
 const sourceAttachments=S.attachments.slice(),attached=uploadedClip?[uploadedClip]:videoTurn?[]:sourceAttachments;
 // Snapshot the current selection before restoring the input mode; preview never changes the submitted generation options.
 const hfImageRatio=retryContext?.payload?.hfImageRatio||$("composerPersonalHfRatio")?.value||"3:4";
 const mediaPreviewKind=personalMedia==="video"||submittedMode==="video"?"video":personalMedia==="edit"||submittedMode==="edit"?"edit":"image";
 const mediaPreviewRatio=siteDraw?.provider==="aicreate"?(retryContext?.payload?.shape?({square:"1:1",portrait:"3:4",landscape:"4:3",portrait916:"9:16",landscape169:"16:9"})[retryContext.payload.shape]:hfImageRatio):generationPreviewRatio({kind:mediaPreviewKind,selected:requestChatMode==="personal"?hfImageRatio:"",reference:sourceAttachments[0]?.previewRatio||referenceMediaPreviewRatio($("attachmentPreview")?.querySelector("img.attachment-thumb")),previous:retryContext?.loading?.querySelector(".bubble")?.dataset.previewRatio,personal:requestChatMode==="personal"});
 const question=videoTurn?((videoSource?prompt.replace(videoSource.url,""):prompt).trim()||"请按时间轴总结视频画面与内容。"):prompt;
 const sentBody=question+(videoFile&&!uploadedClip?"\n"+videoFile.name:"")+(attached.length?"\n"+attached.map(a=>"[文件："+a.name+"]("+a.url+")").join("\n"):"");
 const longPersonal=submittedMode==="text"&&requestChatMode==="personal"&&!agentTurn&&new TextEncoder().encode(sentBody).byteLength>128*1024;
 const displayBody=longPersonal?sentBody.slice(0,2000)+"\n\n[超长消息发送中，原文不会截断]":sentBody;
 const sentRow=retryContext?.sentRow||appendMessage("user",displayBody);if(longPersonal)sentRow._longInputText=sentBody;setComposerDraft("");saveNormalDraft();S.attachments=[];renderAttachments();
 // Consume explicit tool choice once. Pending media owns its message, not the composer.
 if(submittedMode!=="text"||(submittedCode&&requestProvider==="free")||personalDrawTurn&&S.composerMode==="image")restoreChatInputMode();
 
 const loading=retryContext?.loading||appendMessage("assistant","");
 loading.dataset.automaticTurn=automaticTurn?"1":"0";
 if(isImageMessage){loading.dataset.messageKind=submittedMode==="video"?"video":"image";markImageMessage(loading,true)}
 if(retryContext){syncReplyNote(loading,false);loading.querySelector(":scope > .message-copy-bar")?.remove();assistantTextState.delete(loading.querySelector(".bubble"));}
 let workRun=null,workTurn=false;
 setPortraitState(loading,isImageMessage?"creating":"thinking");
 let receivedStreamingText=false,streamedContent="";
 const loadingBubble=loading.querySelector(".bubble");
 const nativeAnalysis=submittedMode==="text"&&(videoTurn||attached.some(x=>x.type?.startsWith("image/")||x.type==="application/pdf"));
 const creationLabel=submittedMode==="video"?"视频生成中":"作图中";
 const waitLabel=isImageMessage?node("span","",creationLabel+" 1秒"):null;
 let imageStopRequested=false;
 const stopMedia=()=>{imageStopRequested=true;showImageStopped(loadingBubble,"正在停止生成…")};
 const personalCloudImage=requestChatMode==="personal"&&cloudflareCatalogImage(requestProvider,requestModel),personalHfImage=requestChatMode==="personal"&&personalHfTurn;
 const routerDraw=requestProvider==="openrouter"&&(retryContext?.payload?retryContext.payload.imageOnly===true:S.remoteModels.some(m=>m.id===requestModel&&m.outputImages&&!m.outputText));
 const slotRatio=personalOutputFrame({mode:requestChatMode,text:submittedMode==="text"&&!videoTurn&&!agentTurn&&!deepTurn,hf:personalHfImage||Boolean(personalMedia&&personalMedia!=="video"),cloud:personalCloudImage,routerImageOnly:routerDraw,ratio:hfImageRatio});
 let stopPersonalImageWait=null,stopPersonalVideoWait=null;
 if(isImageMessage)showChatImageWaiting(loadingBubble,waitLabel,stopMedia,mediaPreviewRatio);
 else if(slotRatio){
  loading.dataset.readFromStart="1";markImageMessage(loading,true);
  const viewport=$("conversation");
  stopPersonalImageWait=showPersonalImageWaiting(loadingBubble,slotRatio,viewport?.clientHeight);
  if(mediaPreviewKind==="edit")stopPersonalImageWait.frame.dataset.mediaPreviewKind="edit";
  stopPersonalImageWait.observe=watchPersonalImageViewport(stopPersonalImageWait.frame,slotRatio,viewport,$("messageList"));
 }
 else if(personalMedia==="video"){
  loading.dataset.readFromStart="1";loading.dataset.messageKind="video";
  const viewport=$("conversation");
  loadingBubble.dataset.previewRatio=mediaPreviewRatio;
  stopPersonalVideoWait=showPersonalImageWaiting(loadingBubble,mediaPreviewRatio,viewport?.clientHeight,"video");
  stopPersonalVideoWait.observe=watchPersonalImageViewport(stopPersonalVideoWait.frame,mediaPreviewRatio,viewport,$("messageList"));
 }
 else loadingBubble.replaceChildren();

 const textReading=submittedMode==="text"&&!personalMedia&&!personalCloudImage&&!personalHfImage&&!(requestProvider==="openrouter"&&S.remoteModels.some(m=>m.id===requestModel&&m.outputImages));
 const releaseReadingSpace=textReading&&!retryContext?positionNewTextReply(loading,sentRow,$("conversation")):null;
 const startedAt=Date.now();
 const imageTimer=isImageMessage?window.setInterval(()=>{
  if(!loading.isConnected||imageStopRequested){window.clearInterval(imageTimer);return}
  waitLabel.textContent=creationLabel+" · "+Math.max(1,Math.floor((Date.now()-startedAt)/1000)+1)+"秒";
 },1000):null;
 const composerRun=beginComposerRun(mediaOwner,isImageMessage?stopMedia:automaticTurn?()=>{void api("/api/chat/receipt/"+requestId,{stop:true},10000).catch(()=>{})}:null),stopSignal=composerRun.controller.signal;
 try{
  let result;
  if(submittedMode==="text"){
    let pending="",scheduled=false,active=true;
    const bubble=loadingBubble,viewport=$("conversation");
    const onDelta=token=>{
     if(!active||!loading.isConnected||S.user?.id!==mediaOwner||slotRatio||personalMedia==="video")return;
     const first=!receivedStreamingText;
     if(first&&!workTurn)setPortraitState(loading,"speaking");
      receivedStreamingText=true;
      streamedContent+=token;
     if(voiceTurn!==null)voiceStreamFeed(voiceTurn,streamedContent);
     if(first){if(workTurn)updateAssistantText(bubble,streamedContent);else renderAssistantIncrement(bubble,token);return}
     pending+=token;if(scheduled)return;scheduled=true;
     window.setTimeout(()=>{
      scheduled=false;if(!active||!loading.isConnected)return;
      if(!pending)return;
      
      const nearBottom=loading.dataset.readFromStart!=="1"&&viewport.scrollHeight-viewport.scrollTop-viewport.clientHeight<140;
      if(S.user?.id!==mediaOwner)return;
      if(workTurn)updateAssistantText(bubble,streamedContent);else renderAssistantIncrement(bubble,pending);pending="";
      if(nearBottom)viewport.scrollTop=viewport.scrollHeight;
     },60);
    };
    try{submittedPayload=retryContext?.payload?{...retryContext.payload,requestId}:{requestId,chatId:requestChatId,provider:requestProvider,model:requestModel,message:question,...(videoEvidence?{videoEvidence}:{}),continueFrom:typeof continueFrom==="string"?continueFrom:undefined,attachments:attached.map(x=>x.id),
      mode:submittedCode?"code":"general",chatMode:requestChatMode,...(publicTextConsent?{publicTextConsent}:{}),...(ovhFreeConsent?{ovhFreeConsent}:{}),...(grexFreeConsent?{grexFreeConsent}:{}),...(kadoFreeConsent?{kadoFreeConsent}:{}),...(aetherFreeConsent?{aetherFreeConsent}:{}),...(geminiFreeConsent?{geminiFreeConsent}:{}),...(geminiFreeBackupConsent?{geminiFreeBackupConsent}:{}),freeFallback:false,outputImages:!videoTurn&&(personalCloudImage||personalHfImage||requestProvider==="openrouter"&&S.remoteModels.some(m=>m.id===requestModel&&m.outputImages)),imageOnly:!videoTurn&&(personalCloudImage||personalHfImage||requestProvider==="openrouter"&&S.remoteModels.some(m=>m.id===requestModel&&m.outputImages&&!m.outputText)),replyLevel,...(pendingCloudImage&&personalCloudImage?{...(cloudImageFreeOnly?{cloudImageFreeOnly:true}:{cloudImageConsent:requestModel+(cloudImageSize==="max"?":max":"")}),cloudImageSize}:{}),...(personalMedia?{personalMedia,hfImageRatio,...(hfVideo?{hfVideoTask:hfVideo,hfVideoConsent:"personal-hf-video-v1",hfBindingRevision:mediaBinding.updatedAt}:{}),...(hfEdit?{hfEditConsent:"qwen-2511-v1",hfEditRevision:mediaBinding.updatedAt}:{}),hfImageStyle:$("composerPersonalHfStyle")?.value||"none"}:personalHfImage?{hfReplyDraw:true,hfBindingRevision:mediaBinding.updatedAt,hfImageRatio,hfImageStyle:$("composerPersonalHfStyle")?.value||"none"}:personalCfTurn?{cloudReplyDraw:true,cloudImageFreeOnly:true,hfImageStyle:$("composerPersonalHfStyle")?.value||"none"}:{}),creativeMode:S.creativeMode,projectId:S.activeProjectId,allowPaid:!siteFreeTurn&&!videoTurn&&!personalDrawTurn&&!forceFreeOnce&&requestProvider===S.provider&&S.allowPaid,apiKey:undefined,...(useRepo&&requestChatMode==="personal"?{repositoryId:chatTools.repoId,repositoryFiles:chatTools.repoFiles,repositoryConsent:chatTools.repositoryConsent}:{}),...(deepTurn?{deepWork:{consent:true,links:approvalCommand?[]:chatTools.linkIds.slice(),...(autoRepo||approvalCommand?{autoRepo:true}:{}),...(chatTools.repositoryUnlocked?{noRepository:true}:{})}}:{}),...(agentTurn?{agent:"manus",agentConsent:true,agentConnectorIds:chatTools.ids.slice(),...(chatTools.taskId&&chatTools.taskChatId===requestChatId?{agentTaskId:chatTools.taskId}:{})}: {})};if(submittedPayload.deepWork)rememberWorkReceipt(mediaOwner,requestId,requestChatId);workTurn=Boolean(submittedPayload.deepWork||submittedPayload.agent);if(workTurn)workRun=startWorkAnimation(loading);result=await apiChatStream(submittedPayload,onDelta,event=>{updateWorkAnimation(workRun,event);if(S.user?.id!==mediaOwner||!loading.isConnected)return;updateWorkTrace(loading,event);if(event.stage==="work-output-reset"){streamedContent="";pending="";receivedStreamingText=false;updateAssistantText(bubble,"");}if(event.stage==="context"&&event.userMessageId){if(submittedPayload.deepWork)rememberWorkReceipt(mediaOwner,requestId,event.chatId);sentRow.dataset.messageId=event.userMessageId;if(typeof event.userMessageBody==="string"){delete sentRow._longInputText;appendMessage("user",event.userMessageBody,null,sentRow,false,event.userMessageId);}S.chatId=event.chatId||S.chatId;}},stopSignal);}
    finally{stopWorkAnimation(workRun);finishWorkTrace(loading);if(workTurn)setPortraitState(loading,"idle");active=false;pending="";incrementalAssistantState.delete(bubble);}
   }
  else if(isImageMessage){
    submittedPayload=retryContext?.payload?{...retryContext.payload,requestId}:{chatId:requestChatId,projectId:S.activeProjectId,mode:"image",requestId,prompt,imageProvider,...(siteDraw?{...dedicatedDrawSettings,...(siteDraw.provider==="aicreate"?{mcpConnectionId:siteDraw.connectionId}:{}),...(grexTranslation?{grexTranslation}:{}),chatMode:freePrexzy?"free":"personal",...(freePrexzy?{prexzyPublicConsent:"prexzy-public-v1"}:{}),mode:siteDraw.edit&&autoMedia==="edit"?"edit":"image",...(autoMedia==="edit"?{imageIds:attached.map(x=>x.id)}:{})}:autoMedia?{mode:autoMedia,imageProvider:autoMedia==="edit"&&imageProvider==="cloudinary"?"cloudinary":undefined,...(autoMedia==="edit"&&imageProvider==="lightcanvas"?{imageProvider:"lightcanvas"}:{}),chatMode:"auto",imageIds:attached.map(x=>x.id)}:freePrimaryDraw?{chatMode:"free"}:requestChatMode==="auto"&&imageProvider!=="replicate"?{chatMode:"auto"}:{})};result=await api("/api/chat/media",submittedPayload,25000);
   }
  if(isImageMessage&&imageStopRequested){
   if(S.user?.id===mediaOwner){
    if(loading.isConnected){S.chatId=result.chatId;if(result.userMessageId){sentRow.dataset.messageId=result.userMessageId;appendMessageCopy(sentRow,sentBody)}if(result.assistantMessageId)loading.dataset.messageId=result.assistantMessageId}
    if(result.jobId)await cancelChatImageJob(loadingBubble,result.jobId);
    void fetchChats();
   }
   return;
  }
  if(result.queued){
   if(loading.isConnected&&S.user?.id===mediaOwner){
    S.chatId=result.chatId;sentRow.dataset.messageId=result.userMessageId;
    showQueuedReply(result,loading,mediaOwner);void fetchChats();
   }
   return;
  }
  if(stopPersonalImageWait){
   const display=result.images?.[0]||(result.replayed?await personalReplayedImage(mediaOwner,result.assistantMessageId):null);
   if(S.user?.id===mediaOwner&&loading.isConnected)await fillPersonalImageWaiting(stopPersonalImageWait,display,stopSignal);
   if(stopSignal.aborted)throw userStoppedError();
  }

  if(submittedPayload?.deepWork&&loading.isConnected)clearWorkReceipt(mediaOwner,requestId);
  // A completed response never changes the user's selected model.
  if(loading.isConnected&&S.user?.id===mediaOwner){
   S.chatId=result.chatId;
   if(submittedPayload?.agent){const task=String(result.reply||"").match(/^\[\[aigzt:agent-task:([a-f0-9-]{36})\]\]$/i);if(task){chatTools.taskId=task[1];chatTools.taskChatId=result.chatId;}}
   if(submittedMode==="text"&&!personalDrawTurn&&!submittedPayload?.agent){
    if(!result.incomplete&&(result.primarySucceeded===true||(!result.freeFallback&&result.primarySucceeded===undefined))){recordModelOutcome(requestProvider,requestProvider==="free"&&attached.some(x=>x.type?.startsWith("image/")||x.type==="application/pdf")?"free:auto":requestModel,true,"",Date.now(),false,{vision:requestChatMode!=="auto"&&!submittedPayload?.outputImages&&!submittedPayload?.imageOnly&&attached.some(x=>x.type?.startsWith("image/"))});unavailableChatModels.delete(chatModelKey(requestProvider,requestModel));if(!visionSwitch&&!visionRoute&&S.user?.id&&["free","personal"].includes(requestChatMode))writeModelPref(chatModelStorageKey(S.user.id)+":success:"+requestChatMode,{provider:requestProvider,model:requestModel})}
    else if(result.primaryFailure)recordModelOutcome(requestProvider,requestModel,false,result.primaryFailure);
    if(requestChatMode==="auto"&&result.freeFallback===true&&!result.incomplete)recordModelOutcome("free","free:auto",true);
   }
   // Keep the selected preference; the actual reply model is recorded below.
   if(result.userMessageId){sentRow.dataset.messageId=result.userMessageId;if(result.userMessageBody){delete sentRow._longInputText;appendMessage("user",result.userMessageBody,null,sentRow,false,result.userMessageId)}appendMessageCopy(sentRow,result.userMessageBody||displayBody)}
   appendMessage("assistant",result.reply,result.usedModel||result.model||null,loading,Boolean(result.incomplete),result.assistantMessageId||null,false,0,result.usage||null,result.createdAt||Date.now(),result.images||[]);
     if(!stopPersonalImageWait&&result.replayed&&!result.images?.length&&result.assistantMessageId)void restoreReplyImages(loading.querySelector(".bubble"),result.assistantMessageId,false,result.usedModel);
     if(result.images?.length){void cacheReplyImages(mediaOwner,result.assistantMessageId,result.images).catch(()=>false).then(saved=>{if(!saved&&loading.isConnected&&S.user?.id===mediaOwner&&loading.dataset.messageId===result.assistantMessageId)mediaCacheWarning(loading.querySelector(".bubble"))})}
    if(submittedMode==="text"&&!workTurn)setPortraitState(loading,"finished");
  }
  if(VOICE_CHAT_ENABLED&&voiceTurn===voiceSession.turn&&submittedMode==="text"&&voiceSession.active&&voiceSession.pending){
   voiceSession.pending=false;voiceSession.lastReply=result.reply;$("voiceReply").textContent=result.reply;$("voiceReplay").disabled=false;voiceTranscript("assistant",result.reply);
   if(voiceStream?.turn===voiceTurn){if(voiceStream.failed){voiceReady();sayStatus("回答已保存，点击播放回答或继续说话")}else voiceStreamFeed(voiceTurn,result.reply,true)}
   else if(!voiceSpeak(result.reply,$("voiceReplay"),true)){voiceReady();sayStatus("本设备无法自动播报，可点击播放回答重试")}
  }
  if(!applyChatReceipt(result))void fetchChats();
  if((personalMedia||personalHfImage)&&!result.replayed&&S.user?.id===mediaOwner)void loadZeroGpuQuota(requestProvider);
 }catch(e){
   // Even an unconfirmed run may consume seconds. Refresh only the submitted personal account.
   if((personalMedia||personalHfImage)&&submittedPayload&&S.user?.id===mediaOwner)void loadZeroGpuQuota(requestProvider);
   if(S.user?.id!==mediaOwner||!loading.isConnected)return;
   if(isImageMessage&&imageStopRequested){showImageStopped(loadingBubble,"已停止等待，服务器状态未确认");return}
   if(e?.code==="USER_STOPPED"){
    setPortraitState(loading,"idle");
    if(streamedContent.trim()){updateAssistantText(loadingBubble,streamedContent,true);appendMessageCopy(loading,streamedContent)}
    const status=node("div","message-send-pending",workTurn?"已停止接收，原任务仍可查询":"已停止接收回复");status.setAttribute("role","status");loadingBubble.append(status);
    if(voiceTurn===voiceSession.turn&&voiceSession.active&&voiceSession.pending){voiceStreamReset();voiceCancel();voiceSession.pending=false;voiceReady()}
    void fetchChats();return;
   }
   if(e?.savedTurn?.chatId&&e.savedTurn.userMessageId){S.chatId=e.savedTurn.chatId;sentRow.dataset.messageId=e.savedTurn.userMessageId;if(e.savedTurn.userMessageBody){delete sentRow._longInputText;appendMessage("user",e.savedTurn.userMessageBody,null,sentRow,false,e.savedTurn.userMessageId)}appendMessageCopy(sentRow,e.savedTurn.userMessageBody||displayBody);void fetchChats()}
   if(submittedMode==="text"&&["MODEL_RETIRED","MODEL_UNAVAILABLE","MODEL_PAID_PLAN","BILLING","BILLING_LIMIT","QUOTA","AUTH","ACCESS","UPSTREAM_NETWORK","UPSTREAM_EMPTY","FREE_FALLBACK_FAILED"].includes(e?.code))recordModelOutcome(requestProvider,requestModel,false,e.code);
   if(submittedMode==="text"&&requestChatMode!=="auto"&&confirmedChatModelRate(e))recordModelOutcome(requestProvider,requestModel,false,e.code,Date.now(),false,{rateLimited:true,providerRetryAt:e.providerRetryAt});
   if(submittedMode==="text"&&requestProvider!=="free"&&["MODEL_RETIRED","MODEL_UNAVAILABLE"].includes(e?.code)){
    unavailableChatModels.set(chatModelKey(requestProvider,requestModel),{code:e.code,at:Date.now()});
    if(e.code==="MODEL_UNAVAILABLE")void refreshConnectedModelCatalog(requestProvider);
   }
   const geminiBillingPause=submittedMode==="text"&&noteSiteGeminiPrecondition(requestProvider,requestModel,e);
   if(geminiBillingPause){
    if(S.provider===requestProvider&&S.model===requestModel){closeQuickModels();updateComposerModel()}
    if(document.getElementById("modelDialog")?.open)renderModels();
   }
   setPortraitState(loading,automaticTurn||submittedMode==="text"?"idle":"error");
   if(voiceTurn===voiceSession.turn&&voiceSession.active&&voiceSession.pending){voiceStreamReset();voiceCancel();voiceSession.pending=false;$("voiceReplay").disabled=!voiceSession.lastReply;voiceReady();sayStatus(automaticTurn?"已保留本轮对话，点击继续说话":"回复未完成，请再次点击开始说话")}
  // Never mutate a sent question or silently restart a paid request.
  // Show status in the assistant reply; retain all streamed content.
  const bubble=loadingBubble,status=node("div","message-send-pending chat-retry-status");
  status.setAttribute("role","status");
  if(streamedContent.trim()&&submittedMode==="text"){
   updateAssistantText(bubble,streamedContent,true);
   appendMessageCopy(loading,streamedContent);
  }else bubble.replaceChildren();
  if(submittedPayload?.deepWork&&["WORK_REPO_AMBIGUOUS","WORK_REPO_NOT_FOUND","WORK_REPO_LIMIT"].includes(e?.code)){
   clearWorkReceipt(mediaOwner,requestId);
   const edit=messageTool("pencil","补充仓库名",()=>{
    if(S.busy||S.freeToolsMode||!sentRow.isConnected)return;
    const input=$("prompt");
    if(!input.value.trim()&&!S.attachments.length){setComposerDraft(prompt);S.attachments=attached.slice();renderAttachments();saveNormalDraft();}
    input.focus({preventScroll:true});
   });
   edit.append(node("span","","补充仓库名"));
   status.append(node("span","",humanError(e)),edit);bubble.append(status);return;
  }
  const exhausted=submittedMode==="text"&&!workTurn&&!isImageMessage&&(automaticTurn||requestChatMode==="free")&&
   ["SAVED_RETRYABLE","UPSTREAM_ROUTE","UPSTREAM_NETWORK","UPSTREAM_EMPTY","UPSTREAM_ERROR","FREE_FALLBACK_FAILED","MODEL_COOLDOWN","UPSTREAM_COOLDOWN","AUTH","BILLING","BILLING_LIMIT","QUOTA","RATE_LIMIT","LIMIT_UNKNOWN","SHARED_QUOTA","UPSTREAM_CONCURRENCY","ACCESS","CAPACITY","MODEL_RETIRED","MODEL_UNAVAILABLE","MODEL_PAID_PLAN","GEMINI_PRECONDITION","GEMINI_INVALID_REQUEST"].includes(e?.code);
  if(exhausted&&requestProvider!=="site-aether"&&!(requestChatMode==="free"&&!videoTurn&&chatRetryState(e))){
   if((videoTurn||!e.savedTurn?.userMessageId)&&!$("prompt").value.trim()&&!S.attachments.length){
    setComposerDraft(prompt);S.attachments=sourceAttachments.slice();renderAttachments();saveNormalDraft();
   }
   status.textContent=videoTurn?"视频分析未完成":e.savedTurn?.userMessageId?"原消息已保留。":"暂未收到回复。";
   bubble.append(status);flashError("");return;
  }
  if(submittedMode==="text"&&requestProvider==="site-gemini")scopeTextRouteFailure(status,requestChatMode,selectedChatMode);
  const routerBilling=requestProvider==="openrouter"&&e?.upstreamStatus===402&&["BILLING","BILLING_LIMIT","QUOTA"].includes(e.code);
  const wrongTask=e?.code==="MODEL_TASK_MISMATCH";
  const geminiUnavailable=requestProvider==="site-gemini"&&e?.code==="GEMINI_PRECONDITION"&&S.siteZaiModels?.length>0;
  if(!workTurn&&submittedMode==="text"&&requestChatMode!=="auto"&&(routerBilling||wrongTask||geminiUnavailable)){
   const choose=messageTool("sliders","选择对话模型",()=>{
    if(S.busy||S.user?.id!==mediaOwner||selectedChatMode!==requestChatMode||!sentRow.isConnected)return;
    const input=$("prompt");
    if((input.value.trim()||S.attachments.length)&&!confirm("恢复本轮消息会替换当前未发送草稿，继续吗？"))return;
    setComposerDraft(prompt);S.attachments=attached.slice();renderAttachments();saveNormalDraft();
    openModels(false,requestChatMode);
   });
   choose.append(node("span","","选择对话模型"));
   scopeTextRouteFailure(status,requestChatMode,selectedChatMode);
   status.title=providerLabel(requestProvider)+" · "+requestModel+" · "+humanError(e);
   status.append(node("span","",geminiUnavailable?humanError(e)+" · 原消息已保留":routerBilling?"个人模式 · OpenRouter 拒绝本次请求（402），原消息已保留。":"此模型专用于内容审核，原消息已保留。"),choose);
   bubble.append(status);flashError("");return;
  }
  const retry=messageTool("refresh-cw",automaticTurn?"继续":isImageMessage?"重新作图":"重试",async()=>{
   if(S.busy||S.freeToolsMode||S.user?.id!==mediaOwner||!sentRow.isConnected)return;
   if(freeReceiptQuery(submittedPayload,e)){
    if(selectedChatMode!=="free"||retry.disabled||!loading.isConnected)return;
    const chatAtClick=S.chatId,stillHere=()=>S.user?.id===mediaOwner&&selectedChatMode==="free"&&S.chatId===chatAtClick&&sentRow.isConnected&&loading.isConnected;
    retry.disabled=true;
    try{
     const result=await recoverChatReceipt(submittedPayload,mediaOwner,Date.now()+7000,null,1);
     if(!stillHere())return;
     S.chatId=result.chatId;
     if(result.userMessageId){sentRow.dataset.messageId=result.userMessageId;appendMessageCopy(sentRow,result.userMessageBody||sentBody)}
     appendMessage("assistant",result.reply,result.usedModel||result.model||null,loading,Boolean(result.incomplete),result.assistantMessageId||null,false,0,result.usage||null,result.createdAt||Date.now(),result.images||[]);
     setPortraitState(loading,"finished");if(!applyChatReceipt(result))void fetchChats();invalidateUsageOverview(mediaOwner);
    }catch(err){
     if(!stillHere())return;
     status.firstElementChild.textContent=humanError(err);
     if(["REQUEST_RETRYABLE","SAVED_RETRYABLE"].includes(err?.code)){e=err;retry.lastElementChild.textContent="重试";retry.setAttribute("aria-label","重试");retry.title="重试"}
    }finally{retry.disabled=false}
    return;
   }
   if(chatRatePause(e)){flashError("这次请求仍在限流等待中，暂未重新发送");return}
   if(replyDraw?selectedChatMode!==originatingMode:submittedPayload?.chatMode&&submittedPayload.chatMode!==selectedChatMode){flashError("切回原模式重试");return}
   if(submittedMode==="text"&&!personalDrawTurn&&!["REQUEST_PENDING","REQUEST_UNCERTAIN"].includes(e?.code)&&!retryModelMatches(submittedPayload,selectedChatMode,S.provider,S.model)){flashError("原请求模型是 "+requestModel+"；当前已切换为 "+S.model+"。请切回原模型重试，或使用当前模型重新发送");return}
   const input=$("prompt");
   if((input.value.trim()||S.attachments.length)&&!confirm("重新发送会替换当前未发送的草稿和附件，继续吗？"))return;
   if(isImageMessage)setComposerMode("image",originatingMode==="free"?(freePrexzy?"prexzy":"free"):"");
   else{restoreChatInputMode();if(submittedCode){S.code=true;$("codeToggle").classList.add("active");$("codeToggle").setAttribute("aria-pressed","true");setComposerMode("text")}}
   if(submittedPayload?.deepWork&&["REQUEST_PENDING","REQUEST_UNCERTAIN"].includes(e?.code)){
    const recoveryRun=beginComposerRun(mediaOwner);retry.disabled=true;
    try{const result=await recoverChatReceipt(submittedPayload,mediaOwner,undefined,recoveryRun.controller.signal);
     if(S.user?.id!==mediaOwner||!sentRow.isConnected||!loading.isConnected)return;
     clearWorkReceipt(mediaOwner,requestId);
     if(personalMedia||personalHfImage)void loadZeroGpuQuota(requestProvider);
     S.chatId=result.chatId;if(result.userMessageId){sentRow.dataset.messageId=result.userMessageId;appendMessageCopy(sentRow,sentBody)}
     appendMessage("assistant",result.reply,result.usedModel||result.model||null,loading,Boolean(result.incomplete),result.assistantMessageId||null,false,0,result.usage||null,result.createdAt||Date.now(),result.images||[]);setPortraitState(loading,"finished");void fetchChats();usageOverviewCache=null;
    }catch(err){if(S.user?.id===mediaOwner&&sentRow.isConnected){status.firstElementChild.textContent=humanError(err);if(["REQUEST_RETRYABLE","SAVED_RETRYABLE"].includes(err?.code)){e=err;retry.lastElementChild.textContent="重试"}}}
    finally{finishComposerRun(recoveryRun);retry.disabled=false}
    return;
   }
   const needsConversion=chatRetryState(e)==="REQUEST_RETRYABLE"&&/图片编码需要转换|图片实际格式无效/.test(humanError(e));
   let retryAttachments=attached.slice(),retryPayload=submittedPayload;
   if(needsConversion){
    S.uploading=true;retry.disabled=true;try{retryAttachments=await repairSavedImageAttachments(attached,mediaOwner);if(S.user?.id!==mediaOwner||!sentRow.isConnected)return;retryPayload={...submittedPayload,attachments:retryAttachments.map(x=>x.id)}}catch(err){flashError(humanError(err));return}finally{S.uploading=false;retry.disabled=false}
   }
   setComposerDraft(prompt);S.attachments=retryAttachments;renderAttachments();
   void sendMessage(continueFrom,forceFreeOnce||(!freePrimaryDraw&&!videoTurn&&requestProvider==="free"&&requestModel==="free:auto"),null,{sentRow,loading,requestId:chatRetryState(e)==="REQUEST_RETRYABLE"?undefined:requestId,originalChatId:requestChatId,payload:retryPayload,replyDraw,originatingMode});
  });
  if(freeReceiptQuery(submittedPayload,e)){retry.setAttribute("aria-label","继续查询");retry.title="继续查询"}
  retry.append(node("span","",["REQUEST_PENDING","REQUEST_UNCERTAIN"].includes(e?.code)?"继续查询":automaticTurn?"继续":"重试"));
  const transient=!!chatRetryState(e)||["REQUEST_PENDING","UPSTREAM_NETWORK","UPSTREAM_EMPTY","UPSTREAM_ERROR","FREE_FALLBACK_FAILED","RATE_LIMIT","UPSTREAM_RATE_LIMIT","MODEL_COOLDOWN","SITE_RATE_LIMIT","LIMIT_UNKNOWN","SHARED_QUOTA","CAPACITY"].includes(e?.code);
  const cloudflareQuota=e?.code==="QUOTA"&&requestModel?.startsWith("@cf/")&&fixedPersonalCatalogKind(S.savedProviders[requestProvider])==="cloudflare";
   const cause=cloudflareQuota?"Cloudflare 免费额度暂不可用。原消息已保留":submittedMode==="text"&&requestChatMode!=="auto"?(requestProvider==="site-aether"||requestProvider==="site-gemini"&&e?.code==="GEMINI_PRECONDITION"?humanError(e):providerLabel(requestProvider)+" · "+humanError(e)):humanError(e);const retained=nativeAnalysis||attached.length?"原图与消息已保留":"消息已保留";
 const autoReplyUnavailable=automaticTurn&&!isImageMessage&&!workTurn&&["SAVED_RETRYABLE","UPSTREAM_NETWORK","UPSTREAM_EMPTY","UPSTREAM_ERROR","FREE_FALLBACK_FAILED","MODEL_COOLDOWN","AUTH","BILLING","BILLING_LIMIT","QUOTA","RATE_LIMIT","LIMIT_UNKNOWN","SHARED_QUOTA","UPSTREAM_CONCURRENCY","ACCESS","CAPACITY","MODEL_RETIRED","MODEL_UNAVAILABLE"].includes(e?.code);
 const detail=e?.code==="REQUEST_UNCERTAIN"?"原请求结果未确认，请核对聊天记录":e?.code==="REQUEST_PENDING"?"原请求尚未确认，点击继续查询":autoReplyUnavailable?(nativeAnalysis||attached.length?"这次没收到回复，原消息和附件已保留。":"这次没收到回复，原消息已保留。"):cloudflareQuota?cause:(automaticTurn||transient)?chatRetainedError(cause,retained):cause;
  if(isImageMessage){status.append(node("span","",detail),retry);setPortraitState(loading,"idle")}else status.append(node("span","",streamedContent.trim()?(automaticTurn?"已保留当前内容":"回复中断，已保留收到的内容"):detail),retry);
  bubble.append(status);if(cloudflareQuota||!automaticTurn)status.title=providerLabel(requestProvider)+" · "+requestModel+" · "+humanError(e);flashError("");
 }
 finally{stopPersonalImageWait?.();stopWorkAnimation(workRun);stopPersonalVideoWait?.();finishComposerRun(composerRun);if(imageTimer!==null)window.clearInterval(imageTimer);releaseReadingSpace?.();if(voiceSession.active&&voiceSession.resumePending)voiceAutoNext()}
}
// Keep confirmed failures scoped to the current account, provider and exact model.
const unavailableChatModels=new Map();
const chatModelKey=(provider,model)=>String(S.user?.id||"")+"\0"+provider+"\0"+model;
function noteSiteGeminiPrecondition(provider,model,error){
 if(provider!=="site-gemini"||error?.upstreamStatus!==402||!Number.isSafeInteger(error.cooldownUntil)||error.cooldownUntil<=Date.now())return false;
 unavailableChatModels.set(chatModelKey(provider,model),{code:"GEMINI_BILLING_BLOCK",message:"Google 拒绝本次 Gemini 请求（402），目前暂停调用；不会转为付费。",until:error.cooldownUntil});
 return true;
}
let modelHistoryOwner=null,modelHistoryRecords={},modelHistoryLoaded=false,modelHistoryPending=null;
function modelHistoryStorage(owner){return "aigzt:model-health:v1:"+owner}
function ensureModelHistory(){
 const owner=String(S.user?.id||"");
 if(owner===modelHistoryOwner)return;
 modelHistoryOwner=owner;modelHistoryRecords={};modelHistoryLoaded=false;modelHistoryPending=null;
 if(owner){try{const saved=JSON.parse(localStorage.getItem(modelHistoryStorage(owner))||"{}");if(saved&&typeof saved==="object"&&!Array.isArray(saved))modelHistoryRecords=saved}catch{}}
}
function modelHistoryKey(provider,model){return provider+"\0"+model}
function saveModelHistory(){
 if(!modelHistoryOwner)return;
 const entries=Object.entries(modelHistoryRecords);const successes=entries.filter(([,v])=>v.success).sort((a,b)=>b[1].success-a[1].success).slice(0,40);const failures=entries.filter(([,v])=>!v.success).sort((a,b)=>(b[1].failure||0)-(a[1].failure||0)).slice(0,120);const rows=[...successes,...failures];
 modelHistoryRecords=Object.fromEntries(rows);
 try{localStorage.setItem(modelHistoryStorage(modelHistoryOwner),JSON.stringify(modelHistoryRecords))}catch{}
}
function recordModelOutcome(provider,model,success,code="",at=Date.now(),legacy=false,event=null){
 ensureModelHistory();if(!modelHistoryOwner||!provider||!model)return;
 const key=modelHistoryKey(provider,model),row=modelHistoryRecords[key]||{};
 if(success){
  if(at>(row.success||0)){row.success=at;row.legacy=legacy}
  const visionAt=event?.vision===true?at:event?.visionAt;
  if(Number.isSafeInteger(visionAt)&&visionAt>0&&visionAt<=(row.success||0)&&visionAt>(row.visionAt||0))row.visionAt=visionAt;
 }else{
  if(at>(row.failure||0)){row.failure=at;row.code=code}
  if(event?.rateLimited===true&&at>=(row.upstreamRateAt||0)){
   row.upstreamRateAt=at;row.providerRetryAt=event.providerRetryAt||null;
  }
 }
 modelHistoryRecords[key]=row;saveModelHistory();
}
function modelHealth(provider,model,now=Date.now()){
 ensureModelHistory();
 const r=modelHistoryRecords[modelHistoryKey(provider,model)]||{};
 const failed=(r.failure||0)>(r.success||0);
 const ttl=["BILLING","BILLING_LIMIT","QUOTA","AUTH","ACCESS","CONSENT_REQUIRED"].includes(r.code)?6*3600000:15*60000;
 const upstreamRateAt=r.upstreamRateAt||0;
 // Without a provider recovery hint this is only a short-lived ordering signal, never a block or a displayed reset time.
 const rateLimited=upstreamRateAt>(r.success||0)&&upstreamRateAt<=now&&
  (Number.isSafeInteger(r.providerRetryAt)&&r.providerRetryAt>upstreamRateAt?now<r.providerRetryAt:now-upstreamRateAt<15*60000);
 return {success:!failed&&!!r.success,recentFailure:failed&&now-r.failure<ttl,last:r.success||0,legacy:!!r.legacy,visionAt:r.visionAt||0,rateLimited};
}
async function loadModelHistory(){
 ensureModelHistory();const owner=modelHistoryOwner;if(!owner||modelHistoryLoaded)return;if(modelHistoryPending)return modelHistoryPending.catch(()=>null);
 const pending=api("/api/model-history");modelHistoryPending=pending;
 try{const data=await pending;if(modelHistoryOwner!==owner||String(S.user?.id||"")!==owner)return;
  for(const r of data.models||[])if(typeof r.provider==="string"&&typeof r.model==="string"&&Number.isFinite(r.at))recordModelOutcome(r.provider,r.model,true,"",r.at,r.legacy!==false,{visionAt:r.visionAt});
  modelHistoryLoaded=true;if($("modelDialog").open)renderModels();renderQuickModels();
 }catch{/* The local success history remains available if the bounded legacy read fails. */}
 finally{if(modelHistoryPending===pending)modelHistoryPending=null}
}
// Product tier is a transparent estimate, not a cross-vendor benchmark. Do not infer capability from price.
function modelCapability(m){
 const id=String(m.id||"").toLowerCase().replace(/:free$/,"").replace(/-\d{4}-\d{2}-\d{2}$/,"");
 const name=id.split("/").pop()||id;
 if(m.type!=="text"||id==="free:auto"||id==="openrouter/free")return {score:0,label:""};
 if(/\b(?:embedding|rerank|moderation|whisper|tts)\b/.test(name))return {score:0,label:""};
 if(/(?:^|[-_.])(?:nano|tiny|lite|1b|2b|3b|4b|7b|8b)(?:$|[-_.])/.test(name))return {score:1,label:"轻量"};
 if(/(?:^|[-_.])(?:mini|flash|haiku|small|fast|turbo)(?:$|[-_.])/.test(name))return {score:2,label:"轻快"};
 if(/(?:^|[-_.])(?:pro|opus|ultra|flagship|reasoner|thinking|reasoning|astra|max|r1)(?:$|[-_.])/.test(name)||/^o[134](?:$|-)/.test(name))return {score:4,label:"高阶"};
 if(/^(?:gpt-[56](?:[.-]|$)|claude-(?:sonnet|[45])|gemini-[23]|grok-[345]|deepseek-(?:v[34]|r1)|qwen[345]|glm-[45]|kimi-k[23]|minimax-m[23]|mimo-v[23])/.test(name))return {score:3,label:"主流"};
 return {score:0,label:"未评级"};
}
function modelSortGroup({blocked,recentFailure,success,ready,freeAuto}){
 if(blocked||recentFailure)return 4;
 if(success&&ready)return 0;
 if(freeAuto)return 1;
 if(ready)return 2;
 return 3;
}
function modelOrdering(m){
 const p=modelRoute(m),health=modelHealth(p,m.id),ready=p==="free"||m.builtinVideo||connected(p)&&(isFreeModel(p,m.id)||S.savedProviders[p]?.consent===true);
 const blocked=!!unavailableChatModel(p,m.id);
 return {group:modelSortGroup({blocked,recentFailure:health.recentFailure,success:health.success,ready,freeAuto:p==="free"}),health,tier:modelCapability(m),ready};
}
function unavailableChatModel(provider,model){
 const entry=unavailableChatModels.get(chatModelKey(provider,model));
 if(!entry)return null;
 if(entry.code==="GEMINI_BILLING_BLOCK"){
  if(entry.until>Date.now())return entry;
  unavailableChatModels.delete(chatModelKey(provider,model));return null;
 }
 // A past per-request error must not lock the picker for fifteen minutes.
 return entry.code==="MODEL_RETIRED"?entry:null;
}
let catalogRefreshAt=0,catalogRefreshPromise=null;
const providerCatalogRefresh=new Map();
async function refreshConnectedModelCatalog(provider,allowFixed=false){
 if(!S.user?.id||!S.savedProviders[provider]||VIDEO_ONLY_PROVIDERS.has(provider)||provider==="free")return;
 const saved=S.savedProviders[provider],fixed=fixedPersonalCatalogKind(saved);
 if(customProviderId(provider)&&(!fixed||!allowFixed))return;
 const owner=S.user.id,key=owner+"\0"+(fixed?saved.baseUrl:provider)+"\0"+(fixed?saved.updatedAt:""),old=providerCatalogRefresh.get(key);
 if(old?.pending)return old.pending;
 if(old&&Date.now()-old.at<15*60000)return old.result;
 const entry={at:Date.now(),pending:null,result:null};providerCatalogRefresh.set(key,entry);
 entry.pending=(async()=>{
  try{
   const data=fixed?await api("/api/connections/custom",{owner,provider,revision:saved.updatedAt,action:"models",baseUrl:saved.baseUrl,protocol:saved.protocol,catalogAll:true},15000):await api("/api/connections/"+provider+"/models",{});
   if(S.user?.id!==owner||S.savedProviders[provider]?.updatedAt!==saved.updatedAt||!Array.isArray(data.models)||!data.models.length||!fixed&&!data.verified)return;
   const models=fixed?[...new Set([...data.models,saved.model,...(fixed==="cloudflare"?Object.keys(CF_IMAGE_TIERS):[])])].filter(id=>typeof id==="string"&&id&&!(fixed==="cloudflare"&&CF_PAID_ONLY_MODELS.has(id))&&(!Object.values(S.savedProviders).some(x=>x.provider!==provider&&x.baseUrl===saved.baseUrl&&x.model===id)||id===saved.model)).map(id=>({id,name:cloudflareCatalogImage(provider,id)?CF_IMAGE_TIERS[id].label:id,type:cloudflareCatalogImage(provider,id)?"image":"text",outputImages:cloudflareCatalogImage(provider,id),author:saved.name,custom:true,catalogOnly:id!==saved.model})):data.models;
   S.connected[provider]=models;
   for(const model of models){const k=chatModelKey(provider,model.id);const blocked=unavailableChatModels.get(k);if(blocked?.code==="MODEL_UNAVAILABLE")unavailableChatModels.delete(k)}
   refreshSourceChips();if($("modelDialog").open)renderModels();
   entry.result={partial:data.partial===true};return entry.result;
  }catch(e){entry.result={error:humanError(e)};if(e?.code==="AUTH"&&fixed!=="cloudflare"&&S.user?.id===owner&&S.savedProviders[provider]){S.savedProviders[provider].verified=false;if($("modelDialog").open)renderModels();if(providerAuthorizationOpen()&&$("keyProvider").value===provider&&!$("personalKey").value){refreshKeyPanel();$("keyStatus").textContent=humanError(e)}}}
  finally{entry.pending=null}
  return entry.result;
 })();
 return entry.pending;
}
const PUBLIC_MODEL_CACHE="aigzt:public-model-catalog:v3";
let catalogError="",catalogCacheLoaded=false;
function validCatalogRows(rows){return Array.isArray(rows)?rows.filter(m=>m&&typeof m.id==="string"&&m.id.length>0&&typeof m.provider==="string"&&typeof m.type==="string"):[]}
function applyPublicCatalog(d){
 S.siteGeminiModels=(Array.isArray(d.siteGeminiModels)?d.siteGeminiModels:[d.siteModel]).filter(row=>row?.provider==="site-gemini"&&typeof row.id==="string"&&row.siteProvided===true&&row.free===true);
 S.siteModel=S.siteGeminiModels[0]||null;S.siteGeminiAuto=d.siteGeminiAuto===true;
 S.siteKadoModels=validCatalogRows(d.siteKadoModels).filter(m=>m.provider==="site-kado"&&dedicatedFreeChoice(m.provider,m.id)&&m.siteProvided===true&&m.free===true);
 S.siteGrexModels=validCatalogRows(d.siteGrexModels).filter(m=>m.provider==="site-grex"&&dedicatedFreeChoice(m.provider,m.id)&&m.siteProvided===true&&m.free===true);
 S.siteOvhModels=validCatalogRows(d.siteOvhModels).filter(m=>m.provider==="site-ovh"&&dedicatedFreeChoice(m.provider,m.id)&&m.siteProvided===true&&m.free===true);
 S.siteAetherModels=validCatalogRows(d.siteAetherModels).filter(m=>m.provider==="site-aether"&&dedicatedFreeChoice(m.provider,m.id)&&m.siteProvided===true&&m.free===true);
 S.siteAionModels=validCatalogRows(d.siteAionModels).filter(m=>m.provider==="site-aion"&&dedicatedFreeChoice(m.provider,m.id)&&m.siteProvided===true&&m.free===true);
 S.siteZaiModels=validCatalogRows(d.siteZaiModels).filter(m=>m.provider==="site-zai"&&dedicatedFreeChoice(m.provider,m.id)&&m.siteProvided===true&&m.free===true);
 const routes=validCatalogRows(d.freeModels).filter(m=>m.type!=="image"&&!m.id.startsWith("free:image/"));if(routes.length){S.freeModels=routes.map(m=>({...m,provider:"free"}));if(routes.some(m=>m.autoRoute))S.sharedFreeModels=validCatalogRows(d.sharedFreeModels).filter(m=>m.shared&&m.free&&m.provider==="free");}
 const tier=validCatalogRows(d.freeTierModels).filter(m=>m.freeTier===true&&m.requiresPersonalKey===true&&["groq","gemini"].includes(m.provider)&&m.type==="text");if(tier.length)S.freeTierModels=tier;
 const rows=validCatalogRows(d.models);
 if(!d.catalogError&&rows.length){
  S.remoteModels=rows.map(m=>({...m,author:m.provider,provider:"openrouter"}));
  S.sharedFreeModels=validCatalogRows(d.sharedFreeModels).filter(m=>m.shared===true&&m.free===true&&m.provider==="free"&&m.id.startsWith("free:or/"));
  S.loadedCatalog=true;return true;
 }
 return false;
}
function restorePublicCatalog(){
 if(catalogCacheLoaded)return;catalogCacheLoaded=true;
 try{const cache=JSON.parse(localStorage.getItem(PUBLIC_MODEL_CACHE)||"null");if(cache?.at&&Date.now()-cache.at<7*86400000&&applyPublicCatalog(cache.data||{}))catalogError="正在更新上次目录"}catch{}
}
function storePublicCatalog(d){
 const allowed=["id","provider","type","name","free","freeTier","requiresPersonalKey","shared","sharedModel","context","maxCompletion","inputPrice","outputPrice","availableWith","zeroText","zeroImage","inputImages","inputFiles","outputImages","outputText","description","note","reasoning","vision","siteProvided"];
 const clean=rows=>validCatalogRows(rows).filter(m=>!m.autoRoute).map(m=>Object.fromEntries(allowed.filter(k=>["string","number","boolean"].includes(typeof m[k])).map(k=>[k,m[k]])));
 try{localStorage.removeItem("aigzt:public-model-catalog:v2");localStorage.setItem(PUBLIC_MODEL_CACHE,JSON.stringify({at:Date.now(),data:{freeModels:clean(d.freeModels),freeTierModels:clean(d.freeTierModels),sharedFreeModels:clean(d.sharedFreeModels),models:clean(d.models)}}))}catch{}
}
async function loadCatalog(force=false){
 restorePublicCatalog();
 if(catalogRefreshPromise)return catalogRefreshPromise;
 if(!force&&S.loadedCatalog&&!catalogError&&Date.now()-catalogRefreshAt<15*60000)return;
 catalogRefreshAt=Date.now();
 catalogRefreshPromise=(async()=>{
  try{
   const d=await api("/api/models",undefined,25000);
   if(applyPublicCatalog(d)){catalogError="";storePublicCatalog(d)}
   else catalogError=d.catalogError||"模型目录暂未返回完整数据";
   if(selectedChatMode==="free"&&!freeModeChoosing&&!S.busy){
    const current={provider:S.provider,model:S.model};
    const candidate=dedicatedFreeCandidate(current.model?current:modeCandidate("free"));
    if((candidate?.provider||"")!==current.provider||(candidate?.model||"")!==current.model){pinDedicatedFreeModel(candidate);updateModelTitle()}
   }
  }catch(e){catalogError=humanError(e)}
  finally{catalogRefreshPromise=null;if($("modelDialog").open)renderModels()}
 })();
 return catalogRefreshPromise;
}
// Public catalog ownership is independent of the API gateway used to invoke the model.
const CHINA_MODEL_GROUPS=[
 {id:"qwen",name:"阿里千问",api:"qwen",authors:["qwen","alibaba"]},
 {id:"deepseek",name:"DeepSeek",api:"deepseek",authors:["deepseek"]},
 {id:"zhipu",name:"智谱 GLM",api:"zhipu",authors:["z-ai","zhipu","zhipuai"]},
 {id:"kimi",name:"Kimi 月之暗面",api:"kimi",authors:["moonshotai","moonshot"]},
 {id:"minimax",name:"MiniMax",api:"minimax",authors:["minimax"]},
 {id:"doubao",name:"字节豆包",api:"doubao",authors:["bytedance-seed","bytedance"]},
 {id:"qianfan",name:"百度文心",api:"qianfan",authors:["baidu"]},
 {id:"hunyuan",name:"腾讯混元",api:"hunyuan",authors:["tencent"]},
 {id:"stepfun",name:"阶跃星辰",api:"stepfun",authors:["stepfun"]},
 {id:"xiaomi",name:"小米 MiMo",api:"xiaomi",authors:["xiaomi"]},
 {id:"longcat",name:"美团 LongCat",api:"longcat",authors:["meituan"]},
 {id:"baichuan",name:"百川智能",api:"baichuan",authors:["baichuan"]},
 {id:"kwaipilot",name:"快手 KAT",authors:["kwaipilot","kuaishou"]},
 {id:"opengvlab",name:"上海 AI Lab",authors:["opengvlab"]},
 {id:"yi",name:"零一万物 Yi",authors:["01-ai","01ai"]},
 {id:"iflytek",name:"讯飞星火",api:"iflytek",authors:["iflytek"]},
 {id:"sensetime",name:"商汤 SenseNova",api:"sensetime",authors:["sensetime","sensenova"]},
 {id:"siliconflow",name:"硅基流动",api:"siliconflow",authors:[]}
];
function domesticGroupFor(m){
 const author=String(m.author||m.sharedModel||m.id||"").toLowerCase().split("/")[0];
 const provider=String(m.provider||"").toLowerCase();
 return CHINA_MODEL_GROUPS.find(group=>group.authors.includes(author)||group.api===provider)||null;
}
const RUSSIAN_MODEL_GROUPS=[{id:"yandex",name:"Yandex AI Studio",aliases:/yandex|alice[-_ ]?ai|алиса|яндекс/i},{id:"gigachat",name:"Sber · GigaChat",aliases:/giga[-_ ]?chat|sber|сбер/i},{id:"novai",name:"NovaAI",aliases:/novai|nova[-_ ]?ai/i}];
function russianGroupFor(m){
 const identity=[m.id,m.name,m.author,m.provider].filter(Boolean).join(" ");
 return RUSSIAN_MODEL_GROUPS.find(g=>m.provider===g.id||g.aliases.test(identity))||null;
}
const FAMILY_CONNECTIONS={gpt:[["openai","OpenAI"]],claude:[["claude","Claude"]],grok:[["grok","Grok"]],gemini:[["gemini","Gemini"]],qwen:[["qwen","千问"]],deepseek:[["deepseek","DeepSeek"]],kimi:[["kimi","Kimi"]],novai:[["novai","NovaAI"]]};
function allModels(){
 const index=new Map(),key=m=>m.provider+"\0"+m.id;
 const shared=S.sharedFreeModels||[],sharedIds=new Set(shared.map(m=>m.sharedModel));
 const remote=S.remoteModels.filter(m=>!sharedIds.has(m.id)||Boolean(S.savedProviders?.openrouter));
 for(const m of [...S.freeModels,...(S.siteGeminiModels||[]),...(S.siteZaiModels||[]),...(S.siteAionModels||[]),...(S.siteOvhModels||[]),...(S.siteAetherModels||[]),...(S.siteGrexModels||[]),...(S.siteKadoModels||[]),...shared,...remote,...S.freeTierModels,{provider:"replicate",id:"comfyui/any-comfyui-workflow",name:"ComfyUI · Replicate",type:"image",free:false,ownKey:true,requiresPersonalKey:true}])if(!index.has(key(m)))index.set(key(m),m);
 for(const [provider,stored] of Object.entries(S.savedProviders)){
  const id=stored.model,k=provider+"\0"+id;
  if(stored.personalHfImage||!id||index.has(k)||S.connected[provider]?.some(m=>m.id===id))continue;
  index.set(k,{id,name:id,provider,type:provider==="replicate"?"image":/(?:^|[\/_-])whisper(?:$|[\/_-])/i.test(id)?"audio":"text",ownKey:true,free:false});
 }
 for(const [provider,items] of Object.entries(S.connected)){
  if(S.savedProviders[provider]?.personalHfImage)continue;
  for(const x of items){
   if(!x.id)continue;const k=provider+"\0"+x.id,old=index.get(k);
   if(old?.freeTier){index.set(k,{...old,...x,id:x.id,name:x.name||old.name,provider,type:x.type||old.type,free:false,freeTier:true,ownKey:true,requiresPersonalKey:true,availableWith:undefined});continue}
   if(!old)index.set(k,{...x,id:x.id,name:x.name||x.id,provider,type:x.type||"text",free:!!x.free,ownKey:true,availableWith:undefined});
  }
 }
 // Keep documented image options and previously saved Cloudflare favorites usable through
 // the existing account even before its text directory has loaded. No new bindings.
 const cloudflareAccounts=new Map();
 for(const [provider,saved] of Object.entries(S.savedProviders)){
  if(fixedPersonalCatalogKind(saved)!=="cloudflare")continue;
  if(!cloudflareAccounts.has(saved.baseUrl))cloudflareAccounts.set(saved.baseUrl,{provider,saved});
 }
 for(const [baseUrl,{provider,saved}] of cloudflareAccounts){
  for(const [id,tier] of Object.entries(CF_IMAGE_TIERS)){
   const existing=[...index.values()].some(m=>m.id===id&&m.outputImages&&S.savedProviders[m.provider]?.baseUrl===baseUrl);
   if(!existing)index.set(provider+"\0"+id,{id,name:tier.label,provider,type:"image",outputImages:true,author:saved.name,custom:true,ownKey:true,free:false,catalogOnly:saved.model!==id});
  }
 }
 for(const entry of readFavorites("models")){
  const m=entry.model,provider=m?.provider,id=m?.id,saved=S.savedProviders[provider];
  if(fixedPersonalCatalogKind(saved)!=="cloudflare"||typeof id!=="string"||!id.startsWith("@cf/")||/-batch$/i.test(id)||cloudflarePaidOnly(provider,id)||index.has(provider+"\0"+id))continue;
  const image=cloudflareCatalogImage(provider,id);
  if(!image&&m.type!=="text")continue;
  index.set(provider+"\0"+id,{...m,provider,id,name:image?CF_IMAGE_TIERS[id].label:m.name||id,type:image?"image":"text",outputImages:image,custom:true,ownKey:true,free:false,catalogOnly:saved.model!==id});
 }
 return [...index.values()].filter(m=>m.type!=="video"&&!retiredVideoModel(m.provider,m.id)&&!cloudflarePaidOnly(m.provider,m.id)&&!groqModerationModel(modelRoute(m),m.id));
}
function hasFreeAccess(m){return m.free===true||m.freeTier===true}
function modelCatalogScope(m){const route=modelRoute(m);return route==="free"?"auto":dedicatedFreeChoice(route,m.id)?"free":"personal"}
function catalogModeRestriction(m){const mode=modelCatalogScope(m);return mode===(composerCatalogMode||selectedChatMode)?"":mode==="auto"?"自动模式":mode==="free"?"自由模式":"个人模式"}
function modelMatches(m,favoriteRank=null){
 if(personalHfImageSelected(modelRoute(m),m.id))return false;
 if(modelRoute(m)==="free"&&(m.type==="image"||m.id.startsWith("free:image/")))return false;
 if(cloudflarePaidOnly(modelRoute(m),m.id)||groqModerationModel(modelRoute(m),m.id))return false;
 if(m.type==="video"||retiredVideoModel(m.provider,m.id)||catalogModeRestriction(m))return false;
 const route=modelRoute(m);
 const query=S.query.trim().toLowerCase();
 const owner=domesticGroupFor(m),russian=russianGroupFor(m);const t=(m.name+" "+m.id+" "+m.provider+" "+(m.autoService||"")+" "+(m.sharedModel||"")+" "+(m.author||"")+" "+(m.description||"")+" "+(owner?.name||"")+" "+(russian?russian.name+" 俄罗斯":"")).toLowerCase();
 if(query&&!t.includes(query))return false;
 if(S.source.startsWith("family:")){
  const family=S.source.slice(7),id=(m.id+" "+m.name).toLowerCase();
  const re={gpt:/gpt|openai\/|\bo[1-9]-/,claude:/claude|anthropic/,
   grok:/grok|x-ai\/|xai\//,gemini:/gemini|google\//,qwen:/qwen|alibaba|tongyi/,
   novai:/novai|nova-ai|novaiapi/,deepseek:/deepseek/,kimi:/kimi|moonshot/,llama:/\bllama\b|meta-llama/,
   russian:/yandex|gigachat|giga-chat|sber|alice-ai|\.su\//};
  const groupMatch=family==="china"&&Boolean(owner)
   ||family.startsWith("cn:")&&owner?.id===family.slice(3)
   ||family==="russian"&&Boolean(russian)
   ||family.startsWith("ru:")&&russian?.id===family.slice(3)
   ||family==="international"&&!owner&&!russian&&["openrouter","openai","claude","grok","gemini","groq","cerebras","novai_pro"].includes(m.provider)
   ||Boolean(FAMILY_CONNECTIONS[family]?.some(([provider])=>m.provider===provider))
   ||re[family]?.test(id+" "+(m.author||""));
  if(!groupMatch)return false;
 }else if(S.source.startsWith("vendor:")){if(hallModelVendor(m)?.key!==S.source.slice(7))return false}
 else if(S.source==="favorites"){if(!(favoriteRank?favoriteRank.has(modelFavoriteKey(m)):readFavorites("models").some(x=>x.key===modelFavoriteKey(m))))return false}
 else if(S.source==="recent"||S.source==="connected"){if(!modelStatusMatches(modelListStatus(m),S.source))return false}
 else if(S.source.startsWith("auto-service:")){if((m.autoService||(m.shared?"openrouter":""))!==S.source.slice(13))return false}
 else if(S.source.startsWith("route:")){if(providerRoute(modelRoute(m))!==S.source.slice(6))return false}
 else if(S.source==="free"){if(!hasFreeAccess(m))return false}
 else if(S.source!=="all"&&modelRoute(m)!==S.source)return false;
 if(S.filter==="free"&&!hasFreeAccess(m))return false;
 if(S.filter==="text"&&m.type!=="text")return false;
 if(S.filter==="image"&&m.type!=="image"&&!m.outputImages)return false;
 if(S.filter==="audio"&&m.type!=="audio")return false;
 if(S.filter==="reasoning"&&!modelSkills(m).includes("推理"))return false;
 
 if(S.filter==="code"&&!/cod(e|er|ing)|deepseek|qwen|gpt|claude|gemini|glm|devstral|starcoder/i.test(t))return false;
 return true;
}
function modelIsSelected(m){
 if(m.provider==="replicate")return S.composerMode==="image"&&selectedImageProvider==="replicate";
 const via=m.availableWith==="openrouter-key"?"openrouter":m.provider;
 if(m.type==="video")return false;
 return !freeModeChoosing&&S.composerMode==="text"&&(m.type==="text"||m.outputImages)&&S.provider===via&&S.model===m.id;
}
function modelSkills(item){const skills=[];if(item.type==="text"&&!item.visionOnly)skills.push("对话");if(item.reasoning===true||item.reasoning_supported===true||/(?:gpt-oss|deepseek-r1|thinking|reasoner|nemotron)/i.test(item.id))skills.push("推理");if(!item.imageEdit&&(item.inputImages===true||item.provider==="gemini"&&item.id==="gemma-4-26b-a4b-it"||item.custom===true&&modelAcceptsNativeImage(item.provider,item.id,item)))skills.push("识图");if(item.imageEdit)skills.push(item.singleReference?"单图编辑":"多图编辑");if(item.inputFiles===true)skills.push("文档");if(item.outputImages===true||item.type==="image")skills.push("作图");if(item.type==="audio")skills.push(/voiceclone/i.test(item.id)?"声音克隆":/voicedesign/i.test(item.id)?"音色设计":/asr|whisper|transcrib/i.test(item.id)?"语音转文字":/tts|speech/i.test(item.id)?"文字转语音":"语音");if(item.type==="text")skills.push("编程");return [...new Set(skills)]}
function hallModelStatusLabel(status,rank,blocked){
 if(blocked)return "不可用";
 if(rank.health.recentFailure)return "近期异常";
 if(status.linked&&!status.usedAt)return "已绑定 · 未验证模型";
 return status.label||"未验证";
}
function modelDetail(root,item,via,price,rank,verified,saved,blocked){root.replaceChildren();const heading=node("div","model-detail-heading");heading.append(modelLogo(item),node("strong","",item.name||item.id));root.append(heading);const fields=[["模型 ID",item.sharedModel||item.id],["服务商",via==="free"?autoServiceLabel(item):providerLabel(via)],["接入方式",via==="free"?"平台自动调度":providerRouteLabel(via)],["额度属性",price],["连接状态",hallModelStatusLabel(modelListStatus(item),rank,blocked)],["支持能力",modelSkills(item).join(" · ")||"待核实"],["上下文长度",item.contextLength??item.context_length??item.context??"未提供"],["最大输出",item.maxOutputTokens??item.max_completion_tokens??"未提供"],["输入价格",item.inputPrice??"未提供"],["输出价格",item.outputPrice??"未提供"],["历史状态",blocked?"不可用":rank.health.recentFailure?"近期异常":rank.health.last?"已成功使用":"未记录"],["能力评级",rank.tier.label||"未提供"]];for(const [label,value] of fields){if(value==="")continue;const row=node("div","model-detail-field");row.append(node("span","",label),node("span","",String(value)));root.append(row)}root.append(node("p","small-note","编程：文本代码辅助，不代表执行代码。"));const links=modelProviderDashboard(via);if(links)root.append(links);}
function customProviderId(provider){return /^custom-[a-f0-9]{28}$/.test(provider)}
function rememberCustomConnection(target,item){
 const old=S.savedProviders?.[item.provider];
 const sameBinding=old?.updatedAt===item.updatedAt&&old?.baseUrl===item.baseUrl&&old?.model===item.model;
 const catalog=item.baseUrl==="https://api.xkiro.com/v1"&&!item.catalog?.length
  ?(sameBinding&&old?.catalog?.length?old.catalog:undefined):item.catalog;
 target[item.provider]={...item,catalog,model:item.model||"",consent:true,verified:true};
 if(Array.isArray(catalog)){
  S.connected[item.provider]=catalog.map(m=>({id:m.id,name:m.name||m.id,type:"text",free:m.free===true,inputImages:m.inputImages===true,reasoning:m.reasoning===true,author:item.name,custom:true,catalogOnly:m.id!==item.model}));
  return;
 }
 if(!Array.isArray(old?.catalog)&&old?.updatedAt===item.updatedAt&&old?.baseUrl===item.baseUrl&&S.connected[item.provider]?.length)return;
 S.connected[item.provider]=[{id:item.model,name:item.mediaKind?item.model:item.personalHfImage?"Z-Image Turbo · 个人作图":item.outputImages?CF_IMAGE_TIERS[item.model]?.label||item.model:item.model,type:item.mediaKind==="video"?"video":item.outputImages?"image":"text",outputImages:item.outputImages===true,inputImages:item.inputImages===true,free:item.personalHfImage===true,author:item.name,custom:true}];
}
function closeCustomModelEditor(){
 const root=$("customModelEditor");if(!root)return;
 root.replaceChildren();delete root.dataset.editing;root.hidden=true;
 syncModelHallView();
}
function renderCustomModelEditor(scope){
 if(scope!=="personal"&&!$("customModelEditor").hidden)closeCustomModelEditor();
}
function resetFixedProviderPanel(){
 const root=$("keyFixedProviderEditor");if(!root)return;
 root.replaceChildren();delete root.dataset.editing;root.hidden=true;$("keyForm").hidden=true;
}
function openPersonalHfImageEditor(item,root){
 const owner=S.user?.id;
 if(!owner){root.replaceChildren(node("p","hint","请先登录 AIGZT，再绑定个人作图。"));return}
 root.replaceChildren();root.dataset.editing=item?.provider||"new";
 const form=node("form","custom-model-form"),actions=node("div","custom-model-actions");
 const label=node("label","","Hugging Face 密钥"),key=node("input");key.type="password";key.autocomplete="new-password";key.spellcheck=false;key.autocapitalize="none";key.placeholder=item?"留空保留原密钥":"粘贴你的 Hugging Face 密钥";key.setAttribute("autocorrect","off");label.append(key);
 const status=node("p","hint");status.setAttribute("role","status");
 const save=node("button","primary",item?"验证并保存":"验证并绑定");save.type="submit";
 const cancel=node("button","outline","取消");cancel.type="button";
 const remove=item?node("button","outline","解除绑定"):null;
 actions.append(save,cancel);if(remove){remove.type="button";actions.append(remove)}
 form.append(label,taskPlatformLink(HUGGING_FACE_TOKEN_URL,"获取密钥"),actions,status);root.append(form);
 const current=()=>S.user?.id===owner&&form.isConnected&&!root.hidden;
 const close=()=>{key.value="";if(root.id==="keyFixedProviderEditor"){resetFixedProviderPanel();collapseProviderEditor();renderProviderDirectory()}else{closeCustomModelEditor();renderCustomModelEditor("personal")}};
 cancel.onclick=close;
 let busy=false;
 const send=async action=>{
  if(!current()||busy)return;
  const supplied=key.value.trim();
  if(action==="save"&&!supplied&&!item){status.textContent="输入框是空的，请粘贴完整密钥。";key.focus({preventScroll:true});return}
  busy=true;for(const el of form.elements)el.disabled=true;
  status.textContent=action==="delete"?"正在解除绑定…":"正在向 Hugging Face 验证密钥…";
  try{
   if(connectionsFlight?.owner===owner)await connectionsFlight.promise;
   if(!current())return;
   const res=await api("/api/connections/custom",{action,owner,provider:item?.provider,revision:item?.updatedAt,protocol:"hf-space",baseUrl:PERSONAL_HF_IMAGE_BASE,model:PERSONAL_HF_IMAGE_MODEL,capability:"image",confirmTest:true,apiKey:action==="save"?supplied:""},15000);
   if(S.user?.id!==owner)return;
   key.value="";
   zeroGpuView={owner,accounts:null,site:null,at:0,flight:null,error:false};
   if(res.connection){rememberCustomConnection(S.savedProviders,res.connection);unavailableChatModels.delete(chatModelKey(res.connection.provider,res.connection.model))}
   else if(item){delete S.savedProviders[item.provider];delete S.connected[item.provider];if(S.provider===item.provider)restoreSuccessfulMode("personal")}
   if(current()){
    close();
    const feedback=node("p","hint",action==="save"?"已绑定":"已解除绑定");
    feedback.setAttribute("role","status");
    if(root.id==="keyFixedProviderEditor")$("keyStatus").textContent=feedback.textContent;else root.append(feedback);
   }
   refreshSourceChips();updateComposerModel();if($("modelDialog").open)renderModels();
   renderZeroGpuQuota(zeroGpuView);void loadZeroGpuQuota(res.connection?.provider||"",true);
  }catch(e){if(current())status.textContent=humanError(e)}
  finally{busy=false;if(current())for(const el of form.elements)el.disabled=false}
 };
 form.onsubmit=e=>{e.preventDefault();void send("save")};
 if(remove)remove.onclick=()=>{if(remove.dataset.confirm!=="1"){remove.dataset.confirm="1";remove.textContent="确认解除";status.textContent="只解除这个账号的作图密钥，历史图片保留。";return}void send("delete")};
 revealModelHallField(key,true);
}
function selectSavedCustomForComposer(connection,owner,inProviderPanel,isCurrent){
 if(!isCurrent||S.user?.id!==owner||S.busy||!$("modelDialog").open||connection?.verified!==true||connection.custom!==true||connection.mediaKind||connection.personalHfImage)return false;
 const chosen=S.connected[connection.provider]?.find(row=>row.id===connection.model);
 if(!chosen||!(chosen.type==="text"||chosen.type==="image"&&chosen.outputImages===true))return false;
 composerCatalogMode="personal";
 setModel({...chosen,provider:connection.provider});
 // Respect the original selector and do not dismiss the editor on refusal.
 if(S.provider!==connection.provider||S.model!==connection.model||$("modelDialog").open)return false;
 if(inProviderPanel)closeProviderAuthorization();else closeCustomModelEditor();
 refreshSourceChips();invalidateUsageOverview(owner);
 $("prompt").focus({preventScroll:true});return true;
}
function openCustomModelEditor(item=null,deleteFirst=false,fixedPreset=null,root=$("customModelEditor")){
 if(item?.personalHfImage)return openPersonalHfImageEditor(item,root);

 const owner=S.user?.id,inProviderPanel=root.id==="keyFixedProviderEditor";
 if(root.hidden)return;
 if(!owner){if(inProviderPanel){resetFixedProviderPanel();$("keyStatus").textContent="请先登录，再添加个人模型。";return}const old=root.querySelector(".hint");if(!old)root.append(node("p","hint","请先登录，再添加个人模型。"));return}
 root.replaceChildren();root.dataset.editing=item?.provider||"new";
 const form=node("form","custom-model-form"),heading=node("strong","",item?"编辑模型":"添加模型"),fields=node("div","custom-model-fields"),actions=node("div","custom-model-actions");
 const status=node("p","hint");status.setAttribute("role","status");
 const field=(label,type,value,placeholder)=>{
  const labelEl=node("label","",label),input=node("input");input.type=type;input.value=value||"";input.placeholder=placeholder||"";labelEl.append(input);fields.append(labelEl);return input;
 };
 const cloudflareBase="https://api.cloudflare.com/client/v4/accounts/";
 const savedAccount=String(item?.baseUrl||"").match(/^https:\/\/api\.cloudflare\.com\/client\/v4\/accounts\/([a-f0-9]{32})\/ai\/v1$/)?.[1];
 const isCloudflare=fixedPreset===true||fixedPreset==="cloudflare"||Boolean(savedAccount);
 const isYou=fixedPreset==="you"||item?.baseUrl==="https://api.you.com/v1"&&item?.protocol==="openai";
 const isFixed=isCloudflare||isYou;
 // Reuse an explicitly identified verified connection only when it belongs to the same account.
 const reusableCloudflare=!item&&isCloudflare?Object.values(S.savedProviders||{}).filter(x=>x?.custom&&x.verified&&/^https:\/\/api\.cloudflare\.com\/client\/v4\/accounts\/[a-f0-9]{32}\/ai\/v1$/.test(x.baseUrl||"")):[];
 const reuse= new Set(reusableCloudflare.map(x=>x.baseUrl)).size===1?reusableCloudflare[0]:null;
 let name,url,protocol,account;
 if(isFixed){
  heading.textContent=isCloudflare?"Cloudflare Workers AI":"You.com";
  const official=node("a","outline",isCloudflare?"去 Cloudflare 获取密钥":"去 You.com 获取密钥"),mcp=node("a","outline","MCP 链接");
  official.href=isCloudflare?"https://dash.cloudflare.com/?to=%2F%3Aaccount%2Fai%2Fworkers-ai":"https://you.com/platform/api-keys";
  mcp.href=isCloudflare?"https://mcp.cloudflare.com/mcp":"https://api.you.com/mcp";
  for(const link of [official,mcp]){link.target="_blank";link.rel="noopener noreferrer"}
  if(!inProviderPanel)fields.append(official);
  fields.append(mcp);
  if(isCloudflare){
   fields.append(node("p","hint","在官方页面点 Use REST API，复制 Account ID 和 API Token。"));
   account=field("账号 ID","text",savedAccount||reuse?.baseUrl.slice(cloudflareBase.length,-6),"粘贴 Cloudflare Account ID");account.required=true;account.maxLength=32;account.pattern="[A-Fa-f0-9]{32}";account.autocapitalize="none";account.spellcheck=false;
  }
 }else{
  name=field("服务商名称","text",item?.name,"如 You.com");name.required=true;name.maxLength=64;
  url=field("API 地址","url",item?.baseUrl,"https://api.you.com/v1");url.required=true;url.maxLength=240;url.autocapitalize="none";url.spellcheck=false;
  const protocolLabel=node("label","","API 协议");protocol=node("select");
  for(const [id,title] of [["openai","OpenAI 兼容"],["anthropic","Anthropic Messages"],["hf-gradio-image","Hugging Face · 文生图"],["hf-gradio-edit","Hugging Face · 图生图"],["hf-gradio-video","Hugging Face · 视频"]]){const option=node("option","",title);option.value=id;protocol.append(option)}
  protocol.value=item?.protocol||"openai";protocolLabel.append(protocol);fields.append(protocolLabel);
 }
 const key=field("API Key","password","",item?"留空保留现有密钥":"输入该服务商的密钥");if(reuse)key.placeholder="已绑定此账号，留空复用密钥";key.autocomplete="new-password";key.maxLength=1500;key.autocapitalize="none";key.spellcheck=false;
 const select=node("select");select.setAttribute("aria-label","选择已获取的模型");
 const option=(label,value)=>{const o=node("option","",label);o.value=value;return o};
 let purpose=null,model;
 if(isCloudflare){const label=node("label","","用途");purpose=node("select");purpose.append(option("文字对话","text"),option("文生图","image"));purpose.value=item?.outputImages?"image":"text";label.append(purpose);fields.append(label)}
 if(isFixed){
  model={value:item?.model||""};const label=node("label","","选择模型");select.required=true;
  select.append(option("先点下方「获取模型」",""));if(model.value)select.append(option(model.value,model.value));select.value=model.value;label.append(select);fields.append(label);
 }else{
  model=field("模型 ID","text",item?.model,"可自动获取或手动填写");model.required=true;model.maxLength=160;model.autocapitalize="none";model.spellcheck=false;select.hidden=true;model.parentElement.append(select);
 }
 let mediaArgs=null,qwenPreset=null;
 const isMediaBinding=()=>protocol?.value.startsWith("hf-gradio-")===true;
 if(protocol){
  const tokenLink=taskPlatformLink(HUGGING_FACE_TOKEN_URL,"获取密钥");fields.append(tokenLink);
  const label=node("label","","Gradio API 参数"),input=node("textarea");
  input.rows=3;input.placeholder='["$prompt"]';input.setAttribute("aria-label","Gradio API 参数");label.append(input);fields.append(label);mediaArgs=input;
  const tip=node("p","hint","按 Space 的 API 文档填 JSON。可用 $prompt、$reference、$references、$gallery、$ratio。");fields.append(tip);
  qwenPreset=node("button","outline","填入 Qwen 改图");qwenPreset.type="button";fields.append(qwenPreset);
  qwenPreset.onclick=()=>{
   protocol.value="hf-gradio-edit";protocol.dispatchEvent(new Event("change"));
   name.value="Hugging Face";url.value="https://qwen-qwen-image-edit-2511.hf.space/gradio_api/call/infer";
   model.value="Qwen-Image-Edit-2511";input.value=JSON.stringify(["$gallery","$prompt",0,true,4,28,256,256,false]);
  };
  const show=()=>{label.hidden=tip.hidden=tokenLink.hidden=!isMediaBinding();input.required=isMediaBinding()&&!item;key.required=isMediaBinding()&&!item;if(isMediaBinding()){url.placeholder="https://名称.hf.space/gradio_api/call/接口名";key.placeholder=item?"留空保留现有密钥":"输入自己的 Hugging Face 密钥"}};
  protocol.addEventListener("change",show);show();
 }
 select.onchange=()=>{if(isFixed||select.value)model.value=select.value};
 const invalidate=()=>{select.replaceChildren();if(isFixed){model.value="";select.append(option("先点下方「获取模型」",""));select.value=""}else select.hidden=true};
 purpose?.addEventListener("change",invalidate);(account||url)?.addEventListener("input",invalidate);key.addEventListener("input",invalidate);protocol?.addEventListener("change",invalidate);
 const button=(title,type="button",cls="outline")=>{const x=node("button",cls,title);x.type=type;actions.append(x);return x};
 if(item&&inProviderPanel){
  key.parentElement.hidden=true;
  const replaceKey=button("更换密钥");
  replaceKey.setAttribute("aria-expanded","false");
  replaceKey.onclick=()=>{key.parentElement.hidden=false;replaceKey.setAttribute("aria-expanded","true");revealModelHallField(key,true)};
 }
 const draftSave=isFixed&&!item?button("保存密钥"):null;
 const discover=button("获取模型"),save=button("测试并保存","submit","primary"),cancel=button("取消"),remove=item?button("删除"):null;
 const draftRemove=draftSave?button("清除已存密钥"):null;if(draftRemove)draftRemove.hidden=true;
 const note=node("p","hint",isCloudflare?"文字、作图分别绑定；测试可能耗用个人额度":"测试及使用可能耗用个人额度");
 if(protocol){
  const sync=()=>{discover.hidden=note.hidden=isMediaBinding();save.textContent=isMediaBinding()?"验证并保存":"测试并保存"};protocol.addEventListener("change",sync);sync();
 }
 form.append(heading);
 if(!isFixed&&!item&&!inProviderPanel){
  const mcp=node("button","outline","MCP 绑定");mcp.type="button";mcp.onclick=()=>void openMcpHallEditor(root);form.append(mcp);
 }
 form.append(fields,note,actions,status);root.append(form);
 const current=()=>S.user?.id===owner&&form.isConnected&&!root.hidden;
 let busy=false,confirmDelete=false,draftBase="",draftRevision=0;
 const payload=()=>({owner,provider:item?.provider,revision:item?.updatedAt,name:isFixed?(item?.name||(isCloudflare?"Cloudflare Workers AI":"You.com")):name.value.trim(),baseUrl:isCloudflare?cloudflareBase+account.value.trim().toLowerCase()+"/ai/v1":isYou?"https://api.you.com/v1":url.value.trim(),protocol:isFixed?"openai":protocol.value,apiKey:key.value.trim(),model:model.value.trim(),...(!item&&!key.value.trim()&&reuse&&!(draftBase&&draftBase===cloudflareBase+account?.value.trim().toLowerCase()+"/ai/v1")&&reuse.baseUrl===cloudflareBase+account?.value.trim().toLowerCase()+"/ai/v1"?{credentialProvider:reuse.provider}:{}),...(purpose?.value==="image"?{capability:"image"}:{})});
 const updateDraftUI=data=>{
  draftBase=data.saved?data.baseUrl:"";
  if(S.fixedProviderDrafts?.owner!==owner)S.fixedProviderDrafts={owner};
  S.fixedProviderDrafts[isCloudflare?"cloudflare":"you"]=Boolean(draftBase);
  if(inProviderPanel)renderProviderDirectory();
  if(draftBase&&account&&!account.value)account.value=draftBase.slice(cloudflareBase.length,-6);
  if(draftRemove)draftRemove.hidden=!draftBase;
  key.placeholder=draftBase?"已保存，留空使用":reuse?"已绑定此账号，留空复用密钥":"输入该服务商的密钥";
 };
 const requestDraft=async action=>{
  const loading=action==="draft-load";if(!current()||!loading&&busy)return;
  if(action==="draft-save"&&((account||url)?.reportValidity()===false||!key.value.trim())){status.textContent="请先填写账号资料和密钥。";return}
  if(!loading)busy=true;
  const revision=++draftRevision,typedKey=key.value;
  if(draftSave&&!loading)draftSave.disabled=true;
  try{
   const data=await api("/api/connections/custom",{owner,action,fixedProvider:isCloudflare?"cloudflare":"you",...(action==="draft-save"?{baseUrl:payload().baseUrl,apiKey:typedKey.trim()}:{})},9000);
   if(!current()||revision!==draftRevision)return;
   updateDraftUI(data);
   if(action==="draft-save"&&key.value===typedKey){key.value="";status.textContent="密钥已加密保存，尚未测试模型。"}
   if(action==="draft-delete")status.textContent="备用密钥已清除";
   return true;
  }catch(e){if(!loading&&current())status.textContent=humanError(e)}
  finally{if(!loading){busy=false;if(draftSave&&current())draftSave.disabled=false}}
 };
 if(draftSave){draftSave.onclick=()=>void requestDraft("draft-save");draftRemove.onclick=()=>void requestDraft("draft-delete");if(inProviderPanel&&!(S.fixedProviderDrafts?.owner===owner&&S.fixedProviderDrafts[isCloudflare?"cloudflare":"you"]===false))void requestDraft("draft-load");}
 const request=async(action)=>{
  if(busy||!current())return;
  if(action!=="delete"&&((account||url)?.reportValidity()===false||(!item&&!key.value.trim()&&((!draftBase||draftBase!==payload().baseUrl)&&!payload().credentialProvider)))){status.textContent=isCloudflare?"请填写 Cloudflare 账号 ID 和 API Token。":isYou?"请填写 You.com Inference Router 的 API Key。":"请填写有效的 API 地址和该服务商的 API Key。";return}
  if(action==="save"&&isFixed&&!model.value){status.textContent="请点「获取模型」，从列表选择一个模型。";return}
  const cloudImageTest=action==="save"&&isCloudflare&&purpose?.value==="image";
  let freeImageTest=false;
  if(cloudImageTest){
   const selected=JSON.stringify(payload());
   busy=true;
   try{freeImageTest=await readCloudflareImagePlan(payload())==="free"}finally{busy=false}
   if(!current()||selected!==JSON.stringify(payload()))return;
   if(!freeImageTest&&!confirmCloudflareImage(model.value,"测试"))return;
  }
  if(action==="save"&&draftSave&&!item&&key.value.trim()){
   const base=payload().baseUrl;
   if(!await requestDraft("draft-save")||!current()||key.value||payload().baseUrl!==base||draftBase!==base)return;
  }
  busy=true;for(const el of form.elements)el.disabled=true;
  let mediaConfig={};
  if(action==="save"&&isMediaBinding()&&mediaArgs.value.trim()){
   try{const parsed=JSON.parse(mediaArgs.value);if(!Array.isArray(parsed))throw Error();mediaConfig={mediaArgs:parsed}}
   catch{busy=false;for(const el of form.elements)el.disabled=false;status.textContent="Gradio API 参数需要是 JSON 数组。";return}
  }
  status.textContent=action==="models"?"正在获取真实模型目录…":action==="save"?isMediaBinding()?"正在验证账号和接口…":"正在测试所选模型…":"正在删除…";
  try{
   if(connectionsFlight?.owner===owner)await connectionsFlight.promise;
   if(!current())return;
   const data=await api("/api/connections/custom",{...payload(),...mediaConfig,action,confirmTest:action==="save",...(cloudImageTest?(freeImageTest?{cloudImageFreeOnly:true}:{cloudImageConsent:model.value}):{})},cloudImageTest?85000:26000);
   if(S.user?.id!==owner)return;
   if(action==="models"&&current()){
    select.replaceChildren();
    const placeholder=node("option","","请选择模型");placeholder.value="";select.append(placeholder);
    for(const id of data.models){if(isCloudflare&&CF_PAID_ONLY_MODELS.has(id))continue;const option=node("option","",isCloudflare&&purpose?.value==="image"?CF_IMAGE_TIERS[id]?.label||id:id);option.value=id;select.append(option)}
    select.hidden=false;select.value=data.models.includes(model.value)?model.value:"";status.textContent=data.catalogOnly?"模型目录已读取，待验证":isFixed?"请选择模型，再点「测试并保存」。":"取得 "+data.models.length+" 个模型 ID，也可手动填写。";
   }else if(action==="save"||action==="delete"){
    if(data.connection){
     if(item)unavailableChatModels.delete(chatModelKey(item.provider,item.model));
     unavailableChatModels.delete(chatModelKey(data.connection.provider,data.connection.model));
     rememberCustomConnection(S.savedProviders,data.connection);
     if(action==="save"&&selectSavedCustomForComposer(data.connection,owner,inProviderPanel,current()))return;
     if(S.provider===data.connection.provider){S.model=data.connection.model;S.modelTitle=data.connection.model;rememberChatModelSelection();updateModelTitle()}
     if(!item&&current()){S.query="";$("modelSearch").value="";S.filter="all";activateSource("all")}
    }else if(item){
     delete S.savedProviders[item.provider];delete S.connected[item.provider];
     if(S.provider===item.provider)restoreSuccessfulMode("personal");
    }
    if(current()){if(inProviderPanel){resetFixedProviderPanel();collapseProviderEditor();renderProviderDirectory()}else closeCustomModelEditor()}
    refreshSourceChips();if($("modelDialog").open)renderModels();
    if($("modelDialog").open&&!root.hidden){const message=node("p","hint",action==="save"?"模型已保存，可在个人模式选择。":"模型已删除。");message.setAttribute("role","status");root.append(message)}
    updateComposerModel();
    if(data.connection?.mediaKind||item?.mediaKind){zeroGpuView={owner,accounts:null,site:null,at:0,flight:null,error:false}}
    invalidateUsageOverview(owner);
   }
  }catch(e){if(current())status.textContent=(action==="save"&&draftBase===payload().baseUrl?"密钥已保存；模型未连接。":"")+humanError(e)}
  finally{busy=false;if(current())for(const el of form.elements)el.disabled=false}
 };
 discover.onclick=()=>void request("models");
 form.onsubmit=e=>{e.preventDefault();void request("save")};
 cancel.onclick=()=>{if(inProviderPanel){resetFixedProviderPanel();collapseProviderEditor()}else{closeCustomModelEditor();renderCustomModelEditor("personal")}};
 if(remove)remove.onclick=()=>{
  if(!confirmDelete){confirmDelete=true;remove.textContent="确认删除";status.textContent="删除后，该自定义模型将不能再调用，历史聊天和用量记录仍保留。";return}
  void request("delete");
 };
 if(deleteFirst)remove?.click();
 const first=deleteFirst?remove:name||(!key.parentElement.hidden?(account||key):form.querySelector("button:not([hidden])"));
 revealModelHallField(first,!deleteFirst&&!first?.matches("button"));
}

// Dashboard links follow the API connection, not the model's brand.
const MODEL_PROVIDER_DASHBOARDS=Object.freeze({
 openai:["https://openai.com/api/","https://platform.openai.com/usage","https://platform.openai.com/settings/organization/billing/overview"],
 openrouter:["https://openrouter.ai/","https://openrouter.ai/activity","https://openrouter.ai/settings/credits"],
 deepseek:["https://www.deepseek.com/","https://platform.deepseek.com/usage","https://platform.deepseek.com/top_up"],
 claude:["https://claude.com/platform/api","https://platform.claude.com/spending/api-usage","https://platform.claude.com/settings/billing"],
 gemini:["https://aistudio.google.com/","https://aistudio.google.com/usage","https://aistudio.google.com/billing","账单"],
 groq:["https://groq.com/","https://console.groq.com/settings/usage","https://console.groq.com/settings/billing","账单"],
 mistral:["https://mistral.ai/","https://admin.mistral.ai/","https://admin.mistral.ai/subscription/upgrade","套餐与账单"],
 replicate:["https://replicate.com/","https://replicate.com/account/billing","https://replicate.com/account/billing","账单"],
});
function modelProviderDashboard(via,binding=false){
 const dashboard=Object.hasOwn(MODEL_PROVIDER_DASHBOARDS,via)?MODEL_PROVIDER_DASHBOARDS[via]:null;
 const site=Object.hasOwn(KEY_SITES,via)?KEY_SITES[via]:null;
 if(!dashboard&&!site)return null;
 const [home,usage,billing,billingLabel="充值"]=dashboard||[site.url];
 const links=node("div","model-provider-links");
 for(const [label,href] of [...(binding?[]:dashboard?[["官网",home]]:[]),["获取密钥",site?.url],["使用量",usage],[billingLabel,billing]]){
  if(!href)continue;
  const link=node("a","",label);link.href=href;link.target="_blank";link.rel="noopener noreferrer";
  link.setAttribute("aria-label",providerLabel(via)+" · "+label);links.append(link);
 }
 return links;
}
function syncModelHallView(){
 const scope=composerCatalogMode||selectedChatMode,personal=scope==="personal";
 const auth=personal&&providerAuthorizationOpen(),editing=personal&&!$("customModelEditor").hidden;
 $("localModelFilters").hidden=true;
 $("modelHallFilters").hidden=auth||editing;
 $("modelHallSelects").hidden=auth||editing;
 $("modelSearchToggle").disabled=auth||editing;
 $("modelSearchPanel").hidden=auth||editing||$("modelSearchToggle").getAttribute("aria-expanded")!=="true";
 $("modelList").hidden=auth||editing;
 $("moreModels").hidden=auth||editing||$("moreModels").dataset.available!=="1";
 $("modelHallActions").hidden=!personal;
 $("bindProviderQuick").hidden=!personal;
 $("bindProviderQuickLabel").textContent=auth?"返回模型":"管理";
 $("addModelTop").hidden=!personal;
 $("addModelTopLabel").textContent=editing?"返回模型":"添加模型";
 $("addModelTop").setAttribute("aria-expanded",String(editing));
}
function renderHallProviders(models){
 const select=$("modelSourceSelect"),vendors=new Map();
 for(const model of models){const info=hallModelVendor(model);if(info)vendors.set(info.key,info.label)}
 const options=[["","服务商"],...[...vendors].sort((a,b)=>a[1].localeCompare(b[1],"zh-CN")).map(([id,label])=>["vendor:"+id,label])];
 const signature=JSON.stringify(options);
 if(select.dataset.signature!==signature){
  select.dataset.signature=signature;
  select.replaceChildren(...options.map(([value,label])=>{const option=node("option","",label);option.value=value;return option}));
 }
 select.value=options.some(([value])=>value===S.source)?S.source:"";
}
function arrangeModelHall(scope,models,favoriteRank){
 $("modelDialog").dataset.catalogScope=scope;
 const keys=new Set(),favorites=new Set();let recent=0,linked=0;
 for(const model of models){
  const route=modelRoute(model),key=modelHistoryKey(route,model.id);
  if(favoriteRank.has(modelFavoriteKey(model)))favorites.add(modelFavoriteKey(model));
  if(keys.has(key))continue;
  keys.add(key);
  const status=modelListStatus(model);
  if(status.usedAt)recent++;
  if(status.linked)linked++;
 }
 for(const m of modelsWithUsageHistory(scope,[]))if(!keys.has(modelHistoryKey(modelRoute(m),m.id)))recent++;
 for(const [source,label] of [["recent","历史 "+recent],["connected","已连接 "+linked]]){
  const chip=$("sourceChips").querySelector('[data-source="'+source+'"]');if(chip.textContent!==label)chip.textContent=label;
 }
 return {favorites:favorites.size};
}
function renderModels(){
 if((composerCatalogMode||selectedChatMode)==="local"){void renderLocalModels();return}
 if((composerCatalogMode||selectedChatMode)!=="personal"&&providerAuthorizationOpen())closeProviderAuthorization();
 refreshChatModeUI();
 const scope=composerCatalogMode||selectedChatMode,models=allModels().filter(m=>modelCatalogScope(m)===scope);
 renderZSkyBinding();
 ensureModelHistory();renderCustomModelEditor(scope);syncModelHallView();
 renderHallProviders(models);
 const savedFavorites=readFavorites("models"),favoriteRank=new Map(savedFavorites.map((x,i)=>[x.key,i]));
 const layout=arrangeModelHall(scope,models,favoriteRank);
 const favoriteChip=$("sourceChips").querySelector('[data-source="favorites"]'),favoriteText="收藏 "+layout.favorites;
 if(favoriteChip.textContent!==favoriteText)favoriteChip.textContent=favoriteText;

 if(S.source==="favorites"){const known=new Set(models.map(modelFavoriteKey));for(const entry of savedFavorites){if(!known.has(entry.key)&&entry.model?.id&&entry.model?.provider&&!customProviderId(entry.model.provider)&&!retiredVideoModel(entry.model.provider,entry.model.id)){models.push({...entry.model,unlisted:true,favoriteMissing:true});known.add(entry.key)}}}
 if(S.source==="recent")models.push(...modelsWithUsageHistory(scope,models).slice(models.length));
 let visible=models.filter(m=>modelMatches(m,favoriteRank)&&(!freeModeChoosing||m.id!=="free:auto"));
 if(S.source==="favorites"){const seen=new Set();visible=visible.filter(m=>{const k=modelFavoriteKey(m);if(seen.has(k))return false;seen.add(k);return true})}
 if(S.provider&&S.model&&S.provider!=="free"&&(!customProviderId(S.provider)||S.savedProviders[S.provider]?.model===S.model)&&!visible.some(modelIsSelected)){
  const active={id:S.model,name:S.modelTitle||S.model,provider:S.provider,type:"text",free:isFreeModel(S.provider,S.model),unlisted:true};
  if(modelMatches(active,favoriteRank)&&!visible.some(m=>modelFavoriteKey(m)===modelFavoriteKey(active)))visible.unshift(active);
 }
 // The current selection always leads matching results, followed by successful routes and capability.
 const ranks=new Map(visible.map(m=>[m,modelOrdering(m)]));
 if((scope==="free"||scope==="personal")&&S.source!=="favorites"&&S.source!=="recent")visible=arrangeModelsByCapability(visible);
 else visible.sort((a,b)=>{if(S.source==="favorites")return favoriteRank.get(modelFavoriteKey(a))-favoriteRank.get(modelFavoriteKey(b));const x=ranks.get(a),y=ranks.get(b);return (scope==="personal"&&S.source==="all"?Number(!!b.custom)-Number(!!a.custom):0)||Number(hasFreeAccess(b))-Number(hasFreeAccess(a))||(S.source==="recent"?y.health.last-x.health.last:0)||Number(modelIsSelected(b))-Number(modelIsSelected(a))||x.group-y.group||y.tier.score-x.tier.score||y.health.last-x.health.last||Number(hasFreeAccess(b))-Number(hasFreeAccess(a))||Number(providerRoute(modelRoute(b))==="official")-Number(providerRoute(modelRoute(a))==="official")||a.id.localeCompare(b.id)});
 if(scope==="personal"&&S.source==="all")visible.sort((a,b)=>Number(!!(S.savedProviders[modelRoute(b)]?.verified&&S.savedProviders[modelRoute(b)]?.consent))-Number(!!(S.savedProviders[modelRoute(a)]?.verified&&S.savedProviders[modelRoute(a)]?.consent)));
 const unique=new Set();visible=visible.filter(m=>{const key=modelRoute(m)+"\0"+m.id;if(unique.has(key))return false;unique.add(key);return true});
 const owner=String(S.user?.id||""),pins=readQuickModelPins(scope,owner);
 visible=rankPinnedModels(visible,pins,m=>modelRoute(m)+"\0"+m.id);
 const count=visible.length,shown=visible.slice(0,(S.modelPage+1)*60);
 const retry=$("modelCatalogRetry");retry.hidden=!catalogError||$("modelList").hidden;retry.title=catalogError;retry.textContent=S.loadedCatalog?"更新目录":"重试目录";
 $("moreModels").dataset.available=count>shown.length?"1":"0";syncModelHallView();
 const list=$("modelList"),viewKey=[scope,S.source,S.filter,S.query].join("|");
 const signature=viewKey+"|"+owner+"|"+JSON.stringify([...pins])+"|"+(scope==="free"&&geminiRouteAccepted()?"gemini-accepted":"")+"|"+String(composerCatalogMode)+"|"+JSON.stringify(savedFavorites.map(x=>x.key))+"|"+chatModeLabel()+":"+freeModeChoosing+"|"+S.composerMode+"|"+S.provider+":"+S.model+"|"+shown.map(m=>m.provider+":"+m.id+":"+m.name+":"+m.type+":"+m.free+":"+Boolean(m.freeTier)+":"+Boolean(S.savedProviders[m.availableWith==="openrouter-key"?"openrouter":m.provider]?.verified)+":"+(m.custom?(S.savedProviders[m.provider]?.updatedAt||0):"")+":"+(unavailableChatModel(m.availableWith==="openrouter-key"?"openrouter":m.provider,m.id)?.code||"")+":"+Boolean(m.unlisted)+":"+Boolean(m.favoriteMissing)+":"+ranks.get(m).group+":"+ranks.get(m).health.last+":"+ranks.get(m).tier.score).join("|");
 if(shown.length&&list.dataset.renderSignature===signature&&list.querySelectorAll(".model-row").length===shown.length)return;
 const dialog=$("modelScroll"),previousTop=list.dataset.viewKey===viewKey?dialog.scrollTop:0;
 const previousSignature=list.dataset.renderSignature,oldLength=list.childElementCount;
 // "加载更多" retains rows already on screen if their ordered snapshot is unchanged.
 const appendOnly=oldLength>0&&oldLength<shown.length&&previousSignature&&signature.startsWith(previousSignature+"|")&&list.firstElementChild?.classList.contains("model-row");
 list.dataset.renderSignature=signature;list.dataset.viewKey=viewKey;
 if(!appendOnly)list.replaceChildren();
 if(!shown.length){list.append(node("p","hint",S.source==="favorites"?"暂无符合当前筛选的收藏模型":S.source==="recent"?"暂无成功使用记录":S.source==="connected"?(S.connectionsLoading?"正在读取已连接模型":"本模式暂无已连接模型"):catalogError?"目录暂未加载成功，请重试目录":S.loadedCatalog?"暂无符合条件的模型，请切换筛选":"模型目录加载中"));if(!list.hidden)dialog.scrollTop=previousTop;return}
 const rows=document.createDocumentFragment();
 for(const item of (appendOnly?shown.slice(oldLength):shown)){
  const via=modelRoute(item),geminiConsentPending=via==="site-gemini"&&!geminiRouteAccepted(),selected=modelIsSelected(item)&&!geminiConsentPending;
  const row=node("div","model-row"+(selected?" selected":"")),info=node("div","model-info"),title=node("strong","",item.name||item.id);
  if(selected){row.setAttribute("aria-current","true");row.setAttribute("aria-label","当前聊天模型："+(item.name||item.id))}
  const saved=S.savedProviders[via],verified=!!saved?.verified,blocked=unavailableChatModel(via,item.id),rank=ranks.get(item);
  const priceLabel=via==="site-gemini"?"站点免费 · Google 项目共享":via==="free"||item.siteProvided?"站点免费":via==="openrouter"?(isFreeModel(via,item.id)?"限额免费":"需账户额度"):item.freeTier?"个人免费":item.free===true?"限额免费":"按账号";
  title.className="model-name";
  const line=node("div","model-compact-line"),status=modelListStatus(item);
  const providerName=hallModelVendor(item)?.label||autoServiceLabel(item);
  const capabilities=modelSkills(item).filter(skill=>skill!=="编程"||item.code===true);
  const liveLabel=hallModelStatusLabel(status,rank,blocked);
  for(const [label,className] of [[providerName,""],[capabilities.join(" / ")||"能力待核",""],[priceLabel,""],[liveLabel,status.usedAt&&!blocked&&status.linked?"model-linked":""]]){
   if(label)line.append(node("span",className,label));
  }
  const detail=node("button","model-detail-link","详情");detail.type="button";
  detail.setAttribute("aria-expanded","false");
  detail.addEventListener("click",()=>{
   let panel=row.querySelector(".catalog-model-details");
   if(panel){panel.remove();detail.setAttribute("aria-expanded","false");return}
   panel=node("section","catalog-model-details");
   modelDetail(panel,item,via,priceLabel,rank,verified,saved,blocked);
   row.append(panel);detail.setAttribute("aria-expanded","true");
  });
  line.append(detail);
  info.append(title,line);
  if(scope==="free"&&via==="site-gemini"&&item.id===S.siteModel?.id&&!geminiConsentPending){
   const label=node("label","small-note",""),box=document.createElement("input");
   const key=geminiConsentKey(S.user.id)+":auto";
   box.type="checkbox";
   try{box.checked=sessionStorage.getItem(key)==="1";box.disabled=!S.siteGeminiAuto}catch{box.disabled=true}
   box.onchange=()=>{try{sessionStorage.setItem(key,box.checked?"1":"0")}catch{box.checked=false}};
   label.append(box," 本次登录允许自动模式将本轮消息和附件发送给 Gemini");
   info.append(label);
   const freeLabel=node("label","small-note",""),freeBox=document.createElement("input"),freeKey=geminiConsentKey(S.user.id)+":free-backup";
   freeBox.type="checkbox";
   const textKey=freeKey+":current-text-v1";
   try{
    freeBox.checked=sessionStorage.getItem(textKey)==="1";
    freeBox.indeterminate=!freeBox.checked&&sessionStorage.getItem(freeKey)==="1";
   }catch{freeBox.disabled=true}
   freeBox.onchange=()=>{try{
    sessionStorage.setItem(textKey,freeBox.checked?"1":"0");
    sessionStorage.removeItem(freeKey);
   }catch{freeBox.checked=false}};
   freeLabel.append(freeBox," 允许 Gemini 接力（智谱/Aion 无回复时，首条可附图，不发送历史）");
   info.append(freeLabel);
  }
  if(geminiConsentPending){
   const note=node("div","small-note","请勿发送隐私或保密内容 · "),terms=node("a","model-detail-link","Google 条款");
   terms.href="https://ai.google.dev/gemini-api/docs/terms#data-use-unpaid";terms.target="_blank";terms.rel="noopener noreferrer";note.append(terms);info.append(note);
  }
  if(scope==="auto"&&item.autoService==="apisfreellm"&&S.user){
   const label=node("label","small-note",""),box=document.createElement("input"),key="aigzt:public-text-consent:"+S.user.id;
   box.type="checkbox";try{box.checked=sessionStorage.getItem(key)==="1"}catch{box.disabled=true}
   box.onchange=()=>{try{sessionStorage.setItem(key,box.checked?"1":"0")}catch{box.checked=false}};
   label.append(box," 允许文字接力（不发送附件、项目或敏感内容）");info.append(label);
  }
  const autoPool=scope==="auto"&&item.id!=="free:auto";
  const voiceKind=via==="xiaomi"&&item.type==="audio"?({ "mimo-v2.5-asr":"asr","mimo-v2.5-tts":"tts"}[item.id]||""):"";
  const actionable=["text","image"].includes(item.type)||!!voiceKind,restriction=catalogModeRestriction(item);
  const button=node("button","model-action",blocked?"不可用":!actionable?"暂不支持":selected?"✓":restriction|| (via==="replicate"?(verified&&saved?.consent?"使用":"连接"):item.type!=="text"?"使用":via==="free"||item.siteProvided||verified?"选择":"连接"));
  button.disabled=!!blocked||!actionable||selected||!!restriction||autoPool||!!item.favoriteMissing&&!connected(via)||scope!=="auto"&&S.source==="recent"&&item.unlisted&&!modelIsSelected(item);
  if(voiceKind&&!blocked&&!restriction){button.textContent=verified?(voiceKind==="asr"?"语音识别":"语音播报"):"连接"}else if(item.type==="audio"&&!actionable&&!blocked){button.textContent="独立音频";button.title="此模型需要专用音频参数，不能作为聊天模型"}
  if(autoPool&&!blocked){button.textContent="自动调度";button.title="自动调度"}
  if(restriction)button.title="请在顶部切换至"+restriction;
  if(item.favoriteMissing&&!connected(via)||scope!=="auto"&&S.source==="recent"&&item.unlisted&&!modelIsSelected(item))button.textContent="不在当前目录";
  if(geminiConsentPending&&!button.disabled)button.textContent="年满18岁并选择";
  if(actionable&&!blocked&&!restriction&&!autoPool&&(!item.favoriteMissing||connected(via)))button.addEventListener("click",()=>{
   if(geminiConsentPending&&!acceptGeminiRoute())return;
   if(voiceKind)selectMiMoVoice(voiceKind);else setModel(item);
  });
  row.append(modelLogo(item),info,showHallModelPin(item,scope,owner,pins),favoriteButton("models",modelFavoriteEntry(item),renderModels,favoriteRank.has(modelFavoriteKey(item))),button);rows.append(row);
 }
 list.append(rows);
 if(!list.hidden)dialog.scrollTop=previousTop;
}
const domesticCatalogRequested=new Set();
async function loadConnectedDomesticCatalogs(){
 const userId=String(S.user?.id||"");if(!userId)return;
 const providers=[...new Set(CHINA_MODEL_GROUPS.map(group=>group.api).filter(Boolean))]
  .filter(provider=>S.savedProviders[provider]?.verified&&!domesticCatalogRequested.has(userId+":"+provider));
 for(let index=0;index<providers.length;index+=2){
  await Promise.all(providers.slice(index,index+2).map(async provider=>{
   domesticCatalogRequested.add(userId+":"+provider);
   try{
    const data=await api("/api/connections/"+provider+"/models",{});
    if(String(S.user?.id||"")!==userId)return;
    if(!Array.isArray(data.models)||!data.models.length)return;
    S.connected[provider]=data.models;
    const chip=$("sourceChips").querySelector('[data-source="'+provider+'"]');
    if(chip)chip.textContent=provider+" · "+data.models.length;
    if(S.source==="family:china"||S.source.startsWith("family:cn:"))renderModels();
   }catch{/* Keep the last chosen model when a provider does not expose a model catalog. */}
  }));
 }
}
function activateSource(name){
 if((composerCatalogMode||selectedChatMode)==="auto"&&!["all","favorites","recent"].includes(name)&&!name.startsWith("auto-service:")&&!name.startsWith("vendor:"))name="all";
 S.source=name;S.modelPage=0;S.filter=name==="free"?"free":"all";$("modelFilter").value=S.filter;
 const source=$("modelSourceSelect");if(source)source.value=[...source.options].some(o=>o.value===name)?name:"";
 for(const el of els("#sourceChips .chip"))el.classList.toggle("active",el.dataset.source===name);
 renderModels();
 if(name==="family:china"||name.startsWith("family:cn:"))void loadConnectedDomesticCatalogs();
 if(name==="family:russian"||name.startsWith("family:ru:"))for(const g of RUSSIAN_MODEL_GROUPS)if(S.savedProviders[g.id]?.verified&&(name==="family:russian"||name==="family:ru:"+g.id))void refreshConnectedModelCatalog(g.id);
 for(const [provider] of FAMILY_CONNECTIONS[name.slice(7)]||[])if(S.savedProviders[provider]?.verified)void refreshConnectedModelCatalog(provider);
 if(name==="family:gpt"&&S.savedProviders.openai)void refreshConnectedModelCatalog("openai");
 else if(S.savedProviders[name])void refreshConnectedModelCatalog(name,true);
}
function refreshSourceChips(){
 if($("modelDialog")?.open)renderHallProviders(allModels().filter(m=>modelCatalogScope(m)===(composerCatalogMode||selectedChatMode)));
}
const HOME_BRAND_ROUTES=Object.freeze({
 openai:{provider:"openai",family:"gpt"}, "claude-color":{provider:"claude",family:"claude"},
 "gemini-color":{provider:"gemini",family:"gemini"},grok:{provider:"grok",family:"grok"},
 "deepseek-color":{provider:"deepseek",family:"deepseek"},"qwen-color":{provider:"qwen",family:"qwen"},
 "kimi-color":{provider:"kimi",family:"kimi"},"metaai-color":{provider:"openrouter",family:"llama",alternate:"groq"}
});
let pendingHomeBrand=null,homeBrandBinding=null;
function openHomeBrandModels(route){
 S.query="";S.source="family:"+route.family;S.filter="all";S.modelPage=0;
 const mode=allModels().some(m=>modelRoute(m)===route.provider&&modelCatalogScope(m)==="personal")?"personal":"free";switchChatMode(mode);openModels(true,mode);activateSource(S.source);
 for(const p of [route.provider,route.alternate].filter(Boolean))if(S.savedProviders[p]?.verified)void refreshConnectedModelCatalog(p);
 $("sourceChips").querySelector('[data-source="'+S.source+'"]')?.scrollIntoView({block:"nearest",inline:"nearest"});
}
function openHomeBrand(brand){
 const route=HOME_BRAND_ROUTES[brand];if(!route)return;
 if(!S.user){pendingHomeBrand=brand;show("authDialog");return}
 if(connected(route.provider)||(route.alternate&&connected(route.alternate))){openHomeBrandModels(route);return}
 homeBrandBinding=route;
 openKeyPanel(route.provider);
 if(route.family==="llama"&&S.connectionsLoaded)$("keyStatus").textContent="Meta Llama 通过 OpenRouter 接入；绑定后选择 Llama 模型。";
}
function openModels(preserveFilter=false,modeScope=null){
 composerCatalogMode=modeScope||selectedChatMode;
 if(composerCatalogMode==="local"){S.query="";$("modelSearch").value="";show("modelDialog");$("modelScroll").scrollTop=0;void renderLocalModels();return}
 restorePublicCatalog();
 if(!preserveFilter||composerCatalogMode==="auto"){S.source="all";S.filter="all";S.query=""}
 if($("modelSourceSelect"))$("modelSourceSelect").value=[...$("modelSourceSelect").options].some(o=>o.value===S.source)?S.source:"";
 $("modelSearch").value=S.query;$("modelFilter").value=S.filter;
 for(const el of els("#sourceChips .chip"))el.classList.toggle("active",el.dataset.source===S.source);
 S.modelPage=0;$("chatModeMenu").open=false;show("modelDialog");if(composerCatalogMode==="personal")void loadZSkyBinding();if(S.user?.id&&!S.connectionsLoaded)void fetchConnections();void loadCatalog();renderModels();void syncCatalogFavorites("models");$("modelScroll").scrollTop=0;$("sourceChips").scrollLeft=0;void loadModelHistory();
 if(S.source==="family:gpt"&&S.savedProviders.openai)void refreshConnectedModelCatalog("openai");
 else if(S.savedProviders[S.source])void refreshConnectedModelCatalog(S.source,true);
 else if(S.provider!=="free"&&S.savedProviders[S.provider])void refreshConnectedModelCatalog(S.provider,true);
 if(S.source==="family:china"||S.source.startsWith("family:cn:"))void loadConnectedDomesticCatalogs();
}
function openKeyPanel(provider){
 const hall=$("modelDialog");
 if(!hall.open)openModels(true,"personal");
 else if(composerCatalogMode!=="personal"){composerCatalogMode="personal";S.source="all";renderModels()}
 closeCustomModelEditor();$("providerAuthorization").hidden=false;
 $("bindProviderQuick").setAttribute("aria-expanded","true");syncModelHallView();$("modelScroll").scrollTop=0;
 renderProviderDirectory();
 if(S.user&&!chatTools.loaded.connector)void refreshChatToolList("connector",true);
 if(provider&&$("keyProvider").querySelector('option[value="'+provider+'"]')){
  const openRow=()=>{if(!providerAuthorizationOpen())return;renderProviderDirectory();const row=[...$("providerDirectory").querySelectorAll("[data-provider]")].find(el=>el.dataset.provider===provider);const group=row?.closest("details.provider-account-group");if(group)group.open=true;(row?.querySelector('[data-action="bind"]')||row?.querySelector('[data-action="manage"]'))?.click()};
  if(S.user&&!S.connectionsLoaded)void fetchConnections().then(ready=>{if(ready)openRow()});
  else if(S.user)openRow();
 }
}



const iv={items:[],i:0,scale:1,x:0,y:0,touch:null,lastTap:null,lastTouchEnd:0,origin:null,objectUrl:null,originalUrl:null,request:null,epoch:0};
function ivTransform(){const im=$("ivImage"),stage=$("ivStage"),fit=Math.min(stage.clientWidth/Math.max(1,im.naturalWidth),stage.clientHeight/Math.max(1,im.naturalHeight));const maxX=Math.max(0,(im.naturalWidth*fit*iv.scale-stage.clientWidth)/2),maxY=Math.max(0,(im.naturalHeight*fit*iv.scale-stage.clientHeight)/2);iv.x=Math.max(-maxX,Math.min(maxX,iv.x));iv.y=Math.max(-maxY,Math.min(maxY,iv.y));im.style.transform="translate("+iv.x+"px,"+iv.y+"px) scale("+iv.scale+")"}
function ivReset(){iv.scale=1;iv.x=0;iv.y=0;ivTransform()}
function ivOpenLayer(){
 const viewer=$("imageViewer");if(!viewer.open)viewer.showModal();
 document.documentElement.classList.add("image-viewing");document.body.classList.add("image-viewing");
}
function ivClose(){
 if(!$("imageViewer").open)return;
 $("imageViewer").close();document.documentElement.classList.remove("image-viewing");document.body.classList.remove("image-viewing");
 ivReleaseDocument();$("ivImage").removeAttribute("src");$("ivThumbs").replaceChildren();iv.items=[];iv.touch=null;iv.lastTap=null;
 iv.origin?.focus?.({preventScroll:true});iv.origin=null;queueLayerSync();
}
function ivShow(i){
 if(!iv.items.length)return;
 iv.i=(i+iv.items.length)%iv.items.length;
 const it=iv.items[iv.i];ivReleaseDocument();$("ivName").textContent=it.alt||"图片";$("ivDownload").href=it.privateFile?it.src+"?download=1":it.src;$("ivDownload").download=it.alt||"图片";$("ivImage").hidden=it.kind!=="image"&&!!it.kind;$("ivStage").dataset.kind=$("ivImage").hidden?"document":"image";$("ivDocument").hidden=!$("ivImage").hidden;if($("ivImage").hidden){$("ivImage").removeAttribute("src");void ivLoadDocument(it)}else{$("ivImage").src=it.src;$("ivImage").alt=it.alt||"图片预览"}
 void ivPreferOriginalAttachment(it);
 $("ivCounter").textContent=(iv.i+1)+" / "+iv.items.length;ivReset();$("ivThumbs").replaceChildren();
 for(const [k,item] of iv.items.entries()){
  const b=node("button","iv-thumb"+(k===iv.i?" active":""));b.type="button";b.setAttribute("aria-label","第 "+(k+1)+" 张图片");
  if(!item.kind||item.kind==="image"){const t=node("img");t.src=item.src;t.alt="";t.loading="lazy";b.append(t)}else{b.append(iconSlot(item.kind));renderIcons(b)}
  b.addEventListener("click",()=>ivShow(k));$("ivThumbs").append(b);
  if(k===iv.i)requestAnimationFrame(()=>{if(b.isConnected){const strip=$("ivThumbs");strip.scrollLeft=Math.max(0,b.offsetLeft-strip.offsetLeft-(strip.clientWidth-b.clientWidth)/2)}});
 }
}
function ivReleaseDocument(){iv.epoch++;iv.request?.abort();iv.request=null;const doc=$("ivDocument");doc.querySelectorAll("video").forEach(v=>{v.pause();v.removeAttribute("src");v.load()});doc.replaceChildren();if(iv.objectUrl){URL.revokeObjectURL(iv.objectUrl);iv.objectUrl=null}if(iv.originalUrl){URL.revokeObjectURL(iv.originalUrl);iv.originalUrl=null}}
async function ivPreferOriginalAttachment(it){
 const owner=S.user?.id,epoch=iv.epoch;
 let path;try{const url=new URL(it.src,location.href);if(url.origin!==location.origin)return;path=url.pathname}catch{return}
 const id=/^\/api\/files\/([a-f0-9-]{36})$/i.exec(path)?.[1];
 if(!owner||!id)return;
 const file=await deviceMediaGet(owner+":"+id+":upload-original");
 if(!(file instanceof Blob)||!file.size||epoch!==iv.epoch||S.user?.id!==owner||!$("imageViewer").open)return;
 iv.originalUrl=URL.createObjectURL(file);
 const link=$("ivDownload");link.href=iv.originalUrl;link.download=file.name||it.alt||"原附件";
}
async function ivLoadDocument(it){
 const doc=$("ivDocument"),epoch=iv.epoch,ctrl=new AbortController();iv.request=ctrl;doc.replaceChildren(node("p","","正在读取文件…"));
 try{
  const type=String(it.type||""),isPdf=type==="application/pdf"||/\.pdf$/i.test(it.alt),video=it.kind==="video";
  if(video||isPdf){const r=await fetch(it.src,{credentials:"same-origin",signal:ctrl.signal});if(!r.ok)throw Error("文件读取失败");const blob=await r.blob();if(epoch!==iv.epoch)return;
   iv.objectUrl=URL.createObjectURL(new Blob([blob],{type:isPdf?"application/pdf":type||"video/mp4"}));
   const el=document.createElement(video?"video":"iframe");if(video){el.controls=true;el.playsInline=true;el.preload="metadata"}else{el.title=it.alt||"PDF";el.setAttribute("sandbox","");el.setAttribute("referrerpolicy","no-referrer")}el.src=iv.objectUrl;doc.replaceChildren(el);return}
  const r=await fetch(it.src+"?preview=1",{credentials:"same-origin",signal:ctrl.signal}),data=await r.json();if(epoch!==iv.epoch)return;
  if(!r.ok||!data.ok)throw Error(data.error||"此格式请下载查看");doc.replaceChildren(node("pre","",data.text||"空文件"));if(data.truncated)doc.append(node("p","","预览已截取，下载原文件查看完整内容"));
 }catch(e){if(epoch===iv.epoch&&e.name!=="AbortError")doc.replaceChildren(node("p","",e.message||"此文件请下载查看"))}
}
function ivOpenFile(file,origin){
 const kind=uploadedFileKind(file),items=kind==="image"?uploadedFileItems.filter(f=>uploadedFileKind(f)==="image"):[file];
 iv.items=items.map(f=>({src:f.url,alt:f.name||"附件",type:f.type,kind:uploadedFileKind(f),privateFile:true}));iv.origin=origin;iv.lastTap=null;ivOpenLayer();ivShow(Math.max(0,items.findIndex(f=>f.id===file.id)));$("ivClose").focus({preventScroll:true});queueLayerSync()
}
function isPreviewableImage(img){
 if(!img||!img.src||!img.getClientRects().length)return false;
 if(img.closest("#imageViewer,.sidebar,.brand-lockup,.avatar-ai,.ai-avatar-frame,.provider-brand-img,.free-tool-logo,a[href],button,[role='button']"))return false;
 // Conversation galleries contain only actual message media, never decorative assets.
 if(img.closest(".messages,.message"))return img.matches(".chat-generated-image,.chat-upload-image");
 return true;
}
function ivOpen(img){
 if(!isPreviewableImage(img))return;
 const scope=img.closest(".draw-gallery,.messages,.media-preview,.result-list,#savedFiles")||img.closest("dialog,.main")||document.body;
 const found=Array.from(scope.querySelectorAll("img")).filter(isPreviewableImage);
 if(!found.includes(img))found.push(img);
 iv.items=found.map(x=>({src:x.currentSrc||x.src,alt:x.alt||""}));iv.origin=img;iv.lastTap=null;
 ivOpenLayer();
 ivShow(found.indexOf(img));$("ivClose").focus({preventScroll:true});queueLayerSync();
}
function ivZoom(){if($("ivStage").dataset.kind==="document")return;if(iv.scale>1)ivReset();else{iv.scale=2.7;iv.x=0;iv.y=0;ivTransform()}}
function ivDistance(a,b){return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
function wireImageViewer(){
 document.addEventListener("click",e=>{
  if(!(e.target instanceof Element))return;
  const img=e.target.closest("img");
  if(!isPreviewableImage(img))return;
  e.preventDefault();e.stopPropagation();ivOpen(img);
 },true);
 $("ivClose").addEventListener("click",ivClose);
 $("ivPrev").addEventListener("click",()=>ivShow(iv.i-1));$("ivNext").addEventListener("click",()=>ivShow(iv.i+1));
 document.addEventListener("keydown",e=>{
  if(!$("imageViewer").open)return;
  if(e.key==="Escape"){e.preventDefault();ivClose()}
  if(e.key==="ArrowLeft"&&iv.scale===1){e.preventDefault();ivShow(iv.i-1)}
  if(e.key==="ArrowRight"&&iv.scale===1){e.preventDefault();ivShow(iv.i+1)}
 });
 const stage=$("ivStage");
 stage.addEventListener("dblclick",e=>{e.preventDefault();if(Date.now()-iv.lastTouchEnd>550)ivZoom()});
 stage.addEventListener("touchstart",e=>{
  if(stage.dataset.kind==="document")return;
  if(e.touches.length===2){iv.touch={pinch:true,d:ivDistance(e.touches[0],e.touches[1]),s:iv.scale};iv.lastTap=null}
  else if(e.touches.length===1){const t=e.touches[0];if(iv.scale===1&&t.clientX<=16){iv.touch=null;return}iv.touch={x:t.clientX,y:t.clientY,lx:t.clientX,ly:t.clientY,moved:false,pinch:false}}
 },{passive:false});
 stage.addEventListener("touchmove",e=>{
  const s=iv.touch;if(!s)return;
  if(s.pinch&&e.touches.length===2){e.preventDefault();iv.scale=Math.max(1,Math.min(4,s.s*ivDistance(e.touches[0],e.touches[1])/Math.max(1,s.d)));ivTransform();return}
  if(!s.pinch&&e.touches.length===1){const t=e.touches[0],x=t.clientX,y=t.clientY;
   if(Math.abs(x-s.x)>8||Math.abs(y-s.y)>8)s.moved=true;
   if(iv.scale>1){e.preventDefault();iv.x+=x-s.lx;iv.y+=y-s.ly;ivTransform()}s.lx=x;s.ly=y}
 },{passive:false});
 stage.addEventListener("touchend",e=>{
  const s=iv.touch;if(!s)return;
  if(s.pinch){if(!e.touches.length){iv.touch=null;if(iv.scale<1.05)ivReset()}return}
  if(e.touches.length)return;iv.touch=null;iv.lastTouchEnd=Date.now();const t=e.changedTouches[0];if(!t)return;
  const dx=t.clientX-s.x,dy=t.clientY-s.y;
  if(iv.scale===1){
   if(dy>90&&Math.abs(dy)>Math.abs(dx)*1.3){ivClose();return}
   if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.3){ivShow(iv.i+(dx<0?1:-1));return}
  }
  if(!s.moved){
   const now=Date.now();
   if(iv.lastTap&&now-iv.lastTap.at<310&&ivDistance(t,iv.lastTap)<45){ivZoom();iv.lastTap=null}
   else iv.lastTap={at:now,clientX:t.clientX,clientY:t.clientY};
  }
 },{passive:true});
 stage.addEventListener("touchcancel",()=>{iv.touch=null;iv.lastTap=null},{passive:true});
}

function drawTile(index,status="准备生成",shape="portrait"){
 const tile=node("article","draw-tile"),picture=node("div","draw-photo"),caption=node("small","draw-caption","第 "+index+" 张 · "+status),clock=node("time","draw-tile-clock","00:00");
 picture.append(createImageWaitingFrame());
 picture.dataset.shape=shape;clock.hidden=true;tile.append(picture,clock,caption);
 $("drawResults").append(tile);return {tile,picture,caption,clock};
}
function drawElapsedText(ms){
 const seconds=Math.floor(Math.max(0,ms)/1000);
 const two=n=>String(n).padStart(2,"0");
 return seconds>=3600?Math.floor(seconds/3600)+":"+two(Math.floor(seconds/60)%60)+":"+two(seconds%60):two(Math.floor(seconds/60))+":"+two(seconds%60);
}
function paintDrawStopwatch(batch,tiles){
 const now=Date.now();
 $("drawElapsed").textContent=drawElapsedText(now-batch.startedAt);
 for(const tile of tiles){
  if(!tile.startedAt)continue;
  tile.clock.textContent=drawElapsedText((tile.finishedAt||now)-tile.startedAt);
 }
}
async function drawResult(tile,url,model=""){
 let cached=true;
 if(tile.cacheKey){requestDeviceMediaPersistence();try{cached=await deviceMediaPut(tile.cacheKey,imageBlobWithModel(await deviceMediaBlob(url),model))}catch{cached=false}}
 const img=node("img");img.alt="生成图片";img.loading="eager";img.className="draw-image-reveal";
 const ok=await new Promise(resolve=>{img.onload=()=>resolve(true);img.onerror=()=>resolve(false);img.src=url});
 if(!ok||!tile.picture.isConnected){showDrawRetry(tile,"图片暂时未能加载，可重新尝试");return false}
 tile.picture.replaceChildren(img);
 tile.tile.querySelector(".draw-tile-actions")?.remove();
 const actions=node("div","draw-tile-actions"),download=node("a","","下载图片");
 download.href=url;download.download="aigzt-image.png";actions.append(download);
 const revise=node("button","draw-revise","调整描述再生成");revise.type="button";
 revise.title="保留原图供对比；修改描述重新出图，不直接修改原图像素";
 revise.addEventListener("click",()=>{
  if(S.drawBatch)return;
  const input=$("createPrompt");input.value=tile.sourcePrompt||input.value;
  $("createStatus").textContent="修改描述后重新生成";input.focus();
 });
 const duck=node("a","draw-duck-edit","Duck.ai 编辑原图");
 duck.href="https://duck.ai/";duck.target="_blank";duck.rel="noopener noreferrer";
 duck.title="先下载这张图片，再到 Duck.ai 上传原图继续编辑";
 actions.append(revise,duck);tile.tile.append(actions);
 tile.caption.textContent=imageModelShortName(model);
 tile.caption.hidden=!tile.caption.textContent;
 if(!cached)mediaCacheWarning(tile.picture);
 return true;
}
function drawSleep(ms,signal){
 return new Promise(resolve=>{
  if(signal.aborted){resolve(false);return}
  const finish=ok=>{clearTimeout(timer);signal.removeEventListener("abort",abort);resolve(ok)};
  const abort=()=>finish(false);
  const timer=setTimeout(()=>finish(true),ms);
  signal.addEventListener("abort",abort,{once:true});
 });
}
function showDrawRetry(tile,reason){
 tile.picture.replaceChildren(node("span","draw-stopped","暂未出图"));
 tile.caption.hidden=false;tile.caption.textContent=String(reason||"免费来源暂未返回图片");
 if(tile.tile.querySelector(".draw-retry"))return;
 const b=node("button","outline draw-retry","重新尝试");b.type="button";
 b.addEventListener("click",()=>{if(S.drawBatch)return;void retryDrawTile(tile)});tile.tile.append(b);
}
async function drawTrackJob(id,tile,batch){
 const deadline=Date.now()+720000;
 for(let tries=0;tries<150&&!batch.cancelled&&Date.now()<deadline;tries++){
  let waitMs=12000;
  try{
   const r=await api("/api/image/task/"+encodeURIComponent(id),undefined,55000);
   if(batch.cancelled)return false;
   if(r.done){
    if(r.failed){tile.jobId=null;tile.submitPayload=null;showDrawRetry(tile,r.error||"免费来源暂未返回图片");return false}
    if(typeof r.image==="string")return await drawResult(tile,r.image,r.model);
    showDrawRetry(tile,"作图服务未返回图片");return false;
   }
   tile.caption.textContent="正在生成";
   waitMs=Math.max(1000,Math.min(14000,Number(r.waitSeconds||12)*1000));
  }catch(e){
   if(e?.code==="IMAGE_TASK_NOT_FOUND"){tile.jobId=null;tile.submitPayload=null;showDrawRetry(tile,"原任务已不存在");return false}
   tile.caption.textContent="本次查询暂时中断";
  }
  if(!await drawSleep(waitMs,batch.controller.signal))return false;
 }
 if(!batch.cancelled){showDrawRetry(tile,"等待时间已结束，可重新尝试")}
 return false;
}
function stopDrawBatch(){
 const b=S.drawBatch;
 if(!b)return;
 b.cancelled=true;b.controller.abort();clearInterval(b.clockTimer);S.drawBatch=null;
 $("drawCancel").hidden=true;$("createButton").disabled=false;
 for(const el of $("drawResults").querySelectorAll(".draw-photo"))if(el.querySelector(".image-loading-card"))el.replaceChildren(node("span","draw-stopped","已停止查询"));
 $("createStatus").textContent="已停止查询；离开后无法恢复生成图片";
}
async function retryDrawTile(tile){
 if(S.drawBatch||!S.user||!tile.tile.isConnected)return;
 const batch={cancelled:false,controller:new AbortController(),startedAt:Date.now(),clockTimer:null};S.drawBatch=batch;
 $("createButton").disabled=true;$("drawCancel").hidden=false;tile.tile.querySelector(".draw-retry")?.remove();tile.picture.replaceChildren(createImageWaitingFrame());
 try{
  if(!tile.jobId){const payload=tile.submitPayload||(tile.submitPayload={requestId:crypto.randomUUID(),prompt:tile.sourcePrompt,style:tile.sourceStyle,shape:tile.sourceShape});const r=await api("/api/image",payload,18000);if(typeof r.jobId!=="string")throw Error("没有返回图片任务编号");tile.jobId=r.jobId}
  if(!batch.cancelled)await drawTrackJob(tile.jobId,tile,batch);
 }catch(e){if(e?.code==="REQUEST_RETRYABLE")tile.submitPayload=null;if(!batch.cancelled)showDrawRetry(tile,humanError(e))}
 finally{if(S.drawBatch===batch){S.drawBatch=null;$("createButton").disabled=false;$("drawCancel").hidden=true}}
}
async function runFreeDraw(){
 const prompt=$("createPrompt").value.trim();
 if(!prompt){$("createStatus").textContent="请输入画面描述";return}
 if(!S.user){show("authDialog");return}
 if(S.drawBatch){$("createStatus").textContent="上一批作图尚未完成";return}
 const count=Number(drawChoice("drawCount")),shape=drawChoice("drawShape"),style=drawChoice("drawStyle");
 if(![1,2,4].includes(count)){$("createStatus").textContent="图片数量不正确";return}
 const batch={cancelled:false,controller:new AbortController(),startedAt:Date.now(),clockTimer:null};
 S.drawBatch=batch;
 // Retain at most one prior batch as DOM nodes, not duplicated base64 data.
 const ready=Array.from($("drawResults").children).filter(el=>el.querySelector(".draw-photo img"));
 if(ready.length){$("drawPrevious").replaceChildren(...ready);$("drawPreviousSection").hidden=false}
 $("drawResults").replaceChildren();
 $("drawResultTitle").textContent="本次图片";
 const batchId=crypto.randomUUID();
 try{localStorage.setItem(deviceMediaKey("draw-latest"),JSON.stringify({id:batchId,count,shape}))}catch{}
 const tiles=Array.from({length:count},(_,i)=>{const tile=drawTile(i+1,"准备生成",shape);tile.cacheKey=deviceMediaKey("draw:"+batchId+":"+i);return tile});
 $("createButton").disabled=true;$("drawCancel").hidden=false;$("drawElapsed").hidden=false;
 const renderClock=()=>{if(S.drawBatch===batch)paintDrawStopwatch(batch,tiles)};
 renderClock();
 // The stopwatch changes only local DOM once per second; no extra API reads or D1 queries.
 batch.clockTimer=setInterval(renderClock,1000);
 $("createStatus").textContent="同时生成 "+count+" 张图片";
 let success=0,failed=0,finished=0;
 const task=async tile=>{
  if(batch.cancelled)return;
  tile.startedAt=Date.now();tile.sourcePrompt=prompt;tile.sourceStyle=style;tile.sourceShape=shape;tile.clock.hidden=false;tile.caption.textContent="正在提交";
  try{
   tile.submitPayload={prompt,style,shape,requestId:crypto.randomUUID()};const result=await api("/api/image",tile.submitPayload,18000);
   if(batch.cancelled)return;
   if(typeof result.jobId!=="string")throw Error("没有返回图片任务编号");tile.jobId=result.jobId;
   tile.caption.textContent="正在生成图片";
   const ok=await drawTrackJob(result.jobId,tile,batch);
   if(batch.cancelled)return;
   if(ok)success++;else failed++;
  }catch(error){
   if(batch.cancelled)return;
   if(error?.code==="REQUEST_RETRYABLE")tile.submitPayload=null;failed++;showDrawRetry(tile,humanError(error));
  }finally{
   tile.finishedAt=Date.now();finished++;
   if(!batch.cancelled&&S.drawBatch===batch)
    $("createStatus").textContent="已完成 "+finished+"/"+count+" 张 · 成功 "+success+" 张"+(failed?" · 待重试 "+failed+" 张":"");
   renderClock();
  }
 };
 try{
  // Start all selected 1 / 2 / 4 tasks together. Each task keeps its own existing
  // 12-second bounded status polling and IM's fixed model fallback order.
  await Promise.all(tiles.map(task));
 }finally{
  clearInterval(batch.clockTimer);
  if(S.drawBatch===batch){
   paintDrawStopwatch(batch,tiles);
   S.drawBatch=null;$("drawCancel").hidden=true;$("createButton").disabled=false;
   $("createStatus").textContent="生成结束：成功 "+success+"/"+count+" 张"+(failed?" · 待重试 "+failed+" 张":"");
  }
 }
}
function drawChoice(id){return $(id).dataset.value||""}
function setDrawChoice(id,value){
 const group=$(id),btn=Array.from(group.querySelectorAll("button[data-value]")).find(x=>x.dataset.value===value);
 if(!btn)return false;
 group.dataset.value=value;
 for(const b of group.querySelectorAll("button[data-value]")){const active=b===btn;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))}
 if(id==="drawStyle"&&Array.from(group.querySelectorAll("button[data-value]")).indexOf(btn)>=8){group.classList.add("expanded");$("drawMore").textContent="收起风格";$("drawMore").setAttribute("aria-expanded","true")}
 return true;
}
function drawPrefs(){
 const ids=["drawStyle","drawShape","drawCount"];let state={};
 try{state=JSON.parse(localStorage.getItem("aigzt:draw-prefs")||"{}")}catch{}
 const save=()=>{try{localStorage.setItem("aigzt:draw-prefs",JSON.stringify(Object.fromEntries(ids.map(id=>[id,drawChoice(id)]))))}catch{}};
 for(const id of ids){if(typeof state[id]==="string")setDrawChoice(id,state[id]);
  $(id).addEventListener("click",e=>{const btn=e.target.closest("button[data-value]");if(btn&&setDrawChoice(id,btn.dataset.value))save()})
 }
 $("drawMore").addEventListener("click",()=>{
  const expanded=$("drawStyle").classList.toggle("expanded");
  $("drawMore").textContent=expanded?"收起风格":"更多风格";$("drawMore").setAttribute("aria-expanded",String(expanded));
 });
}
function setCreationMode(){
 $("createDialogTitle").textContent="作图模式";
 $("drawSettings").hidden=false;$("drawResultSection").hidden=false;
 $("drawCancel").hidden=!S.drawBatch;$("drawElapsed").hidden=!S.drawBatch&&$("drawElapsed").textContent==="00:00";
 $("createButton").textContent="生成免费图片";$("createPrompt").placeholder="描述你要生成的图片…";
}
function openCreate(){
 if(!S.user){show("authDialog");return}
 setCreationMode("image");show("createDialog");closeMenu();
 if(!$("drawResults").children.length&&!S.drawBatch){const owner=S.user.id;void (async()=>{let record;try{record=JSON.parse(localStorage.getItem(deviceMediaKey("draw-latest"))||"null")}catch{};if(!record||![1,2,4].includes(record.count))return;for(let i=0;i<record.count;i++){const blob=await deviceMediaGet(owner+":draw:"+record.id+":"+i);if(!blob||S.user?.id!==owner||S.drawBatch||S.createMode!=="image")continue;const tile=drawTile(i+1,"本机图片",record.shape);await drawResult(tile,URL.createObjectURL(blob),cachedImageModel(blob))}})().catch(()=>{})}
}
async function generateMedia(){if(!S.user){show("authDialog");return}await runFreeDraw()}
const oauthBase64=(b)=>btoa(Array.from(b,x=>String.fromCharCode(x)).join("")).replace(/\+/g,"-").replace(/\//g,"_").replace(/=/g,"");
async function beginOpenRouterOAuth(){
 if(!S.user){show("authDialog");return}
 const verifier=oauthBase64(crypto.getRandomValues(new Uint8Array(32)));
 const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier)));
 const state=oauthBase64(crypto.getRandomValues(new Uint8Array(16)));
 sessionStorage.setItem("aigzt:or-pkce",JSON.stringify({verifier,state,created:Date.now(),model:S.provider==="openrouter"?S.model:undefined}));
 const callback=new URL("/",location.origin);
 callback.searchParams.set("oauth_state",state);
 location.assign("https://openrouter.ai/auth?callback_url="+encodeURIComponent(callback.toString())+
  "&code_challenge="+oauthBase64(digest)+"&code_challenge_method=S256");
}
async function finishOpenRouterOAuth(){
 const u=new URL(location.href),code=u.searchParams.get("code"),state=u.searchParams.get("oauth_state");
 if(!code)return;
 history.replaceState(null,"",location.pathname);
 const pending=sessionStorage.getItem("aigzt:or-pkce");
 sessionStorage.removeItem("aigzt:or-pkce");
 if(!pending||!state){flashError("OpenRouter 授权状态已失效，请重新登录授权");return}
 let saved;
 try{saved=JSON.parse(pending)}catch{flashError("OpenRouter 授权状态损坏");return}
 if(saved.state!==state||Date.now()-saved.created>600000){flashError("OpenRouter 授权超时或校验失败");return}
 if(!S.user){flashError("请先登录 IMAI 后重新授权 OpenRouter");return}
 try{
  const result=await api("/api/openrouter/exchange",{code,verifier:saved.verifier});
  const d=await api("/api/connections",{provider:"openrouter",apiKey:result.key,model:saved.model||undefined,consent:false});
  S.savedProviders.openrouter={model:d.connection.model,consent:false,verified:!!d.connection.verified,updatedAt:d.connection.updatedAt};
  S.connected.openrouter=d.models||[];
  S.provider="openrouter";S.model=d.connection.model;S.modelTitle="OpenRouter · "+S.model;S.allowPaid=false;rememberChatModelSelection();updateModelTitle();
  refreshSourceChips();openKeyPanel("openrouter");
  $("keyStatus").textContent="授权成功，密钥已加密保存";
 }catch(e){flashError("OpenRouter 授权失败："+humanError(e))}
}
async function login(event){
 event.preventDefault();
 const form=$("authForm"),email=form.elements.email.value.trim(),password=form.elements.password.value;
 $("authSubmit").disabled=true;$("authError").textContent="";
 try{
  if(S.authRegister||S.authRecovery){if(!S.authChallenge||!/^[0-9]{6}$/.test(form.elements.code.value.trim()))throw Error("请先发送并填写 6 位验证码")}
  if(S.authRecovery){await api("/api/reset-password",{email,password,code:form.elements.code.value.trim(),challenge:S.authChallenge});setAuthMode("login");$("authError").textContent="密码已重置，请使用新密码登录";return}
  const d=await api(S.authRegister?"/api/register":"/api/login",{email,password,...(S.authRegister?{code:form.elements.code.value.trim(),challenge:S.authChallenge}:{})});
  ++accountFetchEpoch;S.user=d.user;restoredChatModelOwner=null;activateModelPrefOwner(String(d.user.id));restoreChatModelSelection();chatModelPreferenceReady=true;setAuthUI();hide("authDialog");form.reset();const draft=$("prompt").value;newChat();setComposerDraft(draft);saveNormalDraft();void loadModelHistory();void loadCatalog();
  await Promise.all([fetchMe(),fetchChats(),fetchConnections()]);
  const brand=pendingHomeBrand;pendingHomeBrand=null;if(brand)openHomeBrand(brand);
 }catch(e){$("authError").textContent=humanError(e)}
 finally{$("authSubmit").disabled=false}
}
let authCodeTimer=null,authFormGeneration=0;
function clearAuthCode(){
 ++authFormGeneration;S.authChallenge="";
 clearInterval(authCodeTimer);authCodeTimer=null;
 $("authForm").elements.code.value="";
 const button=$("sendAuthCode");button.disabled=false;button.textContent="发送验证码";
}
function toggleAuth(){setAuthMode(S.authRegister||S.authRecovery?"login":"register")}
function setAuthMode(mode){
 S.authRecovery=mode==="recover";S.authRegister=mode==="register";
 clearAuthCode();$("authForm").elements.password.value="";
 $("authTitle").textContent=S.authRecovery?"找回密码":S.authRegister?"注册":"登录";
 $("authSubmit").textContent=S.authRecovery?"重置密码":S.authRegister?"注册":"登录";
 $("switchAuth").textContent=S.authRecovery?"返回登录":S.authRegister?"已有账号？登录":"没有账号？注册";
 $("authCodeRow").hidden=mode==="login";$("forgotAuth").hidden=mode!=="login";
 $("authError").textContent="";
 $("authPassword").setAttribute("autocomplete",mode==="login"?"current-password":"new-password");
}
function openRecovery(){setAuthMode("recover");show("authDialog")}
async function sendAuthCode(){
 if(!S.authRegister&&!S.authRecovery)return;
 const email=$("authEmail").value.trim(),mode=S.authRecovery?"recover":"register",button=$("sendAuthCode");
 if(button.disabled)return;
 if(!email){$("authError").textContent="请先填写邮箱";return}
 clearAuthCode();const generation=authFormGeneration;
 button.disabled=true;$("authError").textContent="";
 try{
  const d=await api("/api/send-code",{email,mode});if(generation!==authFormGeneration)return;
  S.authChallenge=d.challenge;let left=Number(d.resendAfter||60);
  button.textContent=`${left}s 后重发`;
  authCodeTimer=setInterval(()=>{if(--left<=0){clearInterval(authCodeTimer);authCodeTimer=null;button.disabled=false;button.textContent="发送验证码"}else button.textContent=`${left}s 后重发`},1000);
 }catch(e){if(generation===authFormGeneration){button.disabled=false;button.textContent="发送验证码";$("authError").textContent=humanError(e)}}
}
async function account(){
 if(!S.user){show("authDialog");return}
 if(!confirm("确定退出当前 IMAI 账号？聊天记录会保存在你的云端。"))return;
 try{await api("/api/logout",{});if(selectedChatMode==="local"){leaveLocalMode();setFreeDefault(false)}stopDrawBatch();$("drawResults").replaceChildren();$("drawPrevious").replaceChildren();$("drawPreviousSection").hidden=true;$("drawElapsed").hidden=true;$("drawElapsed").textContent="00:00";$("createStatus").textContent="";uploadedFilesOwner=null;uploadedFilesSignature="";uploadedFileItems=[];uploadedFileCursor="";filesBackPage=null;ivClose();++uploadedFilesRequest;$("savedFiles").replaceChildren();$("filesMore").hidden=true;++accountFetchEpoch;connectionsFlight=null;S.user=null;syncChatToolsOwner();S.quota=null;S.chats=[];S.chatId=null;S.keys={};S.connected={};S.savedProviders={};S.connectionsLoaded=false;S.connectionsLoading=false;connectionsReadFailed=false;S.freeToolsMode=false;S.freeToolsCategory="全部";restoredChatModelOwner=null;activateModelPrefOwner(null);setFreeDefault(false);S.projects=[];S.activeProjectId=null;S.notes=[];newChat();setAuthUI();renderHistory()}
 catch(e){flashError("退出失败："+humanError(e))}
}
async function verifyKey(event){
 event.preventDefault();
 if(!S.user){show("authDialog");return}
 const owner=S.user.id,p=$("keyProvider").value,key=$("personalKey").value.trim(),shortcut=homeBrandBinding?.provider===p?homeBrandBinding:null;
 if(!key){if(expandedProvider===p){$("keyStatus").textContent=S.savedProviders[p]?"已保存密钥。可在管理中重新验证，换密钥时再填写。":"请输入 API Key";return}if(S.savedProviders[p]){await useSavedConnection();return}$("keyStatus").textContent="请先从官方页面获取 API Key";return}
 const submit=event.submitter||$("keyForm").querySelector('[type="submit"]');
 if(submit?.disabled)return;
 const directorySave=expandedProvider===p;
 if(submit)submit.disabled=true;
 $("keyStatus").textContent="验证连接中…";
 try{
  const rawModel=$("manualModel").value.trim();
  const folderId=p==="yandex"?(rawModel.match(/^gpt:\/\/([^/]+)\//)?.[1]||rawModel):"";
  if(p==="yandex"&&!/^b1g[a-z0-9]{8,61}$/i.test(folderId))throw Error("请填写 Yandex 文件夹 Folder ID（b1g 开头），不要填写服务账号 ID");
  const manualModel=p==="yandex"?"":rawModel;
  const selectedModel=S.provider===p&&!VIDEO_ONLY_PROVIDERS.has(p)?S.model:"";
  const data=await api("/api/connections",{provider:p,apiKey:key,model:manualModel||(p==="yandex"?undefined:selectedModel)||undefined,...(p==="yandex"?{folderId}:{}),consent:$("allowPaid").checked});
  if(S.user?.id!==owner)return;
  const rec=data.connection;
  if(!rec)throw Error("密钥保存失败");
  S.savedProviders[p]={model:rec.model||"",consent:!!rec.consent,verified:!!rec.verified,updatedAt:rec.updatedAt};
  if(VIDEO_ONLY_PROVIDERS.has(p))delete S.connected[p];else S.connected[p]=Array.isArray(data.models)?data.models:[];
  delete S.keys[p];
  if(directorySave){if(expandedProvider===p)collapseProviderEditor();delete $("providerDirectory").dataset.signature;refreshSourceChips();refreshKeyPanel();renderModels();return}
  if(shortcut){
   refreshSourceChips();refreshKeyPanel();
   if(rec.verified){homeBrandBinding=null;leaveProviderAuthorization();openHomeBrandModels(shortcut)}
   else $("keyStatus").textContent=data.warning||"密钥已保存，模型目录待验证";
   return;
  }
  if(p==="replicate"){refreshSourceChips();refreshKeyPanel();$("keyStatus").textContent=rec.verified?"已验证账户 · 作图入口使用个人额度":"待验证";return}
  if(rec.model&&!retiredVideoModel(p,rec.model)){
   S.provider=p;S.model=rec.model;
   S.modelTitle=p+" · "+(S.connected[p].find(m=>m.id===rec.model)?.name||rec.model);
   S.selectedFree=isFreeModel(p,rec.model);
   rememberChatModelSelection();
  }
  if(!VIDEO_ONLY_PROVIDERS.has(p))S.allowPaid=!!rec.consent;
  updateModelTitle();refreshSourceChips();
  refreshKeyPanel();$("keyStatus").textContent=rec.verified?"":(data.warning||"待验证");
  
 }catch(e){$("keyStatus").textContent="连接失败："+humanError(e)}
 finally{if(submit)submit.disabled=false}
}
function isImEmbedded(){return window.parent!==window&&new URLSearchParams(location.search).get("embed")==="im"}
function embeddedEditable(active){
 return !!active&&!active.disabled&&!active.readOnly&&(active.isContentEditable===true||(/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName||"")&&!["button","checkbox","radio","submit","file","hidden","reset","range","color","image"].includes(String(active.type||"").toLowerCase())));
}
function wireImEmbeddedViewport(){
 if(!isImEmbedded())return;
 let previous=null,frame=0;
 const report=focused=>{if(previous===focused)return;previous=focused;window.parent.postMessage({type:"im:app-focus",focused},"https://youxuansi.online")};
 const sync=()=>report(embeddedEditable(document.activeElement));
 document.addEventListener("focusin",()=>{if(frame)cancelAnimationFrame(frame);frame=0;sync()},true);
 document.addEventListener("focusout",()=>{if(frame)cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{frame=0;sync()})},true);
 window.addEventListener("pagehide",()=>{if(frame)cancelAnimationFrame(frame);frame=0;report(false)});
 window.addEventListener("pageshow",sync);
 sync();
}
function syncInstalledPwaLayout(){
 const root=document.documentElement,embedded=isImEmbedded();
 root.classList.toggle("aigzt-im-embedded",embedded);
 if(embedded){root.classList.remove("aigzt-ios-pwa","aigzt-keyboard-visible");root.style.removeProperty("--aigzt-pwa-height");root.style.removeProperty("--aigzt-visible-height");root.style.removeProperty("--aigzt-visible-top");return}
 const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent);
 const installed=navigator.standalone===true||(ios&&window.matchMedia("(display-mode: standalone)").matches);
 document.documentElement.classList.toggle("aigzt-ios-pwa",ios&&installed);
}
// Chat-only shortcuts: reveal on manual scrolling, without changing message geometry.
function wireChatScrollArrows(){
 const viewport=$("conversation"),control=$("chatScrollArrows"),up=$("chatScrollUp"),down=$("chatScrollDown");
 if(!viewport||!control||!up||!down)return;
 let intentUntil=0,timer=null;
 const hideArrows=()=>{clearTimeout(timer);timer=null;control.hidden=true};
 const valid=()=>!viewport.hidden&&!viewport.classList.contains("empty-chat")&&!S.freeToolsMode&&!$("shell").classList.contains("menu-open")&&viewport.scrollHeight-viewport.clientHeight>16;
 const showArrows=()=>{
  if(!valid()){hideArrows();return}
  const main=viewport.parentElement.getBoundingClientRect(),bounds=viewport.getBoundingClientRect();
  control.style.bottom=Math.max(8,main.bottom-bounds.bottom+10)+"px";
  up.disabled=viewport.scrollTop<=5;down.disabled=viewport.scrollHeight-viewport.clientHeight-viewport.scrollTop<=5;
  control.hidden=false;clearTimeout(timer);timer=setTimeout(hideArrows,2000);
 };
 const mark=()=>{intentUntil=Date.now()+2200};
 viewport.addEventListener("touchmove",mark,{passive:true});
 viewport.addEventListener("wheel",mark,{passive:true});
 viewport.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")mark()},{passive:true});
 viewport.addEventListener("scroll",()=>{if(!valid())hideArrows();else if(Date.now()<intentUntil||!control.hidden)showArrows()},{passive:true});
 const jump=end=>{if(!valid()){hideArrows();return}mark();viewport.scrollTo({top:end?viewport.scrollHeight:0,behavior:window.matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"});showArrows()};
 up.addEventListener("click",()=>jump(false));down.addEventListener("click",()=>jump(true));
 window.addEventListener("resize",hideArrows,{passive:true});
 window.visualViewport?.addEventListener("resize",hideArrows,{passive:true});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)hideArrows()});
 const observer=new MutationObserver(()=>{if(!valid())hideArrows()});
 observer.observe(viewport,{attributes:true,attributeFilter:["hidden","class"]});observer.observe($("shell"),{attributes:true,attributeFilter:["class"]});
}

function wireCatalogSearch(toggleId,panelId,inputId){
 const toggle=$(toggleId),panel=$(panelId),input=$(inputId);
 const set=open=>{
  panel.hidden=!open;toggle.setAttribute("aria-expanded",String(open));
  if(open)input.focus({preventScroll:true});
  else if(input.value){input.value="";input.dispatchEvent(new Event("input",{bubbles:true}))}
 };
 toggle.addEventListener("click",()=>set(panel.hidden));
 input.addEventListener("keydown",event=>{
  if(event.key!=="Escape")return;
  event.preventDefault();event.stopPropagation();set(false);toggle.focus({preventScroll:true});
 });
}
function publicSearchUrl(value){
 if(typeof value!=="string"||value.length>2048)return "";
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password?u.href:""}catch{return ""}
}
function publicSearchCleanText(value,max){return typeof value==="string"?value.replace(/<[^>]*>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").trim().slice(0,max):""}
function publicSearchHttps(value,host){
 if(typeof value!=="string"||value.length>2048)return "";
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&(!host||u.hostname===host)?u.href:""}catch{return ""}
}
function publicSearchWikiRows(data){
 const pages=Object.values(data?.query?.pages||{}).sort((a,b)=>(a.index||0)-(b.index||0)),results=[],seen=new Set();
 for(const page of pages){
  const info=page.imageinfo?.[0],meta=info?.extmetadata||{},label=publicSearchCleanText(meta.LicenseShortName?.value,40);
  const licenseURL=publicSearchHttps(String(meta.LicenseUrl?.value||"").replace(/^http:\/\/creativecommons\.org\//i,"https://creativecommons.org/"),"creativecommons.org");
  if(!info||!["image/jpeg","image/png","image/webp","image/gif"].includes(info.mime)||!licenseURL||!(/^(?:CC BY(?:-SA)?(?: [0-9.]+)?|CC0(?: [0-9.]+)?|Public domain|PDM)$/i.test(label)))continue;
  const licensePath=new URL(licenseURL).pathname;
  if(!/^\/(?:licenses\/(?:by|by-sa)\/|publicdomain\/(?:zero|mark)\/)/i.test(licensePath))continue;
  const url=publicSearchHttps(info.descriptionurl,"commons.wikimedia.org"),image=publicSearchHttps(info.thumburl,"upload.wikimedia.org");
  if(!url||!image||seen.has(url))continue;
  seen.add(url);results.push({title:publicSearchCleanText(String(page.title||"").replace(/^File:/i,""),140)||"查看原图",url,image,creator:publicSearchCleanText(meta.Artist?.value,120),license:label,licenseUrl:licenseURL});
  if(results.length===12)break;
 }
 return results;
}
function publicSearchPreview(value){
 const url=publicSearchUrl(value);if(!url)return "";
 const host=new URL(url).hostname;
 return /^encrypted-tbn\d*\.gstatic\.com$/i.test(host)||/(^|\.)bdimg\.com$|(^|\.)bdstatic\.com$/i.test(host)?url:"";
}
function publicSearchRows(mode,data){
 if(!Array.isArray(data?.results))throw Error("搜索服务未返回有效结果");
 const expected=data.source;
 if(!(mode==="web"?["Tavily","Firecrawl","TinySearch","Context.dev","Exa","SerpWiz","百度","Bright Data","Scrappa","SerpApi"].includes(expected):["Wikimedia Commons","百度","Bright Data","Scrappa","SerpApi"].includes(expected)))throw Error("搜索服务未返回有效来源");
 const results=[],seen=new Set(),text=(s,n)=>typeof s==="string"?s.trim().slice(0,n):"";
 for(const item of data.results){
  const url=publicSearchUrl(item?.url);if(!url)continue;
  const title=text(item.title,140)||"查看原网页";
  if(mode==="web"){if(seen.has(url))continue;seen.add(url);results.push({title,url,description:text(item.description,240)})}
  else if(expected==="Wikimedia Commons"){
   const image=publicSearchUrl(item.image),licenseUrl=publicSearchUrl(item.licenseUrl);
   if(!image||!licenseUrl||new URL(url).hostname!=="commons.wikimedia.org"||new URL(image).hostname!=="upload.wikimedia.org"||new URL(licenseUrl).hostname!=="creativecommons.org"||!text(item.license,40)||seen.has(url))continue;
   seen.add(url);results.push({title,url,image,creator:text(item.creator,120),license:text(item.license,40),licenseUrl});
  }else{
   const image=publicSearchPreview(item.image);if(!image||seen.has(image))continue;
   seen.add(image);results.push({title,url,image});
  }
  if(results.length===(mode==="web"?8:12))break;
 }
 results.source=expected;return results;
}
function validatePublicSearchQuery(query){
 query=String(query||"").trim();
 if(!query||query.length>160||/[\x00-\x1f\x7f]/.test(query)||/(?:api[ _-]?key|password|token|secret|密码|密钥)\s*[:=]|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|[a-z0-9+/_=-]{48,}/i.test(query))throw Error("请输入简短公开关键词，不要填写账号、密码或密钥");
 return query;
}
const browserSearchCache=new Map();
async function publicSearchRequest(mode,query,signal){
 query=validatePublicSearchQuery(query);
 if(mode!=="web"&&mode!=="images")throw Error("搜索类型无效");
 const opts={credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",cache:"no-store",signal};
 const key=mode+":"+query.toLowerCase(),cached=browserSearchCache.get(key),now=Date.now();
 if(cached&&cached.expires>now)return cached.rows;
 let data;
 if(mode==="web"){
  let resp;
  try{
   resp=await fetch("/api/public-search",{...opts,method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode,query})});
   data=await resp.json().catch(()=>null);
  }catch(e){if(signal?.aborted)throw e}
  if(!resp||[429,502,503,504].includes(resp.status)||resp.ok&&(!data?.ok||!Array.isArray(data.results)||!data.results.length)){
   const backup=await fetch("https://api.firecrawl.dev/v2/search",{...opts,method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,limit:8,safe:true,highlights:false})});
   if(!backup.ok)throw Error(backup.status===429?"免费网页搜索额度已达上限（429）":"网页搜索暂不可用（"+backup.status+"）");
   const result=await backup.json();
   if(result?.success!==true||!Array.isArray(result.data?.web))throw Error("网页搜索未成功返回");
   data={ok:true,source:"Firecrawl",results:result.data.web};
  }else if(!resp.ok||!data?.ok)throw Error(data?.error||"搜索服务暂不可用（"+resp.status+"）");
 }else{
  try{
  let wikiQuery=query;
  if(/[\u3400-\u9fff]/.test(query))try{
   const u="https://www.wikidata.org/w/api.php?"+new URLSearchParams({action:"wbsearchentities",search:query,language:"zh",uselang:"en",type:"item",limit:"3",format:"json",origin:"*"});
   const lookup=await fetch(u,{...opts,signal:signal?AbortSignal.any([signal,AbortSignal.timeout(3000)]):AbortSignal.timeout(3000)});
   if(lookup.ok){const item=(await lookup.json()).search?.find(x=>x.match?.text===query&&typeof x.label==="string"&&x.label.length<=160&&/[A-Za-z]/.test(x.label));if(item)wikiQuery=item.label}
  }catch(e){if(signal?.aborted)throw e}
  const u="https://commons.wikimedia.org/w/api.php?"+new URLSearchParams({action:"query",generator:"search",gsrsearch:wikiQuery,gsrnamespace:"6",gsrlimit:"12",prop:"imageinfo",iiprop:"url|extmetadata|mime",iiurlwidth:"500",iiextmetadatafilter:"Artist|LicenseShortName|LicenseUrl",format:"json",origin:"*"});
  const resp=await fetch(u,{...opts,signal:signal?AbortSignal.any([signal,AbortSignal.timeout(5000)]):AbortSignal.timeout(5000)});
  if(!resp.ok)throw Error("图片搜索暂不可用（"+resp.status+"）");
  const result=await resp.json();
  if(result.error)throw Error("图片搜索暂未返回有效结果");
  data={ok:true,source:"Wikimedia Commons",results:publicSearchWikiRows(result)};
  }catch(e){if(signal?.aborted)throw e}
  if(!data?.results?.length){
   const resp=await fetch("/api/public-search",{...opts,method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode,query})});
   const backup=await resp.json().catch(()=>null);
   if(resp.ok&&backup?.ok)data=backup;
   else if(!data)throw Error(backup?.error||"图片搜索暂不可用");
  }
 }
 const rows=publicSearchRows(mode,data);
 if(rows.length){if(browserSearchCache.size>=30)browserSearchCache.delete(browserSearchCache.keys().next().value);browserSearchCache.set(key,{expires:now+300000,rows})}
 return rows;
}
let publicSearchMode=null,publicSearchPreviousPlaceholder="";
function resetPublicSearchSelection(){
 if(!publicSearchMode)return;
 publicSearchMode=null;
 $("publicSearchOptions").hidden=true;
 for(const button of els("[data-public-search]"))button.setAttribute("aria-pressed","false");
 $("prompt").placeholder=publicSearchPreviousPlaceholder||"向 AI 提问…";
 publicSearchPreviousPlaceholder="";
}
function choosePublicSearch(mode){
 if(!publicSearchMode)publicSearchPreviousPlaceholder=$("prompt").placeholder;
 publicSearchMode=mode;
 $("publicSearchOptions").hidden=false;
 for(const button of els("[data-public-search]"))button.setAttribute("aria-pressed",String(button.dataset.publicSearch===mode));
 $("prompt").placeholder=mode==="web"?"搜索公开网页…":"搜索图片…";
 $("publicSearchTip").textContent=mode==="web"?"搜索网页":"搜索图片";
}
function publicSearchLink(label,url,cls=""){
 const link=node("a",cls,label);link.href=url;link.target="_blank";link.rel="noopener noreferrer";link.referrerPolicy="no-referrer";return link;
}
function renderPublicSearch(rows,mode,root,status){
 root.replaceChildren();root.classList.toggle("public-search-images",mode==="images");let failed=0;
 for(const row of rows){
  const card=node("article","public-search-card"),title=publicSearchLink(row.title,row.url,"public-search-title");
  if(mode==="images"){
   const img=node("img");img.alt=row.title;img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";
   img.addEventListener("error",()=>{if(!card.isConnected)return;card.remove();failed++;status.textContent=rows.length===failed?"图片来源暂不可预览，请更换关键词":"找到 "+(rows.length-failed)+" 张可预览图片（"+failed+" 张来源不可用）"},{once:true});img.src=row.image;
   const picture=publicSearchLink("",row.url,"public-search-picture");const attribution=[row.title,row.creator,row.license].filter(Boolean).join(" · ");
   picture.setAttribute("aria-label",attribution);picture.title=attribution;picture.append(img);card.append(picture);
  }else{
   card.append(title,node("small","public-search-meta",new URL(row.url).hostname),node("p","public-search-description",row.description));
  }
  root.append(card);
 }
}
async function sendPublicSearch(){
 if(!publicSearchMode||S.busy||chatOpenLoading)return;
 if(S.attachments.length){flashError("联网搜索只需要文字，请先移除附件");return}
 const mode=publicSearchMode,typed=$("prompt").value.trim();
 let query;
 try{query=validatePublicSearchQuery(mode==="images"?typed.replace(/(?:图片|照片|图像)\s*$/,"").trim()||typed:typed)}catch(err){flashError(humanError(err));return}
 const owner=S.user?.id,epoch=chatOpenEpoch,viewport=$("conversation");
 cancelOpenedChatAnchor?.();hideWelcome();
 const sent=node("div","message user public-search-query"),sentBubble=node("div","bubble",typed);
 sent.append(sentBubble);$("messageList").append(sent);
 const turn=node("div","message assistant public-search-turn"),head=node("div","public-search-heading"),label=node("strong","",mode==="web"?"网页搜索":"图片搜索"),src=node("small","public-search-meta","");
 head.append(label);
 const status=node("p","small-note public-search-status","搜索中…"),root=node("div","public-search-results");
 status.setAttribute("role","status");turn.append(head,status,root,src);$("messageList").append(turn);
 viewport.scrollTop=viewport.scrollHeight;
 resetPublicSearchSelection();setComposerDraft("");saveNormalDraft();flashError("");
 const run=beginComposerRun(owner),controller=run.controller;
 const current=()=>turn.isConnected&&chatOpenEpoch===epoch&&S.user?.id===owner;
 const timer=setTimeout(()=>controller.abort(),20000);
 try{
  const rows=await publicSearchRequest(mode,query,controller.signal);
  if(!current())return;
  src.textContent=rows.length?"来源："+rows.source:"";
  status.textContent=rows.length?"找到 "+rows.length+" 条结果":"没有找到结果，换个关键词试试";
  renderPublicSearch(rows,mode,root,status);
 }catch(err){
  if(current())status.textContent=controller.signal.aborted?(run.controller.signal.aborted&&$("sendBtn").disabled?"已停止搜索":"搜索超时，请稍后再试"):err?.message||"搜索失败";
 }finally{clearTimeout(timer);finishComposerRun(run)}
}
function submitComposerInput(){
 return publicSearchMode?sendPublicSearch():sendMessage();
}
function wirePublicSearch(closeAttachmentActions){
 for(const b of els("[data-public-search]"))b.addEventListener("click",()=>{
  if(S.busy||chatOpenLoading)return;
  choosePublicSearch(b.dataset.publicSearch);closeAttachmentActions();$("prompt").focus({preventScroll:true});
 });
 $("publicSearchCancel").addEventListener("click",resetPublicSearchSelection);
}
function wire(){
 wireCatalogSearch("modelSearchToggle","modelSearchPanel","modelSearch");
 wireCatalogSearch("freeToolsSearchToggle","freeToolsSearchPanel","freeToolsSearch");
 syncInstalledPwaLayout();wireImEmbeddedViewport();
 wireDrawerGestures();
 wireDesktopResize();
 for(const button of $("homeAiBrands").querySelectorAll("button[data-brand]"))button.addEventListener("click",()=>openHomeBrand(button.dataset.brand));
 $("sidebarChatScroll").addEventListener("scroll",()=>{positionHistoryActions();void loadOlderHistory()},{passive:true});
 window.addEventListener("resize",positionHistoryActions,{passive:true});
 window.visualViewport?.addEventListener("resize",positionHistoryActions,{passive:true});
 $("actionsDialog").addEventListener("close",()=>{if(!$("actionsDialog").open)closeHistoryActions()});
 document.addEventListener("pointerdown",event=>{
  if(historyActionAnchor&&!$("actionsDialog").contains(event.target)&&!historyActionAnchor.contains(event.target))closeHistoryActions();
 });
 // Capture click also covers iOS touch-generated clicks and keyboard activation.
 document.addEventListener("click",closeOutsideMessageMore,true);
 $("conversation").addEventListener("scroll",closeMessageMore,{passive:true});
 window.addEventListener("resize",closeMessageMore,{passive:true});
 document.addEventListener("keydown",event=>{if(event.key==="Escape")closeMessageMore()});
 window.addEventListener("resize",refreshUserMessageFolds,{passive:true});
 window.addEventListener("hashchange",restoreWorkspaceRoute);
 window.addEventListener("popstate",onLayerPop);
 for(const dialog of document.querySelectorAll("dialog")){dialog.addEventListener("cancel",e=>{e.preventDefault();backDialog(dialog.id)});dialog.addEventListener("close",queueLayerSync)}
 $("menuBtn").addEventListener("click",toggleSidebar);
 const sidebarBreakpoint=window.matchMedia("(min-width:901px)");
 syncSidebarButton();
 const syncSidebarViewport=()=>{closeMenu();syncSidebarButton()};
 if(sidebarBreakpoint.addEventListener)sidebarBreakpoint.addEventListener("change",syncSidebarViewport);
 else sidebarBreakpoint.addListener?.(syncSidebarViewport);
 $("sideShade").addEventListener("click",closeMenu);
 $("navChat").addEventListener("click",()=>{legacyHistoryView=false;if(legacyChatOpen&&!S.busy){newChat(true,true)}S.activeProjectId=null;S.archivedView=false;S.chats=[];renderHistory();void fetchChats()});
 $("historyLegacy").addEventListener("click",()=>{if(S.busy||selectedChatMode==="local")return;legacyHistoryView=true;S.activeProjectId=null;S.archivedView=false;S.chats=[];renderHistory();void fetchChats()});
 $("historyToggle").addEventListener("click",()=>void listArchived(true));
 $("navFreeTools").addEventListener("click",()=>enterWorkspace("tools"));
 $("navDraw").addEventListener("click",()=>{openCreate()});
 $("freeToolsClose").addEventListener("click",returnWorkspace);
 $("freeToolsSearch").addEventListener("input",renderFreeTools);
 $("navCode").addEventListener("click",()=>{startCoding()});
 

 $("navFiles").addEventListener("click",()=>void openFiles());
 $("navKeys").addEventListener("click",()=>{closeMenu();openKeyPanel()});
 $("groqConnect").addEventListener("click",openUsageFromDrawer);
 $("settingsDialog").addEventListener("close",()=>{resetUsageDrawerView();resetMemoryEditor();setSettingsCustomizePane("memory");modeDirectiveView=null;$("modeDirectiveEditor").hidden=true;$("modeDirectiveEdit").hidden=true;$("modelInstruction").value=""});
 $("newChat").addEventListener("click",()=>newChat());
 $("headerNew").addEventListener("click",()=>newChat());
 const composerPrompt=$("prompt");
 composerPrompt.addEventListener("input",()=>{sizeComposerPrompt(true);saveNormalDraft()});
 let composerPromptWidth=0;
 if(typeof ResizeObserver==="function"){
  new ResizeObserver(([entry])=>{
   const width=entry.contentRect.width;
   if(width===composerPromptWidth)return;
   composerPromptWidth=width;
   if(width>0)sizeComposerPrompt();
  }).observe(composerPrompt);
 }else window.addEventListener("resize",()=>sizeComposerPrompt(),{passive:true});
 sizeComposerPrompt();
 $("searchBtn").addEventListener("click",()=>{closeMenu();show("searchDialog");$("chatSearchInput").focus()});
 $("accountBtn").addEventListener("click",()=>{if(!S.user)show("authDialog");else void openSettings()});
 $("accountAvatar").addEventListener("click",()=>{if(!S.user)show("authDialog")});
 $("settingsBtn").addEventListener("click",()=>void openSettings(true));
 $("recoverWorkButton").addEventListener("click",()=>void syncWorkReceiptPointer(S.user?.id,true));
 $("settingsCustom").addEventListener("toggle",event=>{if(event.currentTarget.open){selectModeDirective(selectedChatMode,true);setSettingsCustomizePane("memory")}else modeDirectiveView=null});
 for(const radio of els('input[name="chatTextSize"]'))radio.addEventListener("change",()=>{if(!radio.checked||!Object.hasOwn(CHAT_TEXT_SIZES,radio.value))return;try{localStorage.setItem(accountChatTextSizeKey(),radio.value);localStorage.setItem(CHAT_TEXT_SIZE_KEY,radio.value);applyChatTextSize(radio.value);previewChatTextSize(radio.value);$("chatTextSizeStatus").textContent=""}catch{$("chatTextSizeStatus").textContent="保存失败，请重试"}});
 for(const b of els("[data-usage-range]"))b.addEventListener("click",()=>{usageRange=b.dataset.usageRange;for(const x of els("[data-usage-range]"))x.setAttribute("aria-pressed",String(x===b));void loadUsageOverview()});
 initYouCreditForm();
 $("settingsUsage").addEventListener("toggle",()=>{if($("settingsUsage").open){void loadUsageOverview();void loadZeroGpuQuota("personal")}});
 $("settingsUsageRefresh").addEventListener("click",()=>{void loadUsageOverview(true);void loadZeroGpuQuota("all")});
 const usageCounting=$("usageCounting"),usageExplain=$("settingsUsageExplain");
 usageExplain.addEventListener("click",()=>usageCounting.scrollIntoView({block:"start"}));
 $("settingsDictationLang").addEventListener("change",event=>{
  const lang=event.target.value;
  if(!["auto","zh-CN","zh-TW","en-US","ja-JP"].includes(lang))return;
  try{localStorage.setItem("aigzt:dictation-language",lang)}catch{flashError("语音语言设置未保存，请检查浏览器权限")}
 });
 $("settingsOpenConnections").addEventListener("click",()=>openKeyPanel());
 initIsolatedBuildPanel();
 $("settingsConnectorManager").addEventListener("click",openConnectorManager);

 $("connectorManagerRefresh").addEventListener("click",()=>void loadConnectorManager());
 $("connectorManagerSearch").addEventListener("input",renderConnectorManager);
 for(const button of els("[data-manager-tab]"))button.addEventListener("click",()=>{connectorManager.tab=button.dataset.managerTab;connectorManager.expanded="";renderConnectorManager();$("connectorManagerContent").scrollTop=0});
 $("settingsOpenFiles").addEventListener("click",()=>void openFiles(false,true));$("filesMore").addEventListener("click",()=>void openFiles(true));
 $("settingsOpenCoding").addEventListener("click",()=>{
  if($("prompt").value.trim()&&!confirm("进入编程助手会替换当前未发送的草稿，继续吗？"))return;
  hide("settingsDialog");startCoding();
 });
 $("settingsExportChat").addEventListener("click",()=>{
  if(!S.chatId)return;
  const btn=$("settingsExportChat");btn.disabled=true;
  void exportChat(S.chatId).catch(e=>flashError(humanError(e))).finally(()=>{btn.disabled=false});
 });
 /* Photo input is physically over the labeled control; native click opens the iOS picker. */
 for(const id of ["avatarInput","avatarQuickInput"]){$(id).addEventListener("change",e=>{
  const file=e.target.files?.[0];e.target.value="";
  if(!file)return;
  void uploadAvatar(file);
 })}
 $("settingsLogout").addEventListener("click",()=>{hide("settingsDialog");void account(true)});
 $("personalKey").addEventListener("input",syncChatConnectButton);
 $("searchForm").addEventListener("submit",searchChats);
 $("chatSearchInput").addEventListener("compositionstart",()=>{chatSearchComposing=true;clearTimeout(chatSearchTimer);++chatSearchSerial});
 $("chatSearchInput").addEventListener("compositionend",()=>{chatSearchComposing=false;queueChatSearch()});
 $("chatSearchInput").addEventListener("input",e=>{if(!chatSearchComposing&&!e.isComposing)queueChatSearch()});
 $("searchDialog").addEventListener("close",()=>{clearTimeout(chatSearchTimer);++chatSearchSerial;chatSearchComposing=false});
 $("memoryForm").addEventListener("submit",e=>void saveNote(e));
 $("settingsMemoryTab").addEventListener("click",()=>setSettingsCustomizePane("memory"));
 $("settingsDirectiveTab").addEventListener("click",()=>setSettingsCustomizePane("directive"));
 $("memoryCancel").addEventListener("click",()=>{resetMemoryEditor(memoryNewDraft);locateSettingsEditor($("memoryInput"))});
 for(const id of ["memoryInput","modelInstruction"]){
  const field=$(id);
  field.addEventListener("input",()=>sizeSettingsEditor(field));
  field.addEventListener("focus",()=>{sizeSettingsEditor(field);revealSettingsEditor(field)});
  field.addEventListener("blur",()=>sizeSettingsEditor(field));
 }

 $("settingMemory").addEventListener("change",e=>{S.memoryEnabled=e.target.checked;void persistPrefs().catch(err=>flashError(humanError(err)))});
 for(const radio of document.querySelectorAll('input[name="appearanceMode"]'))radio.addEventListener("change",e=>{if(e.target.checked)setAppearance(e.target.value)});
 if(appearanceMedia.addEventListener)appearanceMedia.addEventListener("change",syncAppearance);else appearanceMedia.addListener(syncAppearance);
 window.addEventListener("storage",e=>{if(e.key==="aigzt:appearance"){document.documentElement.dataset.appearance=storedAppearance();syncAppearance()}});
 $("settingRainbow").addEventListener("change",e=>{applyTheme(e.target.checked?"rainbow":"plain");void persistPrefs().catch(err=>flashError(humanError(err)))});
 $("settingBreathing").addEventListener("change",e=>{applyTheme(e.target.checked?"breathing":"plain");void persistPrefs().catch(err=>flashError(humanError(err)))});
 $("archivedChats").addEventListener("click",()=>void listArchived());
 for(const tab of els("#modeDirectiveModes [data-directive-mode]"))tab.addEventListener("click",()=>{
  if(modeDirectiveView?.mode===tab.dataset.directiveMode||(!$("modeDirectiveEditor").hidden&&($("modelInstruction").disabled||$("modelInstruction").readOnly)))return;
  selectModeDirective(tab.dataset.directiveMode);
  void openModeDirective();
 });
 $("modeDirectiveEdit").addEventListener("click",()=>void openModeDirective());
 $("modelInstruction").addEventListener("input",()=>{const state=modeDirectiveView;if(state&&modeDirectiveVisible(state))state.drafts.set(state.mode,$("modelInstruction").value)});
 $("modelInstructionSave").addEventListener("click",()=>void saveModeDirective());
 $("savedMessagesBtn").addEventListener("click",()=>void toggleSavedMessages());
 
 $("chatRepoButton").addEventListener("click",()=>void openChatTools("repo"));$("chatConnectorButton").addEventListener("click",()=>void openChatTools("connector"));
 $("chatToolsClose").addEventListener("click",closeChatToolsPanel);
 $("chatToolsPanel").addEventListener("close",()=>{if(!$("chatToolsPanel").open){clearRepoDiscovery();chatTools.panel="";for(const id of ["chatRepoButton","chatConnectorButton"])$(id)?.setAttribute("aria-expanded","false")}});
 const attachmentActions=$("attachmentActions"),attachmentToggle=$("attachmentToggle");
 const closeAttachmentActions=()=>{attachmentActions.hidden=true;attachmentToggle.setAttribute("aria-expanded","false")};
 wirePublicSearch(closeAttachmentActions);
 wireProductImageTemplates(closeAttachmentActions);
 $("cloudinaryImage").addEventListener("click",()=>{closeAttachmentActions();if(!S.user||selectedChatMode!=="personal"||!S.user?.cloudinaryImage)return;setComposerMode("image");selectedImageProvider="cloudinary";writeModelPref("aigzt:personal-draw-model:"+S.user.id,"site-image:cloudinary");$("cloudinaryImage").setAttribute("aria-pressed","true");$("prompt").placeholder="Cloudinary：描述需要生成或修改的图片…";updateComposerModel();refreshChatModeUI();$("prompt").focus({preventScroll:true})});
 $("lightcanvasImage").addEventListener("click",()=>{closeAttachmentActions();if(!S.user||selectedChatMode!=="personal"||!S.user?.lightcanvasImage)return;setComposerMode("image");selectedImageProvider="lightcanvas";writeModelPref("aigzt:personal-draw-model:"+S.user.id,"site-image:lightcanvas");$("lightcanvasImage").setAttribute("aria-pressed","true");$("prompt").placeholder="轻画 AI：描述需要生成或修改的图片…";updateComposerModel();refreshChatModeUI();$("prompt").focus({preventScroll:true})});
 $("prexzyImage").addEventListener("click",()=>{closeAttachmentActions();chooseFreeDrawProvider("prexzy")});
 for(const [id,op] of [["zskyImageMode","image"],["zskyVideoMode","video"]])$(id).addEventListener("click",()=>{closeAttachmentActions();openZSkyMedia(op)});
 $("zskyMediaDialog").addEventListener("close",()=>{$("zskyMediaContent").replaceChildren()});
 $("grexImage").addEventListener("click",()=>{closeAttachmentActions();if(!S.user||selectedChatMode!=="personal"||!S.user?.grexImage)return;setComposerMode("image");selectedImageProvider="grex";writeModelPref("aigzt:personal-draw-model:"+S.user.id,"site-image:grex");$("grexImage").setAttribute("aria-pressed","true");$("prompt").placeholder="GrexLabs：输入英文描述（勿输入隐私内容）…";updateComposerModel();refreshChatModeUI();$("prompt").focus({preventScroll:true})});
 $("anomanImage").addEventListener("click",()=>{closeAttachmentActions();if(!S.user||selectedChatMode!=="personal"||!S.user?.anomanImage)return;setComposerMode("image");selectedImageProvider="anoman";writeModelPref("aigzt:personal-draw-model:"+S.user.id,"site-image:anoman");$("anomanImage").setAttribute("aria-pressed","true");$("prompt").placeholder="Anoman：描述需要生成的图片…";updateComposerModel();refreshChatModeUI();$("prompt").focus({preventScroll:true})});
 attachmentToggle.addEventListener("click",()=>{
  resetPublicSearchSelection();
  if(!attachmentActions.hidden){closeAttachmentActions();return}
  closeComposerMode();closeQuickModels();closeReplyLevel();closePersonalDrawSettings();
  $("cloudinaryImage").hidden=true;
  $("lightcanvasImage").hidden=true;
  $("prexzyImage").hidden=selectedChatMode!=="free"||!S.user?.id;syncFreeDrawDefaultMarks();
  $("grexImage").hidden=true;
  $("anomanImage").hidden=true;
  syncZSkyMediaMenu();if(selectedChatMode==="personal")void loadZSkyBinding();
  attachmentActions.hidden=false;attachmentToggle.setAttribute("aria-expanded","true");
 });
 document.addEventListener("pointerdown",e=>{if(!attachmentActions.hidden&&!attachmentActions.contains(e.target)&&!attachmentToggle.contains(e.target))closeAttachmentActions()});
 document.addEventListener("focusin",e=>{if(!attachmentActions.hidden&&!attachmentActions.contains(e.target)&&!attachmentToggle.contains(e.target))closeAttachmentActions()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!attachmentActions.hidden){e.preventDefault();closeAttachmentActions();attachmentToggle.focus({preventScroll:true})}});
 for(const button of attachmentActions.querySelectorAll("[data-picker]")){
  const input=$(button.dataset.picker);
  button.addEventListener("click",()=>{if(S.uploading)return;closeAttachmentActions();input.click()});
  input.addEventListener("change",e=>{const files=Array.from(e.target.files||[]);e.target.value="";if(files.length)void uploadSelected(files)});
 }
 $("imageMode").addEventListener("click",()=>{
  closeAttachmentActions();if(selectedChatMode==="free"){chooseFreeDrawProvider("free");return}setComposerMode(S.composerMode==="image"?"text":"image");
  $("prompt").focus({preventScroll:true});
 });
 $("codeToggle").addEventListener("click",()=>{
  if(S.composerMode!=="text")setComposerMode("text");
  S.code=!S.code;
  $("codeToggle").classList.toggle("active",S.code);
  $("codeToggle").setAttribute("aria-pressed",String(S.code));
  $("prompt").placeholder=S.code?"描述编程任务…":"向 AI 提问…";
  updateComposerModel();
  $("prompt").focus({preventScroll:true});
 });
 for(const [id,mode] of [["chatAutoChoice","auto"],["chatBoundChoice","free"],["chatPersonalChoice","personal"],["chatLocalChoice","local"]])$(id).addEventListener("click",()=>{if(S.busy)return;composerCatalogMode=mode;switchChatMode(mode);if(mode==="local"){S.query="";$("modelSearch").value="";$("modelScroll").scrollTop=0;void renderLocalModels();return}if(mode==="personal")void loadZSkyBinding();S.query="";$("modelSearch").value="";activateSource("all");$("modelScroll").scrollTop=0});
 $("modelCatalogRetry").addEventListener("click",()=>{void loadCatalog(true)});
 $("modelDialog").addEventListener("click",e=>{const menu=$("chatModeMenu");if(menu.open&&!menu.contains(e.target))menu.open=false});
 const composerModeMenu=$("composerModeMenu"),composerSwitch=$("composerSwitchModel");
 const closeComposerMode=()=>{composerModeMenu.hidden=true;composerSwitch.setAttribute("aria-expanded","false")};
 composerSwitch.addEventListener("click",()=>{if(S.busy)return;closeQuickModels();closeReplyLevel();composerModeMenu.hidden=!composerModeMenu.hidden;composerSwitch.setAttribute("aria-expanded",String(!composerModeMenu.hidden));refreshChatModeUI()});
 $("composerModelCatalog").addEventListener("click",()=>{if(S.busy)return;closeQuickModels();closeComposerMode();closeReplyLevel();openModels(false,selectedChatMode)});
 for(const b of composerModeMenu.querySelectorAll("[data-chat-mode]"))b.addEventListener("click",()=>{
  if(S.busy){closeComposerMode();return}
  const choice=b.dataset.chatMode;closeComposerMode();closeQuickModels();if(S.composerMode!=="text")restoreChatInputMode();composerCatalogMode=choice;switchChatMode(choice);
 });
 document.addEventListener("click",e=>{if(!composerModeMenu.hidden&&!composerModeMenu.contains(e.target)&&!composerSwitch.contains(e.target))closeComposerMode()});
 $("composerModelName").addEventListener("click",()=>{
  if(S.busy)return;closeComposerMode();closeReplyLevel();if(selectedChatMode==="local"){openModels(false,"local");return}const menu=$("composerQuickModels");
  if(!menu.hidden){closeQuickModels();return}
  // Keep the same accessible panel; moving it outside the backdrop-filtered composer avoids viewport clipping.
  if(menu.parentElement!==document.body)document.body.append(menu);
  menu.hidden=false;menu.scrollTop=0;$("composerModelName").setAttribute("aria-expanded","true");
  restorePublicCatalog();renderQuickModels();
  if(S.user?.id&&(!S.connectionsLoaded||!modelHistoryLoaded)){
   // Warm the next open; never reorder or replace the current snapshot.
   if(!S.connectionsLoaded){
    const owner=S.user.id,scope=selectedChatMode;
    void fetchConnections().then(ok=>{
     if(!ok||menu.hidden||S.user?.id!==owner||selectedChatMode!==scope||menu.dataset.quickOwner!==owner||menu.dataset.quickScope!==scope)return;
     delete menu.dataset.quickScope;delete menu.dataset.quickOwner;renderQuickModels();
    });
   }
   void loadModelHistory();
  }
 });
 window.addEventListener("resize",queueQuickModelPosition,{passive:true});
 window.visualViewport?.addEventListener("resize",queueQuickModelPosition,{passive:true});
 window.visualViewport?.addEventListener("scroll",queueQuickModelPosition,{passive:true});
 document.addEventListener("click",e=>{if(!$("composerQuickModels").hidden&&!$("composerQuickModels").contains(e.target)&&!$("composerModelName").contains(e.target))closeQuickModels()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeComposerMode();closeQuickModels()}});
 $("sendBtn").addEventListener("click",e=>{if(activeComposerRun){e.preventDefault();stopComposerRun()}});
 $("chatForm").addEventListener("submit",e=>{e.preventDefault();void submitComposerInput()});
 $("prompt").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();void submitComposerInput()}});
 $("prompt").addEventListener("focus",syncMobileHeight);
 $("prompt").addEventListener("blur",syncMobileHeight);
 // WebKit may allow native page pinch gestures even with a locked viewport.
 // Cancel the browser gesture only; the image viewer retains its own touch zoom.
 const preventPageGesture=e=>{if(e.cancelable)e.preventDefault()};
 document.addEventListener("gesturestart",preventPageGesture,{passive:false});
 document.addEventListener("gesturechange",preventPageGesture,{passive:false});
 window.addEventListener("resize",syncMobileHeight,{passive:true});
 window.addEventListener("resize",()=>{
  positionSettingsViewport();
  if($("settingsDialog").open){sizeSettingsEditor($("memoryInput"));sizeSettingsEditor($("modelInstruction"))}
 },{passive:true});
 window.addEventListener("pageshow",positionSettingsViewport);
 window.visualViewport?.addEventListener("resize",keepModelHallFieldVisible,{passive:true});
 window.visualViewport?.addEventListener("scroll",keepModelHallFieldVisible,{passive:true});
 window.visualViewport?.addEventListener("resize",syncSettingsEditorViewport,{passive:true});
 window.visualViewport?.addEventListener("scroll",positionSettingsViewport,{passive:true});
 window.addEventListener("orientationchange",()=>{composerViewportBaseline=0;installedStableWidth=0;document.documentElement.style.removeProperty("--aigzt-pwa-height");syncMobileHeight()},{passive:true});
 if(window.visualViewport){
  window.visualViewport.addEventListener("resize",syncMobileHeight,{passive:true});
  window.visualViewport.addEventListener("scroll",()=>{if(!document.documentElement.classList.contains("aigzt-ios-pwa")||document.documentElement.classList.contains("aigzt-keyboard-visible")||(document.activeElement===$("prompt")))syncMobileHeight()},{passive:true});
 }
 syncMobileHeight();

 document.addEventListener("keydown",e=>{if(e.key==="Escape")closeChatToolsPanel()});
 for(const btn of els("[data-close]"))btn.addEventListener("click",()=>backDialog(btn.dataset.close));
 $("authLegal").addEventListener("click",()=>{
  void openSettings();
  const legal=$("settingsLegal");legal.open=true;
  requestAnimationFrame(()=>{if($("settingsDialog").open)legal.scrollIntoView({block:"start"})});
 });
 $("authForm").addEventListener("submit",e=>void login(e));
 $("switchAuth").addEventListener("click",toggleAuth);
 $("authEmail").addEventListener("input",clearAuthCode);
 $("forgotAuth").addEventListener("click",openRecovery);
 $("sendAuthCode").addEventListener("click",()=>void sendAuthCode());
 $("keyForm").addEventListener("submit",e=>void verifyKey(e));
 $("useSavedKey").addEventListener("click",()=>void useSavedConnection());
 $("allowPaid").addEventListener("change",()=>{
  const provider=$("keyProvider").value,consent=$("allowPaid").checked;
  if(!S.savedProviders[provider])return;
  void api("/api/connections/"+provider+"/consent",{consent}).then(()=>{
    S.savedProviders[provider].consent=consent;
    if(S.provider===provider)S.allowPaid=consent;
    $("keyStatus").textContent=consent?"已授权使用个人额度":"已关闭个人额度授权";
  }).catch(e=>{$("allowPaid").checked=!consent;$("keyStatus").textContent=humanError(e)});
 });
 $("openrouterLogin").addEventListener("click",()=>void beginOpenRouterOAuth().catch(e=>{$("keyStatus").textContent=humanError(e)}));
 $("keyProvider").addEventListener("change",refreshKeyPanel);
 $("bindProviderQuick").addEventListener("click",()=>{if(providerAuthorizationOpen()){closeProviderAuthorization();renderModels();$("modelScroll").scrollTop=0}else openKeyPanel()});
 $("addModelTop").addEventListener("click",()=>{
  if(!$("customModelEditor").hidden){closeCustomModelEditor();renderModels();return}
  if(!S.user){show("authDialog");return}
  if(providerAuthorizationOpen())closeProviderAuthorization();
  $("customModelEditor").hidden=false;syncModelHallView();$("modelScroll").scrollTop=0;openCustomModelEditor();
 });
 $("disconnectProvider").addEventListener("click",()=>void removeSavedKey());
 $("providerReplaceKey").addEventListener("click",()=>{
  $("keyAdvanced").hidden=false;
  $("allowPaid").closest("label").hidden=false;
  $("keySaveLabel").hidden=false;
  $("keySaveLabel").textContent="验证并保存";
  $("providerReplaceKey").hidden=true;
  revealModelHallField($("personalKey"),true);
 });
 $("recheckProvider").addEventListener("click",async()=>{
  const owner=S.user?.id,p=$("keyProvider").value,button=$("recheckProvider");
  if(!owner||!S.savedProviders[p]||button.disabled)return;
  button.disabled=true;
  try{
   const result=await api("/api/connections/"+p+"/models",{});
   if(S.user?.id!==owner||expandedProvider!==p)return;
   S.savedProviders[p].verified=!!result.verified;
   if(Array.isArray(result.models)&&result.models.length)S.connected[p]=result.models;
   const state=$("providerDirectory").querySelector('[data-provider="'+p+'"] .provider-connection-state');
   if(state)state.textContent=state.dataset.state=providerConnectionState(S.savedProviders[p]);
   $("keyStatus").textContent=result.verified?"验证通过":"尚未验证";
   refreshSourceChips();renderModels();
  }catch(e){if(S.user?.id===owner&&expandedProvider===p)$("keyStatus").textContent=humanError(e)}
  finally{button.disabled=false}
 });
 let modelSearchFrame=0;
 $("modelSearch").addEventListener("input",e=>{
  S.query=e.target.value;S.modelPage=0;
  if((composerCatalogMode||selectedChatMode)==="local"&&localDownload)return;
  if((composerCatalogMode||selectedChatMode)==="auto"){renderModels();return}
  if(!modelSearchFrame)modelSearchFrame=requestAnimationFrame(()=>{modelSearchFrame=0;if($("modelDialog").open)renderModels()});
 });
 $("modelDialog").addEventListener("close",closeCustomModelEditor);
 $("modelFilter").addEventListener("change",e=>{S.filter=e.target.value;S.modelPage=0;renderModels()});
 for(const btn of els("#sourceChips .chip"))btn.addEventListener("click",()=>activateSource(btn.dataset.source));
 $("modelSourceSelect").addEventListener("change",e=>activateSource(e.target.value||"all"));
 $("moreModels").addEventListener("click",()=>{S.modelPage++;renderModels()});
 $("createButton").addEventListener("click",()=>void generateMedia());
 $("drawCancel").addEventListener("click",stopDrawBatch);
 drawPrefs();wireImageViewer();wirePersonalDrawSettings();
 // Closing the page must not cancel a task or delete images; cancellation is explicit via drawCancel.
 $("modelDialog").addEventListener("close",()=>{if(!$("modelDialog").open){closeProviderAuthorization();homeBrandBinding=null}});
 if(VOICE_CHAT_ENABLED)voiceWire();
 wireDictation();wireReplyLevel();wireChatScrollArrows();
}


const DEEP_MODELS=new Set(["deepseek-flash","deepseek-v4-pro","deepseek-v4-flash","deepseek-v4-flash-vision-exp","deepseek-chat","deepseek-reasoner"]);
const DEEP_KINDS={supabase:"Supabase",pages:"Cloudflare Pages",worker:"Cloudflare Workers",d1:"Cloudflare D1"};
function deepVisionModel(model){return ["deepseek-flash","deepseek-v4-flash","deepseek-v4-flash-vision-exp"].includes(String(model||"").toLowerCase())}
function deepWorkSelected(){return selectedChatMode==="personal"&&S.provider==="deepseek"&&DEEP_MODELS.has(S.model)&&S.savedProviders.deepseek?.verified===true&&chatTools.agent!=="manus"}
const chatTools={links:[],linkIds:[],owner:null,repos:[],repositoryUnlocked:false,repoId:"",repoFiles:"",repositoryConsent:false,manusConnected:false,agent:"",ids:[],connectors:[],panel:"",epoch:0,taskId:"",taskChatId:null,loaded:{repo:false,connector:false},flights:{},connectorReadFailed:false,busy:false};
function chatToolVisibility(mode,composer,workspace,logged,hasModel,agent){
 const personal=logged&&!workspace&&composer==="text"&&mode==="personal";
 return {repo:personal,connector:personal};
}
function chatToolVisible(panel){
 const manualModel=!!S.model&&S.provider!=="free"&&S.provider!=="replicate"&&connected(S.provider);
 const agent=selectedChatMode==="personal"&&chatTools.agent==="manus"&&chatTools.manusConnected;
 return !!chatToolVisibility(selectedChatMode,S.composerMode,S.freeToolsMode,!!S.user,manualModel,agent)[panel];
}
function closeChatToolsPanel(){
 clearRepoDiscovery();chatTools.panel="";const el=$("chatToolsPanel");if(el?.open){el.close();queueLayerSync();}
 for(const id of ["chatRepoButton","chatConnectorButton"])$(id)?.setAttribute("aria-expanded","false");
}
function syncChatToolsOwner(){
 const owner=S.user?.id||null;if(chatTools.owner===owner)return;
 closeChatToolsPanel();clearRepoCatalogMemory();
 Object.assign(chatTools,{repoCatalogValidated:false,links:[],linkIds:[],owner,repos:[],repositoryUnlocked:storedRepositoryUnlocked(owner),repoId:"",repoFiles:"",repositoryConsent:false,manusConnected:false,agent:"",ids:[],connectors:[],taskId:"",taskChatId:null,epoch:chatTools.epoch+1,loaded:{repo:false,connector:false},flights:{},connectorReadFailed:false,busy:false});
 $("chatToolsBody")?.replaceChildren();toolNotice("");syncChatToolsBadge();
}
function syncChatToolsBadge(){
 const label=$("chatActiveRepository"),repo=chatToolVisible("repo")?chatTools.repos.find(r=>r.id===chatTools.repoId):null;
 if(label){
  const eligible=chatToolVisible("repo")&&!chatTools.repositoryUnlocked&&(repo||deepWorkSelected()&&chatTools.repos.length>0);
  label.hidden=!eligible;label.replaceChildren();label.title=repo?repo.full_name+" · "+repo.branch:"";
  if(eligible){
   if(repo)label.append(node("span","",label.title)," · ");
   const unlock=node("button","chat-inline-link","解除仓库锁定");unlock.type="button";
   unlock.style.cssText="background:none;border:0;padding:0;color:inherit;font:inherit;cursor:pointer";
   unlock.addEventListener("click",()=>setRepositoryUnlocked(true));label.append(unlock);
  }
 }
 for(const [id,panel,count,active] of [["chatRepo","repo",chatTools.repos.length,!!chatTools.repoId],["chatConnector","connector",chatTools.connectors.length,chatTools.agent==="manus"]]){
  const b=$(id+"Button"),n=$(id+"Count");if(!b||!n)continue;
  const visible=chatToolVisible(panel),deep=panel==="connector"&&deepWorkSelected(),actualCount=deep?chatTools.links.length:count,actualActive=deep?chatTools.linkIds.length>0:active;b.hidden=!visible;n.hidden=!visible||!actualCount;n.textContent=actualCount?String(actualCount):"";b.setAttribute("aria-pressed",String(visible&&actualActive));b.classList.toggle("active",visible&&actualActive);
  b.setAttribute("aria-label",(panel==="repo"?"仓库":"连接器")+(actualCount?"，已连接 "+actualCount+" 个":""));
 }
 if(chatTools.panel&&!chatToolVisible(chatTools.panel))closeChatToolsPanel();
}
function toolButton(label,fn){const b=node("button","outline full",label);b.type="button";b.addEventListener("click",fn);return b}
function toolLabel(label,input){const row=node("label","chat-tool-field");row.append(node("span","",label),input);return row}
function toolInput(type,placeholder){const el=node("input");el.type=type;el.placeholder=placeholder;el.autocomplete="off";return el}
function toolNotice(text){const el=$("chatToolsStatus");if(el)el.textContent=text||""}
function primeChatTools(){
 if(!S.user)return;
 syncChatToolsOwner();
 for(const panel of ["repo","connector"])if(chatToolVisible(panel)&&!chatTools.loaded[panel]&&!chatTools.flights[panel])void refreshChatToolList(panel);
}
async function refreshChatToolList(panel,force=false){
 const t=chatTools,owner=t.owner,epoch=t.epoch;if(!owner||!chatToolVisible(panel)&&!(panel==="connector"&&providerAuthorizationOpen()))return;
 if(t.flights[panel])return t.flights[panel];
 if(t.loaded[panel]&&!force)return;
 const flight=(async()=>{
  try{
   const d=await api(panel==="repo"?"/api/work/repos":"/api/chat/connectors",undefined,20000);
   if(epoch!==t.epoch||owner!==S.user?.id)return;
   if(panel==="repo"){
    if(!Array.isArray(d.repos))throw Error("已连接仓库授权未确认");
    t.repos=d.repos;t.repoCatalogValidated=true;
    if(rememberedRepoCatalog&&rememberedRepoCatalog.signature!==repoCatalogMemorySignature(t.repos))clearRepoCatalogMemory();
    if(!t.repos.some(x=>x.id===t.repoId)){t.repoId="";t.repositoryConsent=false}
   }
   else{t.connectorReadFailed=Boolean(d.manusError);if(!t.connectorReadFailed)t.manusConnected=d.manusConnected===true;t.connectors=d.connectors||[];t.links=d.links||[];t.linkIds=t.linkIds.filter(id=>t.links.some(x=>x.id===id));t.ids=t.ids.filter(id=>t.connectors.some(x=>x.id===id));if(!t.manusConnected)t.agent=""}
   t.loaded[panel]=true;syncChatToolsBadge();
   if(t.panel===panel){toolNotice(panel==="connector"&&d.manusError?"Manus 授权读取失败："+d.manusError:"");renderChatTools()}
  }catch(e){
   if(epoch===t.epoch&&owner===S.user?.id){if(panel==="connector")t.connectorReadFailed=true;if(t.panel===panel){toolNotice(humanError(e));renderChatTools()}}
  }
 })();
 t.flights[panel]=flight;
 const refreshRow=()=>{if(panel==="connector"&&providerAuthorizationOpen()&&t.owner===S.user?.id)refreshManusDirectoryRow?.()};
 refreshRow();
 try{await flight}finally{if(t.flights[panel]===flight){delete t.flights[panel];refreshRow()}}
}
async function openChatTools(panel){
 if(!S.user){show("authDialog");return}
 if(S.busy||!chatToolVisible(panel))return;
 syncChatToolsOwner();if(chatTools.panel===panel){closeChatToolsPanel();syncMobileHeight();return}
 closeReplyLevel();$("prompt").blur();clearRepoDiscovery();chatTools.panel=panel;
 if(panel==="repo")chatTools.repoCatalogValidated=false;
 $("chatToolsTitle").replaceChildren(brandHeading(panel==="repo"?"仓库":"连接器",panel==="repo"?githubBrand():skillIconMark("link")));
 show("chatToolsPanel");
 $("chatRepoButton").setAttribute("aria-expanded",String(panel==="repo"));$("chatConnectorButton").setAttribute("aria-expanded",String(panel==="connector"));
 toolNotice(chatTools.loaded[panel]?"":"读取中…");renderChatTools();syncMobileHeight();
 await refreshChatToolList(panel,true);
}
async function chatToolMutation(path,body){
 const t=chatTools,owner=t.owner,epoch=t.epoch,panel=t.panel;if(t.busy||!panel||!owner)return;
 t.busy=true;toolNotice("处理中…");
 try{
  await api(path,body,30000);if(owner!==S.user?.id||epoch!==t.epoch)return;
  if(path==="/api/work/repos/delete"){
   clearRepoCatalogMemory();clearRepoDiscovery();t.repoCatalogValidated=false;
   if(body.id===t.repoId){t.repoId="";t.repositoryConsent=false}
  }
  if(path==="/api/work/disconnect"){t.manusConnected=false;t.agent="";t.ids=[];t.connectors=[];updateModelTitle()}
  if(t.flights[panel])await t.flights[panel];t.loaded[panel]=false;
  await refreshChatToolList(panel,true);if(t.panel===panel)toolNotice(t.loaded[panel]?"":"连接已保存，列表读取未确认");
 }catch(e){if(owner===S.user?.id&&epoch===t.epoch&&t.panel===panel)toolNotice(humanError(e))}
 finally{if(epoch===t.epoch)t.busy=false}
}
function chatToolChoice(root,label,selected,fn,icon){
 const b=node("button","chat-tool-choice");b.type="button";b.setAttribute("aria-pressed",String(selected));
 b.append(typeof icon==="string"?skillIconMark(icon):icon,node("span","chat-tool-choice-name",label),node("span","chat-tool-check",selected?"✓":""));
 b.addEventListener("click",fn);root.append(b);renderIcons(b);
}


/* Management only: the chat composer, current-round selections and stored credential schemas remain unchanged. */
const CONNECTOR_MANAGER_NATIVE=Object.freeze([
 {id:"github",name:"GitHub",description:"代码仓库",kinds:[]},
 {id:"supabase",name:"Supabase",description:"数据库",kinds:["supabase"]},
 {id:"cloudflare",name:"Cloudflare",description:"部署与数据库",kinds:["pages","worker","d1"]}
]);
const connectorManager={owner:null,tab:"mine",expanded:"",repos:[],links:[],official:[],mcp:[],mcpEndpoints:[],mcpExpanded:false,manusConnected:false,loaded:false,seq:0,busy:false,errors:[]};
function managerServiceName(name){
 const value=String(name||"").trim();
 if(/^cloudflare(?: api)?$/i.test(value))return "cloudflare";
 if(/^github$/i.test(value))return "github";
 if(/^supabase$/i.test(value))return "supabase";
 return "official:"+value.toLowerCase();
}
const CONNECTOR_SHORT_LABELS=Object.freeze({"google ads":"广告管理","google workspace":"办公协作","google drive":"文件管理","gmail":"邮件管理","google calendar":"日程管理","google docs":"文档编辑","google sheets":"电子表格","notion":"知识库","slack":"团队协作","figma":"设计协作","canva":"图片设计","vercel":"网站部署","railway":"应用部署","gitlab":"代码仓库","dropbox":"文件管理","telegram":"消息服务","discord":"社区协作","onedrive":"文件管理","google contacts":"通讯录","wps":"办公文档"});
function managerShortLabel(name){
 return CONNECTOR_SHORT_LABELS[String(name||"").trim().toLowerCase()]||"官方连接器";
}
function managerEntries(state){
 const rows=new Map(CONNECTOR_MANAGER_NATIVE.map(x=>[x.id,{...x,repos:[],links:[],official:[]}]));
 rows.get("github").repos=state.repos;
 for(const x of state.links){const id=x.kind==="supabase"?"supabase":(["pages","worker","d1"].includes(x.kind)?"cloudflare":"unknown:"+x.kind);if(!rows.has(id))rows.set(id,{id,name:DEEP_KINDS[x.kind]||x.kind,description:"已保存资源",kinds:[],repos:[],links:[],official:[]});rows.get(id).links.push(x)}
 for(const x of state.official){const id=managerServiceName(x.name);if(!rows.has(id))rows.set(id,{id,name:x.name,description:managerShortLabel(x.name),kinds:[],repos:[],links:[],official:[]});rows.get(id).official.push(x)}
 return [...rows.values()].map(x=>({...x,installed:x.repos.length+x.links.length+x.official.length>0}));
}
function managerStatus(s){$("connectorManagerStatus").textContent=s}
function openConnectorManager(){
 if(!S.user){show("authDialog");return}
 const m=connectorManager;if(m.owner!==S.user.id){Object.assign(m,{owner:S.user.id,tab:"mine",expanded:"",repos:[],links:[],official:[],mcp:[],mcpEndpoints:[],mcpExpanded:false,manusConnected:false,loaded:false,busy:false,errors:[]});m.seq++}
 $("connectorManagerSearch").value="";show("connectorManagerDialog");renderConnectorManager();void loadConnectorManager();
}
async function loadConnectorManager(){
 const m=connectorManager,owner=m.owner,seq=++m.seq;if(!owner||owner!==S.user?.id)return;
 managerStatus("读取连接…");
 const [repo,links,mcp]=await Promise.allSettled([api("/api/work/repos",undefined,20000),api("/api/chat/connectors",undefined,20000),api("/api/mcp/connections",undefined,15000)]);
 if(seq!==m.seq||owner!==S.user?.id||owner!==m.owner)return;
 m.errors=[];
 if(repo.status==="fulfilled")m.repos=repo.value.repos||[];else m.errors.push("仓库读取失败："+humanError(repo.reason));
 if(links.status==="fulfilled"){
  m.links=links.value.links||[];m.manusConnected=links.value.manusConnected===true;
  if(links.value.manusError)m.errors.push("官方连接器："+links.value.manusError);else m.official=links.value.connectors||[];
 }else m.errors.push("连接器读取失败："+humanError(links.reason));
 if(mcp.status==="fulfilled"&&mcp.value.owner===owner){m.mcp=mcp.value.connections||[];m.mcpEndpoints=mcp.value.endpoints||[];acceptZSkyBinding(owner,mcp.value)}
 else{m.mcp=[];m.mcpEndpoints=[];m.errors.push("MCP 清单读取失败")}
 m.loaded=true;managerStatus(m.errors.join("；"));renderConnectorManager();
}
async function managerMutation(path,body,button){
 const m=connectorManager,owner=m.owner;if(m.busy||owner!==S.user?.id)return;
 m.busy=true;if(button)button.disabled=true;managerStatus("正在验证…");
 try{
  await api(path,body,30000);if(owner!==S.user?.id||m.owner!==owner)return;
  if(chatTools.owner===owner){chatTools.loaded.repo=false;chatTools.loaded.connector=false}
  m.tab="mine";await loadConnectorManager();
  if(owner===S.user?.id&&!m.errors.length)managerStatus("已保存");
 }catch(e){if(owner===S.user?.id&&m.owner===owner)managerStatus(humanError(e))}
 finally{if(m.owner===owner)m.busy=false;if(button)button.disabled=false}
}
function managerNativeForm(entry,kind){
 const form=node("form","chat-tool-form"),save=node("button","outline full","验证并连接");save.type="submit";
 let target,branch,key;
 const auth=node("a","","获取官方 Token");auth.target="_blank";auth.rel="noopener noreferrer";
 if(entry.id==="github"){
  target=toolInput("url","https://github.com/owner/repo");target.required=true;branch=toolInput("text","默认分支");key=toolInput("password","GitHub Token（公开仓库可不填）");auth.href="https://github.com/settings/personal-access-tokens/new";
  form.append(toolLabel("仓库地址",target),toolLabel("分支（可选）",branch),toolLabel("授权 Token",key),auth,save);
 }else{
  target=toolInput("text",kind==="supabase"?"项目 Ref":kind==="d1"?"Account ID / 数据库 ID":kind==="worker"?"Account ID / Worker 名":"Account ID / Pages 项目名");target.required=true;key=toolInput("password","Access Token");key.required=true;auth.href=kind==="supabase"?"https://supabase.com/dashboard/account/tokens":"https://dash.cloudflare.com/profile/api-tokens";
  form.append(toolLabel("资源编号",target),toolLabel("授权 Token",key),auth,save);
 }
 form.addEventListener("submit",e=>{e.preventDefault();const body=entry.id==="github"?{url:target.value.trim(),branch:branch.value.trim(),token:key.value.trim()}:{owner:connectorManager.owner,kind,scope:target.value.trim().replace(/\s+/g,""),key:key.value.trim()};
  void managerMutation(entry.id==="github"?"/api/work/repos/connect":"/api/chat/deep-links/connect",body,save).finally(()=>{key.value=""})
 });
 return form;
}
function managerOfficialLink(label){
 const a=node("a","outline",label);a.href=MANUS_INTEGRATIONS_URL;a.target="_blank";a.rel="noopener noreferrer";return a;
}
function managerDetail(entry){
 const m=connectorManager,root=node("div","connector-manager-detail");
 for(const r of entry.repos){
  const row=node("div","connector-manager-resource");row.append(node("span","",r.full_name+" · "+r.branch));
  const del=toolButton("解除",()=>{if(confirm("解除该仓库连接？不会删除 GitHub 仓库。"))void managerMutation("/api/work/repos/delete",{id:r.id},del)});row.append(del);root.append(row);
 }
 for(const x of entry.links){
  const row=node("div","connector-manager-resource");row.append(node("span","",(DEEP_KINDS[x.kind]||x.kind)+" · "+x.scope));
  const del=toolButton("解除",()=>{if(confirm("解除该连接？不会删除外部资源。"))void managerMutation("/api/chat/deep-links/delete",{owner:m.owner,id:x.id},del)});row.append(del);root.append(row);
 }
 if(entry.official.length){const row=node("div","connector-manager-resource");row.append(node("span","","Manus 官方授权 · "+entry.official.length+" 个"),managerOfficialLink("管理授权"));root.append(row)}
 const kinds=entry.id==="github"?["github"]:entry.kinds;
 for(const kind of kinds){const d=node("details","chat-tool-add"),summary=node("summary","","添加 "+(kind==="github"?"仓库":DEEP_KINDS[kind]));d.append(summary,managerNativeForm(entry,kind));root.append(d)}
 return root;
}
async function managerMcpMutation(action,body,button){
 const m=connectorManager,owner=m.owner;if(m.busy||owner!==S.user?.id)return;
 m.busy=true;button.disabled=true;managerStatus(action==="remove"?"正在解除连接…":"正在检测 MCP 能力；不执行工具…");
 let error=null;
 try{await api("/api/mcp/connections/"+action,{...body,owner},18000)}catch(e){error=humanError(e)}
 try{
  if(m.owner!==owner||owner!==S.user?.id)return;
  if(action==="remove")invalidateZSkyBinding(owner);await loadConnectorManager();
  if(m.owner===owner&&owner===S.user?.id)managerStatus(error||(m.errors.length?m.errors.join("；"):action==="remove"?"已解除连接":"MCP 检测完成，仅验证工具目录"));
 }finally{if(m.owner===owner)m.busy=false;button.disabled=false}
}
function mcpManualAction(c){
 if(c?.status!=="verified"||!Array.isArray(c.tools))return null;
 if(c.endpoint==="https://api.you.com/mcp/free"&&c.tools.includes("you-search"))return {label:"搜索公开网页",field:"query",hint:"例如：MCP 官方规范",max:160};
 if(c.endpoint==="https://mcp.deepwiki.com/mcp"&&c.tools.includes("read_wiki_structure"))return {label:"读取公开仓库文档目录",field:"repoName",hint:"例如：modelcontextprotocol/typescript-sdk",max:120};
 if(c.endpoint==="https://learn.microsoft.com/api/mcp"&&c.tools.includes("microsoft_docs_search"))return {label:"搜索 Microsoft 官方文档",field:"query",hint:"例如：Azure Functions HTTP triggers",max:240};
 if(c.endpoint==="https://docs.mcp.cloudflare.com/mcp"&&c.tools.includes("search_cloudflare_documentation"))return {label:"搜索 Cloudflare 官方文档",field:"query",hint:"例如：Cloudflare Workers static assets",max:240};
 if(c.endpoint==="https://huggingface.co/mcp"&&c.tools.includes("hub_repo_details"))return {label:"查看公开模型概览",field:"repoId",hint:"例如：openai/gpt-oss-120b",max:193};
 return null;
}
function renderMcpManualCall(c){
 const spec=mcpManualAction(c);if(!spec)return null;
 const owner=S.user?.id,detail=node("details","chat-tool-add"),form=node("form","chat-tool-form"),input=toolInput("text",spec.hint),agree=node("input"),run=node("button","outline",spec.label),status=node("p","small-note"),output=node("pre","small-note");
 input.required=true;input.maxLength=spec.max;input.autocomplete="off";agree.type="checkbox";agree.required=true;run.type="submit";
 status.setAttribute("role","status");output.hidden=true;output.style.whiteSpace="pre-wrap";output.style.overflowWrap="anywhere";
 detail.append(node("summary","","运行只读工具"),form);
 form.append(toolLabel(spec.label,input),toolLabel("我同意把这条公开查询发给 "+c.name+"。不要输入密钥、私有网址或账号资料。",agree),run,status,output);
 form.addEventListener("submit",async e=>{
  e.preventDefault();
  const value=input.value.trim();if(!value||!agree.checked||run.disabled||!owner||owner!==S.user?.id)return;
  run.disabled=true;agree.checked=false;status.textContent="请求中…";output.textContent="";output.hidden=true;
  try{
   const d=await api("/api/mcp/connections/call",{owner,id:c.id,confirm:true,requestId:crypto.randomUUID(),input:{[spec.field]:value}},25000);
   if(owner!==S.user?.id||!form.isConnected)return;
   if(typeof d.output!=="string"||!d.output)throw Error("服务未返回文本结果");
   output.textContent=d.output;output.hidden=false;
   status.textContent=d.truncated?"服务已返回，结果超过显示上限。":"已收到服务返回。";
  }catch(err){if(owner===S.user?.id&&form.isConnected)status.textContent=humanError(err)}
  finally{run.disabled=false}
 });
 return detail;
}
let mcpOAuthNotice=null;
function restoreMcpOAuthReturn(){
 const url=new URL(location.href),result=url.searchParams.get("mcpAuth");
 if(result===null)return;
 url.searchParams.delete("mcpAuth");history.replaceState(history.state,"",url.pathname+url.search+url.hash);
 if(!S.user)return;
 const owner=S.user.id,returnHall=readModelPref("aigzt:zsky:oauth-return:"+owner)==="hall";
 if(returnHall){writeModelPref("aigzt:zsky:oauth-return:"+owner,"");invalidateZSkyBinding(owner);switchChatMode("personal");openModels(false,"personal");openKeyPanel();if(result!=="ok"){zskyBinding.oauthNotice=/^failed-zsky-[a-z0-9-]{1,60}$/.test(result)?"授权未完成："+result.slice(12):"ZSky 授权未完成";renderZSkyBinding()}return}
 if(readModelPref("aigzt:mcp:oauth-return:"+owner)==="hall"){
  writeModelPref("aigzt:mcp:oauth-return:"+owner,"");invalidateZSkyBinding(owner);switchChatMode("personal");openModels(false,"personal");$("customModelEditor").hidden=false;syncModelHallView();void openMcpHallEditor();return;
 }
 mcpOAuthNotice={owner:S.user.id,message:result==="ok"?"OAuth 授权完成，已检测连接。":"OAuth 未完成或链接已过期，请重新授权。"};
 openConnectorManager();connectorManager.mcpExpanded=true;renderConnectorManager();
}
async function managerMcpOAuth(body,button){
 const m=connectorManager,owner=m.owner;if(m.busy||owner!==S.user?.id)return;
 mcpOAuthNotice=null;m.busy=true;button.disabled=true;managerStatus("正在前往官方授权…");
 try{
  const d=await api("/api/mcp/oauth/start",{...body,owner},15000);
  if(owner!==S.user?.id||m.owner!==owner)return;
  const url=new URL(d.authorizeUrl);if(url.protocol!=="https:"||url.username||url.password||url.hash)throw Error("OAuth 授权地址无效");
  location.assign(url.href);
 }catch(e){if(owner===S.user?.id)managerStatus(humanError(e))}
 finally{if(m.owner===owner)m.busy=false;button.disabled=false}
}
function readIsolatedBuildId(value){
 const s=String(value||"").trim();
 return /^(?:https:\/\/github\.com\/slq520168-creator\/aigzt\/actions\/runs\/)?([1-9][0-9]{0,17})\/?$/i.exec(s)?.[1]||null;
}
function initIsolatedBuildPanel(){
 const panel=$("isolatedBuildPanel"),list=$("buildJobsList"),notice=$("buildJobsStatus"),token=$("buildJobsToken"),consent=$("buildJobsConfirm"),
  dispatch=$("buildJobsDispatch"),importForm=$("buildJobsImport"),runInput=$("buildJobsRunInput");
 if(!panel||!list||!notice||!token||!consent||!dispatch||!importForm||!runInput)return;
 let generation=0,busy=false;
 const current=(owner,epoch)=>panel.open&&S.user?.id===owner&&epoch===generation;
 const base="/api/build-jobs";
 const status={dispatching:"正在向 GitHub 提交",submitted:"GitHub 已接收，待刷新状态",dispatch_unknown:"提交结果待核对，未重复发送",dispatch_rejected:"GitHub 未接受提交",queued:"已排队",requested:"已请求",waiting:"等待",pending:"待执行",in_progress:"构建中",completed:"GitHub 已结束"};
 const conclusion={success:"成功",failure:"失败",cancelled:"取消",timed_out:"超时",skipped:"跳过",neutral:"中性",action_required:"需要操作",startup_failure:"启动失败",stale:"失效"};
 function close(){generation++;busy=false;token.value="";consent.checked=false;list.replaceChildren();notice.textContent="";}
 async function load(owner,epoch){
  const d=await api(base,undefined,12000);if(!current(owner,epoch)||d.owner!==owner)return;
  const out=document.createDocumentFragment();
  if(!Array.isArray(d.jobs)||!d.jobs.length)out.append(node("p","small-note","还没有保存的构建任务。"));
  for(const job of d.jobs||[]){
   const item=node("div","connector-manager-resource"),copy=node("div","connector-manager-copy");
   const title=job.runId?"GitHub 构建 #"+job.runId:"隔离构建";
   const state=status[job.status]||"GitHub 尚未确认状态",t=job.conclusion?(" · "+(conclusion[job.conclusion]||"结果未确认")):"";
   const rev=/^[a-f0-9]{40}$/i.test(job.sha||"")?" · "+job.sha.slice(0,7):"";
   const proof=job.isolated===true?" · 断网隔离构建已通过":"";
   copy.append(node("strong","",title),node("small","",state+t+rev+proof));item.append(copy);
   if(/^https:\/\/github\.com\/slq520168-creator\/aigzt\/actions\/runs\/[1-9][0-9]{0,17}$/.test(job.url||"")){
    const a=node("a","outline","查看运行");a.href=job.url;a.target="_blank";a.rel="noopener noreferrer";item.append(a);
   }
   const refresh=toolButton("刷新",()=>void act("refresh",{id:job.id},refresh));
   if(job.status!=="dispatch_rejected")item.append(refresh);
   out.append(item);
  }
  list.replaceChildren(out);
 }
 async function act(action,body,button){
  const owner=S.user?.id,epoch=generation;
  if(!owner||!current(owner,epoch)||busy)return;
  busy=true;button.disabled=true;notice.textContent=action==="dispatch"?"正在提交构建…":"正在核对 GitHub…";
  let message;
  try{const d=await api(base+"/"+action,{...body,owner},25000);
   message=d.job?.status==="dispatch_unknown"?"GitHub 提交结果待核对；请刷新这条记录，不要再次提交。":"已保存 GitHub 返回的状态。";
  }catch(e){message=humanError(e)}
  try{if(current(owner,epoch))await load(owner,epoch)}
  catch(e){if(current(owner,epoch)&&!message)message=humanError(e)}
  finally{if(current(owner,epoch)){notice.textContent=message||"";busy=false}button.disabled=false}
 }
 panel.addEventListener("toggle",()=>{
  if(!panel.open){close();return}
  const owner=S.user?.id,epoch=++generation;list.replaceChildren();
  if(!owner){notice.textContent="请登录后查看。";return}
  notice.textContent="读取已保存的任务…";
  void load(owner,epoch).then(()=>{if(current(owner,epoch))notice.textContent=""},e=>{if(current(owner,epoch))notice.textContent=humanError(e)});
 });
 $("settingsDialog")?.addEventListener("close",()=>{panel.open=false;close()});
 dispatch.addEventListener("submit",e=>{
  e.preventDefault();if(busy||!consent.checked)return;
  const value=token.value.trim();if(!value)return;
  token.value="";consent.checked=false;
  void act("dispatch",{requestId:crypto.randomUUID(),confirmed:true,token:value},dispatch.querySelector("button"));
 });
 importForm.addEventListener("submit",e=>{
  e.preventDefault();const id=readIsolatedBuildId(runInput.value);
  if(!id){notice.textContent="请输入 AIGZT GitHub 运行编号或链接。";return}
  void act("import",{runId:id},importForm.querySelector("button"));
 });
}

const ZSKY_MCP_ENDPOINT="https://zsky.ai/mcp";
const AICREATE_MCP_ENDPOINT="https://aicreate.com/api/mcp";
const personalMcpView={owner:null,endpoints:[],connections:[]};
function zskyMediaUrl(raw){
 try{const u=new URL(raw);return u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&((u.hostname==="zsky.ai"&&/^\/media\/generations\/[a-f0-9-]{36}\.(?:webp|png|jpe?g|mp4)$/i.test(u.pathname))||(u.hostname==="mcp.zsky.ai"&&/^\/results\/[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(u.pathname)))?u.href:null}catch{return null}
}
const zskyBinding={owner:null,record:null,endpoint:false,loaded:false,at:0,flight:null,busy:false,error:"",oauthNotice:""};
const zskyMediaRuns=new Map();
function zskyBindingReady(owner,mode,record){
 return Boolean(owner&&mode==="personal"&&record?.endpoint===ZSKY_MCP_ENDPOINT&&record.status==="verified"&&record.authMode==="oauth"&&!record.expired&&(!record.expiresAt||record.expiresAt>Date.now()));
}
function currentZSkyRecord(){const owner=S.user?.id;return zskyBinding.owner===owner&&zskyBindingReady(owner,selectedChatMode,zskyBinding.record)?zskyBinding.record:null}
function syncZSkyMediaMenu(){
 const visible=Boolean(currentZSkyRecord());
 for(const id of ["zskyImageMode","zskyVideoMode"]){const b=$(id);if(b)b.hidden=!visible}
}
function invalidateZSkyBinding(owner){
 if(zskyBinding.owner!==owner)return;
 if(personalMcpView.owner===owner)Object.assign(personalMcpView,{owner:null,endpoints:[],connections:[]});
 Object.assign(zskyBinding,{record:null,endpoint:false,loaded:false,at:0,flight:null,error:""});syncZSkyMediaMenu();renderZSkyBinding();
}
function acceptZSkyBinding(owner,result){
 if(!owner||owner!==S.user?.id||result.owner!==owner)return false;
 Object.assign(personalMcpView,{owner,endpoints:result.endpoints||[],connections:result.connections||[]});
 Object.assign(zskyBinding,{owner,record:(result.connections||[]).find(x=>x.endpoint===ZSKY_MCP_ENDPOINT)||null,endpoint:(result.endpoints||[]).some(x=>x.url===ZSKY_MCP_ENDPOINT&&x.oauth===true),loaded:true,at:Date.now(),error:""});
 syncZSkyMediaMenu();renderZSkyBinding();if(selectedChatMode==="personal")updateComposerModel();return true;
}
function loadZSkyBinding(force=false){
 const owner=S.user?.id;if(!owner)return Promise.resolve(false);
 const z=zskyBinding;
 if(z.owner!==owner){Object.assign(z,{owner,record:null,endpoint:false,loaded:false,at:0,flight:null,busy:false,error:"",oauthNotice:""})}
 if(z.flight)return z.flight;
 if(!force&&z.loaded&&Date.now()-z.at<60000)return Promise.resolve(true);
 const flight=api("/api/mcp/connections",undefined,15000).then(result=>z.flight===flight&&acceptZSkyBinding(owner,result),err=>{
  if(z.flight===flight&&owner===S.user?.id){z.error=humanError(err);z.loaded=true;z.at=Date.now();renderZSkyBinding()}
  return false;
 }).finally(()=>{if(z.flight===flight)z.flight=null});
 z.flight=flight;return flight;
}
function currentAICreateRecord(){
 const owner=S.user?.id;if(!owner||personalMcpView.owner!==owner||selectedChatMode!=="personal")return null;
 return personalMcpView.connections.find(c=>c.endpoint===AICREATE_MCP_ENDPOINT&&c.status==="verified"&&!c.hasToken&&Array.isArray(c.tools)&&c.tools.includes("generate_image"))||null;
}
async function openMcpHallEditor(root=$("customModelEditor")){
 const owner=S.user?.id;if(!owner||root.hidden)return;
 const epoch=crypto.randomUUID();root.dataset.editing="mcp";root.dataset.mcpEpoch=epoch;root.replaceChildren(node("strong","","MCP 绑定"),node("p","hint","正在读取连接…"));
 const current=()=>S.user?.id===owner&&!root.hidden&&root.dataset.editing==="mcp"&&root.dataset.mcpEpoch===epoch&&root.isConnected;
 await loadZSkyBinding(true);if(!current())return;
 const view=personalMcpView.owner===owner?personalMcpView:{endpoints:[],connections:[]};
 const form=node("form","custom-model-form"),fields=node("div","custom-model-fields"),actions=node("div","custom-model-actions"),status=node("p","hint");
 status.setAttribute("role","status");
 const name=toolInput("text","连接名称（可选）"),url=toolInput("url","https://aicreate.com/api/mcp"),services=node("select"),token=toolInput("password","Bearer 令牌"),agree=node("input");
 url.required=true;url.maxLength=512;name.maxLength=60;token.maxLength=4096;token.autocomplete="new-password";agree.type="checkbox";
 const first=node("option","","选择 MCP 服务（或直接粘贴地址）");first.value="";services.append(first);
 for(const e of view.endpoints){const o=node("option","",e.name||e.url);o.value=e.url;o.disabled=e.paused===true;services.append(o)}
 const official=taskPlatformLink("https://aicreate.com/mcp/","获取");
 const tokenLabel=toolLabel("服务令牌",token),consent=toolLabel("授权检测此服务",agree);
 const save=node("button","primary","检测并保存"),oauth=node("button","outline","OAuth 授权"),back=node("button","outline","返回 API绑定"),cancel=node("button","outline","返回模型");
 save.type="submit";oauth.type=back.type=cancel.type="button";
 let busy=false;
 const match=()=>view.endpoints.find(e=>e.url===url.value.trim())||null;
 function sync(){
  const e=match(),bearer=e?.auth==="bearer"&&!e?.oauthOnly;
  services.value=e?.url||"";tokenLabel.hidden=!bearer;consent.hidden=!bearer;
  token.required=Boolean(bearer&&!e?.oauth);agree.required=Boolean(bearer&&!e?.oauth);
  oauth.hidden=!e?.oauth;save.hidden=Boolean(e?.oauthOnly);save.disabled=busy||!e||e.paused===true;
  oauth.disabled=busy||!e||e.paused===true;
  official.hidden=!e?.getUrl;if(e?.getUrl)official.href=e.getUrl;
  if(!bearer){token.value="";agree.checked=false;}
  status.textContent=url.value.trim()&&!e?"此地址尚未核实，暂不能绑定。":e?.paused?"该服务暂不可用。":e?.auth==="public"?"免密钥":!view.endpoints.length?"连接清单读取失败，请返回重试。":"";
 }
 services.onchange=()=>{url.value=services.value;name.value=match()?.name||"";token.value="";agree.checked=false;sync()};
 url.oninput=()=>{name.value=match()?.name||"";token.value="";agree.checked=false;sync()};
 async function mutate(action,data){
  if(!current()||busy)return;busy=true;for(const x of form.elements)x.disabled=true;status.textContent="正在检测 MCP…";
  try{
   const result=await api("/api/mcp/connections/"+action,{owner,...data},32000);
   if(owner!==S.user?.id)return;
   if(result.connection){
    const v=personalMcpView;if(v.owner===owner){v.connections=v.connections.filter(c=>c.endpoint!==result.connection.endpoint);v.connections.push(result.connection)}
    syncZSkyMediaMenu();
   }
   zskyBinding.at=0;
   if(!current())return;
   if(action==="add"&&result.connection?.endpoint===AICREATE_MCP_ENDPOINT&&result.connection.tools?.includes("generate_image")){
    closeCustomModelEditor();hide("modelDialog");if(selectedChatMode==="personal")chooseAICreateDraw();else $("prompt").focus({preventScroll:true});return;
   }
   await openMcpHallEditor(root);
  }catch(e){if(current())status.textContent=humanError(e)}
  finally{busy=false;if(current()&&form.isConnected){for(const x of form.elements)x.disabled=false;save.disabled=!match()||match().paused===true}}
 }
 form.onsubmit=e=>{e.preventDefault();const service=match();if(!service||service.paused||service.oauthOnly)return;
  const key=token.value.trim();if(service.auth==="bearer"&&(!key||!agree.checked)){status.textContent="填写令牌并确认授权，或使用 OAuth。";return}
  token.value="";void mutate("add",{name:name.value.trim()||service.name||service.url,url:service.url,token:service.auth==="bearer"?key:"",accept:service.auth==="bearer"&&agree.checked});
 };
 oauth.onclick=async()=>{
  const e=match();if(!e?.oauth||busy||!current())return;
  busy=true;oauth.disabled=true;status.textContent="正在前往官方授权…";
  try{const data=await api("/api/mcp/oauth/start",{owner,name:name.value.trim()||e.name,url:e.url,accept:true,...(e.oauthOnly?{mode:"personal"}:{})},15000);
   if(!current())return;
   const target=new URL(data.authorizeUrl);if(target.protocol!=="https:"||target.username||target.password||target.hash)throw Error("OAuth 地址无效");
   writeModelPref("aigzt:mcp:oauth-return:"+owner,"hall");location.assign(target.href);
  }catch(err){if(current())status.textContent=humanError(err)}finally{busy=false;oauth.disabled=false}
 };
 back.onclick=()=>openCustomModelEditor();cancel.onclick=()=>{closeCustomModelEditor();renderModels()};
 fields.append(toolLabel("MCP 服务",services),toolLabel("MCP 地址",url),toolLabel("名称",name),official,tokenLabel,consent);
 actions.append(save,oauth,back,cancel);form.append(node("strong","","MCP 绑定"),fields,actions,status);
 const list=node("div","connector-manager-resource-list");
 for(const c of view.connections){
  const row=node("div","connector-manager-resource"),copy=node("div","connector-manager-copy"),isReady=c.status==="verified";
  copy.append(node("strong","",c.name),node("small","",isReady?c.tools.length+" 个工具 · 已连接":c.status==="expired"?"授权过期":"待检测"));
  const recheck=toolButton("检测",()=>void mutate("recheck",{id:c.id}));recheck.disabled=["expired","disabled","paused_quota"].includes(c.status);
  const remove=toolButton("解除",()=>{if(confirm("解除此 MCP 连接？"))void mutate("remove",{id:c.id})});
  row.append(copy,recheck,remove);list.append(row);
 }
 root.replaceChildren(form,list);sync();
}
function chooseAICreateDraw(){
 if(!currentAICreateRecord()||S.busy||S.uploading)return;
 setComposerMode("image");selectedImageProvider="aicreate";
 writeModelPref("aigzt:personal-draw-model:"+S.user.id,"site-image:aicreate");
 $("prompt").placeholder="AICreate：描述想画的内容…";
 updateComposerModel();refreshChatModeUI();$("prompt").focus({preventScroll:true});
}
function renderZSkyBinding(){
 const owner=S.user?.id,z=zskyBinding,known=z.owner===owner&&z.loaded,rec=known?z.record:null,ready=zskyBindingReady(owner,"personal",rec);
 for(const id of ["zskyProviderBinding"]){
  const root=$(id);if(!root)continue;
  const header=node("div","provider-directory-heading"),actions=node("div","provider-directory-actions"),state=ready?"已连接":rec?.status==="expired"?"待验证":known&&z.error?"待验证":"未绑定",badge=node("small","provider-connection-state",state);
  badge.dataset.state=state;badge.setAttribute("role","status");header.append(compactBrand("zsky.ai","ZSky"),node("strong","","ZSky · 作图 / 视频"),badge);
  const get=taskPlatformLink("https://zsky.ai/mcp-setup","获取");get.prepend(iconSlot("compass"));
  const bind=node("button","outline",ready?"重新授权":"绑定");bind.type="button";bind.dataset.action="bind";bind.prepend(iconSlot("link"));bind.disabled=owner===z.owner&&z.busy;bind.onclick=()=>void startZSkyBinding(bind);
  actions.append(bind,get);
  if(rec){const unlink=node("button","outline","解除");unlink.type="button";unlink.disabled=z.busy;unlink.onclick=()=>void removeZSkyBinding(rec,unlink);actions.append(unlink)}
  root.replaceChildren(header,actions);
  if(z.owner===owner&&z.oauthNotice&&!ready)root.append(node("small","form-message",z.oauthNotice));
  if(known&&z.error)root.append(node("small","form-message",z.error));
  renderIcons(root);
 }
}
async function startZSkyBinding(button){
 const owner=S.user?.id;if(!owner){show("authDialog");return}
 if(!await loadZSkyBinding(Boolean(zskyBinding.error))||owner!==S.user?.id)return;
 const z=zskyBinding;if(z.busy)return;if(!z.endpoint){z.error="ZSky 授权暂不可用";renderZSkyBinding();return;}
 z.busy=true;z.oauthNotice="";button.disabled=true;
 try{
  const d=await api("/api/mcp/oauth/start",{owner,name:"ZSky",url:ZSKY_MCP_ENDPOINT,accept:true,mode:"personal"},15000);
  if(owner!==S.user?.id)return;
  const url=new URL(d.authorizeUrl);if(url.protocol!=="https:"||url.hostname!=="mcp.zsky.ai"||url.username||url.password||url.hash)throw Error("OAuth 授权地址无效");
  writeModelPref("aigzt:zsky:oauth-return:"+owner,"hall");location.assign(url.href);
 }catch(e){if(owner===S.user?.id){z.error=humanError(e);renderZSkyBinding()}}
 finally{if(z.owner===owner){z.busy=false;renderZSkyBinding()}button.disabled=false}
}
async function removeZSkyBinding(rec,button){
 const z=zskyBinding,owner=S.user?.id;if(!owner||z.owner!==owner||z.busy||z.record?.id!==rec.id||!confirm("解除本人 ZSky 连接？"))return;
 z.busy=true;button.disabled=true;
 try{await api("/api/mcp/connections/remove",{owner,id:rec.id},18000);if(owner===S.user?.id){invalidateZSkyBinding(owner);await loadZSkyBinding(true)}}
 catch(e){if(owner===S.user?.id){z.error=humanError(e);renderZSkyBinding()}}
 finally{if(z.owner===owner){z.busy=false;renderZSkyBinding()}button.disabled=false}
}
function openZSkyMedia(op){
 const c=currentZSkyRecord(),owner=S.user?.id;if(!c||S.busy||zskyMediaRuns.has(owner)||!["image","video"].includes(op))return;
 const content=$("zskyMediaContent"),dialog=$("zskyMediaDialog");
 $("zskyMediaTitle").textContent=op==="image"?"ZSky 作图":"ZSky 视频";
 content.replaceChildren(renderZSkyMedia(c,owner,op,dialog));show("zskyMediaDialog");
}
function renderZSkyMedia(c,owner,mode,dialog){
 const form=node("form","chat-tool-form"),prompt=node("textarea"),ratio=node("select"),job=toolInput("text","任务编号"),output=node("div","zsky-media-preview"),status=node("p","form-message"),actions=node("div","connector-manager-resource");
 prompt.placeholder=mode==="image"?"描述要生成的图片…":"描述要生成的5秒视频…";prompt.rows=4;prompt.maxLength=2000;prompt.setAttribute("aria-label","提示词");
 for(const a of ["16:9","9:16","1:1"]){const o=node("option","",a);o.value=a;ratio.append(o)}
 const prefKey="aigzt:zsky:job:"+owner+":"+c.id+":"+mode,prior=readModelPref(prefKey);
 if(prior?.ratio&&["16:9","9:16","1:1"].includes(prior.ratio))ratio.value=prior.ratio;
 job.value=prior?.jobId||readModelPref("aigzt:zsky:job:"+owner+":"+c.id)?.jobId||"";job.autocomplete="off";job.maxLength=36;
 const placeholder=()=>{output.replaceChildren(node("span","small-note",mode==="image"?"图片预览":"视频预览"));output.style.aspectRatio=ratio.value.replace(":"," / ")};
 placeholder();ratio.addEventListener("change",()=>{if(!output.querySelector("img,video"))placeholder()});
 status.setAttribute("role","status");if(job.value)status.textContent="可查询上次任务";
 const buttons=[];function setBusy(v){for(const b of buttons)b.disabled=v}
 function addAction(root,label,op,primary=false){const b=node("button",primary?"primary":"outline",label);b.type="button";b.addEventListener("click",()=>void run(op));buttons.push(b);root.append(b);return b}
 addAction(actions,"开始生成",mode,true);
 if(mode==="video")addAction(actions,"图生视频","animate");
 addAction(actions,"额度","usage");
 const follow=node("div","connector-manager-resource");addAction(follow,"查询状态","status");addAction(follow,"查看原件","result");
 function current(){return owner===S.user?.id&&selectedChatMode==="personal"&&dialog.open&&form.isConnected&&currentZSkyRecord()?.id===c.id}
 async function run(op){
  if(!current()||zskyMediaRuns.has(owner))return;
  let input={};const generating=["image","video","animate"].includes(op);
  if(generating){
   if(!prompt.value.trim()){status.textContent="请输入提示词";return}
   input={prompt:prompt.value.trim(),aspect_ratio:ratio.value};if(op==="animate")input.source_job_id=job.value.trim();
  }else if(op!=="usage")input.job_id=job.value.trim();
  if((op==="animate"&&!input.source_job_id)||(["status","result"].includes(op)&&!input.job_id)){status.textContent="请输入任务编号";return}
  const requestId=crypto.randomUUID();zskyMediaRuns.set(owner,requestId);setBusy(true);status.textContent="正在请求 ZSky…";if(generating){form.querySelector(".zsky-result-link")?.remove();placeholder()}
  try{
   const d=await api("/api/mcp/connections/zsky",{owner,id:c.id,mode:"personal",op,confirm:true,requestId,input},25000);
   if(owner===S.user?.id&&d.jobId)writeModelPref(prefKey,{jobId:d.jobId,ratio:ratio.value});
   if(!current())return;
   if(op==="usage"){status.textContent=d.plan?"方案："+d.plan:"已读取额度";return}
   if(d.jobId)job.value=d.jobId;
   const labels={queued:"排队中",generating:"生成中",processing:"生成中",completed:"已完成",failed:"生成失败",error:"生成失败",blocked:"未获服务商许可",cancelled:"已取消"};
   status.textContent=(labels[d.status]||"状态未知")+(d.queueMessage?" · "+d.queueMessage:"");
   const href=zskyMediaUrl(d.resultUrl);
   if(href&&d.status==="completed"){
    output.replaceChildren();const link=node("a","outline","打开 / 下载原件");link.href=href;link.target="_blank";link.rel="noopener noreferrer";
    if(d.kind==="video"){const v=node("video");v.src=href;v.controls=true;v.playsInline=true;v.preload="metadata";output.append(v)}
    else if(d.kind==="image"){const img=node("img");img.src=href;img.alt="ZSky 生成图片";output.append(img)}
    const old=form.querySelector(".zsky-result-link");old?.remove();link.classList.add("zsky-result-link");output.after(link);
   }
  }catch(e){if(current())status.textContent=humanError(e)}
  finally{if(zskyMediaRuns.get(owner)===requestId)zskyMediaRuns.delete(owner);setBusy(false)}
 }
 form.addEventListener("submit",e=>{e.preventDefault();void run(mode)});
 form.append(prompt,toolLabel("比例",ratio),actions,output,toolLabel("任务编号",job),follow,status,node("small","small-note","免费作品默认公开，含品牌标识。"));
 return form;
}
function renderMcpConnections(){
 const m=connectorManager,section=node("details","connector-manager-item connector-manager-detail"),title=node("summary","","MCP 连接器"+(m.mcp.length?" · "+m.mcp.length:""));
 section.open=m.mcpExpanded;
 section.addEventListener("toggle",()=>{if(section.isConnected)m.mcpExpanded=section.open});
 section.append(title);
 if(mcpOAuthNotice?.owner===m.owner)section.append(node("p","small-note",mcpOAuthNotice.message));
 for(const c of m.mcp){
  const row=node("div","connector-manager-resource"),text=node("div","connector-manager-copy"),status={verified:"上次检测通过",unverified:"最近检测未通过",disabled:"地址已停用",expired:"OAuth 已过期，请重新授权",paused_quota:"上游 402，已暂停调用"}[c.status]||"当前状态未知";
  const details=c.status==="verified"?(c.protocol+" · "+c.tools.length+(c.truncated?"+":"")+" 个工具"+(c.capabilities.length?" · "+c.capabilities.join(" / "):"")):(c.hasToken?"令牌已保存":"无令牌");
  text.append(node("strong","",c.name),node("small","",status+" · "+details));
  if(c.status==="verified"&&c.tools.length){const tools=node("details","chat-tool-add");tools.append(node("summary","","查看工具名称"),node("p","small-note",c.tools.join("、")));text.append(tools)}
  const again=toolButton("检测",()=>void managerMcpMutation("recheck",{id:c.id},again));again.disabled=m.busy||c.status==="disabled"||c.status==="expired"||c.status==="paused_quota";
  const remove=toolButton("解除",()=>{if(confirm("解除此 MCP 连接并删除本站保存的令牌？"))void managerMcpMutation("remove",{id:c.id},remove)});remove.disabled=m.busy;
  row.append(text,again,remove);section.append(row);
  const manual=renderMcpManualCall(c);if(manual)section.append(manual);
 }
 const genericEndpoints=m.mcpEndpoints.filter(x=>x.url!==ZSKY_MCP_ENDPOINT);
 if(genericEndpoints.length){
  const form=node("form","chat-tool-form"),name=toolInput("text","例如：我的知识库"),endpoint=node("select"),token=toolInput("password","最小权限的 Bearer 令牌"),agree=node("input"),send=node("button","outline full","检测并保存");
  name.required=true;name.maxLength=60;endpoint.required=true;token.maxLength=4096;agree.type="checkbox";send.type="submit";send.disabled=m.busy;
  for(const e of genericEndpoints){const option=node("option","",e.name===e.url?e.url:e.name+" · "+e.url);option.value=e.url;option.disabled=e.paused===true;if(e.paused)option.textContent+="（上游 402，已暂停）";endpoint.append(option)}
  const keyLabel=toolLabel("服务令牌",token),consent=toolLabel("我同意所选服务使用授权凭证检测连接",agree);
  const oauth=node("button","outline","使用 OAuth 授权（只读）");oauth.type="button";
  const get=taskPlatformLink("https://learn.microsoft.com/en-us/training/support/mcp","获取");get.hidden=true;
  function update(){const service=m.mcpEndpoints.find(x=>x.url===endpoint.value),key=service?.auth==="bearer";keyLabel.hidden=!key;consent.hidden=!key;token.required=key;agree.required=key;token.value="";agree.checked=false;oauth.hidden=service?.oauth!==true;oauth.disabled=m.busy;get.hidden=!service?.getUrl;if(service?.getUrl)get.href=service.getUrl;else get.removeAttribute("href")}
  endpoint.addEventListener("change",update);update();
  form.append(toolLabel("连接名称",name),toolLabel("已批准的服务端点",endpoint),get,keyLabel,consent,send,oauth);
  oauth.addEventListener("click",()=>{if(!name.value.trim()){name.reportValidity();return}if(!agree.checked){managerStatus("请先勾选授权同意。");return}token.value="";void managerMcpOAuth({name:name.value.trim(),url:endpoint.value,accept:true},oauth)});
  form.addEventListener("submit",e=>{e.preventDefault();const body={name:name.value,url:endpoint.value,token:token.value.trim(),accept:agree.checked};token.value="";void managerMcpMutation("add",body,send)});
  section.append(form);
 }
 return section;
}
function renderConnectorManager(){
 const m=connectorManager,root=$("connectorManagerList"),owner=S.user?.id;if(!root||!owner||m.owner!==owner)return;
 for(const b of els("[data-manager-tab]"))b.setAttribute("aria-pressed",String(b.dataset.managerTab===m.tab));
 root.replaceChildren();root.classList.toggle("connector-manager-market",m.tab==="market");
 const q=$("connectorManagerSearch").value.trim().toLowerCase();
 const rows=managerEntries(m).filter(x=>(m.tab==="mine"?x.installed:true)&&(x.name+" "+x.description).toLowerCase().includes(q)).sort((a,b)=>Number(b.installed)-Number(a.installed)||a.name.localeCompare(b.name));
 for(const x of rows){
  const section=node("section","connector-manager-item"),button=node("button","connector-manager-row");button.type="button";button.setAttribute("aria-expanded",String(m.expanded===x.id));
  const copy=node("span","connector-manager-copy"),state=x.installed?(m.errors.length?"已保存":"已添加"):"添加";
  copy.append(node("strong","",x.name),node("small","",x.description));
  if(m.tab==="market"){
   const top=node("span","connector-market-name");top.append(connectorBrand(x.name),copy);
   button.append(top,node("span","connector-manager-state",x.installed?(x.kinds.length||x.id==="github"?"管理 / 添加资源":state):"添加"));
  }else button.append(connectorBrand(x.name),copy,node("span","connector-manager-state",state),iconSlot(m.expanded===x.id?"chevron-down":"chevron-right"));
  button.addEventListener("click",()=>{m.expanded=m.expanded===x.id?"":x.id;renderConnectorManager()});section.append(button);
  if(m.expanded===x.id){section.classList.add("expanded");section.append(managerDetail(x))}
  root.append(section);
 }
 if(!rows.length)root.append(node("p","small-note",m.loaded?(q?"没有匹配的连接器":"暂无连接，请在插件市场添加"):"读取中…"));
 if(m.tab==="mine"&&(!q||"mcp 连接器".includes(q)||m.mcp.some(c=>c.name.toLowerCase().includes(q))))root.append(renderMcpConnections());

 if(m.tab==="market"&&!q){
  const section=node("section","connector-manager-item connector-manager-directory");
  section.append(node("strong","","发现更多插件"));
  if(m.manusConnected) section.append(managerOfficialLink("打开官方插件目录"));
  else {const connect=toolButton("前往模型授权",()=>{hide("connectorManagerDialog");openModels(false,"personal")});section.append(connect)}
  root.prepend(section);
 }
 renderIcons(root);
}

const MANUS_INTEGRATIONS_URL="https://manus.im/app?show_settings=integrations";
let manusAuthReturnOwner=null;
function manusAuthorizationLink(label){const a=node("a","outline full connector-auth-link",label);a.href=MANUS_INTEGRATIONS_URL;a.target="_blank";a.rel="noopener noreferrer";a.addEventListener("click",()=>{manusAuthReturnOwner=S.user?.id||null});return a}
function refreshManusAfterReturn(){if(document.hidden||!manusAuthReturnOwner)return;const owner=manusAuthReturnOwner;manusAuthReturnOwner=null;if(owner===S.user?.id&&chatTools.panel==="connector")void refreshChatToolList("connector",true)}
function manusConnectorRow(root,x,t){const row=node("div","chat-tool-choice manus-connector-row");const link=manusAuthorizationLink(x.name);link.className="manus-connector-name";link.replaceChildren(connectorBrand(x.name),node("span","chat-tool-choice-name",x.name));link.setAttribute("aria-label",x.name+" · 官方授权管理");const selected=t.ids.includes(x.id),pick=node("button","chat-tool-check manus-connector-pick",selected?"✓":"选择");pick.type="button";pick.setAttribute("aria-pressed",String(selected));pick.setAttribute("aria-label",x.name+(selected?" 取消本轮选择":" 选择用于本轮任务"));pick.addEventListener("click",()=>{if(t.ids.includes(x.id))t.ids=t.ids.filter(v=>v!==x.id);else{t.ids=[...t.ids,x.id];t.agent="manus";t.linkIds=[];t.repositoryConsent=false}updateModelTitle();syncChatToolsBadge();renderChatTools()});row.append(link,pick);root.append(row)}

function renderConnectorSelection(root,t){
 const toolbar=node("div","connector-selection-toolbar");
 toolbar.append(node("span","",t.ids.length+t.linkIds.length+" 个已选"));
 const manage=node("button","outline","管理连接");manage.type="button";manage.addEventListener("click",()=>{closeChatToolsPanel();openConnectorManager()});toolbar.append(manage);root.append(toolbar);
 const rows=managerEntries({repos:[],links:t.links,official:t.connectors}).filter(x=>x.links.length||x.official.length).sort((a,b)=>a.name.localeCompare(b.name));
 for(const entry of rows){
  const section=node("section","connector-selection-service"),multiple=entry.links.length+entry.official.length>1;
  if(multiple){const heading=node("div","connector-selection-heading");heading.append(connectorBrand(entry.name),node("strong","",entry.name));section.append(heading)}
  function resourceChoice(label,detail,selected,available,fn){
   const choice=node("button","connector-selection-resource"+(multiple?" is-child":""));choice.type="button";choice.disabled=!available;choice.setAttribute("aria-pressed",String(selected));
   if(!multiple)choice.append(connectorBrand(entry.name));
   const copy=node("span","connector-selection-copy");copy.append(node("strong","",label));if(detail)copy.append(node("small","",detail));choice.append(copy,node("span","chat-tool-check",selected?"✓":available?"选择":"不支持"));
   choice.addEventListener("click",fn);section.append(choice);
  }
  for(const x of entry.links){
   const selected=t.linkIds.includes(x.id),available=deepWorkSelected()||S.provider==="deepseek"&&DEEP_MODELS.has(S.model)&&S.savedProviders.deepseek?.verified===true;
   resourceChoice(multiple?DEEP_KINDS[x.kind]:entry.name,x.scope,selected,available,()=>{if(t.linkIds.includes(x.id))t.linkIds=t.linkIds.filter(id=>id!==x.id);else{if(t.linkIds.length>=6){toolNotice("每轮最多选择6个资源");return}t.linkIds.push(x.id);t.ids=[];t.agent="";t.repositoryConsent=false;updateModelTitle()}syncChatToolsBadge();renderChatTools()});
  }
  for(const x of entry.official){
   const selected=t.ids.includes(x.id);
   resourceChoice(multiple?"Manus 官方授权":entry.name,multiple?"":entry.description,selected,true,()=>{if(t.ids.includes(x.id))t.ids=t.ids.filter(id=>id!==x.id);else{t.ids=[...t.ids,x.id];t.agent="manus";t.linkIds=[];t.repositoryConsent=false}updateModelTitle();syncChatToolsBadge();renderChatTools()});
  }
  root.append(section);
 }
 if(!rows.length)root.append(node("p","small-note",t.loaded.connector?"暂无连接":"读取连接…"));
 if(t.taskId&&t.taskChatId===S.chatId&&t.agent==="manus")root.append(toolButton("开始新任务",()=>{t.taskId="";t.taskChatId=null;renderChatTools()}));
 renderIcons(root);
}
function appendManusAccount(root){
 const source=PERSONAL_TASK_PLATFORMS[0],header=node("div","provider-directory-heading"),actions=node("div","provider-directory-actions");
 const connected=chatTools.owner===S.user?.id&&chatTools.manusConnected;
 const state=node("small","provider-connection-state");
 state.dataset.state=state.textContent;state.setAttribute("role","status");
 header.append(providerLogo("manus"),node("strong","","Manus · 任务 API"),state);
 const account=node("div","provider-inline-edit");account.hidden=true;
 const actionButton=(label,onClick)=>{const b=node("button","outline",label);b.type="button";if(onClick)b.onclick=onClick;return b};
 const bind=actionButton("绑定",()=>{if(!S.user){show("authDialog");return}collapseProviderEditor();account.hidden=false;revealModelHallField(key,true)});
 const manage=actionButton("管理",()=>{if(!S.user){show("authDialog");return}const wasOpen=!account.hidden;collapseProviderEditor();account.hidden=wasOpen;form.hidden=Boolean(chatTools.manusConnected);changeKey.hidden=!chatTools.manusConnected;if(!account.hidden)revealModelHallField(form.hidden?changeKey:key,!form.hidden)});
 const action=actionButton(chatTools.agent==="manus"?"已选择":"使用");
 const get=taskPlatformLink(source.url,"获取");
 const syncActions=()=>{bind.hidden=get.hidden=Boolean(chatTools.manusConnected);manage.hidden=!chatTools.manusConnected;action.hidden=!chatTools.manusConnected};
 const retry=actionButton("重试",()=>void refreshChatToolList("connector",true));
 const updateState=()=>{
  state.textContent=state.dataset.state=chatTools.flights.connector?"读取中…":chatTools.connectorReadFailed?"读取失败":chatTools.loaded.connector?(chatTools.manusConnected?"已连接":"未连接"):"";
  retry.hidden=state.dataset.state!=="读取失败";
  action.textContent=chatTools.agent==="manus"?"已选择":"使用";
  syncActions();
  if(account.hidden){form.hidden=Boolean(chatTools.manusConnected);changeKey.hidden=!chatTools.manusConnected}
 };
 actions.append(bind,get,manage,retry);
 root.append(header,actions,account);
 const form=node("form","chat-tool-form"),key=toolInput("password","Manus API Key"),save=node("button","outline full","验证并连接"),status=node("p","small-note","");
 save.type="submit";
 form.append(toolLabel("API Key",key),save,status);
 form.hidden=Boolean(connected);
 const changeKey=actionButton("更换密钥",()=>{form.hidden=false;changeKey.hidden=true;revealModelHallField(key,true)});
 changeKey.hidden=!connected;
 const change=async(path,body)=>{const owner=S.user?.id;if(!owner||save.disabled)return;save.disabled=true;status.textContent="正在验证…";try{await api(path,body,30000);if(S.user?.id!==owner)return;syncChatToolsOwner();chatTools.loaded.connector=false;await refreshChatToolList("connector",true);if(S.user?.id!==owner)return;if(path.endsWith("/disconnect")){chatTools.agent="";chatTools.ids=[];updateModelTitle()}updateState();account.hidden=chatTools.loaded.connector;status.textContent=chatTools.loaded.connector?"已更新":"已保存，状态待刷新";}catch(e){if(S.user?.id===owner)status.textContent=humanError(e)}finally{save.disabled=false;key.value=""}};
 form.addEventListener("submit",e=>{e.preventDefault();if(key.value.trim())void change("/api/work/connect",{provider:"manus",credential:key.value.trim()})});
 account.append(changeKey,form,action,taskPlatformLink(source.docs,"API 文档"),toolButton("刷新状态",async()=>{await refreshChatToolList("connector",true);updateState()}),toolButton("解除授权",()=>{if(confirm("解除 Manus 授权？历史任务保留。"))void change("/api/work/disconnect",{provider:"manus"})}));
 action.addEventListener("click",async()=>{if(!S.user){show("authDialog");return}syncChatToolsOwner();if(!chatTools.loaded.connector)await refreshChatToolList("connector",true);if(!chatTools.manusConnected){account.hidden=false;return}if(selectedChatMode!=="personal"){switchChatMode("personal")}chatTools.agent=chatTools.agent==="manus"?"":"manus";chatTools.linkIds=[];chatTools.ids=[];chatTools.repositoryConsent=false;updateModelTitle();syncChatToolsBadge();leaveProviderAuthorization()});
 updateState();return updateState;
}

/* Repository discovery helpers */
function repoCatalogKey(repo){return String(repo.full_name).toLowerCase()+"\n"+repo.branch}
async function readRepoCatalogPages(read,params,isCurrent,receive,firstPage=1){
 for(let page=firstPage;isCurrent();page++){
  const data=await read({...params,page});if(!isCurrent())return false;
  if(!Array.isArray(data.repos)||data.nextPage!==null&&data.nextPage!==page+1)throw Error("GitHub 仓库分页未确认");
  receive(data.repos,data.nextPage,data);
  if(data.nextPage===null)return true;
 }
 return false;
}
function mergeRepoCatalog(connected,publicRows,authorizedRows){
 const saved=new Set(connected.map(repoCatalogKey)),byRepo=new Map();
 for(const [rows,authorized] of [[publicRows,false],[authorizedRows,true]])for(const repo of rows){
  if(typeof repo?.full_name!=="string"||typeof repo.branch!=="string")continue;
  const key=repoCatalogKey(repo);if(!saved.has(key))byRepo.set(key,{...repo,authorized});
 }
 return [...byRepo.values()].sort((a,b)=>a.full_name.localeCompare(b.full_name)||a.branch.localeCompare(b.branch));
}
const repoCatalogCooldowns=new Map(),repoCatalogFlights=new Map();
function repoCatalogCooldown(owner){return repoCatalogCooldowns.get(owner)}
function noteRepoCatalogLimit(owner,error,now=Date.now()){
 if(!owner||error?.code!=="REPO_RATE_LIMIT")return null;
 const retryAt=error.retryAt;
 const reportedRetryAt=Number.isSafeInteger(retryAt)&&retryAt>now&&retryAt-now<=7*86400000?retryAt:null;
 const nextAttempt=reportedRetryAt??now+60000,old=repoCatalogCooldown(owner);
 if(old&&old.nextAttempt>=nextAttempt)return old;
 if(repoCatalogCooldowns.size>=30&&!repoCatalogCooldowns.has(owner))repoCatalogCooldowns.delete(repoCatalogCooldowns.keys().next().value);
 const state={reportedRetryAt,nextAttempt};repoCatalogCooldowns.set(owner,state);return state;
}
function repoCatalogTry(owner,manual,now=Date.now()){
 const rate=repoCatalogCooldown(owner);
 if(!rate||!manual||now<rate.nextAttempt)return rate;
 repoCatalogCooldowns.delete(owner);
}
function repoCatalogRateMessage(rate){
 const prefix="GitHub 限流";
 if(!rate?.reportedRetryAt)return prefix+" · 未提供恢复时间，稍后重试";
 const stamp=new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(rate.reportedRetryAt);
 return prefix+" · "+stamp+"（北京时间）后重试";
}
async function requestRepoCatalogPage(owner,body,isCurrent,read){
 // An open/close cycle must not race a still-running prior lookup of this account.
 while(repoCatalogFlights.has(owner))await repoCatalogFlights.get(owner).catch(()=>{});
 if(!isCurrent())return null;
 const limited=repoCatalogCooldown(owner);
 if(limited)throw Object.assign(Error(repoCatalogRateMessage(limited)),{code:"REPO_RATE_LIMIT",catalogPaused:true});
 const flight=Promise.resolve(read(body)).catch(error=>{noteRepoCatalogLimit(owner,error);throw error});
 repoCatalogFlights.set(owner,flight);
 try{return await flight}finally{if(repoCatalogFlights.get(owner)===flight)repoCatalogFlights.delete(owner)}
}
function newRepoCatalogScan(saved,memory=null){
 return {sources:memory?.authorized?[]:saved.filter(r=>r.has_token).map(r=>({params:{savedId:r.id},page:1})),verified:new Set(memory?.authorized?.verified||[]),publicQueued:false,publicLogins:new Set(),memory};
}
async function readRepoCatalogSources(scan,findLogins,read,isCurrent,receive,onError){
 const queuePublic=login=>{
  if(!login||scan.publicLogins.has(login))return;
  scan.publicLogins.add(login);
  if(!scan.memory?.public?.logins.includes(login))scan.sources.push({params:{username:login},page:1});
 };
 for(let i=0;isCurrent();i++){
  if(i>=scan.sources.length){
   if(scan.publicQueued)break;
   scan.publicQueued=true;
   for(const login of findLogins([...scan.verified]))queuePublic(login);
  }
  const source=scan.sources[i];if(!source||source.page===null)continue;
  try{
   await readRepoCatalogPages(read,source.params,isCurrent,(rows,next,data)=>{
    source.page=next;
    if(source.params.savedId&&data.githubLogin&&!scan.verified.has(data.githubLogin)){
     scan.verified.add(data.githubLogin);
     if(scan.publicQueued)for(const login of findLogins([...scan.verified]))queuePublic(login);
    }
    receive(source.params,rows);
   },source.page);
  }catch(error){
   if(!isCurrent())return;
   if(error?.code==="REPO_RATE_LIMIT")throw error;
   onError(error);
  }
 }
}
function repoCatalogAuthSignature(saved){
 return JSON.stringify(saved.filter(r=>r.has_token).map(r=>[r.id,r.updated_at??null]).sort((a,b)=>a[0].localeCompare(b[0])));
}
const REPO_CATALOG_PUBLIC_TTL=120000,REPO_CATALOG_AUTH_TTL=30000,REPO_CATALOG_MEMORY_MAX=1500;
let rememberedRepoCatalog=null;
function repoCatalogMemorySignature(saved){
 return JSON.stringify(saved.map(r=>[r.id,r.full_name,r.branch,r.private?1:0,r.has_token?1:0,r.updated_at??null]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))));
}
function clearRepoCatalogMemory(){rememberedRepoCatalog=null;}
function readRepoCatalogMemory(owner,saved,now=Date.now()){
 const memory=rememberedRepoCatalog; if(!memory)return null;
 if(memory.owner!==owner||memory.signature!==repoCatalogMemorySignature(saved)){clearRepoCatalogMemory();return null;}
 if(memory.public&&memory.public.expiresAt<=now)memory.public=null;
 if(memory.authorized&&memory.authorized.expiresAt<=now)memory.authorized=null;
 if(!memory.public&&!memory.authorized){clearRepoCatalogMemory();return null;}
 return memory;
}
function repoCatalogMemoryRows(rows,publicOnly){
 if(!Array.isArray(rows)||rows.length>REPO_CATALOG_MEMORY_MAX)return null;
 const byRepo=new Map();
 for(const r of rows){
  if(![true,false,0,1].includes(r?.private)||publicOnly&&r.private||
     typeof r.full_name!=="string"||r.full_name.length>205||typeof r.branch!=="string"||r.branch.length>200||
     typeof r.url!=="string"||r.url!=="https://github.com/"+r.full_name)continue;
  byRepo.set(repoCatalogKey(r),{full_name:r.full_name,url:r.url,branch:r.branch,private:!!r.private});
 }
 return [...byRepo.values()];
}
function saveRepoCatalogMemory(owner,saved,data,scan,now=Date.now()){
 if(!owner||scan.sources.some(s=>s.page!==null))return;
 const publicRows=repoCatalogMemoryRows(data.publicRows,true),authorizedRows=repoCatalogMemoryRows(data.authorizedRows,false);
 const stableAuth=saved.some(r=>r.has_token)&&saved.filter(r=>r.has_token).every(r=>Number.isSafeInteger(r.updated_at)&&r.updated_at>0);
 // Carry the original expiry if no new pages were fetched; simply reopening never refreshes it.
 const publicOld=scan.memory?.public,authorizedOld=scan.memory?.authorized;
 const publicExpiry=publicOld?.expiresAt??now+REPO_CATALOG_PUBLIC_TTL;
 const authorizedExpiry=authorizedOld?.expiresAt??now+REPO_CATALOG_AUTH_TTL;
 rememberedRepoCatalog={owner,signature:repoCatalogMemorySignature(saved),
  public:publicRows&&scan.publicLogins.size&&publicExpiry>now?{rows:publicRows,logins:[...scan.publicLogins],expiresAt:publicExpiry}:null,
  authorized:stableAuth&&authorizedRows&&authorizedExpiry>now?{rows:authorizedRows,verified:[...scan.verified],expiresAt:authorizedExpiry}:null};
}
/* End repository discovery helpers */
function repoCatalogNamespaces(saved,verified){
 const valid=v=>typeof v==="string"&&/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(v);
 const known=[...new Set(verified.filter(valid).map(v=>v.toLowerCase()))];
 if(known.length)return known;
 const namespaces=[...new Set(saved.map(r=>String(r.full_name||"").split("/")[0].toLowerCase()).filter(valid))];
 return namespaces.length===1?namespaces:[];
}
function repositoryNeedsToken(repo){return Boolean(repo.private&&!repo.has_token)}
function clearRepoDiscovery(){
 chatTools.repoDiscovery=null;
 const token=$("chatRepoSelectionToken");if(token)token.value="";
}
function repoPickerModelScope(){return JSON.stringify([selectedChatMode,S.provider,S.model,chatTools.agent])}
function repositoryUnlockedKey(owner){return "aigzt:repository-unlocked:"+owner}
function storedRepositoryUnlocked(owner){try{return !!owner&&sessionStorage.getItem(repositoryUnlockedKey(owner))==="1"}catch{return false}}
function repositoryRequestLocked(payload){return !!(payload?.repositoryId||payload?.deepWork?.autoRepo&&!payload.deepWork.noRepository)}
function personalRepositoryTurn({enabled,unlocked,deep,matched,selected,approved,approval}){
 const admitted=enabled&&!unlocked&&deep&&!approval,manualRepo=!!(admitted&&selected&&approved);
 return {manualRepo,autoRepo:!!(admitted&&!manualRepo&&matched)};
}
function setRepositoryUnlocked(unlocked){
 const t=chatTools;t.repositoryUnlocked=unlocked;
 try{if(t.owner)sessionStorage.setItem(repositoryUnlockedKey(t.owner),unlocked?"1":"0")}catch{}
 if(unlocked){
  const github="bbb0df76-66bd-4a24-ae4f-2aac4750d90b",usedRepository=!!t.repoId||t.ids.includes(github);
  Object.assign(t,{repoId:"",repoFiles:"",repositoryConsent:false,ids:t.ids.filter(id=>id!==github)});
  if(usedRepository){t.taskId="";t.taskChatId=null}
 }
 syncChatToolsBadge();renderChatTools();syncMobileHeight();
}
function chooseChatRepository(repo){
 const t=chatTools;if(!t.repos.some(x=>x.id===repo.id))return;
 t.repositoryUnlocked=false;try{if(t.owner)sessionStorage.setItem(repositoryUnlockedKey(t.owner),"0")}catch{}
 t.repoId=repo.id;t.repoFiles="";
 // This explicit action authorizes the displayed, currently selected provider only.
 t.repositoryConsent=t.agent!=="manus"&&!!S.provider&&!!S.model&&connected(S.provider);
 syncChatToolsBadge();renderChatTools();syncMobileHeight();
}
function renderRepositoryPicker(root,t){
 if(t.repos.length)root.append(node("h3","chat-tool-section-title","已连接仓库 · "+t.repos.length));
 else root.append(node("p","small-note",t.loaded.repo?"暂无已连接仓库":"读取已保存仓库…"));
 if(!t.loaded.repo&&!t.flights.repo)root.append(toolButton("重新读取已保存仓库",()=>void refreshChatToolList("repo",true)));
 let handleSavedPick=()=>{};
 const scope=repoPickerModelScope(),modelAuth=t.agent!=="manus"&&!!S.provider&&!!S.model&&connected(S.provider);
 if(t.repositoryUnlocked)root.append(node("p","small-note","仓库已解锁，请重新选择"));
 else if(deepWorkSelected())root.append(node("p","small-note","已授权仓库；修改、部署须确认"));
 else if(modelAuth)root.append(node("p","small-note","允许 "+providerLabel(S.provider)+" 读取仓库；修改、部署须确认"));
 for(const r of t.repos)chatToolChoice(root,r.full_name+" · "+r.branch,t.repoId===r.id,()=>{if(!t.busy&&scope===repoPickerModelScope())handleSavedPick(r)},githubBrand());
 if(t.repoId){
  const options=node("details","chat-tool-add"),form=node("div","chat-tool-form");
  options.append(node("summary","","所选仓库选项"));
  if(t.agent!=="manus"){
   const paths=node("textarea");paths.rows=2;paths.placeholder="可选：文件路径或路径:起始行-结束行";paths.value=t.repoFiles;
   const consent=toolInput("checkbox","");consent.checked=t.repositoryConsent;
   paths.addEventListener("input",()=>{t.repoFiles=paths.value});consent.addEventListener("change",()=>{t.repositoryConsent=consent.checked});
   form.append(toolLabel("指定文件（可选）",paths),toolLabel("允许本轮模型读取所选仓库代码",consent));
  }

  form.append(toolButton("断开所选仓库",()=>{if(confirm("断开仓库授权？不会删除 GitHub 仓库。"))void chatToolMutation("/api/work/repos/delete",{id:t.repoId})}));
  options.append(form);root.append(options);
 }
 if(!t.repositoryUnlocked&&(t.repoId||deepWorkSelected()&&t.repos.length))root.append(toolButton("解除仓库锁定",()=>setRepositoryUnlocked(true)));
 const authSig=repoCatalogAuthSignature(t.repos);
 if(t.repoDiscovery&&t.repoDiscovery.authSig!==authSig){clearRepoDiscovery();clearRepoCatalogMemory();}
 const d=t.repoDiscovery??={publicRows:[],authorizedRows:[],phase:"",errors:0,paint:null,pending:null,authSig};
 // Reopen checks the local owner/authorization metadata first, not GitHub.
 if(!d.initialized&&t.repoCatalogValidated){
  d.initialized=true;d.memory=readRepoCatalogMemory(t.owner,t.repos);d.authSig=authSig;
  d.publicRows=d.memory?.public?.rows.slice()||[];
  d.authorizedRows=d.memory?.authorized?.rows.slice()||[];
 }
 const current=()=>t.repoDiscovery===d&&t.panel==="repo"&&t.owner===S.user?.id;
 const message=node("div","chat-tool-form"),list=node("div","chat-tool-form"),auth=node("div","chat-tool-form");
 message.setAttribute("aria-live","polite");
 root.append(node("h3","chat-tool-section-title","其他仓库"),message,auth,list);
 const validSelection=()=>current()&&scope===repoPickerModelScope();
 async function connect(repo,token){
  if(t.busy||!validSelection())return;
  const owner=t.owner,epoch=t.epoch;
  const wait=repoCatalogCooldown(owner);
  if(wait&&Date.now()<wait.nextAttempt){toolNotice(repoCatalogRateMessage(wait));return;}
  t.busy=true;toolNotice("正在验证仓库…");
  try{
   // Do not let a pending pre-connect list response replace a freshly saved row.
   if(t.flights.repo)await t.flights.repo;
   if(!validSelection())return;
   const saved=(await api("/api/work/repos/connect",{url:repo.url,branch:repo.branch,token},30000)).repo;
   if(owner!==S.user?.id||epoch!==t.epoch)return;
   if(!saved?.id||repoCatalogKey(saved)!==repoCatalogKey(repo))throw Error("仓库已保存，返回的仓库信息未确认");
   clearRepoCatalogMemory();
   t.repos=[saved,...t.repos.filter(r=>r.id!==saved.id)];t.loaded.repo=true;d.authSig=repoCatalogAuthSignature(t.repos);syncChatToolsBadge();
   if(validSelection()){d.pending=null;renderChatTools();toolNotice("已连接 "+saved.full_name+"，可在聊天中直接下达任务。");}
  }catch(e){
   const rate=noteRepoCatalogLimit(owner,e);
   if(current()){if(rate){d.phase="limited";d.paint?.();toolNotice(repoCatalogRateMessage(rate))}else toolNotice(humanError(e))}
  }finally{if(epoch===t.epoch)t.busy=false}
 }
 function showAuthorization(repo){
  auth.replaceChildren();
  if(!repo)return;
  const form=node("form","chat-tool-form"),input=toolInput("password","GitHub Token"),save=node("button","outline full","授权并连接");
  input.id="chatRepoSelectionToken";input.required=true;input.maxLength=4096;input.autocapitalize="none";input.spellcheck=false;save.type="submit";
  const link=node("a","small-note","获取 GitHub Token");link.href="https://github.com/settings/personal-access-tokens/new";link.target="_blank";link.rel="noopener noreferrer";
  form.append(toolLabel(repo.full_name,input),link,save,toolButton("取消",()=>{d.pending=null;input.value="";showAuthorization(null);d.paint?.()}));
  form.addEventListener("submit",async e=>{
   e.preventDefault();if(!validSelection()||!input.value.trim()||t.busy)return;
   save.disabled=true;try{await connect(repo,input.value.trim())}finally{input.value="";save.disabled=false}
  });
  auth.append(form);
 }
 function pick(repo){
  if(!validSelection()||t.busy)return;
  if(repositoryNeedsToken(repo)){
   const wait=repoCatalogCooldown(t.owner);
   if(wait&&Date.now()<wait.nextAttempt){toolNotice(repoCatalogRateMessage(wait));return;}
   d.pending=repo;showAuthorization(repo);$("chatRepoSelectionToken")?.focus({preventScroll:true});d.paint?.();
  }else if(repo.id)chooseChatRepository(repo);
  else void connect(repo,"");
 }
 handleSavedPick=pick;
 function start(manual=false){
  if(!current()||!t.loaded.repo||!t.repoCatalogValidated||d.phase==="loading")return;
  const owner=t.owner,limit=repoCatalogTry(owner,manual);
  if(limit){d.phase="limited";d.paint?.();return}
  d.phase="loading";d.errors=0;d.paint?.();
  const scan=d.scan??=newRepoCatalogScan(t.repos,d.memory);
  const running=()=>current()&&d.phase==="loading";
  const load=body=>requestRepoCatalogPage(owner,body,running,params=>api("/api/work/repos/catalog",params,28000));
  void readRepoCatalogSources(scan,verified=>repoCatalogNamespaces(t.repos,verified),load,running,(params,rows)=>{
   if(params.savedId)d.authorizedRows.push(...rows);else d.publicRows.push(...rows);
   d.paint?.();
  },()=>{d.errors++}).then(()=>{
   if(!running())return;
   d.phase=scan.publicLogins.size||d.authorizedRows.length?"done":"unknown";
   if(d.phase==="done"&&!d.errors&&d.authSig===repoCatalogAuthSignature(t.repos))saveRepoCatalogMemory(owner,t.repos,d,scan);
   d.paint?.();
  }).catch(error=>{
   if(!current())return;
   if(error?.code==="REPO_RATE_LIMIT"){if(!error.catalogPaused&&!repoCatalogCooldown(owner))noteRepoCatalogLimit(owner,error);d.phase="limited";}
   else{d.errors++;d.phase="done";}
   d.paint?.();
  });
 }
 d.paint=()=>{
  if(!current())return;
  message.replaceChildren();list.replaceChildren();
  const rows=mergeRepoCatalog(t.repos,d.publicRows,d.authorizedRows);
  for(const r of rows)chatToolChoice(list,r.full_name+" · "+r.branch+(r.private?" · 私有":""),d.pending&&repoCatalogKey(d.pending)===repoCatalogKey(r),()=>pick(r),githubBrand());
  if(!t.repoCatalogValidated)message.append(node("p","small-note","正在核对已连接仓库的授权…"),toolButton("重新核对授权",()=>void refreshChatToolList("repo",true)));
  else if(d.phase==="loading")message.append(node("p","small-note","正在读取 GitHub 仓库…"));
  else if(d.phase==="limited")message.append(node("p","small-note",repoCatalogRateMessage(repoCatalogCooldown(t.owner))),toolButton("重新读取",()=>start(true)));
  else if(d.errors){message.append(node("p","small-note","部分仓库读取失败"),toolButton("重新读取",()=>start(true)));}
  else if(d.phase==="unknown")message.append(node("p","small-note","无法获取 GitHub 账户目录"));
  else if(d.phase==="done"){
   if(!rows.length)message.append(node("p","small-note","没有其他可显示的仓库。"));
   if(!t.repos.some(r=>r.has_token))message.append(node("p","small-note","未授权私有仓库"));
  }
 };
 showAuthorization(d.pending);d.paint();
 if(!d.phase&&t.loaded.repo&&t.repoCatalogValidated)start();

}

function renderChatTools(){
 const t=chatTools,root=$("chatToolsBody");if(!t.panel)return;root.replaceChildren();
 if(t.panel==="repo")renderRepositoryPicker(root,t);else renderConnectorSelection(root,t);
}
const activeChatAgentCards=new Map();
function disposeChatAgentCards(){for(const card of activeChatAgentCards.values())card.dispose()}
function renderChatAgentTask(bubble,id){
 const owner=S.user?.id,chatId=S.chatId,key=JSON.stringify([owner,chatId,id]);
 const previous=activeChatAgentCards.get(key);
 if(previous?.bubble.isConnected&&previous.bubble!==bubble)previous.bubble.parentElement?.classList.add("chat-agent-superseded");
 previous?.dispose();
 bubble.parentElement?.classList.remove("chat-agent-superseded");
 const status=node("p","chat-agent-status","正在同步 Manus…"),result=node("div","chat-agent-result");
 const timeline=node("details","chat-agent-timeline"),summary=node("summary","","工作动态"),steps=node("ol","chat-agent-steps");
 const menu=node("details","chat-agent-menu"),actions=node("div","chat-agent-actions");
 timeline.hidden=true;timeline.append(summary,steps);menu.hidden=true;menu.append(node("summary","","任务操作"),actions);
 status.setAttribute("role","status");
 const card={bubble,dispose};activeChatAgentCards.set(key,card);
 const current=()=>bubble.isConnected&&!!owner&&owner===S.user?.id&&chatId===S.chatId&&activeChatAgentCards.get(key)===card;
 let task=null,timer,loading=false,command=false,visible=false,delay=8000,terminal=false,lastSignature="",synced=false,retryAt=0;
 const events=new Map(),eventRows=new Map();
 const states={running:"执行中",waiting:"等待你的操作",stopped:"已停止",error:"执行失败",deleted:"已删除","后台工作仍在运行":"后台工作仍在运行"};
 const stopped=()=>["stopped","error","deleted"].includes(task?.state);
 const canStop=()=>!!task?.remote_id&&synced&&!stopped()&&!/停止请求/.test(task.state);
 const stop=toolButton("停止任务",()=>{if(current()&&canStop()&&confirm("停止该 Manus 任务？"))void actStop()});stop.hidden=true;
 const official=node("a","","在 Manus 打开");official.target="_blank";official.rel="noopener noreferrer";official.hidden=true;
 const resume=toolButton("续接此任务",()=>{if(!current()||!synced||!task?.remote_id)return;chatTools.taskId=id;chatTools.taskChatId=chatId;chatTools.agent="manus";switchChatMode("personal");updateModelTitle();syncChatToolsBadge();$("prompt").focus({preventScroll:true})});resume.hidden=true;
 actions.append(official,resume,stop);bubble.replaceChildren(status,timeline,result,menu);
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)wake();else clearTimeout(timer)},{rootMargin:"120px"});
 function dispose(){clearTimeout(timer);observer.disconnect();document.removeEventListener("visibilitychange",wake);window.removeEventListener("online",wake);window.removeEventListener("pageshow",wake);if(activeChatAgentCards.get(key)===card)activeChatAgentCards.delete(key)}
 function wake(){
  clearTimeout(timer);
  if(!current()){dispose();return}
  if(document.hidden||!visible||terminal||loading||command||navigator.onLine===false)return;
  if(retryAt>Date.now()){schedule();return}
  void load();
 }
 function schedule(){
  clearTimeout(timer);if(!current()){dispose();return}
  if(!document.hidden&&visible&&!terminal&&navigator.onLine!==false)timer=setTimeout(wake,Math.min(2147483647,Math.max(delay,retryAt-Date.now())));
 }
 function showStatus(text){if(status.textContent!==text)status.textContent=text}
 function display(){
  showStatus("Manus · "+(task.state==="stopped"&&task.stopReason==="finish"?"已完成":states[task.state]||String(task.state||"状态未确认")));
  if(!official.href){try{const url=new URL(task.url);if(url.origin==="https://manus.im"&&url.pathname.startsWith("/app/")&&!url.username&&!url.password){official.href=url.href;official.hidden=false}}catch{}}
  stop.hidden=!canStop();stop.disabled=command;
  resume.hidden=!task.remote_id||!synced||!["waiting","stopped"].includes(task.state);
  menu.hidden=official.hidden&&stop.hidden&&resume.hidden;
 }
 function merge(update){
  let changed=false;
  for(const e of update||[]){if(e?.id&&e.type!=="user_message"&&JSON.stringify(events.get(e.id))!==JSON.stringify(e)){events.set(e.id,e);changed=true}}
  if(!changed)return;
  const sorted=[...events.values()].sort((a,b)=>a.at-b.at).slice(-160);
  const reply=sorted.filter(e=>["assistant_message","error_message"].includes(e.type));
  const progress=sorted.filter(e=>!["assistant_message","error_message"].includes(e.type));
  function sync(root,list){
   const keep=new Set(list.map(e=>e.id));
   for(const child of [...root.children])if(!keep.has(child.dataset.eventId)){eventRows.delete(child.dataset.eventId);child.remove()}
   let next=root.firstChild;
   for(const e of list){
    const sig=JSON.stringify(e);let row=eventRows.get(e.id);
    if(row?.dataset.signature!==sig){
     const fresh=node(root===steps?"li":"p","",e.text);
     fresh.dataset.eventId=e.id;fresh.dataset.signature=sig;
     if(e.type==="tool_used"&&e.status)fresh.append(node("small","chat-agent-step-status"," · "+({success:"成功",running:"执行中",failed:"失败",error:"失败"}[e.status]||e.status)));
     if(e.detail&&e.detail!==e.text){const more=node("details","chat-agent-step-detail");more.append(node("summary","","详情"),node("div","",e.detail));fresh.append(more)}
     for(const file of e.files||[])fresh.append(node("small","chat-agent-file","附件："+file.name+"（在 Manus 打开）"));
     if(row===next)next=fresh;if(row)row.replaceWith(fresh);row=fresh;eventRows.set(e.id,row)
    }
    if(row===next)next=next.nextSibling;else root.insertBefore(row,next)
   }
  }
  const last=progress.at(-1);
  summary.textContent=last?"工作动态 · "+String(last.text||"").replace(/\s+/g," ").slice(0,58):"工作动态";
  timeline.hidden=!progress.length;sync(steps,progress);sync(result,reply);
  for(const id of events.keys())if(!sorted.some(e=>e.id===id))events.delete(id)
 }
 async function load(){
  if(loading||!current())return;loading=true;
  try{
   if(!task?.remote_id){const d=await api("/api/work/task?id="+encodeURIComponent(id),undefined,12000);if(!current())return;task=d.task;display()}
   if(!task.remote_id){delay=Math.min(30000,delay+4000);terminal=task.state!=="提交中";if(task.result)result.textContent=String(task.result);return}
   if(document.hidden||!visible)return;
   const d=await api("/api/work/status",{id},55000);
   if(!current()||command)return;
   const sig=JSON.stringify([d.state,d.events||[]]);delay=sig===lastSignature?Math.min(delay+4000,30000):8000;lastSignature=sig;retryAt=0;
   task={...task,state:d.state,stopReason:d.stopReason};synced=true;terminal=stopped();merge(d.events);display();
  }catch(e){
   if(!current())return;
   const code=e?.code;
   terminal=["MANUS_AUTH","MANUS_QUOTA","MODEL_RESOURCE_ISOLATION"].includes(code)||[401,403,404].includes(e?.httpStatus);
   delay=Math.min(60000,Math.max(16000,delay*2));retryAt=e?.providerRetryAt||e?.retryAt||0;
   showStatus("Manus · "+(terminal?humanError(e):"暂未同步到最新动态，稍后自动重试"));
  }finally{loading=false;schedule()}
 }
 async function actStop(){
  if(loading||command||!current()||!canStop())return;command=true;stop.disabled=true;clearTimeout(timer);
  try{await api("/api/work/stop",{id,requestId:crypto.randomUUID()},30000);if(current()){task.state="停止请求已接收，待确认";display()}}
  catch(e){if(current())showStatus("Manus · "+humanError(e))}
  finally{command=false;stop.disabled=false;schedule()}
 }
 document.addEventListener("visibilitychange",wake);window.addEventListener("online",wake);window.addEventListener("pageshow",wake);
 observer.observe(bubble);
}

document.addEventListener("DOMContentLoaded",async()=>{
 wire();renderIcons();applyChatTextSize(savedChatTextSize());
 document.documentElement.dataset.appearance=storedAppearance();applyTheme(storedBackgroundTheme());syncHomeAmbient();setFreeDefault();
 showWelcome();updateModelTitle();restoreWorkspaceRoute();
 if(!navigator.onLine&&readModelPref("aigzt:local-offline-enabled")===true){enableLocalMode();return}
 restorePublicCatalog();await fetchMe();if(readModelPref("aigzt:local-offline-enabled")===true&&readModelPref("aigzt:local-offline-profile")===localProfileKey())enableLocalMode();restoreMcpOAuthReturn();void fetchChats();void finishOpenRouterOAuth();if(S.user)void loadCatalog();
 window.addEventListener("pagehide",()=>stopWorkAnimation());
 document.addEventListener("visibilitychange",()=>{if(!document.hidden){refreshManusAfterReturn();if(!S.busy&&Date.now()-accountCheckedAt>60000)void fetchMe()}});window.addEventListener("focus",refreshManusAfterReturn);
});
