// Dev-only: opt in to fetch pinned public model/runtime artifacts. Not part of the Worker build.
import {readFile,stat,mkdir,rename,rm,mkdtemp} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),root=join(here,'vendor');
const plan=JSON.parse(await readFile(join(here,'assets.json'),'utf8'));
const keys=[...new Set(process.argv.slice(2))];
if(!keys.length||keys.some(k=>!Object.hasOwn(plan.models,k))){
 console.error('用法：node standalone/local-models/provision.mjs '+Object.keys(plan.models).join('|'));
 process.exit(2);
}
async function valid(file,asset){
 try{
  if((await stat(file)).size!==asset.size)return false;
  const hash=createHash(asset.sha256?'sha256':'sha1');
  if(!asset.sha256)hash.update('blob '+asset.size+'\0');
  for await(const chunk of createReadStream(file))hash.update(chunk);
  return hash.digest('hex')===(asset.sha256||asset.gitBlob);
 }catch(e){if(e.code==='ENOENT') return false;throw e}
}
await mkdir(root,{recursive:true});
const temp=await mkdtemp(join(root,'.download-'));
try{
 for(const asset of [...(keys.some(k=>k!=='kokoro')?plan.runtime:[]),...keys.flatMap(k=>plan.models[k].files)]){
  const dest=join(root,asset.path);
  if(await valid(dest,asset))continue;
  await mkdir(dirname(dest),{recursive:true});
  const partial=join(temp,'part');
  console.log('下载',asset.path,asset.size,'bytes');
  await promisify(execFile)('curl',['--fail','--silent','--show-error','--location','--proto','=https','--proto-redir','=https','--max-time','180','--max-filesize',String(asset.size),'--output',partial,asset.url]);
  if(!await valid(partial,asset))throw Error('校验失败：'+asset.path);
  await rename(partial,dest);
 }
}finally{await rm(temp,{recursive:true,force:true})}
