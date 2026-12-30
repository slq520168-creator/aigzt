// Acceptance worker only; standalone/build.mjs does not expose this path.
import {createRuntime,localPartitionMap,localTightMemory} from './runtime.mjs';
import {makeWave} from './wave.mjs';
import {createLocalChatDefinitions} from './chat-inference.mjs?v=cpu1';
const DEPLOYED=false; // Patched only for the public Worker resource by build.mjs.
const toolMode=new URL(import.meta.url).searchParams.get('tool');
const published=new Set(toolMode==='ocr'?['ocr']:toolMode==='chat'?['qwen3_06b','smolvlm256','mandarin']:toolMode==='chat-ocr'?['ocr']:toolMode==='chat-tts'?['kokoro']:['swin2sr','bge','mandarin']);
const appleMobile=new URL(import.meta.url).searchParams.get('profile')==='apple-mobile'||/iPhone|iPad|iPod/i.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let chatCacheFlight;
async function getChatCache(){
 if(!chatCacheFlight)chatCacheFlight=(async()=>{
  const manifest=await fetch(new URL('./manifest.json?v=cpu1',import.meta.url),{credentials:'omit'}).then(r=>{if(!r.ok)throw Error('模型清单不可用');return r.json()});
  const {createChatModelCache,selectMobileQwenRuntime}=await import('./chat-model-cache.mjs?v=cpu1');
  const models=Object.fromEntries(Object.entries(manifest.models).filter(([key])=>published.has(key)));
  if(published.has('mandarin'))models.mandarin={...models.mandarin,revision:'sherpa-zh-14m-int8',requiresRuntime:false};
  if(published.has('ocr'))models.ocr={...manifest.models.ocr,revision:manifest.models.ocr.runtime,requiresRuntime:false};
  if(published.has('kokoro'))models.kokoro={...models.kokoro,requiresRuntime:false};
  const local=selectMobileQwenRuntime({...manifest,models},navigator,appleMobile);
  let hashFlight;
  const createSHA256=async()=>{
   if(!hashFlight)hashFlight=import('./hash-wasm-4.12.0.mjs').then(v=>v.createSHA256).catch(e=>{hashFlight=null;throw e});
   return (await hashFlight)();
  };
  return {manifest:local,manager:createChatModelCache({manifest:local,createSHA256})};
 })().catch(e=>{chatCacheFlight=null;throw e});
 return chatCacheFlight;
}
function localChatFailure(e,stage){
 const message=String(e?.message||'未知错误').replace(/https?:\/\/[^\s)]+/g,'[模型文件]').slice(0,180);
 if(e?.name==='QuotaExceededError'||/quota exceeded|storage.*quota/i.test(message))return stage+'：本机存储空间不足';
 if(/out of memory|allocation failed|memory access out of bounds|cannot enlarge memory/i.test(message))return stage+'：设备内存不足或 WASM 内存异常';
 if(/invalid static artifact fingerprint|invalid config fingerprint/i.test(message))return stage+'：模型文件完整性校验失败';
 if(/failed to fetch|networkerror|load failed/i.test(message))return stage+'：模型下载源或网络连接失败（'+message+'）';
 return stage+'：'+message;
}
const publicFailure=e=>e?.name==='DataError'?'无法读取图片，请换用 PNG、JPG 或 WebP。':
 e?.name==='InputError'?e.message:'本机模型未能运行，请检查网络、可用内存后重试。';
