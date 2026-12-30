// One lazy Worker for local inference. Imported by the isolated acceptance harness only.
export function createLocalRunner({makeWorker, allowed=[], idleMs=30000, timeoutMs=180000}) {
 const permits = new Set(allowed);
 let worker=null, model=null, job=null, idle=null, next=0;
 function drop() {
  clearTimeout(idle);idle=null;
  if(worker){worker.onmessage=worker.onerror=worker.onmessageerror=null;worker.terminate()}
  worker=null;model=null;
 }
 function settle(current,error,value,terminate=false) {
  if(job!==current)return;
  job=null;clearTimeout(current.timer);current.signal?.removeEventListener('abort',current.abort);
  if(terminate)drop();
  else idle=setTimeout(drop,idleMs);
  if(error)current.reject(error);else current.resolve(value);
 }
 function release() {
  if(job)settle(job,new DOMException('本机任务已取消','AbortError'),undefined,true);
  else drop();
 }
 function run(key,input,{signal,onProgress,transfer=[]}={}) {
  if(signal?.aborted)return Promise.reject(new DOMException('本机任务已取消','AbortError'));
  if(!permits.has(key))return Promise.reject(Error('该本机模型尚未开放'));
  if(job)return Promise.reject(Error('已有任务正在运行'));
  clearTimeout(idle);idle=null;
  const management=["status","download","remove"].includes(input?.action);
  if(!management&&model!==null&&model!==key)drop();
  return new Promise((resolve,reject)=>{
   if(!worker){
    try{worker=makeWorker();model=null}catch(e){reject(e);return}
    const owner=worker;
    const workerError=e=>{e.preventDefault?.();if(worker!==owner)return;if(job)settle(job,Error('本机后台线程中断'),undefined,true);else drop()};
    worker.onerror=worker.onmessageerror=workerError;
    worker.onmessage=({data})=>{
     if(worker!==owner||!job||data?.id!==job.id)return;
     const current=job;
     if(data.type==='progress'){try{current.onProgress?.(data.value)}catch{}}
     else if(data.type==='result')settle(current,null,data.value);
     else if(data.type==='error')settle(current,Error(data.message||'本机推理失败'),undefined,true);
    };
   }
   if(!management)model=key;
   const current={id:++next,resolve,reject,onProgress,signal};
   job=current;
   current.abort=()=>settle(current,new DOMException('本机任务已取消','AbortError'),undefined,true);
   signal?.addEventListener('abort',current.abort,{once:true});
   current.timer=setTimeout(()=>settle(current,Error('本机模型超时'),undefined,true),timeoutMs);
   try{worker.postMessage({id:current.id,key,input},transfer)}catch(e){settle(current,e,undefined,true)}
  });
 }
 return {run,release};
}
