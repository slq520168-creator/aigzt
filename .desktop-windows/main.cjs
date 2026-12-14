'use strict';
const {app,BrowserWindow,dialog,session,shell}=require('electron');
const fs=require('node:fs');
const path=require('node:path');
const {httpsURL,official,launchURL,trustedPermission,webPreferences}=require('./policy.cjs');

const smokeFile=process.argv.includes('--windows-launch-smoke')?process.env.AIGZT_WINDOWS_SMOKE_RECEIPT:'';
if(smokeFile)app.setPath('userData',fs.mkdtempSync(path.join(app.getPath('temp'),'aigzt-windows-smoke-')));
const icon=path.join(__dirname,'icon.png');
const options=()=>({title:'IMAI · AI 聚合工作台',icon,width:1200,height:800,minWidth:420,minHeight:480,show:false,
  resizable:true,maximizable:true,fullscreenable:true,autoHideMenuBar:true,backgroundColor:'#f4f7fb',webPreferences:{...webPreferences}});
let main, quitting=false,recorded=false;
app.setAppUserModelId('online.youxuansi.aigzt');

function permissionOrigin(details){return details.requestingUrl||details.requestingOrigin||details.securityOrigin||'';}
function configurePermissions(){
  const ses=session.fromPartition(webPreferences.partition), decisions=new Map();
  ses.setPermissionCheckHandler((contents,kind,asking,details)=>{
    return trustedPermission(asking,kind,details?.isMainFrame)&&official(contents?.getURL());
  });
  ses.setPermissionRequestHandler((contents,kind,callback,details)=>{
    if(!trustedPermission(permissionOrigin(details||{}),kind,details?.isMainFrame)||!official(contents?.getURL())){callback(false);return;}
    if(kind==='fullscreen'){callback(true);return;}
    const media=(details.mediaTypes||[]).sort().join(','), key=kind+':'+media;
    if(decisions.has(key)){callback(decisions.get(key));return;}
    const parent=BrowserWindow.fromWebContents(contents);if(!parent){callback(false);return;}
    const message=kind==='notifications'?'允许 IMAI 显示消息通知？':'允许 IMAI 使用本次通话所需的麦克风或摄像头？';
    dialog.showMessageBox(parent,{type:'question',message,buttons:['允许','不允许'],defaultId:1,cancelId:1})
      .then(({response})=>{const allowed=response===0;decisions.set(key,allowed);callback(allowed)},()=>callback(false));
  });
}
function lockContents(wc){
  wc.on('will-attach-webview',e=>e.preventDefault());
  wc.on('will-navigate',(e,value)=>{
    const to=typeof value==='string'?value:e.url;
    if(!official(to)){e.preventDefault();const external=httpsURL(to);if(external)void shell.openExternal(external.href).catch(()=>{});}
  });
  wc.on('will-redirect',(e,value)=>{if(!official(typeof value==='string'?value:e.url))e.preventDefault();});
  wc.setWindowOpenHandler(({url})=>{
    if(official(url))return {action:'allow',overrideBrowserWindowOptions:{...options(),show:true}};
    const external=httpsURL(url);if(external)void shell.openExternal(external.href).catch(()=>{});
    return {action:'deny'};
  });
  wc.on('before-input-event',(event,input)=>{
    if(input.type==='keyDown'&&input.key==='F11'){
      event.preventDefault();const win=BrowserWindow.fromWebContents(wc);if(win)win.setFullScreen(!win.isFullScreen());
    }
  });
}
function recordSmoke(ok,result){
  if(!smokeFile||recorded)return;
  recorded=true;fs.writeFileSync(smokeFile,JSON.stringify({ok,...result},null,2));app.exit(ok?0:1);
}
function createWindow(){
  const target=launchURL(),win=new BrowserWindow(options());
  win.setMenu(null);
  win.on('page-title-updated',e=>e.preventDefault());
  win.once('ready-to-show',()=>win.show());
  if(smokeFile){
    setTimeout(()=>recordSmoke(false,{reason:'startup timeout'}),45000).unref();
    win.webContents.once('did-finish-load',async()=>{
      try{
        const redirection=win.webContents.getURL();
        if(!official(redirection))throw Error('unexpected navigation');
        const page=await win.webContents.executeJavaScript("({title:document.title,origin:location.origin,manifest:!!document.querySelector('link[rel=manifest]'),shell:!!document.getElementById('shell')})");
        const data={page,maximizable:win.isMaximizable(),resizable:win.isResizable(),fullscreenable:win.isFullScreenable(),separateWindow:win.webContents.getType()==='window',electron:process.versions.electron};
        if(!page.shell||!page.manifest||!data.separateWindow||!data.maximizable||!data.resizable||!data.fullscreenable)throw Error('desktop checks failed');
        recordSmoke(true,data);
      }catch(e){recordSmoke(false,{reason:e.message})}
    });
  }
  const load=()=>win.loadURL(target).catch(async error=>{
    if(win.isDestroyed()||quitting||error.code==='ERR_ABORTED')return;
    if(smokeFile){recordSmoke(false,{reason:error.message});return;}
    const {response}=await dialog.showMessageBox(win,{type:'error',title:'IMAI · AI 聚合工作台',message:'暂时无法打开 IMAI。请检查网络后重试。',buttons:['重试','退出'],defaultId:0,cancelId:1});
    if(response===0&&!win.isDestroyed())void load();else app.quit();
  });
  void load();
  return win;
}
if(!app.requestSingleInstanceLock()){app.quit();}
else{
  app.on('web-contents-created',(_e,wc)=>lockContents(wc));
  app.on('second-instance',()=>{if(main&&!main.isDestroyed()){if(main.isMinimized())main.restore();main.show();main.focus();}});
  app.on('before-quit',()=>{quitting=true});
  app.on('window-all-closed',()=>app.quit());
  app.whenReady().then(()=>{configurePermissions();main=createWindow()}).catch(e=>{
    if(smokeFile){recordSmoke(false,{reason:e.message});return}
    dialog.showErrorBox('IMAI · AI 聚合工作台','客户端无法启动。');app.exit(1);
  });
}
