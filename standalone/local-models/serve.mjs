// Loopback acceptance server: no upload, API, external fetch, or production deployment.
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat,readFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
const assets=JSON.parse(await readFile(join(here,'assets.json'),'utf8'));
const paths=new Set(['lab.html','lab.mjs','lab.css','runner.mjs','runtime.mjs','worker.mjs','wave.mjs',
 ...[...assets.runtime,...Object.values(assets.models).flatMap(m=>m.files)].map(a=>'vendor/'+a.path)]);
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',mjs:'text/javascript',wasm:'application/wasm',json:'application/json'};
const csp="default-src 'none'; script-src 'self'; connect-src 'self'; worker-src 'self'; media-src blob:; img-src blob:; style-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'";
const server=createServer(async(req,res)=>{
 const origin='http://127.0.0.1:'+server.address().port;
 if(req.headers.host!==new URL(origin).host||req.method!=='GET'||!req.url?.startsWith('/')){res.writeHead(404).end();return}
 let url;try{url=new URL(req.url,origin)}catch{res.writeHead(404).end();return}
 if(url.origin!==origin){res.writeHead(404).end();return}
 const pathname=url.pathname,rel=pathname==='/'?'lab.html':pathname.slice(1);
 if(!paths.has(rel)){res.writeHead(404).end();return}
 const file=join(here,rel);let fileInfo;
 try{fileInfo=await stat(file)}catch{res.writeHead(404).end();return}
 if(!fileInfo.isFile()){res.writeHead(404).end();return}
 res.writeHead(200,{'content-type':types[rel.split('.').pop()]||'application/octet-stream','content-length':fileInfo.size,
  'content-security-policy':rel==='worker.mjs'?csp.replace("script-src 'self';","script-src 'self' blob: 'wasm-unsafe-eval';"):csp,'x-content-type-options':'nosniff','cache-control':'no-store'});
 const stream=createReadStream(file);stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
});
server.listen(Number(process.argv[2]||8789),'127.0.0.1',()=>console.log('本机验收：http://127.0.0.1:'+server.address().port));