const invalid=msg=>Object.assign(Error(msg),{name:'InputError'});
const requireObject=(value)=>{if(!value||typeof value!=='object')throw Error('输入无效');return value};
function checkPCM(value){
 const {pcm,language}=requireObject(value);
 if(!(pcm instanceof Float32Array)||pcm.length<1600||pcm.length>480000)throw invalid('请选择 0.1 至 30 秒的语音。');
 let energy=0;
 for(const n of pcm){if(!Number.isFinite(n)||Math.abs(n)>1.01)throw Error('录音格式无效');energy+=n*n}
 if(energy/pcm.length<1e-8)throw invalid('未检测到声音，请重新录音。');
 const lang=String(language||'').toLowerCase().split(/[-_]/)[0];
 if(!['zh','en'].includes(lang))throw Error('请选择已试验的语音语言');
 return {pcm,language:lang};
}
function checkImage(value){
 const {image}=requireObject(value);
 if(!(image instanceof Blob)||image.size<1||image.size>4*1024*1024||!/^image\/(png|jpeg|webp)$/.test(image.type))throw invalid('请选择不超过 4 MB 的 PNG、JPG 或 WebP 图片');
 return {image};
}
let library;
async function transformers(key,progress){
 const settings=lib=>{
  lib.env.allowLocalModels=true;lib.env.allowRemoteModels=false;
  lib.env.localModelPath=new URL('./vendor/models/',import.meta.url).href;
  lib.env.useBrowserCache=typeof caches!=='undefined';
  lib.env.backends.onnx.wasm.numThreads=1;
  lib.env.backends.onnx.wasm.proxy=false;
  lib.env.backends.onnx.wasm.wasmPaths=new URL('./vendor/',import.meta.url).href;
  return lib;
 };
 if(!library)library=DEPLOYED?import('./remote.mjs?v=cpu1').then(async m=>{
  let prepared=null;
  if(['chat','chat-ocr','chat-tts'].includes(toolMode)){
   const {manifest,manager}=await getChatCache();
   prepared={manifest,selected:manifest.models[key],store:await manager.inferenceStore(key),cache:null};
  }
  return m.prepareTransformers({model:key,progress,settings,scope:import.meta.url,prepared});
 }):import('./vendor/transformers.min.js').then(settings);
 return library;
}
function report(progress){
 return p=>{
  if(!['initiate','progress','done','ready'].includes(p.status))return;
  progress({phase:p.status,file:typeof p.file==='string'?p.file.split('/').pop():undefined,
   loaded:Number.isFinite(p.loaded)?p.loaded:undefined,total:Number.isFinite(p.total)?p.total:undefined});
 };
}
async function decodeImage(RawImage,blob){
 // Dimensions are checked before turning the decoded image into a model tensor.
 const image=await RawImage.fromBlob(blob);
 if(image.width*image.height>1024*1024)throw Error('试验仅接受不超过 100 万像素的图片');
 return image;
}
// SmolVLM processes a single resized image. Keep normal phone photos usable
// without changing the separate image-enhancement/OCR tools or original file.
async function decodeChatVision(RawImage,blob){
 const bitmap=await createImageBitmap(blob);
 try{
  const scale=Math.min(1,1024/Math.max(bitmap.width,bitmap.height));
  if(scale===1)return RawImage.fromBlob(blob);
  const canvas=new OffscreenCanvas(Math.max(1,Math.round(bitmap.width*scale)),Math.max(1,Math.round(bitmap.height*scale)));
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('设备无法缩放本机图片');
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  return RawImage.fromBlob(await canvas.convertToBlob({type:'image/png'}));
 }finally{bitmap.close()}
}
function checkPassages(value){
 const {query,passages}=requireObject(value);
 if(typeof query!=='string'||!query.trim()||query.length>300||!Array.isArray(passages)||!passages.length||passages.length>8
     ||passages.some(s=>typeof s!=='string'||!s.trim()||s.length>600))throw invalid('请输入关键词和 1 至 8 个短段落，单段不超过 600 字。');
 return {query:query.trim(),passages};
}
async function modelAssets(model,progress){
 if(DEPLOYED&&(['chat','chat-ocr','chat-tts'].includes(toolMode))){
  const {manifest,manager}=await getChatCache();
  return {manifest,selected:manifest.models[model],store:await manager.inferenceStore(model)};
 }
 const {prepareLocalAssets}=await import('./remote.mjs');
 return prepareLocalAssets({model,progress,scope:import.meta.url});
}
const models={
 ...createLocalChatDefinitions({load:transformers,report,decodeImage:decodeChatVision,lowMemoryQwen:appleMobile}),
 mandarin:{
  backends:['wasm'],validate(value){return checkPCM({...value,language:'zh'})},
  async open(device,progress){
   const [{openMandarin},{selected,store}]=await Promise.all([import('./asr.mjs'),modelAssets('mandarin',progress)]);
   return openMandarin(device,progress,asset=>store.get(asset),selected);
  }
 },
 ocr:{
  backends:['wasm'],validate(value){
   if(!(value?.image instanceof Blob)||value.image.size<1||value.image.size>16*1024*1024)throw invalid('请选择一张不超过 16 MB 的图片。');
   return {image:value.image};
  },
  async open(device,progress){
   const [{openOCR},{selected,store}]=await Promise.all([import('./ocr.mjs'),modelAssets('ocr',progress)]);
   return openOCR(device,progress,asset=>store.get(asset),selected);
  }
 },

 kokoro:{
  backends:['wasm'],validate(value){
   const {text}=requireObject(value);
   if(typeof text!=='string'||!text.trim()||text.trim().length>240)throw Error('请输入 1 至 240 字');
   return {text:text.trim()};
  },
  async open(device,progress){
   progress({phase:'initiate'});
   let lib,assets,wasmPaths;
   if(DEPLOYED){
    const {selected,store}=await modelAssets('kokoro',progress);
    const load=async(path,type)=>{const a=selected.files.find(f=>f.path===path);if(!a)throw Error('缺少本机语音组件');const r=await store.get(a);return URL.createObjectURL(new Blob([await r.blob()],{type}))};
    lib=await import(await load('kokoro/kokoro.web.js','text/javascript'));
    wasmPaths={mjs:await load('kokoro/ort/ort-wasm-simd-threaded.asyncify.mjs','text/javascript'),wasm:await load('kokoro/ort/ort-wasm-simd-threaded.asyncify.wasm','application/wasm')};
    assets=new URL('/local-models/v4/tts-files/',self.location.origin);
   }else{
    lib=await import('./vendor/kokoro/kokoro.web.js');
    assets=new URL('./vendor/kokoro/assets/',import.meta.url);
    const ort=new URL('./vendor/kokoro/ort/ort-wasm-simd-threaded.asyncify',import.meta.url).href;
    wasmPaths={mjs:ort+'.mjs',wasm:ort+'.wasm'};
   }
   const {KokoroTTS,env}=lib;
   env.allowLocalModels=true;env.wasmPaths=wasmPaths;
   // q8 Mandarin returned NaN in real testing; never use it as a fallback.
   const engine=await KokoroTTS.from_pretrained(assets.pathname.replace(/\/$/,''),{
    dtype:'fp32',device,voicePath:new URL('voices/',assets).href.replace(/\/$/,'')
   });
   progress({phase:'ready'});
   return {async run({text}){
    const chunks=[];
    for await(const item of engine.stream(text,{voice:'zf_001',speed:1,maxChunkLength:110})){
     if(item.audio?.sampling_rate!==24000)throw Error('模型返回无效音频');
     chunks.push(item.audio.audio.slice());
    }
    return {audio:makeWave(chunks,24000),device};
   }};
  }
 },
 whisper:{
  backends:['webgpu','wasm'],validate:checkPCM,
  async open(device,progress){
   const {pipeline}=await transformers('whisper',progress);
   const pipe=await pipeline('automatic-speech-recognition','onnx-community/whisper-tiny',{
    revision:'ff4177021cc41f7db950912b73ea4fdf7d01d8e7',device,dtype:'q8',progress_callback:report(progress)
   });
   return {async run({pcm,language}){
    const {text}=await pipe(pcm,{task:'transcribe',...(language?{language}:{})});
    if(!text?.trim())throw Error('未识别到语句');
    return {text:text.trim(),device};
   }};
  }
 },
 florence:{
  backends:['wasm'],validate:checkImage,
  async open(device,progress){
   const {Florence2ForConditionalGeneration,AutoProcessor,RawImage}=await transformers('florence',progress);
   const modelId='onnx-community/Florence-2-base-ft',revision='e88a44eaf3791a35eae0c5a47b3dbcd36e67eb6f',progress_callback=report(progress);
   const [model,processor]=await Promise.all([
    Florence2ForConditionalGeneration.from_pretrained(modelId,{revision,device,dtype:{embed_tokens:'q8',vision_encoder:'q4',encoder_model:'q4',decoder_model_merged:'q4'},progress_callback}),
    AutoProcessor.from_pretrained(modelId,{revision,progress_callback})
   ]);
   return {async run({image}){
    const pixels=await decodeImage(RawImage,image);
    const results={};
    for(const task of ['<CAPTION>','<OCR>']){
     const input=await processor(pixels,processor.construct_prompts(task));
     const generated=await model.generate({...input,max_new_tokens:64});
     const text=processor.batch_decode(generated,{skip_special_tokens:false})[0];
     results[task]=processor.post_process_generation(text,task,pixels.size)[task];
    }
    return {caption:results['<CAPTION>'],ocr:results['<OCR>'],device};
   }};
  }
 },
 bge:{
  backends:['wasm'],validate:checkPassages,
  async open(device,progress){
   const {pipeline}=await transformers('bge',progress);
   const pipe=await pipeline('feature-extraction','Xenova/bge-small-zh-v1.5',{
    revision:'75c43b069aac4d136ba6bc1122f995fedcfd2781',device,dtype:'q8',progress_callback:report(progress)
   });
   return {async run({query,passages}){
    const phrases=['为这个句子生成表示以用于检索相关文章：'+query,...passages];
    const options={pooling:'cls',normalize:true};
    const batch=async xs=>{
     const t=await pipe(xs,options);
     try{return t.tolist()}finally{t.dispose?.()}
    };
    const vectors=localTightMemory()?
     (await localPartitionMap(phrases,p=>batch([p]),true)).flat():await batch(phrases);
    const [q,...rows]=vectors;
    return {matches:rows.map((row,index)=>({text:passages[index],score:row.reduce((sum,x,i)=>sum+x*q[i],0)})).sort((a,b)=>b.score-a.score),device};
   }};
  }
 },
 swin2sr:{
  backends:['wasm'],validate:checkImage,
  async open(device,progress){
   const {pipeline,RawImage}=await transformers('swin2sr',progress);
   const pipe=await pipeline('image-to-image','Xenova/swin2SR-lightweight-x2-64',{
    revision:'92a21aca5713f20faf9a87590cdfbdce2e34112c',device,dtype:'q8',progress_callback:report(progress)
   });
   return {async run({image}){
    const pixels=await decodeImage(RawImage,image);
    if(pixels.width>512||pixels.height>512)throw invalid('图片过大。请选择不超过 512×512 像素的图片。');
    const output=await pipe(pixels);
    return {image:await output.toCanvas().convertToBlob({type:'image/png'}),width:output.width,height:output.height,device};
   }};
  }
 }
};
const runtime=createRuntime({models:DEPLOYED?Object.fromEntries(Object.entries(models).filter(([key])=>published.has(key))):models,hasGPU:async()=>!!(await navigator.gpu?.requestAdapter())});
self.addEventListener('message',async({data})=>{
 if(!Number.isSafeInteger(data?.id))return;
 const {id,key,input}=data;
 const chatMode=DEPLOYED&&['chat','chat-ocr','chat-tts'].includes(toolMode);let stage=({status:'检查本机缓存',download:'下载模型',remove:'删除模型'})[input?.action]||'加载本机模型';
 try{
  if(DEPLOYED&&(['chat','chat-ocr','chat-tts'].includes(toolMode))&&published.has(key)&&['status','download','remove'].includes(input?.action)){
   const {manager}=await getChatCache();
   const value=await manager[input.action](key,{onProgress:value=>self.postMessage({id,type:'progress',value})});
   self.postMessage({id,type:'result',value});return;
  }
  if(DEPLOYED&&(['chat','chat-ocr','chat-tts'].includes(toolMode))&&input?.action)throw invalid('不支持该模型操作');
  if((key==='swin2sr'||key==='ocr'||key==='smolvlm256')&&(typeof OffscreenCanvas!=='function'||typeof createImageBitmap!=='function'||!new OffscreenCanvas(1,1).getContext('2d')||(key==='ocr'&&typeof Worker!=='function')))throw invalid('此设备的后台线程缺少图片处理能力。');
  const value=await runtime.run(key,input,value=>{if(chatMode&&value.phase==='vision-inference')stage='本机识图';if(chatMode&&value.phase==='text-inference')stage='本机文字推理';self.postMessage({id,type:'progress',value})});
  self.postMessage({id,type:'result',value});
 }catch(e){self.postMessage({id,type:'error',message:chatMode?localChatFailure(e,stage):DEPLOYED?publicFailure(e):(e?.message||'本机推理失败')})}
});
