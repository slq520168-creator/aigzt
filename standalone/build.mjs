import {readFile,writeFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
const here=dirname(fileURLToPath(import.meta.url));
const output=resolve(process.argv[2]||resolve(here,"dist/worker.mjs"));
let source=await readFile(resolve(here,"worker.js"),"utf8");
const values=Object.fromEntries(await Promise.all(["index.html","style.css","client.js"].map(async file=>[file,await readFile(resolve(here,file),"utf8")])));

// Build-time only: snapshot authentic official images. Limit concurrency, bytes and time.
const ICON_LIMIT=48*1024;
async function boundedFetch(url,limit,ms=4000){
 try{
  if(new URL(url).protocol!=="https:")return null;
  const r=await fetch(url,{signal:AbortSignal.timeout(ms),redirect:"follow",headers:{"user-agent":"Mozilla/5.0 (compatible; IMAI-IconBuild/1.0)","accept":"*/*"}});
  if(!r.ok||new URL(r.url).protocol!=="https:"||!r.body||Number(r.headers.get("content-length"))>limit){await r.body?.cancel();return null}
  const chunks=[];let size=0;const reader=r.body.getReader();
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();return null}chunks.push(Buffer.from(value))}}finally{reader.releaseLock()}
  return {bytes:Buffer.concat(chunks),url:r.url};
 }catch{return null}
}
function iconMime(b){
 if(!b||b.length<32)return null;
 if(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&b.length>24&&b.readUInt32BE(16)>1&&b.readUInt32BE(20)>1)return "image/png";
 if(b[0]===0&&b[1]===0&&b[2]===1&&b[3]===0&&b.readUInt16LE(4)>0&&b.length>22&&(b[6]!==1&&b[7]!==1))return "image/x-icon";
 if(b[0]===255&&b[1]===216&&b[2]===255)return "image/jpeg";
 if(b.toString("ascii",0,4)==="RIFF"&&b.toString("ascii",8,12)==="WEBP")return "image/webp";
 if(/^GIF8[79]a/.test(b.toString("ascii",0,6))&&b.readUInt16LE(6)>1&&b.readUInt16LE(8)>1)return "image/gif";
 const xml=b.toString("utf8");
 if(/^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(xml)&&!/<(?:script|foreignObject)\b|\bon\w+\s*=|<!DOCTYPE/i.test(xml))return "image/svg+xml";
 return null;
}
async function actualIcon(url){
 const r=await boundedFetch(url,ICON_LIMIT);const mime=iconMime(r?.bytes);return mime?{url:r.url,bytes:r.bytes,mime}:null;
}
function pageIcons(page){
 const html=page.bytes.toString("utf8"),icons=[];
 for(const tag of html.match(/<link\b[^>]*>/gi)||[]){
  const attrs={};for(const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))attrs[m[1].toLowerCase()]=m[2]??m[3]??m[4];
  if(!attrs.href||!/(?:^|\s)(?:icon|apple-touch-icon|apple-touch-icon-precomposed)(?:\s|$)/i.test(attrs.rel||""))continue;
  try{const u=new URL(attrs.href.replace(/&amp;/g,"&"),page.url);if(u.protocol==="https:")icons.push(u.href)}catch{}
 }
 return [...new Set(icons)].slice(0,4);
}
async function bundleToolIcons(client){
 const official=JSON.parse(client.match(/const FREE_TOOL_OFFICIAL_ICONS=Object\.freeze\((\{[^\n]+\})\);/)[1]);
 const section=client.slice(client.indexOf("const CURATED_FREE_TOOLS="),client.indexOf("const FREE_TOOL_OFFICIAL_ICONS"));
 const hosts=[...new Set([...section.matchAll(/(?:["']url["']|\burl)\s*:\s*["'](https:\/\/[^"']+)["']/g)].map(m=>new URL(m[1]).hostname))];
 const snapshot={},missing=[],results=new Map();
 // A cached favicon index is used only when its generic default can be identified and rejected.
 const indexed=host=>"https://www.google.com/s2/favicons?domain="+encodeURIComponent(host)+"&sz=64";
 const generic=await actualIcon(indexed("imai-no-such-domain.invalid"));
 const genericHash=generic?createHash("sha256").update(generic.bytes).digest("hex"):null;
 async function get(url){
  if(!results.has(url))results.set(url,actualIcon(url));return results.get(url);
 }
 async function acquire(host){
  const root="https://"+host;
  let found=null;
  for(const url of [...new Set([official[host],root+"/favicon.ico",root+"/apple-touch-icon.png"].filter(Boolean))]){
   found=await get(url);if(found)break;
  }
  if(!found){
   const page=await boundedFetch(root+"/",384*1024,5000);
   if(page)for(const url of pageIcons(page)){found=await get(url);if(found)break}
  }
  if(!found&&genericHash){
   const r=await get(indexed(host));
   if(r&&createHash("sha256").update(r.bytes).digest("hex")!==genericHash)found=r;
  }
  if(found)snapshot[host]="data:"+found.mime+";base64,"+found.bytes.toString("base64");else missing.push(host);
 }
 let cursor=0;await Promise.all(Array.from({length:16},async()=>{while(cursor<hosts.length){const host=hosts[cursor++];await acquire(host)}}));
 // Bound the total embedded bytes for the Worker script; retain smaller assets first.
 const packed={};let total=0;for(const [host,data] of Object.entries(snapshot).sort((a,b)=>a[1].length-b[1].length)){if(total+data.length<=1400000){packed[host]=data;total+=data.length}else missing.push(host)}
 console.log("Official tool icon snapshots: "+Object.keys(packed).length+"/"+hosts.length+"; unresolved: "+missing.sort().join(", "));
 const marker="const FREE_TOOL_LOCAL_ICONS=Object.freeze({});";
 if(client.split(marker).length!==2)throw Error("Tool icon snapshot marker missing");
 return client.replace(marker,()=> "const FREE_TOOL_LOCAL_ICONS=Object.freeze("+JSON.stringify(packed)+");");
}

values["client.js"]=await bundleToolIcons(values["client.js"]);
for(const [marker,file] of [["__HTML__","index.html"],["__CSS__","style.css"],["__CLIENT__","client.js"]]){
 if(source.split(marker).length!==2)throw new Error("Unexpected build placeholder: "+marker);
 source=source.replace(marker,()=>JSON.stringify(values[file]));
}
await mkdir(dirname(output),{recursive:true});
await writeFile(output,source,"utf8");
console.log(createHash("sha256").update(source).digest("hex")+"  "+output);
