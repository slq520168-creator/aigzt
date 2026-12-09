// Runs within the private inference worker, never in the page or a server Worker.
export function createRuntime({models, hasGPU}) {
 let current=null, keyInMemory=null, busy=false;
 async function run(key,raw,progress=()=>{}) {
  if(!Object.hasOwn(models,key))throw Error('该本机模型尚未开放');
  if(busy)throw Error('已有任务正在运行');
  if(current&&keyInMemory!==key)throw Error('请释放上一个本机模型');
  const model=models[key],input=model.validate(raw);
  busy=true;
  try {
   if(!current){
    const gpu=model.backends.includes('webgpu')&&await Promise.resolve().then(hasGPU).catch(()=>false);
    const cpu=model.backends.includes('wasm');
    if(!gpu&&!cpu)throw Error('此设备不支持需要的推理方式');
    if(gpu){
     try{current=await model.open('webgpu',progress)}
     catch(error){if(!cpu)throw error;progress({phase:'fallback',backend:'wasm'})}
    }
    if(!current)current=await model.open('wasm',progress);
    keyInMemory=key;
   }
   return await current.run(input);
  }finally{busy=false}
 }
 return {run};
}
