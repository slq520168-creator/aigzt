export const MODEL_CACHE="aigzt-local-v1";

export async function cacheOverview(storage=globalThis.caches){
 if(!storage||typeof storage.has!=="function")throw Error("当前浏览器无法读取本地模型缓存");
 if(!await storage.has(MODEL_CACHE))return {entries:0,bytes:0,unknown:0};
 const cache=await storage.open(MODEL_CACHE),keys=await cache.keys();
 let bytes=0,unknown=0;
 for(const key of keys){
  const item=await cache.match(key),len=item?.headers?.get("content-length"),value=Number(len);
  if(!item)continue;
  if(len&&Number.isSafeInteger(value)&&value>=0)bytes+=value;else unknown++;
 }
 return {entries:keys.length,bytes,unknown};
}

export async function clearLocalModels(storage=globalThis.caches){
 if(!storage||typeof storage.delete!=="function")throw Error("当前浏览器无法清理本地模型缓存");
 return storage.delete(MODEL_CACHE);
}
