import {createLocalRunner} from './runner.mjs';
const el=id=>document.getElementById(id);
const runner=createLocalRunner({allowed:[...el('model').options].map(x=>x.value),
 makeWorker:()=>new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})});
let control=null,preview=null;
async function toPCM(file,signal){
 if(!file||file.size>20*1024*1024)throw Error('请选择小于 20 MB 的语音文件');
 const C=window.AudioContext||window.webkitAudioContext;let context;
 try{context=new C({sampleRate:16000})}catch{context=new C()}
 try{
  const decoded=await context.decodeAudioData(await file.arrayBuffer());
  if(!decoded.duration||decoded.duration>30)throw Error('请选择 30 秒内的音频');
  signal.throwIfAborted();
  if(decoded.sampleRate===16000&&decoded.numberOfChannels===1)return decoded.getChannelData(0);
  const rendering=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,Math.ceil(decoded.duration*16000),16000);
  const source=rendering.createBufferSource();source.buffer=decoded;source.connect(rendering.destination);source.start();
  return (await rendering.startRendering()).getChannelData(0);
 }finally{await context.close().catch(()=>{})}
}
function clearOutput(){
 if(preview)URL.revokeObjectURL(preview);
 preview=null;el('preview').hidden=true;el('preview').removeAttribute('src');
 const player=el('playback');player.pause();player.hidden=true;player.removeAttribute('src');player.load();el('output').textContent='';
}
function recordingControls(){
 el('file').accept=el('model').value==='whisper'?'audio/*':'image/png,image/jpeg,image/webp';
 el('language').disabled=el('model').value!=='whisper';
 el('file-row').hidden=['bge','kokoro'].includes(el('model').value);
 el('tts-row').hidden=el('model').value!=='kokoro';
 el('retrieval').hidden=el('model').value!=='bge';
}
el('model').addEventListener('change',()=>{clearOutput();recordingControls()});
el('language').addEventListener('change',()=>{if(!control)runner.release()});
el('cancel').addEventListener('click',()=>control?.abort());
addEventListener('pagehide',()=>{control?.abort();runner.release();clearOutput()});
el('run').addEventListener('click',async()=>{
 if(control)return;
 clearOutput();
 const current=control=new AbortController(),signal=current.signal,key=el('model').value,file=el('file').files[0],start=performance.now(),loaded=new Map();
 el('language').disabled=true;el('run').disabled=el('model').disabled=true;el('cancel').disabled=false;el('status').textContent='正在准备…';
 try{
  if(!file&&!['bge','kokoro'].includes(key))throw Error('请先选择文件');
  const input=key==='whisper'?{pcm:await toPCM(file,signal),language:el('language').value}:
   key==='kokoro'?{text:el('tts-text').value}:
   key==='bge'?{query:el('query').value,passages:el('passages').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)}:{image:file};
  const transfer=input.pcm?[input.pcm.buffer]:[];
  const value=await runner.run(key,input,{signal,transfer,onProgress:p=>{
   if(p.loaded&&p.file)loaded.set(p.file,p.loaded);
   const mb=[...loaded.values()].reduce((a,b)=>a+b,0)/1000000;
   el('status').textContent=p.phase==='fallback'?'正在尝试设备兼容模式…':p.phase==='ready'?'模型已就绪，正在本机处理…':`正在准备模型 ${mb?mb.toFixed(1)+' MB':''}`;
  }});
  const {image,audio,...result}=value;
  if(image||audio){preview=URL.createObjectURL(image||audio);const media=el(image?'preview':'playback');media.src=preview;media.hidden=false}
  el('output').textContent=JSON.stringify(result,null,2);
  el('status').textContent=`完成 · ${((performance.now()-start)/1000).toFixed(2)} 秒`;
 }catch(e){el('status').textContent=e?.name==='AbortError'?'已取消':e?.message||'本机处理失败'}
 finally{el('run').disabled=el('model').disabled=false;el('cancel').disabled=true;control=null;recordingControls()}
});
recordingControls();
