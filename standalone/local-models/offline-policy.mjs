export function isOfflineShellAsset(request,origin){
 if(request.method!=='GET')return false;
 const url=new URL(request.url);
 if(url.origin!==origin)return false;
 if(url.pathname==='/'||url.pathname==='/index.html')return request.mode==='navigate'||!url.search;
 if(url.pathname==='/app.js'||url.pathname==='/style.css')return url.searchParams.has('v');
 return url.pathname.startsWith('/local-models/v4/')&&[
  'worker.mjs','runner.mjs','runtime.mjs','wave.mjs','remote.mjs','chat-inference.mjs','chat-files.mjs','gguf-inference.mjs','gguf-worker.mjs',
  'hash-wasm-4.12.0.mjs','chat-session.mjs','chat-model-cache.mjs','large-model-file.mjs','manifest.json','offline-policy.mjs','ocr.mjs','asr.mjs','asr-vendor.mjs','asr-assets.mjs'
 ].includes(url.pathname.slice('/local-models/v4/'.length));
}
