"use strict";
const nav=document.getElementById("nav"),title=document.getElementById("title"),surface=document.getElementById("surface"),status=document.getElementById("status");
const date=new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",dateStyle:"short",timeStyle:"short"});
const roles={owner:"所有者",analyst:"数据分析员"},number=new Intl.NumberFormat("zh-CN"),usd=new Intl.NumberFormat("zh-CN",{style:"currency",currency:"USD",maximumFractionDigits:8});
const cell=x=>x==null?"未统计":typeof x==="number"?number.format(x):x;
const time=x=>x==null?"未记录":date.format(new Date(x));
function make(tag,text){const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;}
function note(text="",err=false){status.textContent=text;status.dataset.error=String(err);}
let turn=0,view="overview",principal=null;
async function api(path,body){
 const r=await fetch("/api/admin/"+path,{credentials:"same-origin",cache:"no-store",...(body?{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}:{})});
 const j=await r.json();if(!r.ok||!j.ok)throw Object.assign(new Error(j.error||"操作未完成"),{code:j.code,upstreamStatus:j.upstreamStatus});return j;
}
function table(dest,heading,headers,rows){
 if(heading)dest.append(make("h2",heading));const shell=make("div"),t=make("table"),thead=make("thead"),header=make("tr"),tb=make("tbody");
 shell.className="scroll";shell.tabIndex=0;shell.setAttribute("aria-label",heading||title.textContent);shell.setAttribute("role","region");
 headers.forEach(h=>{const th=make("th",h);th.scope="col";header.append(th);});thead.append(header);
 for(const row of rows){const tr=make("tr");for(const value of row){const td=make("td");if(value instanceof Node)td.append(value);else td.textContent=cell(value);tr.append(td);}tb.append(tr);}
 if(!rows.length){const tr=make("tr"),td=make("td","没有匹配记录");td.colSpan=headers.length;tr.append(td);tb.append(tr);}
 t.append(thead,tb);shell.append(t);dest.append(shell);
}
function field(form,tag,name,label,opts){
 const group=make("label",label),input=make(tag);input.name=name;
 if(tag==="select")for(const [v,t] of opts){const o=make("option",t);o.value=v;input.append(o);}
 else Object.assign(input,opts);
 group.append(input);form.append(group);return input;
}
function button(text,action){const b=make("button",text);b.type="button";b.addEventListener("click",action);return b;}
function filters(host,edit,submit){
 const form=make("form"),b=make("button","查询");edit(form);form.append(b);
 form.addEventListener("submit",e=>{e.preventDefault();submit(new URLSearchParams(new FormData(form)));});host.append(form);
}
function pager(host,page,more,load){
 const bar=make("div");bar.className="pager";const back=button("上一页",()=>load(page-1)),next=button("下一页",()=>load(page+1));back.disabled=page<=1;next.disabled=!more;
 bar.append(back,make("span","第 "+page+" 页"),next);host.append(bar);
}
function dateFields(form){field(form,"input","first","开始日期",{type:"date"});field(form,"input","last","结束日期",{type:"date"});}
async function load(path,result,active){
 const n=++turn;result.replaceChildren();note("读取中…");
 try{const data=await api(path);if(n!==turn||view!==active)return null;note();return data;}
 catch(e){if(n===turn&&view===active)note(e.message,true);return null;}
}
function statsDates(form,days){
 const now=Date.now()+8*60*60*1000,iso=t=>new Date(t).toISOString().slice(0,10);
 const last=iso(now),first=iso(now-(days-1)*86400000);
 field(form,"input","first","开始日期",{type:"date",value:first,max:last,required:true});
 field(form,"input","last","结束日期",{type:"date",value:last,max:last,required:true});
 return new URLSearchParams({range:"custom",first,last});
}
function overview(){
 const panel=make("div"),h=["日期","调用","成功","失败","Token","Token 未知次数","已知费用","费用未知次数"];
 let initial;
 filters(surface,f=>{initial=statsDates(f,7);},query);
 surface.append(panel);void query(initial);
 async function query(q){
  q.set("range","custom");q.set("daily","1");
  const j=await load("overview?"+q,panel,"overview");if(!j)return;
  if(j.cachedAt)panel.append(make("p","统计缓存时间："+time(j.cachedAt)));
  table(panel,"用户与访问",["项目","数值"],[["累计注册",j.users.total],["所选期有可计量模型调用的用户",j.users.modelActive],["近5分钟访问设备（观测值）",j.users.online],["所选期页面访问",j.visits.total],["所选期独立浏览器",j.visits.unique]]);
  for(const [key,label] of [["sources","访问来源"],["countries","国家"],["regions","地区"],["devices","设备"],["traffic","流量分类"]])if(Array.isArray(j.visits[key]))table(panel,label,["分类","页面访问"],j.visits[key].map(x=>[x.value,x.count]));
  if(j.visits.coveragePartial)panel.append(make("p","历史访问仅含实际开始采集及保留期内的数据。"));
  table(panel,"模型用量（北京时间）",h,j.daily.map(v=>[v.date,v.calls,v.succeeded,v.failed,v.tokens,v.tokenUnknown,v.costUsd==null?null:usd.format(v.costUsd),v.costUnknown]));
  table(panel,"已记录的工作任务",["总数","执行中","已完成","失败","暂停"],[[j.tasks.total,j.tasks.running,j.tasks.completed,j.tasks.failed,j.tasks.paused]]);
  const desc=make("p","时间：北京时间。用量和费用只展示现有记录；未计量不当成零。");desc.className="muted";panel.append(desc);
 }
}
function adminInlineAction(label,perform,done){
 const slot=make("span"),entry=button(label,()=>{
  const yes=button("确认"+label,async()=>{
   yes.disabled=true;no.disabled=true;
   try{await perform();done();}catch(e){note(e.message,true);yes.disabled=false;no.disabled=false;}
  }),no=button("取消",()=>slot.replaceChildren(entry));slot.replaceChildren(yes,no);
 });
 slot.append(entry);return slot;
}
function users(){
 const panel=make("div");let params=new URLSearchParams(),historyTurn=0;
 filters(surface,f=>{field(f,"input","q","邮箱或账号",{type:"search",maxLength:150});dateFields(f);field(f,"select","sort","排序",[["newest","最新注册"],["oldest","最早注册"],["email","邮箱"]]);},p=>{params=p;void query(1);});
 surface.append(panel);void query(1);
 async function query(page){
  ++historyTurn;params.set("page",String(page));for(const key of ["first","last"])if(params.get(key)==="")params.delete(key);
  const j=await load("users?"+params,panel,"users");if(!j)return;
  table(panel,"用户",["邮箱","账号编号","注册时间","最近成功登录（30 天内）","最近保留的会话时间","账号状态","管理角色","权限操作"],j.items.map(u=>{
   const actions=make("div");actions.className="row-actions";
   if(u.role!=="owner"){
    const next=u.role==="analyst"?null:"analyst";
    const repeat=()=>{if(view==="users")void query(page);};
    actions.append(adminInlineAction(next?"授予分析员":"撤销分析员",()=>api("roles",{userId:u.id,role:next}),repeat));
    if(u.status==="enabled"||u.status==="disabled"){
     const disable=u.status==="enabled";
     actions.append(adminInlineAction(disable?"停用账号":"启用账号",()=>api("users/state",{userId:u.id,disabled:disable}),repeat));
    }
   }else actions.textContent="不可修改";
   if(principal.capabilities?.loginHistory){
    actions.append(button("登录记录",async()=>{
     const current=++historyTurn;
     try{const history=await api("login-history?userId="+encodeURIComponent(u.id));if(view!=="users"||current!==historyTurn||!panel.isConnected)return;
      panel.querySelector(".login-history")?.remove();const target=make("div");target.className="login-history";
      table(target,"该账号最近登录（保留 "+history.retentionDays+" 天）",["时间","IP","国家","地区","设备"],history.items.map(x=>[time(x.at),x.ip,x.country,x.region,x.device]));panel.append(target);
     }catch(e){if(view==="users"&&current===historyTurn&&panel.isConnected)note(e.message,true);}
    }));
   }
   return [u.email,u.id,time(u.created_at),time(u.lastLoginAt),time(u.retainedSessionAt),u.status==="enabled"?"启用":u.status==="disabled"?"停用":null,roles[u.role]||"无后台权限",actions];
  }));pager(panel,page,j.more,query);
 }
}
function audit(){
 const panel=make("div"),scopeSelector=make("div");let scope="accounts";
 const choices=[["accounts","账号与权限"],...(principal.capabilities?.routing?[["routing","模型与连接器"]]:[]),...(principal.capabilities?.toolControls?[["tools","免费工具"]]:[])];
 const titles={accounts:"权限变更记录",routing:"路由变更记录",tools:"免费工具变更记录"};
 const verbs={grant_analyst:"授予分析员",revoke_analyst:"撤销分析员",disable_user:"停用账号",enable_user:"启用账号",enable:"启用",disable:"停用",create:"创建",edit:"编辑",unpublish:"下架",republish:"上架"};
 const select=field(scopeSelector,"select","scope","审计类型",choices);
 scopeSelector.className="pager";
 select.addEventListener("change",()=>{scope=select.value;void query(1);});
 surface.append(scopeSelector,panel);void query(1);
 async function query(page){
  const currentScope=scope;
  const j=await load("audit?"+new URLSearchParams({page:String(page),scope:currentScope}),panel,"audit");if(!j||scope!==currentScope)return;
  table(panel,titles[currentScope],["时间","操作者账号",currentScope==="accounts"?"目标账号":"目标","操作",currentScope==="accounts"?"记录编号":"修订号"],
   j.items.map(a=>[time(a.created_at),a.actor_user_id,a.target_user_id??a.target,verbs[a.action]||a.action,a.revision??a.id]));
  pager(panel,page,j.more,query);
 }
}
function usage(){
 const panel=make("div"),modes=[["","全部"],["auto","自动"],["free","自由"],["personal","个人"],["work","工作"],["shared","共享"],["voice-asr","语音识别"],["voice-tts","语音合成"]];
 let initial;
 filters(surface,f=>{
  initial=statsDates(f,7);field(f,"select","mode","模式",modes);
 },query);surface.append(panel);void query(initial);
 async function query(q,page=1){
  q=new URLSearchParams(q);q.set("range","custom");q.set("page",String(page));
  const j=await load("usage?"+q,panel,"usage");if(!j)return;
  panel.append(make("p","统计日期（北京时间）："+q.get("first")+" 至 "+q.get("last")));
  const exports=make("div");exports.className="pager";
  for(const [format,label] of [["csv","导出 CSV"],["xlsx","导出 Excel"]]){
   const download=make("a",label),params=new URLSearchParams(q);params.set("format",format);
   download.href="/api/admin/usage/export?"+params;download.download="aigzt-model-usage."+format;exports.append(download);
  }
  if(!j.groupsLimited)panel.append(exports);
  table(panel,"模型调用（共 "+number.format(j.totals.calls)+" 次）",["模式","供应商","模型","调用","成功","失败","Token"],j.groups.map(a=>[modes.find(([id])=>id===a.mode)?.[1]||a.mode,a.service,a.model_id,a.calls,a.succeeded,a.failed,a.tokens]));
  if(j.groupsLimited)panel.append(make("p","只展示前 50 个分组，可缩小日期或模式范围。"));
  pager(panel,j.page,j.more,p=>query(q,p));
  table(panel,"功能覆盖（一次调用可以包含多项功能）",["功能","调用","成功","已有费用回执","已知费用"],j.features.map(f=>[f.kind,f.calls,f.succeeded,f.measuredCostCalls,f.costUsd==null?null:usd.format(f.costUsd)]));
 }
}
function tasks(){
 const panel=make("div");let params=new URLSearchParams();
 const states=[["","全部"],["running","运行中"],["in_progress","执行中"],["paused","暂停"],["completed","完成"],["failed","失败"],["cancelled","取消"]];
 filters(surface,f=>{field(f,"input","q","任务或用户编号",{type:"search",maxLength:80});field(f,"select","state","状态",states);},p=>{params=p;void query(1);});
 surface.append(panel);void query(1);
 async function query(page){
  params.set("page",String(page));const j=await load("tasks?"+params,panel,"tasks");if(!j)return;
  table(panel,"已记录的工作任务",["任务编号","用户编号","服务商","类型","已记录状态","创建","更新"],j.items.map(t=>[t.id,t.user_id,t.provider,t.role,states.find(([id])=>id===t.state.toLowerCase())?.[1]||t.state,time(t.created_at),time(t.updated_at)]));
  pager(panel,page,j.more,query);
 }
}
async function connectors(){
 const panel=make("div");surface.append(panel);
 const j=await load("connectors",panel,"connectors");if(!j)return;
 table(panel,"已登记的连接器",["服务","已登记连接","涉及用户","最近变更","实时状态"],j.items.map(x=>[x.label,x.configured,x.users,time(x.updatedAt),x.liveStatus??"未检测"]));
}
function routing(){
 const panel=make("div");let selectedTarget=null,selectionVersion=0;
 surface.append(panel);void query(1);
 async function query(page){
  const state=await load("routing?page="+page,panel,"routing");if(!state)return;
  const confirm=(payload,label)=>adminInlineAction(label,()=>api("routing",payload),()=>{if(view==="routing")void query(page);});
  const verifiedPanel=make("div");
  verifiedPanel.append(make("h2","独立免费线路验证"),make("p","使用站点已绑定的 Z.ai 密钥，对官方零价模型执行一次固定能力验证；成功才进入自由模式，不发送用户历史记录。"));
  for(const {id,name,inputImages} of state.siteZaiProbes||[]){
   const label="验证 "+name+(inputImages?" 识图":" 文字");
   const b=button(label,async()=>{b.disabled=true;note("正在验证 "+id+"…");try{const r=await api("routing",{action:"verify-site-zai",model:id});note(r.model+" 实际调用验证通过，已进入自由模式");b.textContent=label+" · 已验证";}catch(e){note([e.message,Number.isInteger(e.upstreamStatus)?"HTTP "+e.upstreamStatus:null,typeof e.code==="string"&&/^[A-Z0-9_]{1,80}$/.test(e.code)?e.code:null].filter(Boolean).join(" · "),true);b.disabled=false}});verifiedPanel.append(b);
  }
  panel.append(verifiedPanel);
  const selectedState=x=>!x.effectiveEnabled?(x.blockedBy?"受 "+x.blockedBy+" 禁用":"禁止新调用"):"允许新调用";
  const controls=make("div"),details=make("div");
  filters(controls,f=>{
   const provider=field(f,"select","provider","供应商",state.modelSources.map(x=>[x,x]));
   if(selectedTarget)provider.value=selectedTarget.provider;
   field(f,"input","model","现有模型 ID（* 为整个供应商）",{type:"text",required:true,maxLength:176,value:selectedTarget?.model??"*"});
  },params=>{
   selectedTarget={provider:params.get("provider"),model:params.get("model").trim()};
   void showSelection(selectedTarget);
  });
  details.className="selected-control";controls.append(details);panel.append(controls);
  async function showSelection(target){
   const generation=++selectionVersion;
   details.replaceChildren(make("span","读取当前设置…"));
   try{
    const {selected:x}=await api("routing?"+new URLSearchParams(target));
    if(generation!==selectionVersion||!details.isConnected||view!=="routing")return;
    const payload={kind:"model",...target,enabled:!x.enabled,revision:x.revision};
    details.replaceChildren(make("span",x.key+"："+selectedState(x)+" "),confirm(payload,x.enabled?"停用本项":"启用本项"));
   }catch(err){
    if(generation===selectionVersion&&details.isConnected&&view==="routing")details.replaceChildren(make("span",err.message));
   }
  }
  if(selectedTarget)void showSelection(selectedTarget);
  table(panel,"已设置的模型控制",["模型或供应商","本项设置","实际状态","更新时间","操作"],state.items.filter(x=>x.kind==="model").map(x=>{
   const i=x.key.indexOf(":"),provider=x.key.slice(0,i),model=x.key.slice(i+1);
   return [x.key,x.enabled?"启用":"停用",selectedState(x),time(x.updated_at),confirm({kind:"model",provider,model,enabled:!x.enabled,revision:x.revision},x.enabled?"停用本项":"启用本项")];
  }));
  pager(panel,state.page,state.more,query);
  table(panel,"连接器平台开关",["连接器","新调用","操作"],state.connectorIds.map(id=>{
   const control=state.items.find(x=>x.kind==="connector"&&x.key===id),enabled=control?.enabled!==false;
   return [id,enabled?"允许":"禁止",confirm({kind:"connector",connector:id,enabled:!enabled,revision:control?.revision??0},enabled?"停用":"启用")];
  }));
 }
}
function toolCatalog(){
 const panel=make("div"),editor=make("div");let needle="",page=1;
 filters(surface,f=>field(f,"input","q","工具名称、网址、分类",{type:"search",maxLength:140}),p=>{needle=p.get("q").trim().toLowerCase();page=1;void refresh();});
 surface.append(button("添加外部工具",()=>edit(null)),editor,panel);void refresh();
 async function refresh(){
  const j=await load("free-tools?"+new URLSearchParams({page:String(page),q:needle}),panel,"tools");if(!j)return;show(j);
 }
 function show(j){
  panel.replaceChildren();
  table(panel,"免费工具目录",["名称","类型","分类","地址","收费标注","排序","状态","操作"],j.items.map(x=>{
   const actions=make("div");actions.className="row-actions";
   actions.append(button("编辑",()=>edit(x)),adminInlineAction(x.enabled?"下架":"上架",()=>api("free-tools",{action:x.enabled?"unpublish":"republish",key:x.key,revision:x.revision}),()=>{void refresh();}));
   return [x.data?.name,x.kind==="native"?"站内":"外部",x.data?.category,x.url,x.data?.access,x.rank,x.enabled?"上线":"下架",actions];
  }));pager(panel,page,j.more,p=>{page=p;void refresh();});
 }
 function edit(x){
  editor.replaceChildren();const values=x?.data||{},isNative=x?.kind==="native";
  editor.append(make("h2",x?"编辑工具":"新增外部工具"));
  const form=make("form");
  if(!x)field(form,"input","url","公开 HTTPS 地址",{type:"url",required:true,maxLength:990});
  field(form,"input","name","名称",{value:values.name||"",maxLength:140,required:true});
  field(form,"input","category","分类",{value:values.category||"",required:true,maxLength:40});
  if(!isNative){
   const tier=field(form,"select","access","访问方式",[["","未核实"],["free","免费"],["daily","每日额度"],["community","社区额度"],["trial","试用"],["paid","付费"],["local","本地运行"],["api","API"]]);
   tier.value=values.access||"";
   field(form,"input","note","补充说明",{value:values.note||"",maxLength:800});
  }
  field(form,"input","rank","排序（留空为默认）",{type:"number",min:0,max:100000,value:x?.rank??""});
  const save=make("button","保存"),cancel=button("取消",()=>editor.replaceChildren());form.append(save,cancel);editor.append(form);
  form.addEventListener("submit",async e=>{
   e.preventDefault();save.disabled=true;const data=new FormData(form),patch={name:data.get("name"),category:data.get("category")};
   if(!isNative){if(data.get("access"))patch.access=data.get("access");patch.note=data.get("note");}
   const payload={action:x?"edit":"create",...(x?{key:x.key,revision:x.revision}:{url:data.get("url")}),patch,rank:data.get("rank")===""?null:Number(data.get("rank"))};
   try{await api("free-tools",payload);if(view==="tools"){editor.replaceChildren();await refresh();}}catch(err){note(err.message,true);save.disabled=false;}
  });
 }
}
async function start(){
 try{
  principal=await api("session");document.getElementById("version").textContent=roles[principal.role]+" · "+principal.version;
  const sections=[["overview","数据概览",overview],...(principal.role==="owner"?[["users","用户管理",users],["tasks","工作任务",tasks],["connectors","连接器",connectors],...(principal.capabilities?.routing?[["routing","模型与连接器管理",routing]]:[]),...(principal.capabilities?.toolControls?[["tools","免费工具管理",toolCatalog]]:[])]:[]),["usage","统计与分析",usage],...(principal.role==="owner"?[["audit","权限审计",audit]]:[])];
  const slug=location.pathname.split("/").filter(Boolean)[1]||"overview";
  const current=sections.find(([key])=>key===slug);
  if(!current){note("该页面不可访问",true);return;}
  const toggle=document.getElementById("navToggle");
  toggle.addEventListener("click",()=>{const open=toggle.getAttribute("aria-expanded")!=="true";toggle.setAttribute("aria-expanded",String(open));nav.dataset.expanded=String(open);});
  for(const [key,label] of sections){
   const link=make("a",label);link.href="/admin/"+key;
   if(key===slug)link.setAttribute("aria-current","page");nav.append(link);
  }
  ++turn;view=current[0];title.textContent=current[1];document.title=current[1]+" · AIGZT 管理中心";current[2]();
 }catch(e){note(e.message,true);}
}
void start();
