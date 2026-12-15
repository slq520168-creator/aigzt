const id=name=>document.getElementById(name);
const fileInput=id('image-files'),run=id('run'),cancel=id('cancel'),status=id('status'),progress=id('progress');
const fields=['image-format','image-quality','image-width','image-height','image-left','image-top','image-right','image-bottom'].map(id);
const types={png:'image/png',jpg:'image/jpeg',webp:'image/webp'};
const appearance=matchMedia('(prefers-color-scheme: dark)');
appearance.addEventListener('change',()=>{if(document.documentElement.dataset.appearance==='system')document.documentElement.dataset.theme=appearance.matches?'dark':'light'});
const accepted=/\.(png|jpe?g|webp)$/i;
const MiB=1024*1024,pixelsLimit=32_000_000;
let current=null,urls=[];
function reset(){
 for(const url of urls)URL.revokeObjectURL(url);
 urls=[];id('result-content').replaceChildren();id('results').hidden=true;
}
function ui(busy){
 for(const el of [fileInput,...fields])el.disabled=busy;
 run.disabled=busy||!fileInput.files?.length;
 cancel.hidden=progress.hidden=!busy;
}
function read(name,max){
 const field=id('image-'+name);
 if(!field.value)return 0;
 const n=Number(field.value);
 if(!Number.isInteger(n)||n<0||n>max)throw Error('请填写 0 至 '+max+' 的整数。');
 return n;
}
function options(){
 return {format:fields[0].value,quality:read('quality',100)/100,width:read('width',8192),height:read('height',8192),
  left:read('left',8192),top:read('top',8192),right:read('right',8192),bottom:read('bottom',8192)};
}
async function decode(file){
 if(typeof createImageBitmap==='function'){
  try{const bitmap=await createImageBitmap(file);return {image:bitmap,width:bitmap.width,height:bitmap.height,close:()=>bitmap.close()}}
  catch{/* Native image element fallback for formats supported only by this browser. */}
 }
 const url=URL.createObjectURL(file),image=new Image();
 try{
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url});
  return {image,width:image.naturalWidth,height:image.naturalHeight,close:()=>{image.removeAttribute('src');URL.revokeObjectURL(url)}};
 }catch{URL.revokeObjectURL(url);throw Error('无法解码图片。')}
}
async function convert(file,o){
 if(!accepted.test(file.name)||file.size>32*MiB)throw Error('请选择不超过 32 MB 的 PNG、JPG 或 WebP。');
 const src=await decode(file);
 const canvas=document.createElement('canvas');
 try{
  if(!src.width||!src.height||src.width*src.height>pixelsLimit)throw Error('图片像素过多，当前设备无法安全处理。');
  const width=src.width-o.left-o.right,height=src.height-o.top-o.bottom;
  if(width<1||height<1)throw Error('裁剪边距不能超过原图大小。');
  const ratio=Math.min(1,o.width?o.width/width:1,o.height?o.height/height:1);
  canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('当前浏览器不能处理这张图。');
  if(o.format==='jpg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)}
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(src.image,o.left,o.top,width,height,0,0,canvas.width,canvas.height);
  const mime=types[o.format];
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,o.quality));
  if(!blob||blob.type!==mime)throw Error('当前浏览器不支持所选的输出格式。');
  return {blob,width:canvas.width,height:canvas.height};
 }finally{src.close();canvas.width=canvas.height=1}
}
function result(file,format,data,error){
 const row=document.createElement('div');row.className='source-selected';
 const summary=document.createElement('p');
 summary.textContent=error?file.name+'：'+error:file.name+' → '+data.width+'×'+data.height+' · '+(file.size/1024).toFixed(1)+' → '+(data.blob.size/1024).toFixed(1)+' KB';
 row.append(summary);
 if(data){
  const a=document.createElement('a');a.className='result-link';a.textContent='下载 '+format.toUpperCase();
  a.download=file.name.replace(/\.[^.]+$/,'')+'.'+format;
  a.href=URL.createObjectURL(data.blob);urls.push(a.href);row.append(a);
 }
 id('result-content').append(row);id('results').hidden=false;
}
fileInput.onchange=()=>{reset();status.textContent='';ui(false)};
cancel.onclick=()=>{if(current)current.cancelled=true;status.textContent='正在取消…'};
run.onclick=async()=>{
 if(current)return;
 const files=Array.from(fileInput.files||[]);
 if(!files.length)return;
 if(files.length>24||files.reduce((total,f)=>total+f.size,0)>160*MiB){status.textContent='单批最多 24 张，文件合计不超过 160 MB。';return}
 let o;try{o=options()}catch(e){status.textContent=e.message;return}
 if(!Object.hasOwn(types,o.format))return;
 reset();const job={cancelled:false};current=job;ui(true);progress.max=files.length;progress.value=0;
 let ok=0,failed=0,bytes=0;
 try{
  for(const file of files){
   if(job.cancelled)break;
   status.textContent='正在本机处理 '+(ok+failed+1)+' / '+files.length;
   try{
    const out=await convert(file,o);
    if(job.cancelled)break;
    if(bytes+out.blob.size>160*MiB)throw Error('本批输出过大，请先下载已处理图片，再分批操作。');
    bytes+=out.blob.size;result(file,o.format,out);ok++;
   }catch(e){if(job.cancelled)break;result(file,o.format,null,e.message||'无法处理图片。');failed++}
   progress.value=ok+failed;
   await new Promise(resolve=>setTimeout(resolve,0));
  }
  status.textContent=(job.cancelled?'已取消，已完成的结果仍可下载。':'处理完成。')+' 成功 '+ok+' 张'+(failed?'，失败 '+failed+' 张。':'。');
 }finally{current=null;ui(false)}
};
window.addEventListener('pagehide',e=>{if(!e.persisted){if(current)current.cancelled=true;reset()}});
ui(false);

