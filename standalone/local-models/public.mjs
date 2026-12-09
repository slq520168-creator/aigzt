import {createLocalRunner} from './runner.mjs';
import {localCapability,recognizeFile,releaseLocalRecognition} from './media.mjs';

const by=id=>document.getElementById(id);
const root=document.documentElement;
const appearance=matchMedia('(prefers-color-scheme: dark)');
appearance.addEventListener('change',()=>{
 if(root.dataset.appearance==='system')root.dataset.theme=appearance.matches?'dark':'light';
});
const tool=document.body.dataset.tool;
const runButton=by('run'),cancelButton=by('cancel'),status=by('status'),progress=by('progress');
const results=by('results'),resultContent=by('result-content'),resultActions=by('result-actions');
const runner=createLocalRunner({allowed:[tool],makeWorker:()=>new Worker(new URL(tool==='ocr'?'./worker.mjs?tool=ocr':'./worker.mjs',import.meta.url),{type:'module'})});
const fileInput=by('photo')||by('audio-input'),image=by('source-image'),choose=by('choose-source'),replace=by('replace-source'),remove=by('remove-source');
const supported=localCapability(tool);
const unsupported='当前设备不支持此项本机处理。';
const cleanFile=/^(image\/png|image\/jpeg|image\/webp)$/;
let current,inputUrl='',resultUrl='';
function setBusy(busy){
 runButton.disabled=busy||!supported||Boolean(fileInput&&!fileInput.files?.length);
 cancelButton.hidden=!busy;progress.hidden=!busy;
 for(const el of [choose,replace,remove,by('query'),by('passages')])if(el)el.disabled=busy;
}
function clearResults(){
 if(resultUrl)URL.revokeObjectURL(resultUrl);
 resultUrl='';resultContent.replaceChildren();resultActions.replaceChildren();results.hidden=true;
}
function clearPreview(){
 if(inputUrl)URL.revokeObjectURL(inputUrl);
 inputUrl='';
 if(image){image.removeAttribute('src');by('source-preview').hidden=true}
}
function pickedFile(){
 const file=fileInput.files?.[0];
 if(tool==='mandarin'){
  if(!file||file.size>15*1024*1024)throw Error('请选择不超过 15 MB 的录音。');
 }else{
  const max=tool==='ocr'?16:4;
  if(!file||file.size>max*1024*1024||!cleanFile.test(file.type))throw Error('请选择不超过 '+max+' MB 的 PNG、JPG 或 WebP。');
 }
 return file;
}
function showSource(){
 clearPreview();clearResults();
 let file;
 status.textContent=supported?'':unsupported;
 if(fileInput.files?.length)try{file=pickedFile()}catch(e){fileInput.value='';status.textContent=e.message}
 choose.hidden=Boolean(file);
 by('source-hint').hidden=Boolean(file);
 by('source-selected').hidden=!file;
 by('source-name').textContent=file?.name||'';
 if(file&&image){
  inputUrl=URL.createObjectURL(file);image.src=inputUrl;by('source-preview').hidden=false;
 }
 setBusy(Boolean(current));
}
if(fileInput){
 choose.onclick=replace.onclick=()=>fileInput.click();
 remove.onclick=()=>{fileInput.value='';showSource();choose.focus()};
 fileInput.addEventListener('change',showSource);
 image?.addEventListener('error',()=>{
  // Ignore image errors after removal/replacement has already cleared the URL.
  if(!inputUrl||image.getAttribute('src')!==inputUrl)return;
  fileInput.value='';showSource();status.textContent='无法打开这张图片。';
 });
}
for(const field of [by('query'),by('passages')])field?.addEventListener('input',()=>{clearResults();if(supported)status.textContent=''});
function input(){
 if(fileInput)return {[tool==='mandarin'?'audio':'image']:pickedFile()};
 const query=by('query').value.trim(),passages=by('passages').value.split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
 if(!query||!passages.length||passages.length>8||passages.some(p=>p.length>600))throw Error('请输入关键词和 1 至 8 段文字，每段最多 600 字。');
 return {query,passages};
}
function action(tag,name,label){
 const el=document.createElement(tag);
 if(tag==='button')el.type='button';
 if(tag==='a')el.className='result-link';
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','tool-icon');svg.setAttribute('aria-hidden','true');
 const use=document.createElementNS(svg.namespaceURI,'use');use.setAttribute('href','#tool-icon-'+name);
 svg.append(use);el.append(svg,label);resultActions.append(el);return el;
}
function download(blob,name,label){
 resultUrl=URL.createObjectURL(blob);
 const link=action('a','download',label);
 link.href=resultUrl;link.download=name;
}
function textActions(value){
 const copy=action('button','copy','复制');
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(value);status.textContent='已复制'}
  catch{
   const selection=getSelection();
   if(selection){const range=document.createRange();range.selectNodeContents(resultContent);selection.removeAllRanges();selection.addRange(range)}
   status.textContent='请复制选中的文字';
  }
 };
 download(new Blob([value],{type:'text/plain;charset=utf-8'}),'aigzt-'+tool+'.txt','下载 TXT');
}
function show(value){
 if(tool==='swin2sr'){
  download(value.image,'aigzt-2x.png','下载 PNG');
  const img=document.createElement('img');
  img.src=resultUrl;img.alt='已放大图片';img.width=value.width;img.height=value.height;
  resultContent.append(img);
  status.textContent=value.width+' × '+value.height+' 像素';
 }else if(tool==='ocr'||tool==='mandarin'){
  if(!value.text?.trim()){status.textContent=tool==='ocr'?'未识别到文字。':'未识别到语句。';return}
  const text=document.createElement('pre');text.className='recognized-text';text.textContent=value.text;
  resultContent.append(text);textActions(value.text);status.textContent='';
 }else{
  if(!value.matches.length){status.textContent='未找到结果。';return}
  const items=document.createElement('ol');
  for(const hit of value.matches){const li=document.createElement('li');li.textContent=hit.text;items.append(li)}
  resultContent.append(items);
  textActions(value.matches.map((hit,index)=>(index+1)+'. '+hit.text).join('\n'));
  status.textContent='';
 }
 results.hidden=false;
}
setBusy(false);
if(!supported)status.textContent=unsupported;
cancelButton.onclick=()=>current?.abort();
addEventListener('pagehide',event=>{
 current?.abort();runner.release();releaseLocalRecognition();
 if(!event.persisted){clearPreview();clearResults()}
});
runButton.onclick=async()=>{
 if(current||!supported)return;
 let values;try{values=input()}catch(e){status.textContent=e.message;return}
 clearResults();
 const abort=current=new AbortController(),seen=new Map();
 setBusy(true);status.textContent='准备模型…';
 try{
  const onProgress=p=>{
   if(abort.signal.aborted)return;
   if(p.phase==='asset'){
    seen.set(p.file,p.loaded);const mb=[...seen.values()].reduce((a,b)=>a+b,0)/1e6;
    status.textContent='准备模型 · '+mb.toFixed(1)+' MB';
   }else if(p.phase==='ready')status.textContent='本机处理中…';
  };
  const result=tool==='mandarin'?{text:await recognizeFile(values.audio,abort.signal,onProgress)}:
   await runner.run(tool,values,{signal:abort.signal,onProgress});
  if(!abort.signal.aborted)show(result);else status.textContent='已取消';
 }catch(e){status.textContent=abort.signal.aborted||e.name==='AbortError'?'已取消':e.message}
 finally{current=null;setBusy(false)}
};
