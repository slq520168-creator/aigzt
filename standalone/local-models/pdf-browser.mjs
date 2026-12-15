const by=id=>document.getElementById(id),files=by("localPdfFiles"),pages=by("localPdfRange"),status=by("status"),run=by("run"),cancel=by("cancel"),output=by("results"),actions=by("result-actions");
let worker=null,downloadUrl="";
const supported=typeof Worker==="function"&&typeof URL.createObjectURL==="function";
function clear(){
 if(downloadUrl)URL.revokeObjectURL(downloadUrl);
 downloadUrl="";actions.replaceChildren();output.hidden=true;
}
function busy(value){
 run.disabled=value||!supported||!files.files.length;cancel.hidden=!value;files.disabled=value;pages.disabled=value;
}
function stop(){
 worker?.terminate();worker=null;busy(false);
}
files.onchange=()=>{clear();status.textContent="";busy(false)};
pages.oninput=clear;
cancel.onclick=()=>{stop();status.textContent="已取消"};
addEventListener("pagehide",()=>{stop();clear()});
busy(false);
if(!supported)status.textContent="当前浏览器不支持本机 PDF 处理。";
run.onclick=()=>{
 if(worker||!supported)return;
 clear();const selected=Array.from(files.files),range=pages.value.trim();
 if(!selected.length)return;
 const total=selected.reduce((n,file)=>n+file.size,0),budget=((navigator.deviceMemory||4)<4?24:64)*1024*1024;
 if(total>budget){status.textContent="所选 PDF 超出此浏览器的内存保护范围，请分批处理。";return}
 if(range&&selected.length!==1){status.textContent="提取指定页时，请只选择一个 PDF。";return}
 const current=new Worker(new URL("./pdf-worker.mjs",import.meta.url),{type:"module"});
 worker=current;busy(true);status.textContent="正在本机读取 PDF…";
 current.onerror=()=>{if(worker===current){stop();status.textContent="当前设备无法处理此 PDF，原文件未改动。"}};
 current.onmessage=({data})=>{
  if(worker!==current)return;
  if(data.status==="progress"){status.textContent="正在处理 "+(data.done+1)+"/"+data.total;return}
  stop();
  if(data.status==="error"){status.textContent=data.message;return}
  const blob=new Blob([data.bytes],{type:"application/pdf"}),anchor=document.createElement("a");
  downloadUrl=URL.createObjectURL(blob);anchor.href=downloadUrl;anchor.download=range?"所选页面.pdf":"合并文档.pdf";anchor.className="result-link";anchor.textContent="下载 PDF";
  actions.append(anchor);output.hidden=false;status.textContent="已生成 "+data.pages+" 页。";
 };
 current.postMessage({files:selected,range});
};
