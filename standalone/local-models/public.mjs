import {createLocalRunner} from './runner.mjs';
import {localCapability,recognizeFile,releaseLocalRecognition} from './media.mjs';

const by=id=>document.getElementById(id);
const tool=document.body.dataset.tool;
const runButton=by('run'),cancelButton=by('cancel'),status=by('status'),results=by('results');
const runner=createLocalRunner({allowed:[tool],makeWorker:()=>new Worker(new URL(tool==='ocr'?'./worker.mjs?tool=ocr':'./worker.mjs',import.meta.url),{type:'module'})});
const cleanFile=/^(image\/png|image\/jpeg|image\/webp)$/;
let current,preview='';
function clearResults(){
 if(preview)URL.revokeObjectURL(preview);
 preview='';results.replaceChildren();results.hidden=true;
}
function input(){
 if(tool==='swin2sr'||tool==='ocr'){
  const image=by('photo').files?.[0];
  const max=tool==='ocr'?16:4;
  if(!image||image.size>max*1024*1024||!cleanFile.test(image.type))throw Error('请选择不超过 '+max+' MB 的 PNG、JPG 或 WebP。');
  return {image};
 }
 if(tool==='mandarin'){
  const audio=by('audio-input').files?.[0];
  if(!audio||audio.size>15*1024*1024)throw Error('请选择不超过 15 MB 的录音。');
  return {audio};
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
 }else if(tool==='ocr'||tool==='mandarin'){
  if(!value.text?.trim()){status.textContent=tool==='ocr'?'未识别到清晰文字。':'未识别到语句。';return}
  const text=document.createElement('pre');text.className='recognized-text';text.textContent=value.text;
  const copy=document.createElement('button');copy.type='button';copy.textContent='复制文字';
  copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(value.text);status.textContent='已复制。'}catch{status.textContent='可选择结果文字后复制。'}});
  results.append(text,copy);status.textContent=tool==='ocr'?'已提取图片文字，请核对号码及金额。':'已转成文字，请核对人名和数字。';
 }else{
  const items=document.createElement('ol');
  for(const hit of value.matches){const li=document.createElement('li');li.textContent=hit.text;items.append(li)}
  results.append(items);
  status.textContent='结果已按与问题的相关性排序。';
 }
 results.hidden=false;
}
const supported=localCapability(tool);
if(!supported){
 runButton.disabled=true;status.textContent='此设备暂未开放本机处理。手机和 PWA 仍待实机验收。';
}
cancelButton.addEventListener('click',()=>current?.abort());
addEventListener('pagehide',()=>{current?.abort();runner.release();releaseLocalRecognition();clearResults()});
runButton.addEventListener('click',async()=>{
 if(current||!supported)return;
 let values;try{values=input()}catch(e){status.textContent=e.message;return}
 clearResults();
 const abort=current=new AbortController(),seen=new Map();
 runButton.disabled=true;cancelButton.hidden=false;status.textContent='正在准备本机模型…';
 try{
  const onProgress=p=>{
   if(p.phase==='asset'){
    seen.set(p.file,p.loaded);const mb=[...seen.values()].reduce((a,b)=>a+b,0)/1e6;
    status.textContent='正在准备本机模型 · '+mb.toFixed(1)+' MB';
   }else if(p.phase==='ready')status.textContent='模型已就绪，正在本机处理…';
  };
  const result=tool==='mandarin'?{text:await recognizeFile(values.audio,abort.signal,onProgress)}:
   await runner.run(tool,values,{signal:abort.signal,onProgress});
  show(result);
 }catch(e){status.textContent=e.name==='AbortError'?'已取消。':e.message}
 finally{current=null;runButton.disabled=false;cancelButton.hidden=true}
});
