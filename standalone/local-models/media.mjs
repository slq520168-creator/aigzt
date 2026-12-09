import {createLocalRunner} from './runner.mjs';

const SIZE=480000;
const SIMD=new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,22,1,20,0,253,12,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,11]);
export function localCapability(key,scope=globalThis){
 if(!scope.isSecureContext||typeof scope.Worker!=='function'||!scope.WebAssembly?.validate?.(SIMD))return false;
 const n=scope.navigator;
 if(/Android|iPhone|iPad|iPod|Mobile/i.test(n?.userAgent||'')||n?.platform==='MacIntel'&&n?.maxTouchPoints>1)return false;
 if(key==='mandarin')return !!(scope.AudioContext||scope.webkitAudioContext)&&!!(scope.OfflineAudioContext||scope.webkitOfflineAudioContext);
 if(typeof scope.OffscreenCanvas!=='function'||typeof scope.createImageBitmap!=='function')return false;
 try{const img=new scope.OffscreenCanvas(1,1);return typeof img.convertToBlob==='function'&&!!img.getContext('2d')}catch{return false}
}
export function normalizeLocalChannels(channels){
 if(channels.length===1)return channels[0];
 const result=new Float32Array(channels[0].length);
 for(const channel of channels)for(let i=0;i<result.length;i++)result[i]+=channel[i]/channels.length;
 return result;
}
export function validLocalAudio(pcm){
 if(!(pcm instanceof Float32Array)||pcm.length<1600||pcm.length>SIZE)throw Error('请选择 0.1 至 30 秒的录音。');
 let energy=0;
 for(const value of pcm){if(!Number.isFinite(value)||Math.abs(value)>1.1)throw Error('录音格式无法识别。');energy+=value*value}
 if(energy/pcm.length<1e-8)throw Error('未检测到声音，请重新录音。');
 return pcm;
}
export async function fileToLocalPCM(file,signal){
 if(!(file instanceof Blob)||!file.size||file.size>15*1024*1024)throw Error('请选择不超过 15 MB 的录音。');
 const AC=globalThis.AudioContext||globalThis.webkitAudioContext,Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
 if(!AC||!Offline)throw Error('这个浏览器无法转换录音。');
 let ctx;
 try{ctx=new AC({sampleRate:16000})}catch{ctx=new AC()}
 try{
  signal?.throwIfAborted();
  const raw=await file.arrayBuffer();signal?.throwIfAborted();
  let decoded;try{decoded=await ctx.decodeAudioData(raw)}catch{throw Error('无法打开录音。请使用浏览器支持的 WAV、MP3 或 M4A。')}
  if(decoded.duration>30||decoded.duration<.1)throw Error('请选择 0.1 至 30 秒的录音。');
  signal?.throwIfAborted();
  const channels=Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i));
  if(decoded.sampleRate===16000)return validLocalAudio(normalizeLocalChannels(channels));
  const render=new Offline(1,Math.ceil(decoded.duration*16000),16000);
  const buffer=render.createBuffer(1,decoded.length,decoded.sampleRate);
  buffer.getChannelData(0).set(normalizeLocalChannels(channels));
  const source=render.createBufferSource();source.buffer=buffer;source.connect(render.destination);source.start();
  const out=await render.startRendering();signal?.throwIfAborted();
  return validLocalAudio(out.getChannelData(0));
 }finally{await ctx.close().catch(()=>{})}
}
let recognition;
export async function recognizeFile(file,signal,onProgress){
 if(!localCapability('mandarin'))throw Error('当前设备尚不支持本机普通话识别。');
 const pcm=await fileToLocalPCM(file,signal);
 recognition??=createLocalRunner({allowed:['mandarin'],makeWorker:()=>new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})});
 return (await recognition.run('mandarin',{pcm},{signal,transfer:[pcm.buffer],onProgress})).text;
}
export function releaseLocalRecognition(){recognition?.release()}
