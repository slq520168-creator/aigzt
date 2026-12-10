/* Single free-tool directory: immutable checked-in seed plus these sparse D1 mutations.
   Caller must enforce the existing owner/session and same-origin write guards before mutate/list. */
const AdminToolOverrides=(()=>{
 const nativeKeys=new Set(["model:tool:ocr","model:tool:search","model:tool:translate"]);
 const actions=new Set(["create","edit","unpublish","republish"]);
 const accessLabels=new Set(["free","daily","trial","community","paid","local","api"]);
 const categories=new Set(["聊天","翻译","搜索","编程","作图","图生图","视频","修图","写作","办公","智能体","营销","API/开发","本地","综合","角色","互动","音频","识图","音乐","思维导图","目录"]);
 const columns="tool_key,kind,url,is_seed,patch_json,rank,enabled,revision,action,actor_id,updated_at";
 const error=(status,message)=>Object.assign(Error(message),{status});
 const object=value=>value!==null&&typeof value==="object"&&!Array.isArray(value)&&
  (Object.getPrototypeOf(value)===null||Object.getPrototypeOf(value)===Object.prototype);
 function canonicalUrl(value){
  if(typeof value!=="string"||value.length>990||!/^https:\/\//i.test(value)||/[\s\\\x00-\x1f\x7f]/.test(value))throw error(400,"工具地址必须是有效 HTTPS 链接");
  let url;try{url=new URL(value);}catch{throw error(400,"工具地址无效");}
  const host=url.hostname;
  if(url.protocol!=="https:"||url.username||url.password||url.port||!/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(host)||
     /(?:^|\.)(?:localhost|local|internal|invalid|test|onion|home|lan)$/i.test(host))throw error(400,"只接受无凭据的公开 HTTPS 域名");
  if(url.href.length>990)throw error(400,"工具地址过长");
  return url.href;
 }
 function seedMap(seed){
  const map=new Map();
  for(const item of Array.isArray(seed)?seed:[]){
   if(!object(item))continue;
   let key,kind,url=null;
   if(typeof item.url==="string"){
    // The shipped catalog is trusted. Existing raw identities predate management.
    try{const parsed=new URL(item.url);if(parsed.protocol!=="https:"||parsed.username||parsed.password)continue;}catch{continue;}
    key="site:"+item.url;kind="external";url=item.url;
   }else{
    key="model:tool:"+item.id;if(!nativeKeys.has(key))continue;kind="native";
   }
   if(!map.has(key))map.set(key,{key,kind,url,data:item,enabled:true,rank:null,revision:0});
  }
  return map;
 }
 function normalizedText(value,max,required=false){
  if(typeof value!=="string"||value.length>max||/[\x00-\x1f\x7f]/.test(value))throw error(400,"工具文字字段无效");
  const text=value.trim();if(required&&!text)throw error(400,"工具名称或分类不能为空");return text;
 }
 function cleanPatch(patch,kind){
  if(!object(patch))throw error(400,"工具字段无效");
  const allowed=kind==="native"?new Set(["name","category","categories"]):
   new Set(["name","provider","category","categories","features","aliases","login","note","access","source"]);
  const clean={};
  for(const [key,value] of Object.entries(patch)){
   if(!allowed.has(key))throw error(400,"不允许修改工具识别、执行或安全字段");
   if(key==="source"){clean[key]=value===""?"":canonicalUrl(value);continue;}
   if(key==="category"){if(!categories.has(value))throw error(400,"工具分类无效");clean[key]=value;continue;}
   if(key==="access"){if(!accessLabels.has(value))throw error(400,"工具免费级别无效");clean[key]=value;continue;}
   if(key==="categories"||key==="features"||key==="aliases"){
    if(!Array.isArray(value)||value.length>12)throw error(400,"工具列表字段无效");
    const list=value.map(x=>normalizedText(x,80,true));
    if(key==="categories"&&list.some(x=>!categories.has(x)))throw error(400,"工具分类无效");
    clean[key]=Array.from(new Set(list));continue;
   }
   clean[key]=normalizedText(value,key==="note"?800:140,key==="name");
  }
  return clean;
 }
 function decode(row){
  const patch=cleanPatch(JSON.parse(row.patch_json),row.kind);
  return {key:row.tool_key,kind:row.kind,url:row.url,patch,rank:row.rank,enabled:row.enabled===1,revision:row.revision,seeded:row.is_seed===1,updatedAt:row.updated_at};
 }
 function adminEntry(row,base){
  if(!row)return base;
  const {key,kind,url,patch,rank,enabled,revision,updatedAt}=row;
  const {prompt,tool,...data}=base?.data||{};
  return {key,kind,url,data:{...data,...patch,...(kind==="external"?{url}:{}),...(kind==="native"?{tool}:{})},rank,enabled,revision,updatedAt};
 }
 async function readRows(db){
  const q=await db.prepare("SELECT "+columns+" FROM aigzt_admin_tool_overrides ORDER BY tool_key").bind().all();
  return (q.results||[]).map(decode);
 }
 async function publicChanges(db){
  const updates=[],hiddenKeys=[];
  for(const row of await readRows(db)){
   if(!row.enabled){if(row.seeded)hiddenKeys.push(row.key);continue;}
   updates.push({key:row.key,kind:row.kind,url:row.url,patch:row.patch,rank:row.rank,revision:row.revision});
  }
  return {updates,hiddenKeys};
 }
 async function list(db,seed){
  const base=seedMap(seed),rows=await readRows(db),items=new Map();
  for(const [key,value] of base)items.set(key,adminEntry(null,value));
  for(const row of rows)items.set(row.key,adminEntry(row,base.get(row.key)));
  return Array.from(items.values()).sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity));
 }
 // Admin-only page: merge immutable seed and sparse overrides inside D1; return no more than one lookahead.
 async function page(db,seed,number,limit,search){
  const base=seedMap(seed),keys=JSON.stringify([...base].map(([key,value])=>({key,name:value.data.name||"",category:value.data.category||"",url:value.url||""})));
  const sql="WITH seed AS (SELECT json_extract(value,'$.key') AS key,json_extract(value,'$.name') AS name,json_extract(value,'$.category') AS category,json_extract(value,'$.url') AS url FROM json_each(?)), keys AS (SELECT key FROM seed UNION SELECT tool_key FROM aigzt_admin_tool_overrides) SELECT k.key,o.* FROM keys k LEFT JOIN seed s ON s.key=k.key LEFT JOIN aigzt_admin_tool_overrides o ON o.tool_key=k.key WHERE (?='' OR instr(lower(COALESCE(json_extract(o.patch_json,'$.name'),s.name,'')),?)>0 OR instr(lower(COALESCE(json_extract(o.patch_json,'$.category'),s.category,'')),?)>0 OR instr(lower(COALESCE(o.url,s.url,'')),?)>0) ORDER BY o.rank IS NULL,o.rank,k.key LIMIT ? OFFSET ?";
  const result=await db.prepare(sql).bind(keys,search,search,search,search,limit+1,(number-1)*limit).all();
  return {items:result.results.slice(0,limit).map(row=>adminEntry(row.tool_key?decode(row):null,base.get(row.key))),page:number,limit,more:result.results.length>limit};
 }
 async function mutate(db,seed,actorId,change){
  if(typeof actorId!=="string"||!actorId.trim()||actorId.length>128)throw error(403,"需要管理员身份");
  if(!object(change)||!actions.has(change.action))throw error(400,"无效的管理操作");
  for(const k of Object.keys(change))if(!["action","key","url","patch","rank","revision"].includes(k))throw error(400,"未知的管理字段");
  const action=change.action,create=action==="create",base=seedMap(seed);
  if(create&&Object.hasOwn(change,"key"))throw error(400,"新工具必须使用系统分配的标识");
  if(!create&&Object.hasOwn(change,"url"))throw error(400,"已有工具地址固定以保留收藏，新增新地址后可下架旧地址");
  const url=create?canonicalUrl(change.url):null;
  const key=create?"site:"+url:change.key;
  if(typeof key!=="string"||key.length>1000||!(/^(site:https:\/\/|model:tool:)/.test(key)))throw error(400,"工具标识无效");
  if(create&&Array.from(base.values()).some(item=>item.kind==="external"&&new URL(item.url).href===url))throw error(409,"该工具地址已存在");
  const raw=await db.prepare("SELECT "+columns+" FROM aigzt_admin_tool_overrides WHERE tool_key=?").bind(key).first();
  const before=raw?decode(raw):null,original=base.get(key);
  if(create&&before)throw error(409,"该工具地址已存在");
  if(!create&&!original&&!before)throw error(404,"工具不存在");
  const revision=before?.revision??0;
  if(!create&&(!Number.isSafeInteger(change.revision)||change.revision!==revision))throw error(409,"工具已被修改，请刷新后再试");
  if((action==="unpublish"||action==="republish")&&(Object.hasOwn(change,"patch")||Object.hasOwn(change,"rank")))throw error(400,"发布操作不可同时修改目录字段");
  const kind=before?.kind??original?.kind??"external",destination=before?.url??original?.url??url;
  const additions=Object.hasOwn(change,"patch")?cleanPatch(change.patch,kind):{};
  if(create&&(!additions.name||!additions.category))throw error(400,"新工具需要名称和分类");
  const patch={...before?.patch,...additions},rank=Object.hasOwn(change,"rank")?change.rank:(before?.rank??null);
  if(rank!==null&&(!Number.isSafeInteger(rank)||rank<0||rank>100000))throw error(400,"排序编号无效");
  const priorEnabled=before?.enabled??true,enabled=action==="unpublish"?false:action==="republish"?true:priorEnabled;
  if(!create&&enabled===priorEnabled&&JSON.stringify(patch)===JSON.stringify(before?.patch||{})&&rank===(before?.rank??null)){
   return adminEntry(before,original);
  }
  const patchJSON=JSON.stringify(patch),now=Date.now(),bump=revision+1;
  const result=before?await db.prepare("UPDATE aigzt_admin_tool_overrides SET patch_json=?,rank=?,enabled=?,revision=?,action=?,actor_id=?,updated_at=? WHERE tool_key=? AND revision=?")
    .bind(patchJSON,rank,Number(enabled),bump,action,actorId,now,key,revision).run():
   await db.prepare("INSERT INTO aigzt_admin_tool_overrides("+columns+") VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(tool_key) DO NOTHING")
    .bind(key,kind,destination,Number(Boolean(original)),patchJSON,rank,Number(enabled),bump,action,actorId,now).run();
  if(result.meta?.changes!==1)throw error(409,"工具已被修改，请刷新后再试");
  return adminEntry({key,kind,url:destination,patch,rank,enabled,revision:bump,updatedAt:now},original);
 }
 return Object.freeze({mutate,list,page,publicChanges});
})();
