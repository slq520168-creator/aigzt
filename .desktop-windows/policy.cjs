'use strict';
const origin='https://aigzt.youxuansi.online';
function httpsURL(value){
  try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url:null;}
  catch{return null;}
}
const official=value=>httpsURL(value)?.origin===origin;
function launchURL(){return new URL('/',origin).href;}
function trustedPermission(value,permission,mainFrame){
  return mainFrame===true&&official(value)&&['media','notifications','fullscreen'].includes(permission);
}
const webPreferences=Object.freeze({nodeIntegration:false,nodeIntegrationInWorker:false,nodeIntegrationInSubFrames:false,contextIsolation:true,sandbox:true,webSecurity:true,allowRunningInsecureContent:false,webviewTag:false,devTools:false,partition:'persist:aigzt-desktop'});
module.exports={httpsURL,official,launchURL,trustedPermission,webPreferences};
