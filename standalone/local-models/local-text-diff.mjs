const normal=s=>s.replace(/\r\n?/g,'\n');
const lines=s=>s===''?[]:normal(s).split('\n');
const key=s=>s.replace(/[^\S\r\n]+/gu,'');
const MAX_FILE_BYTES=5*1024*1024;
const MAX_TRACE_CELLS=500000;
const MAX_WORK=2200000;
export function compareText(before,after,{ignoreWhitespace=false}={}){
 if(typeof before!=='string'||typeof after!=='string')throw new TypeError('需要两段文本');
 const old=lines(before),next=lines(after);
 const a=ignoreWhitespace?old.map(key):old,b=ignoreWhitespace?next.map(key):next;
 let left=0,tail=0;
 while(left<a.length&&left<b.length&&a[left]===b[left])left++;
 while(tail<a.length-left&&tail<b.length-left&&a[a.length-1-tail]===b[b.length-1-tail])tail++;
 const endA=a.length-tail,endB=b.length-tail,n=endA-left,m=endB-left;
 const rows=[];
 for(let i=0;i<left;i++)rows.push({kind:'same',before:i+1,after:i+1,text:next[i]});
 if(n===0||m===0){
  for(let i=left;i<endA;i++)rows.push({kind:'removed',before:i+1,after:null,text:old[i]});
  for(let i=left;i<endB;i++)rows.push({kind:'added',before:null,after:i+1,text:next[i]});
 }else{
  const trace=[]; let oldPaths=new Map([[1,0]]),written=0,worked=0,finish=-1;
  for(let d=0;d<=n+m;d++){
   if(written+d+1>MAX_TRACE_CELLS)break;
   const paths=new Map();
   for(let k=-d;k<=d;k+=2){
    let i=k===-d||(k!==d&&(oldPaths.get(k-1)??-1)<(oldPaths.get(k+1)??-1))
     ?oldPaths.get(k+1):oldPaths.get(k-1)+1;
    let j=i-k;worked++;
    while(i<n&&j<m&&a[left+i]===b[left+j]){i++;j++;worked++;}
    if(worked>MAX_WORK)break;
    paths.set(k,i);written++;
    if(i>=n&&j>=m){finish=d;break;}
   }
   trace.push(paths);oldPaths=paths;
   if(finish>=0||worked>MAX_WORK)break;
  }
  if(finish<0)throw new RangeError('这两段文字差异太多，请按章节分开对比。');
  let x=n,y=m;const middle=[];
  for(let d=finish;d>0;d--){
   const v=trace[d-1],k=x-y;
   const p=k===-d||(k!==d&&(v.get(k-1)??-1)<(v.get(k+1)??-1))?k+1:k-1;
   const px=v.get(p),py=px-p;
   while(x>px&&y>py){middle.push({kind:'same',before:left+x,after:left+y,text:next[left+y-1]});x--;y--;}
   if(x===px){middle.push({kind:'added',before:null,after:left+y,text:next[left+y-1]});y--;}
   else{middle.push({kind:'removed',before:left+x,after:null,text:old[left+x-1]});x--;}
  }
  while(x>0&&y>0){middle.push({kind:'same',before:left+x,after:left+y,text:next[left+y-1]});x--;y--;}
  for(let i=middle.length-1;i>=0;i--)rows.push(middle[i]);
 }
 for(let i=0;i<tail;i++)rows.push({kind:'same',before:endA+i+1,after:endB+i+1,text:next[endB+i]});
 return {rows,added:rows.filter(x=>x.kind==='added').length,removed:rows.filter(x=>x.kind==='removed').length};
}
export function toClipboardText(rows){return rows.map(({kind,text})=>({same:' ',added:'+',removed:'-'}[kind])+text).join('\n');}
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id),dom=(tag,text,className)=>{
  const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(className)e.className=className;return e;
 };
 const before=$('before'),after=$('after'),resultPane=$('results'),prev=$('prev'),next=$('next'),only=$('changes-only');
 let result=null,page=0,revision=0;
 const PAGE=150;
 function announce(message){$('status').textContent=message;}
 function invalidate(){revision++;result=null;page=0;$('result-pane').hidden=true;$('copy').disabled=true;$('manual-copy').hidden=true;$('manual-copy').value='';}
 async function read(id,target){
  const file=$(id).files[0];$(id).value='';if(!file)return;
  const at=revision;
  if(file.size>MAX_FILE_BYTES){announce('单个文本文件超过 5 MB，请分段打开。');return;}
  try{
   const data=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
   if(data.includes('\0'))throw Error();
   if(at!==revision)return;
   target.value=data;invalidate();announce('本机文件已载入：'+file.name);
  }catch{announce('无法读取此文件，请转成 UTF-8 纯文本后再试。');}
 }
 $('before-file').addEventListener('change',()=>void read('before-file',before));
 $('after-file').addEventListener('change',()=>void read('after-file',after));
 for(const input of [before,after,$('ignore-space')])input.addEventListener('input',()=>{invalidate();announce('');});
 function render(){
  if(!result)return;
  const list=only.checked?result.rows.filter(x=>x.kind!=='same'):result.rows;
  const pages=Math.max(1,Math.ceil(list.length/PAGE));page=Math.min(page,pages-1);
  const frag=document.createDocumentFragment(),labels={same:'未变',added:'新增',removed:'删除'};
  for(const row of list.slice(page*PAGE,(page+1)*PAGE)){
   const tr=dom('tr',undefined,'row-'+row.kind);
   tr.append(dom('td',row.before??'—','num'),dom('td',row.after??'—','num'),
    dom('td',labels[row.kind],'kind'),dom('td',row.text,'code'));frag.append(tr);
  }
  resultPane.replaceChildren(frag);
  prev.disabled=page===0;next.disabled=page>=pages-1;
  $('page').textContent='第 '+(page+1)+' / '+pages+' 页';
  $('empty').hidden=list.length!==0;
  $('result-pane').hidden=false;$('copy').disabled=!result.added&&!result.removed;
 }
 $('compare').addEventListener('click',()=>{
  if(!before.value&&!after.value){announce('粘贴文字或打开至少一个本机文本文件。');return;}
  invalidate();
  try{
   result=compareText(before.value,after.value,{ignoreWhitespace:$('ignore-space').checked});
   announce('新增 '+result.added+' 行，删除 '+result.removed+' 行。');render();
  }catch(e){announce(e.message);}
 });
 $('swap').addEventListener('click',()=>{[before.value,after.value]=[after.value,before.value];invalidate();announce('已交换两段文本。');});
 $('clear').addEventListener('click',()=>{before.value=after.value='';invalidate();announce('已清空。');before.focus();});
 only.addEventListener('change',()=>{page=0;render();});
 prev.addEventListener('click',()=>{page--;render();});
 next.addEventListener('click',()=>{page++;render();});
 $('copy').addEventListener('click',async()=>{
  if(!result)return;
  const text=toClipboardText(result.rows);
  try{await navigator.clipboard.writeText(text);announce('已复制完整对比结果。');}
  catch{const copy=$('manual-copy');copy.hidden=false;copy.value=text;copy.select();announce('无法访问剪贴板，已选中文本，可手动复制。');}
 });
}