// Read only selected local files. Metadata values are never HTML or executable.
const byteText=(bytes,kind='utf-8')=>new TextDecoder(kind).decode(bytes);
const metadataLimit=256*1024;
async function inflateMetadata(bytes){
 if(typeof DecompressionStream!=='function')return null;
 const chunks=[];let total=0;
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
 try{
  while(true){
   const {value,done}=await reader.read();if(done)break;
   total+=value.length;if(total>metadataLimit){await reader.cancel();return null}chunks.push(value);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
 }catch{return null}finally{reader.releaseLock()}
}
async function pictureMetadata(file){
 if(file.size>32*MiB)throw Error('文件超过 32 MB，无法本机查看。');
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer),entries=[];
 let format='',readChars=0;
 function add(name,value){
  if(entries.length>=48||readChars>=metadataLimit)return;
  const limit=metadataLimit-readChars;
  value=value.length>limit?value.slice(0,limit)+'…':value;
  readChars+=value.length;entries.push({name,value});
 }
 const str=(start,end)=>byteText(bytes.subarray(start,end));
 if(bytes[0]===0xff&&bytes[1]===0xd8){
  format='JPEG';
  for(let i=2;i+3<bytes.length;){
   if(bytes[i++]!==0xff)break;
   while(bytes[i]===0xff)i++;
   const marker=bytes[i++];
   if(marker===0xda||marker===0xd9||i+2>bytes.length)break;
   if(marker===0x01||marker>=0xd0&&marker<=0xd7)continue;
   const len=view.getUint16(i),p=i+2,end=i+len;
   if(len<2||end>bytes.length)break;
   if(marker===0xe1){
    const head=str(p,Math.min(end,p+35));
    if(head.startsWith('Exif\0\0'))add('EXIF','检测到 EXIF 段（'+(end-p-6)+' 字节）；可能含设备、时间和定位信息。');
    for(const prefix of ['http://ns.adobe.com/xap/1.0/\0','http://ns.adobe.com/xmp/extension/\0'])if(head.startsWith(prefix)){
     add(prefix.includes('extension')?'扩展 XMP':'XMP',prefix.includes('extension')?'检测到扩展段（'+(end-p-prefix.length)+' 字节）。':str(p+prefix.length,end));
    }
   }
   i=end;
  }
 }else if(bytes.length>=8&&[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n)){
  format='PNG';
  for(let i=8;i+12<=bytes.length&&entries.length<48&&readChars<metadataLimit;){
   const len=view.getUint32(i),tag=str(i+4,i+8),start=i+8,end=start+len;
   if(end+4>bytes.length)break;
   if(tag==='IEND')break;
   if(tag==='eXIf')add('EXIF','检测到 EXIF 块（'+len+' 字节）。');
   if(tag==='tEXt'||tag==='iTXt'||tag==='zTXt'){
    if(len>metadataLimit){add(tag,'文本块超过本机预览上限。');i=end+4;continue}
    const data=bytes.subarray(start,end),keyEnd=data.indexOf(0);
    if(keyEnd>0&&keyEnd<=79){
     const key=byteText(data.subarray(0,keyEnd),'iso-8859-1');
     if(tag==='tEXt')add(key,byteText(data.subarray(keyEnd+1),'iso-8859-1'));
     if(tag==='zTXt'&&data[keyEnd+1]===0){
      const unpacked=await inflateMetadata(data.subarray(keyEnd+2));add(key,unpacked?byteText(unpacked,'iso-8859-1'):'无法预览压缩文本。');
     }
     if(tag==='iTXt'&&keyEnd+4<data.length&&data[keyEnd+2]===0){
      const langEnd=data.indexOf(0,keyEnd+3),translatedEnd=langEnd<0?-1:data.indexOf(0,langEnd+1),flag=data[keyEnd+1];
      if(translatedEnd>=0&&(flag===0||flag===1)){
       const part=data.subarray(translatedEnd+1),unpacked=flag?await inflateMetadata(part):part;
       add(key,unpacked?byteText(unpacked):'无法预览压缩文本。');
      }
     }
    }
   }
   i=end+4;
  }
 }else if(bytes.length>=12&&str(0,4)==='RIFF'&&str(8,12)==='WEBP'){
  format='WebP';
  for(let i=12;i+8<=bytes.length;){
   const tag=str(i,i+4),len=view.getUint32(i+4,true),p=i+8,end=p+len;
   if(end>bytes.length)break;
   if(tag==='EXIF')add('EXIF','检测到 EXIF 块（'+len+' 字节）。');
   if(tag==='XMP ')add('XMP',len>metadataLimit?'XMP 超过预览上限。':str(p,end));
   i=end+(len%2);
  }
 }
 return {format,entries};
}
const metadataPanel=document.createElement('details'),metadataTitle=document.createElement('summary'),metadataBody=document.createElement('div');
metadataPanel.id='image-metadata';metadataTitle.textContent='查看原图元数据';metadataPanel.hidden=true;
metadataPanel.append(metadataTitle,metadataBody);
fileInput.insertAdjacentElement('afterend',metadataPanel);
let metadataVersion=0;
async function showMetadata(){
 if(!metadataPanel.open)return;
 const version=++metadataVersion,selected=Array.from(fileInput.files||[]);
 metadataBody.textContent='正在本机读取…';
 const fragment=document.createDocumentFragment();
 for(const file of selected.slice(0,8)){
  if(version!==metadataVersion)return;
  const section=document.createElement('details'),label=document.createElement('summary');
  section.append(label);
  try{
   const data=await pictureMetadata(file);
   label.textContent=file.name+' · '+(data.format||'未知格式');
   if(!data.entries.length){const empty=document.createElement('p');empty.textContent='未发现此工具支持的元数据。';section.append(empty)}
   for(const {name,value} of data.entries){
    const part=document.createElement('details'),heading=document.createElement('summary'),text=document.createElement('textarea');
    heading.textContent=name;text.value=value;text.rows=4;text.readOnly=true;text.setAttribute('aria-label',name);
    part.append(heading,text);section.append(part);
   }
  }catch(e){label.textContent=file.name+'：'+e.message}
  fragment.append(section);
 }
 if(selected.length>8){const note=document.createElement('p');note.textContent='每次预览前 8 张；仍可批处理其余图片。';fragment.append(note)}
 if(version===metadataVersion)metadataBody.replaceChildren(fragment);
}
metadataPanel.addEventListener('toggle',()=>{if(metadataPanel.open)void showMetadata();else metadataVersion++});
fileInput.addEventListener('change',()=>{metadataVersion++;metadataPanel.hidden=!fileInput.files?.length;if(metadataPanel.open&&!metadataPanel.hidden)void showMetadata();else metadataBody.replaceChildren()});
