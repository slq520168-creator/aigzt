// Native media operations only: no fetch, workers, remote inference, or storage of selected files.
import {captionCues} from './video-evidence.mjs';
export {captionCues};
const invalid=Error;
const decodedBudget=96*1024**2;
const inputBudget=60*1024**2;
const RATE=48000;
const headerStr=(view,p,s)=>{for(let i=0;i<s.length;i++)view.setUint8(p+i,s.charCodeAt(i));};
function stamp(seconds,separator){
 if(!Number.isFinite(seconds)||seconds<0)throw invalid('字幕时间无效。');
 let left=Math.round(seconds*1000);
 if(!Number.isSafeInteger(left))throw invalid('字幕时间无效。');
 const hour=Math.floor(left/3600000);left%=3600000;
 const minutes=Math.floor(left/60000);left%=60000;
 const second=Math.floor(left/1000);
 return [hour,minutes,second].map(n=>String(n).padStart(2,'0')).join(':')+separator+String(left%1000).padStart(3,'0');
}
export function serializeMediaCaptions(cues,format){
 if(!['vtt','srt'].includes(format)||!Array.isArray(cues)||!cues.length)throw invalid('没有可导出的字幕。');
 const vtt=format==='vtt';
 const rows=cues.map((cue,i)=>{
  if(!cue||!Number.isFinite(cue.start)||!Number.isFinite(cue.end)||Math.round(cue.end*1000)<=Math.round(cue.start*1000)||typeof cue.text!=='string'||!cue.text.trim())
   throw invalid('第 '+(i+1)+' 条字幕时间或文字无效。');
  const text=cue.text.trim().replace(/\r\n?/g,'\n').replace(/\n[ \t]*\n+/g,'\n').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const timing=stamp(cue.start,vtt?'.':',')+' --> '+stamp(cue.end,vtt?'.':',');
  return (vtt?'':(i+1)+'\n')+timing+'\n'+text;
 });
 return (vtt?'WEBVTT\n\n':'')+rows.join('\n\n')+'\n';
}
export function encodePCM16Wav(channels,rate=RATE){
 if(!Array.isArray(channels)||channels.length<1||channels.length>8||
    !Number.isSafeInteger(rate)||rate<8000||rate>192000||
    !(channels[0] instanceof Float32Array)||!channels[0].length||
    channels.some(c=>!(c instanceof Float32Array)||c.length!==channels[0].length))throw invalid('浏览器没有返回有效音频。');
 const count=channels[0].length,tracks=channels.length,dataBytes=count*tracks*2;
 if(dataBytes>decodedBudget)throw invalid('解码后的音轨较大，超出当前浏览器的安全内存范围；请先裁短。');
 const buf=new ArrayBuffer(44+dataBytes),v=new DataView(buf);
 headerStr(v,0,'RIFF');v.setUint32(4,36+dataBytes,true);headerStr(v,8,'WAVE');
 headerStr(v,12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);
 v.setUint16(22,tracks,true);v.setUint32(24,rate,true);v.setUint32(28,rate*tracks*2,true);v.setUint16(32,tracks*2,true);v.setUint16(34,16,true);
 headerStr(v,36,'data');v.setUint32(40,dataBytes,true);
 let peak=0,pos=44;for(let at=0;at<count;at++)for(const c of channels){
  const x=c[at];
  if(!Number.isFinite(x))throw invalid('音频数据包含无效采样。');
  peak=Math.max(peak,Math.abs(x));v.setInt16(pos,Math.round(Math.max(-1,Math.min(32767/32768,x))*32768),true);pos+=2;
 }
 return {blob:new Blob([buf],{type:'audio/wav'}),peak};
}
function waitFor(media,event,signal,ready=()=>false){
 return new Promise((resolve,reject)=>{
  const fail=()=>finish(invalid('浏览器未能读取该文件或编码。'));const abort=()=>finish(signal?.reason??new DOMException('已取消','AbortError'));
  const done=()=>finish();
  function finish(error){clearTimeout(timer);media.removeEventListener(event,done);media.removeEventListener('error',fail);signal?.removeEventListener('abort',abort);error?reject(error):resolve();}
  const timer=setTimeout(fail,15000);
  if(signal?.aborted)return abort();if(ready())return done();
  media.addEventListener(event,done,{once:true});media.addEventListener('error',fail,{once:true});signal?.addEventListener('abort',abort,{once:true});
 });
}
const ext=name=>String(name).replace(/\.[^.]+$/,'').replace(/[\/\\:*?"<>|\u0000-\u001f]/g,'_').slice(0,112)||'媒体文件';
export function mountLocalMediaTools(doc=document){
 const by=id=>doc.getElementById(id),video=by('local-media-video'),audio=by('local-media-audio'),fileInput=by('local-media-file');
 const editor=by('local-media-caption-editor'),captionFile=by('local-media-caption-file'),time=by('local-media-time');
 const run=by('run'),cancel=by('cancel'),status=by('status'),wav=by('local-media-wav'),embedded=by('local-media-embedded');
 const results=by('results'),resultContent=by('result-content'),resultActions=by('result-actions');
 const current=by('local-media-current'),timestamp=by('local-media-timestamp'),srt=by('local-media-srt'),vtt=by('local-media-vtt');
 const Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
 let file=null,previewUrl='',source=null,active=null,loading=null;const resultUrls=new Set();
 function state(){
  const hasVideo=source===video&&video.readyState>=1&&!!video.videoWidth&&Number.isFinite(video.duration)&&video.duration>0;
  const hasCues=Boolean(editor.value.trim());
  run.disabled=!hasVideo||Boolean(active);current.disabled=!hasVideo||Boolean(active);
  wav.disabled=!source||source.readyState<1||!file||!Offline||Boolean(active);
  embedded.disabled=!hasVideo||Boolean(active);timestamp.hidden=!hasVideo;
  srt.disabled=!hasCues;vtt.disabled=!hasCues;cancel.hidden=!active;
 }
 function clearResult(){
  for(const url of resultUrls)URL.revokeObjectURL(url);resultUrls.clear();results.hidden=true;resultContent.replaceChildren();resultActions.replaceChildren();
 }
 function cleanSource(){
  loading?.abort();active?.abort();
  for(const m of [video,audio]){m.pause();m.removeAttribute('src');m.load();m.hidden=true;}
  if(previewUrl)URL.revokeObjectURL(previewUrl);
  previewUrl='';source=null;clearResult();
 }
 function resultBlob(blob,filename,preview=false){
  results.hidden=false;
  const href=URL.createObjectURL(blob);resultUrls.add(href);
  if(preview){const img=doc.createElement('img');img.alt='本地视频关键帧';img.dataset.mediaFrame='';img.src=href;resultContent.append(img);}
  const a=doc.createElement('a');a.href=href;a.download=filename;a.textContent='下载 '+filename;resultActions.append(a);
 }
 async function take(label,action){
  if(active)return;const selected=file,control=active=new AbortController();clearResult();state();status.textContent=label;
  try{await action(control.signal);}
  catch(e){if(file===selected)status.textContent=control.signal.aborted?'已取消。':e.message;}
  finally{if(active===control)active=null;state();}
 }
 fileInput.onchange=async()=>{
  cleanSource();file=fileInput.files?.[0]??null;state();
  if(!file){status.textContent='请选择本机视频或音频。';return;}
  const controller=loading=new AbortController();
  const selected=file;
  try{
   previewUrl=URL.createObjectURL(file);
   source=(file.type.startsWith('audio/')||/\.(?:wav|mp3|m4a|ogg|flac|aac)$/i.test(file.name))?audio:video;
   const selectedSource=source,ready=waitFor(selectedSource,'loadedmetadata',controller.signal,()=>selectedSource.readyState>=1);
   selectedSource.src=previewUrl;selectedSource.hidden=false;
   await ready;
   if(controller.signal.aborted||file!==selected)return;
   time.max=String(Number.isFinite(source.duration)?source.duration:0);time.value='0';
   status.textContent='已读取本机文件。';
  }catch(e){if(!controller.signal.aborted)status.textContent=e.message;}
  finally{if(loading===controller)loading=null;state();}
 };
 current.onclick=()=>{if(source===video)time.value=String(Math.floor(video.currentTime*1000)/1000);};
 run.onclick=()=>take('在本机截取画面…',async signal=>{
  const at=time.valueAsNumber;
  if(source!==video||!Number.isFinite(at)||at<0||at>video.duration)throw invalid('请输入视频时长内的秒数。');
  video.pause();const drawAt=Math.min(at,Math.max(0,video.duration-.001));
  if(Math.abs(video.currentTime-drawAt)>.0001){
   const seek=waitFor(video,'seeked',signal);video.currentTime=drawAt;await seek;
  }
  if(video.readyState<2)await waitFor(video,'loadeddata',signal,()=>video.readyState>=2);
  signal.throwIfAborted();
  const canvas=doc.createElement('canvas'),scale=Math.min(1,1280/Math.max(video.videoWidth,video.videoHeight));
  canvas.width=Math.max(1,Math.round(video.videoWidth*scale));canvas.height=Math.max(1,Math.round(video.videoHeight*scale));
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw invalid('当前浏览器无法捕获视频画面。');
  ctx.drawImage(video,0,0,canvas.width,canvas.height);
  const jpg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9));signal.throwIfAborted();
  if(!jpg||jpg.type!=='image/jpeg'||!jpg.size)throw invalid('浏览器未能生成 JPEG。');
  const filename=ext(file.name)+'-'+at.toFixed(3)+'s.jpg';resultBlob(jpg,filename,true);
  status.textContent='已截取 '+at.toFixed(3)+' 秒，'+canvas.width+' × '+canvas.height+' 像素。';
 });
 wav.onclick=()=>take('正在本机解码音轨…',async signal=>{
  if(!file||!source||!Offline)throw invalid('当前浏览器不支持本机音频解码。');
  // The platform decoder reads the entire container; avoid uncontrolled memory growth on phones.
  if(file.size>inputBudget||Number.isFinite(source.duration)&&source.duration*RATE*4*2>decodedBudget)
   throw invalid('该文件解码后可能超出浏览器安全内存范围，请先选择较短片段。');
  let data;
  try{data=await new Offline(1,1,RATE).decodeAudioData(await file.arrayBuffer());}
  catch{throw invalid('当前浏览器无法解码该文件的音轨，或原片没有音轨。');}
  signal.throwIfAborted();
  const {blob,peak}=encodePCM16Wav(Array.from({length:data.numberOfChannels},(_,i)=>data.getChannelData(i)),data.sampleRate);
  if(peak<.0005)throw invalid('未检测到可听音轨，未导出空白文件。');
  resultBlob(blob,ext(file.name)+'-音轨.wav');
  status.textContent='音轨已就绪 · '+data.duration.toFixed(2)+' 秒 · '+data.sampleRate/1000+' kHz · '+data.numberOfChannels+' 声道。';
 });
 function setCaptionText(cues){
  if(!cues.length)throw invalid('未找到有效的带时间码字幕。');
  editor.value=serializeMediaCaptions(cues,'srt');status.textContent='已载入 '+cues.length+' 条字幕；可以修改时间码和文字。';state();
 }
 captionFile.onchange=async()=>{
  const select=captionFile.files?.[0];if(!select)return;
  try{if(select.size>5*1024**2)throw invalid('字幕文件较大，请分段处理。');
   const text=await select.text();if(captionFile.files?.[0]!==select)return;setCaptionText(captionCues(text));
  }catch(e){status.textContent=e.message;}finally{if(captionFile.files?.[0]===select)captionFile.value='';}
 };
 embedded.onclick=async()=>{
  if(source!==video)return;
  const track=Array.from(video.textTracks??[]).find(t=>t.kind==='subtitles'||t.kind==='captions');
  if(!track){status.textContent='浏览器没有公开内嵌文字字幕；可以导入原片的 SRT 或 VTT。';return;}
  try{
   if(track.mode==='disabled')track.mode='hidden';
   await new Promise(resolve=>setTimeout(resolve,300));
   const cues=Array.from(track.cues??[]).map(c=>({start:c.startTime,end:c.endTime,text:c.text?.trim()})).filter(x=>x.text);
   setCaptionText(cues);
  }catch(e){status.textContent=e.message;}
 };
 const saveSubtitle=format=>{
  try{
   const cues=captionCues(editor.value),normalized=serializeMediaCaptions(cues,format);
   clearResult();resultBlob(new Blob([normalized],{type:format==='vtt'?'text/vtt;charset=utf-8':'application/x-subrip;charset=utf-8'}),ext(file?.name??'本地字幕')+'.'+format);
   status.textContent='已校验并准备 '+cues.length+' 条字幕，点击下载。';
  }catch(e){status.textContent=e.message;}
 };
 editor.oninput=state;srt.onclick=()=>saveSubtitle('srt');vtt.onclick=()=>saveSubtitle('vtt');
 cancel.onclick=()=>active?.abort();
 addEventListener('pagehide',()=>{cleanSource();file=null;fileInput.value='';state();});
 state();
}
if(typeof document!=='undefined'&&document.getElementById('local-media-tools'))mountLocalMediaTools();
