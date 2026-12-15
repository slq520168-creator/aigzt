import {captionCues,validateVideoEvidence,videoSampleTimes} from './video-evidence.mjs';
import {createLocalRunner} from './runner.mjs';
import {localCapability,normalizeLocalChannels} from './media.mjs';

function waitMedia(video,event,signal,ready=()=>false){
 return new Promise((resolve,reject)=>{
  const failure=()=>finish(Error("无法读取视频画面，请选择有权使用的视频原文件"));
  const abort=()=>finish(signal.reason||new DOMException("已停止","AbortError"));
  const done=()=>finish();
  function finish(error){
   clearTimeout(timer);video.removeEventListener(event,done);video.removeEventListener("error",failure);
   signal?.removeEventListener("abort",abort);error?reject(error):resolve();
  }
  const timer=setTimeout(failure,20000);
  if(signal?.aborted)return abort();
  if(ready())return done();
  video.addEventListener(event,done,{once:true});video.addEventListener("error",failure,{once:true});
  signal?.addEventListener("abort",abort,{once:true});
 });
}
function frameJpeg(canvas,context,video){
 const max=960,scale=Math.min(1,max/Math.max(video.videoWidth,video.videoHeight));
 canvas.width=Math.max(1,Math.round(video.videoWidth*scale));canvas.height=Math.max(1,Math.round(video.videoHeight*scale));
 for(let size=0;size<5;size++){
  context.drawImage(video,0,0,canvas.width,canvas.height);
  for(const quality of [.8,.65,.5]){
   const jpeg=canvas.toDataURL("image/jpeg",quality);
   if(jpeg.length<=52000&&jpeg.startsWith("data:image/jpeg;base64,"))return jpeg;
  }
  canvas.width=Math.max(1,Math.round(canvas.width*.75));canvas.height=Math.max(1,Math.round(canvas.height*.75));
 }
 throw Error("关键帧超过现有聊天传输大小，请缩短片段");
}
function fitCues(cues,duration){
 return cues.filter(c=>c.start<duration&&c.end>c.start&&c.end<=duration+.25).map(c=>({...c,end:Math.min(c.end,duration)}));
}
async function transcribeLocalMandarin(blob,duration,signal,observe){
 // Native browser decoders need the full container in memory; video frames are
 // still available when this specific browser cannot decode the sound safely.
 const Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
 if(!blob||!Offline||blob.size>64*1024*1024||duration>600||!localCapability("mandarin"))
  return {audio:"unavailable",cues:[]};
 let decoded;
 try{
  const input=await blob.arrayBuffer();signal?.throwIfAborted();
  decoded=await new Offline(1,1,16000).decodeAudioData(input);
 }catch{signal?.throwIfAborted();return {audio:"unavailable",cues:[]}}
 signal?.throwIfAborted();
 if(!decoded?.numberOfChannels||!decoded.length)return {audio:"unavailable",cues:[]};
 const runner=createLocalRunner({allowed:["mandarin"],makeWorker:()=>new Worker(new URL("./worker.mjs",import.meta.url),{type:"module"})}),cues=[];
 const rate=decoded.sampleRate,step=28*rate;
 let sounded=false;
 try{
  for(let start=0;start<decoded.length&&start/rate<duration;start+=step){
   signal?.throwIfAborted();
   const end=Math.min(start+step,decoded.length,Math.floor(duration*rate));
   if((end-start)/rate<.1)break;
   const channels=Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i).subarray(start,end));
   const pcm=normalizeLocalChannels(channels);
   const mono=rate===16000?pcm.slice():monoAt16k(pcm,rate);
   let energy=0;for(const sample of mono)energy+=sample*sample;
   if(energy/mono.length<1e-8)continue;
   sounded=true;observe?.("voice");
   const result=await runner.run("mandarin",{pcm:mono},{signal,transfer:[mono.buffer]});
   if(String(result.text||"").trim())cues.push({start:start/rate,end:end/rate,text:result.text.trim()});
  }
 }catch{signal?.throwIfAborted();return {audio:"unavailable",cues:[]}}
 finally{runner.release()}
 return {audio:cues.length?"local-mandarin":sounded?"unavailable":"silent",cues};
}
function monoAt16k(samples,rate){
 const ratio=rate/16000,out=new Float32Array(Math.floor(samples.length/ratio));
 for(let i=0;i<out.length;i++){
  const first=Math.floor(i*ratio),last=Math.max(first+1,Math.min(samples.length,Math.floor((i+1)*ratio)));
  let sum=0;for(let j=first;j<last;j++)sum+=samples[j];out[i]=sum/(last-first);
 }
 return out;
}
export async function readChatVideo({file,url,subtitle,signal,observe}){
 const video=document.createElement("video"),canvas=document.createElement("canvas");
 const context=canvas.getContext("2d",{alpha:false});if(!context)throw Error("此设备无法提取画面");
 let objectUrl="";
 video.preload="auto";video.playsInline=true;video.muted=true;
 try{
  if(!file)video.crossOrigin="anonymous";
  const loaded=waitMedia(video,"loadeddata",signal,()=>video.readyState>=2);
  video.src=file?(objectUrl=URL.createObjectURL(file)):url;
  await loaded;
  const {duration,videoWidth,videoHeight}=video,times=videoSampleTimes(duration);
  if(!videoWidth||!videoHeight)throw Error("没有读取到视频画面");
  const frames=[];
  for(const at of times){
   signal?.throwIfAborted();observe?.("frames");
   if(Math.abs(video.currentTime-at)>0.00001){
    const waiting=waitMedia(video,"seeked",signal);
    video.currentTime=at;await waiting;
   }
   frames.push({at,jpeg:frameJpeg(canvas,context,video)});
  }
  let cues=subtitle?fitCues(captionCues(await subtitle.text()),duration):[];
  if(subtitle&&!cues.length)throw Error("字幕没有有效的时间轴，请检查 SRT 或 VTT 文件");
  if(!subtitle){
   const track=Array.from(video.textTracks||[]).find(t=>t.kind==="subtitles"||t.kind==="captions");
   if(track){
    track.mode="hidden";
    cues=fitCues(Array.from(track.cues||[]).map(c=>({start:c.startTime,end:c.endTime,text:String(c.text||"").replace(/<[^>]*>/g,"").trim()})).filter(c=>c.text),duration);
   }
  }
  const transcript=cues.length?{audio:"captions",cues}:await transcribeLocalMandarin(file,duration,signal,observe);
  signal?.throwIfAborted();
  return validateVideoEvidence({duration,frames,...transcript});
 }finally{
  video.pause();video.removeAttribute("src");video.load();if(objectUrl)URL.revokeObjectURL(objectUrl);
  canvas.width=canvas.height=1;
 }
}
