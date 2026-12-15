const RELEASE=Object.freeze({
 name:'IMAI-Setup-1.0.0-x64.exe',
 object:'desktop-releases/imai/1.0.0/IMAI-Setup-1.0.0-x64.exe',
 version:'1.0.0',
 size:121863332,
 sha256:'61a59a7f0b74c92ae84f8063c9d8b4427d6df4c6dd47497a000cac098f9e09d0',
});
const ANDROID=Object.freeze({
 name:'IMAI-1.0.0.apk',object:'desktop-releases/imai/1.0.0/IMAI-1.0.0.apk',version:'1.0.0',size:74222,
 sha256:'d50e294e000024ac0c31350e877032eca368277ab885116a3be335b833d6b97d',contentType:'application/vnd.android.package-archive',
});
const DOWNLOAD='/download/'+RELEASE.name, APK='/download/'+ANDROID.name;
const packages=new Map([[DOWNLOAD,RELEASE],[APK,ANDROID]]);
const HOSTS=new Set(['aigzt.youxuansi.online']);
const valid=(o,release)=>o?.size===release.size&&o.customMetadata?.sha256===release.sha256;
function parsedRange(value,size){
 if(!value)return null;
 const parts=/^bytes=(\d*)-(\d*)$/.exec(value);
 if(!parts||!(parts[1]||parts[2]))return false;
 if(!parts[1]){
  const count=Number(parts[2]);if(!Number.isSafeInteger(count)||count<1)return false;
  const length=Math.min(size,count);
  return {offset:size-length,length};
 }
 const offset=Number(parts[1]);
 const end=parts[2]?Number(parts[2]):size-1;
 if(!Number.isSafeInteger(offset)||!Number.isSafeInteger(end)||offset>=size||end<offset)return false;
 return {offset,length:Math.min(end,size-1)-offset+1};
}
function page(ready,androidReady){
 const cta=ready?'<a class="download" href="'+DOWNLOAD+'">下载 Windows 安装包</a>':'<p class="small" role="status">安装包暂不可下载。</p>';
 return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>下载 IMAI 客户端</title><style>'+
 ':root{color-scheme:light dark;font:16px system-ui,sans-serif}body{margin:0;background:#f0f6fc;color:#183041}main{max-width:700px;margin:auto;padding:clamp(24px,7vw,70px) 22px}h1{font-size:clamp(28px,6vw,46px);margin:.45em 0}h2{font-size:1.1rem;margin:0 0 12px}p{line-height:1.6}.card{margin-top:24px;padding:22px;border:1px solid #cbdde9;border-radius:18px;background:#fff}.download{background:#1556ac;color:white!important;display:inline-flex;align-items:center;min-height:46px;border-radius:12px;padding:0 18px;font-weight:700;text-decoration:none}.small{color:#456473;font-size:.875rem}.details{overflow-wrap:anywhere}a{color:#164c9b}@media(prefers-color-scheme:dark){body{background:#15242e;color:#edf5fb}.card{background:#1e3341;border-color:#486171}.small,a{color:#b5d6f2}}</style>'+
 '<main><a href="/">返回 GZT 网页版</a><h1>下载 IMAI 客户端</h1><section class="card"><h2>Windows 10 / 11 · 64 位</h2>'+
 '<p>版本 '+RELEASE.version+' · 约 122 MB · 不用登录即可下载</p>'+cta+
 '<p class="small">安装包未签名，Windows 可能提示未知发布者；不便安装时可直接使用网页版。</p>'+
 (ready?'<details class="details"><summary>文件校验 SHA-256</summary><p><code>'+RELEASE.sha256+'</code></p></details>':'')+
 '</section><section class="card"><h2>Android 8.0 及以上</h2>'+
 (androidReady?'<p>版本 '+ANDROID.version+' · 官网 APK，无需 Google Play 或网站账号即可下载</p><a class="download" href="'+APK+'">下载安卓安装包</a><p class="small">安装时按手机系统提示确认。</p><details class="details"><summary>文件校验 SHA-256</summary><p><code>'+ANDROID.sha256+'</code></p></details>':'<p class="small" role="status">安卓安装包暂不可下载。</p>')+
 '</section><section class="card"><h2>苹果设备</h2><p>macOS 和 iPhone 独立客户端尚未发布。</p><a href="/">使用网页版</a></section></main></html>';
}
const responseHeaders={'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'};
export async function desktopDownloadRoute(req,env){
 const url=new URL(req.url),path=url.pathname;
 const release=packages.get(path);
 if(!HOSTS.has(url.hostname)||(!release&&!['/download','/download/'].includes(path)))return null;
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405,headers:{...responseHeaders,Allow:'GET, HEAD'}});
 if(!release){
  const [info,android]=await Promise.all([RELEASE,ANDROID].map(item=>env.MEDIA?.head(item.object).catch(()=>null)));
  return new Response(req.method==='HEAD'?null:page(valid(info,RELEASE),valid(android,ANDROID)),{headers:{...responseHeaders,'Content-Type':'text/html; charset=utf-8',
   'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"}});
 }
 const etag='"'+release.sha256+'"';
 const range=parsedRange(!req.headers.has('if-range')||req.headers.get('if-range')===etag?req.headers.get('range'):null,release.size);
 if(range===false)return new Response(null,{status:416,headers:{...responseHeaders,'Accept-Ranges':'bytes','Content-Range':'bytes */'+release.size}});
 const object=await (req.method==='HEAD'?env.MEDIA?.head(release.object):env.MEDIA?.get(release.object,range?{range}:undefined))?.catch(()=>null);
 if(!valid(object,release))return new Response(req.method==='HEAD'?null:'安装包暂不可下载。',{status:503,headers:{...responseHeaders,'Content-Type':'text/plain; charset=utf-8'}});
 const headers={...responseHeaders,'Content-Type':release.contentType||'application/octet-stream','Content-Disposition':'attachment; filename='+release.name,
  'Cache-Control':'public, max-age=31536000, immutable','Accept-Ranges':'bytes','Content-Length':String(range?range.length:release.size),ETag:etag};
 if(range)headers['Content-Range']='bytes '+range.offset+'-'+(range.offset+range.length-1)+'/'+release.size;
 return new Response(req.method==='HEAD'?null:object.body,{status:range?206:200,headers});
}
