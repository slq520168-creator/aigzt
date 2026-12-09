import {createLocalRunner} from './runner.mjs';

const by=id=>document.getElementById(id);
const tool=document.body.dataset.tool;
const runButton=by('run'),cancelButton=by('cancel'),status=by('status'),results=by('results');
const runner=createLocalRunner({allowed:[tool],makeWorker:()=>new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})});
const cleanFile=/^(image\/png|image\/jpeg|image\/webp)$/;
let current,preview='';
function clearResults(){
 if(preview)URL.revokeObjectURL(preview);
 preview='';results.replaceChildren();results.hidden=true;
}
function input(){
 if(tool==='swin2sr'){
  const image=by('photo').files?.[0];
  if(!image||image.size>4*1024*1024||!cleanFile.test(image.type))throw Error('请选择不超过 4 MB 的 PNG、JPG 或 WebP。');
  return {image};
 }
 const query=by('query').value.trim(),passages=by('passages').value.split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
 if(!query||!passages.length||passages.length>8||passages.some(p=>p.length>600))throw Error('请填写关键词和 1 至 8 个短段落，每段不超过 600 字。');
 return {query,passages};
}
function show(value){
 if(tool==='swin2sr'){
  preview=URL.createObjectURL(value.image);
  const img=document.createElement('img');
  img.src=preview;img.alt='已放大图片';img.width=value.width;img.height=value.height;
  const download=document.createElement('a');
  download.href=preview;download.download='aigzt-2x.png';download.className='result-link';download.textContent='下载 PNG';
  results.append(img,download);
  status.textContent=`已放大至 ${value.width} × ${value.height} 像素。`;
 }else{
  const items=document.createElement('ol');
  for(const hit of value.matches){const li=document.createElement('li');li.textContent=hit.text;items.append(li)}
  results.append(items);
  status.textContent='结果已按与问题的相关性排序。';
 }
 results.hidden=false;
}
const mobile=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const supported=isSecureContext&&typeof Worker==='function'&&typeof WebAssembly==='object'&&typeof OffscreenCanvas==='function'&&!mobile&&/Chrome\/|Edg\//.test(navigator.userAgent);
if(!supported){
 runButton.disabled=true;status.textContent='目前仅在电脑 Chrome / Edge 可用；手机及 PWA 版待真机验收。';
}
cancelButton.addEventListener('click',()=>current?.abort());
addEventListener('pagehide',()=>{runner.release();clearResults()});
runButton.addEventListener('click',async()=>{
 if(current||!supported)return;
 let values;try{values=input()}catch(e){status.textContent=e.message;return}
 clearResults();
 const abort=current=new AbortController(),seen=new Map();
 runButton.disabled=true;cancelButton.hidden=false;status.textContent='正在准备本机模型…';
 try{
  const result=await runner.run(tool,values,{signal:abort.signal,onProgress:p=>{
   if(p.phase==='asset'){
    seen.set(p.file,p.loaded);const mb=[...seen.values()].reduce((a,b)=>a+b,0)/1e6;
    status.textContent='正在准备本机模型 · '+mb.toFixed(1)+' MB';
   }else if(p.phase==='ready')status.textContent='模型已就绪，正在本机处理…';
  }});
  show(result);
 }catch(e){status.textContent=e.name==='AbortError'?'已取消。':e.message}
 finally{current=null;runButton.disabled=false;cancelButton.hidden=true}
});
