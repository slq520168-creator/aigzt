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
   return await current.run(input,progress);
  }finally{busy=false}
 }
 return {run};
}

// This is a memory-budget hint, not an eligibility check.
export function localTightMemory(n=globalThis.navigator){
 return /Android|iPhone|iPad|iPod|Mobile/i.test(n?.userAgent||'')||
  (n?.platform==='MacIntel'&&n?.maxTouchPoints>1)||n?.standalone===true||
  (Number.isFinite(n?.deviceMemory)&&n.deviceMemory<=4);
}
export async function localPartitionMap(entries,fn,serial){
 if(!serial)return Promise.all(entries.map(fn));
 const out=[];
 for(const [i,entry] of entries.entries())out.push(await fn(entry,i));
 return out;
}
