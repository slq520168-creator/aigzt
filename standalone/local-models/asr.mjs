import {localPartitionMap,localTightMemory} from './runtime.mjs';
// Mandarin-only Zipformer INT8. No audio crosses the adapter's asset loader.
import {mandarinAssets} from './asr-assets.mjs';
import {createZipformerRecognizer} from './asr-vendor.mjs';
export {mandarinAssets};
const modelNames=['encoder.onnx','decoder.onnx','joiner.onnx','tokens.txt'];

export async function openMandarin(device,progress,load){
 if(device!=='wasm')throw new Error('普通话识别仅支持 WASM');
 progress({phase:'initiate'});
 const buffers=await localPartitionMap(mandarinAssets,async asset=>{
  const response=await load(asset);
  if(!response?.ok||typeof response.arrayBuffer!=='function')throw new Error('普通话模型文件不可用');
  const data=new Uint8Array(await response.arrayBuffer());
  if(data.byteLength!==asset.size)throw new Error('普通话模型文件大小不匹配');
  return data;
 },localTightMemory());
 const [wasm,...data]=buffers;
 let recognizer=await createZipformerRecognizer(wasm,modelNames.map((name,i)=>[name,data[i]]));
 progress({phase:'ready'});
 return {
  async run({pcm}){
   if(!recognizer)throw new Error('普通话识别已关闭');
   if(!(pcm instanceof Float32Array)||pcm.length<1600||pcm.length>480000)throw new Error('请选择 0.1 至 30 秒的语音');
   let energy=0;
   for(const n of pcm){if(!Number.isFinite(n)||Math.abs(n)>1.01)throw new Error('录音格式无效');energy+=n*n}
   if(energy/pcm.length<1e-8)throw new Error('未检测到声音');
   const stream=recognizer.createStream();
   if(!stream.handle)throw new Error('无法建立识别音频流');
   try{
    stream.acceptWaveform(16000,pcm);
    stream.acceptWaveform(16000,new Float32Array(4800));
    stream.inputFinished();
    for(let remaining=3100;recognizer.isReady(stream);){
     if(--remaining===0)throw new Error('普通话识别未完成');
     recognizer.decode(stream);
    }
    const {text}=recognizer.getResult(stream);
    if(typeof text!=='string'||!text.trim())throw new Error('未识别到语句');
    return {text:text.trim(),device};
   }finally{stream.free()}
  },
  dispose(){if(recognizer){recognizer.free();recognizer=null}}
 };
}
