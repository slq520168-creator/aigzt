// Adapter for the unmodified official PaddleOCR.js 0.4.2 dedicated worker.
// Only verified, cached asset Responses become Blob URLs. The image is transferred
// as an ImageBitmap directly to the child worker, not fetched or uploaded.
const MIME={worker:'text/javascript',det:'application/x-tar',rec:'application/x-tar',ortJs:'text/javascript',ortWasm:'application/wasm'};
const MAX_INPUT_BYTES=16*1024*1024;
const MAX_IMAGE_DIMENSION=8192;
const MAX_IMAGE_PIXELS=24_000_000;
const DEADLINE_MS=45_000;

export async function openOCR(device,progress=()=>{},load,assets) {
 if(device!=='wasm'||![globalThis.Worker,globalThis.OffscreenCanvas,globalThis.createImageBitmap].every(x=>typeof x==='function'))throw Error('此浏览器不能运行本机图片文字识别');
 const list=Array.isArray(assets)?assets:assets?.files;
 if(!Array.isArray(list)||typeof load!=='function')throw Error('图片文字识别资源未发布');
 const items=new Map(list.map(x=>[x.role,x]));
 for(const role of Object.keys(MIME))if(!items.has(role))throw Error('缺少本机图片文字识别资源');

 const urls={};let child,pending,serial=0,closed=false,busy=false;
 function settle(error,value){
  const job=pending;if(!job)return;
  pending=null;clearTimeout(job.timer);
  if(error)job.reject(error);else job.resolve(value);
 }
 function dispose(){
  if(closed)return;
  closed=true;settle(Error('已停止图片文字识别'));
  child?.terminate();
  for(const url of Object.values(urls))URL.revokeObjectURL(url);
 }
 function request(type,payload,transfer=[]){
  if(closed||pending)return Promise.reject(Error('本机识别未就绪'));
  const requestId=++serial;
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{settle(Error('本机识别超时'));dispose()},DEADLINE_MS);
   pending={requestId,resolve,reject,timer};
   try{child.postMessage({kind:'worker-transport-request',type,payload,requestId},transfer)}
   catch(error){settle(error)}
  });
 }

 try {
  progress({phase:'initiate'});
  // Sequence conversion, avoiding a burst of transient decoded buffers on mobile.
  for(const [role,mime] of Object.entries(MIME)){
   const item=items.get(role),r=await load(item);
   if(!r?.ok)throw Error('无法加载本机图片文字识别资源');
   const blob=await r.blob();
   if(blob.size!==item.size)throw Error('本机图片文字识别资源不完整');
   urls[role]=URL.createObjectURL(blob.type===mime?blob:new Blob([blob],{type:mime}));
  }
  child=new Worker(urls.worker,{type:'module',name:'aigzt-ocr'});
  child.onmessage=({data})=>{
   if(data?.kind!=='worker-transport-response'||data.requestId!==pending?.requestId)return;
   if(data.status==='success')settle(null,data.payload);
   else settle(Error(data.error?.message||'本机图片文字识别失败'));
  };
  child.onerror=()=>{settle(Error('浏览器无法启动图片文字识别'));dispose()};
  child.onmessageerror=()=>{settle(Error('无法接收本机识别结果'));dispose()};
  await request('init',{options:{
   pipelineConfig:{
    modelSelection:{textDetectionModelName:'PP-OCRv6_tiny_det',textRecognitionModelName:'PP-OCRv6_small_rec'},
    assets:{det:{url:urls.det},rec:{url:urls.rec}},runtimeDefaults:{},
    pipelineBatchSize:1,textDetectionBatchSize:1,textRecognitionBatchSize:6,warnings:[]
   },
   ortOptions:{backend:'wasm',wasmPaths:{mjs:urls.ortJs,wasm:urls.ortWasm},numThreads:1,simd:true,disableWasmProxy:true}
  }});
  // The worker has opened both models and compiled WASM. Its script/module URLs
  // remain owned until disposal; model URLs are no longer needed.
  for(const role of ['det','rec']){URL.revokeObjectURL(urls[role]);delete urls[role]}
  progress({phase:'ready'});
 } catch(error){dispose();throw error}

 return {dispose,async run({image}={}){
  if(closed||busy)throw Error('本机识别未就绪');
  if(!(image instanceof Blob)||image.size<1||image.size>MAX_INPUT_BYTES)throw Error('请选择一张不超过 16 MiB 的图片');
  busy=true;
  let bitmap;
  try{
   bitmap=await createImageBitmap(image);
   if(bitmap.width>MAX_IMAGE_DIMENSION||bitmap.height>MAX_IMAGE_DIMENSION||bitmap.width*bitmap.height>MAX_IMAGE_PIXELS)throw Error('图片尺寸过大，请缩小后再试');
   const result=await request('predict',{sources:[{kind:'imageBitmap',imageBitmap:bitmap}],params:{}},[bitmap]);
   const lines=(result?.[0]?.items||[]).map(item=>typeof item?.text==='string'?item.text.trim():'').filter(Boolean);
   return {text:lines.join('\n'),lines};
  }finally{bitmap?.close();busy=false}
 }};
}
