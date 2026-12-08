/* Run with Chromium: node standalone/tests/font-layout-browser.mjs */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import assert from "node:assert/strict";

const [html,css,client]=await Promise.all(["index.html","style.css","client.js"].map(name=>readFile(new URL("../"+name,import.meta.url),"utf8")));
const index=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<link\b[^>]*>/gi,"").replace("</head>",`<style>${css}</style></head>`);
const realIndex=index.replace("</head>",'<script src="/app.js" defer></script></head>');
const pages=[
 ["settings","#settingsDialog",".settings-scroll",".settings-row-text strong"],
 ["connectors","#connectorManagerDialog",".page-content",".page-heading h2"],
 ["model catalog","#modelDialog","#modelScroll",".page-heading h2"],
 ["model detail","#modelDetailDialog",".page-content",".page-heading h2"],
 ["add model","#keyDialog",".page-content",".page-heading h2"],
 ["files","#filesDialog",".page-content",".page-heading h2"],
 ["search","#searchDialog",".page-content",".page-heading h2"],
 ["connector/repository picker","#chatToolsPanel",".chat-tools-body",".page-heading h2"],
 ["free drawing","#createDialog",".page-content",".page-heading h2"],
 ["free tools","#freeToolsBoard",".free-tools-content",".free-tool-name"],
];
const runner=`
  const pages=${JSON.stringify(pages)};
  function fit(box,scope) {
   if(!box||!scope)return false;
   const a=box.getBoundingClientRect(),b=scope.getBoundingClientRect();
   return a.width>0&&a.height>0&&a.left>=b.left-1&&a.right<=b.right+1&&box.scrollHeight<=box.clientHeight+1&&box.scrollWidth<=box.clientWidth+1;
  }
  function setupTools(d) {
   d.querySelector('#freeToolsList').innerHTML=Array.from({length:30},()=>'<div class="free-tool-tile"><a class="free-tool-card" href="#rem-test"><span class="free-tool-icon"><span class="free-tool-category-art"></span></span><strong class="free-tool-name">Long Model Name · 免费图片创作</strong><small class="free-tool-function">工具功能介绍 · 无需注册 · 支持多种输入格式</small></a><button class="catalog-favorite">☆</button></div>').join('');
   d.querySelector('#freeToolFilters').innerHTML=Array.from({length:16},(_,i)=>'<button class="free-filter">分类筛选 '+i+'</button>').join('');
  }
  async function run() {
   const errors=[],out={},sizes=['xs','sm','normal','lg','xl'];
   let checked=0, settingsSubpages=0, catalogCategories=0, catalogTiles=0, usageSamples=0, repoSamples=0;
   for(const [w,h] of [[320,640],[390,844],[844,390],[768,1024],[1440,900]]){
    const f=document.createElement("iframe"); f.style.cssText='display:block;border:0;width:'+w+'px;height:'+h+'px';
    f.src='/fixture'; const loaded=new Promise(resolve=>f.onload=resolve);document.body.append(f); await loaded;
    const d=f.contentDocument,v=f.contentWindow;
    const get=(p,s)=>p.querySelector(s);
    const font=e=>parseFloat(v.getComputedStyle(e).fontSize);
    const rect=(p,s)=>get(p,s).getBoundingClientRect();
    for(const [label,selector,scrollSelector,fontSelector] of pages){
     const el=d.querySelector(selector);
     if(!el){errors.push(w+': missing '+label);continue}
     if(el.tagName==='DIALOG')el.showModal();
     else {el.hidden=false;d.querySelector(".shell").classList.add("free-tools-active");d.querySelector(".conversation").hidden=true;d.querySelector(".composer-area").hidden=true;setupTools(d)}
     const bySize=[];
     for(const size of sizes){
      d.documentElement.dataset.chatTextSize=size;
      const target=get(el,fontSelector),scroll=get(el,scrollSelector);
      if(!target||!scroll){errors.push(w+': missing typography target '+label);continue}
      if(!fit(target,el))errors.push(w+' '+size+': clipped text ('+label+')');
      const head=get(el,'.page-heading');if(head&&head.scrollWidth>head.clientWidth+1)errors.push(w+' '+size+': heading overflows ('+label+')');
      if(scroll.clientHeight<=0)errors.push(w+' '+size+': no scrollable area ('+label+')');
      if(label==='settings'){
       for(const item of el.querySelectorAll('.settings-entry:not([hidden])')){
        if(!item.matches('details'))continue;
        item.open=true;
        const body=item.querySelector('.settings-entry-body');
        if(body&&body.getBoundingClientRect().height>0){
         settingsSubpages++;
         if(body.scrollWidth>body.clientWidth+1)errors.push(w+' '+size+': settings subsection overflows ('+item.id+')');
        }
        item.open=false;
       }
      }
      let row, targetHeight, extras={};
      if(label==='settings'){row=rect(el,'.settings-row').height;extras.gap=parseFloat(v.getComputedStyle(scroll).rowGap);}
      if(label==='free tools'){
       const tile=get(el,'.free-tool-tile'), card=get(tile,'.free-tool-card'), intro=get(tile,'.free-tool-function'), icon=get(tile,'.free-tool-icon'), filter=get(el,'.free-filter');
       row=tile.getBoundingClientRect().height;targetHeight=filter.getBoundingClientRect().height;
       const css=v.getComputedStyle(card);extras.padding=parseFloat(css.paddingBlockEnd);extras.icon=icon.getBoundingClientRect().height;
       if(!fit(intro,tile)||!fit(icon,tile)||!fit(filter,get(el,'.free-tool-filters')))errors.push(w+' '+size+': tools text/icon/filter clipped');
       scroll.scrollTop=scroll.scrollHeight;if((scroll.scrollHeight>scroll.clientHeight+1&&scroll.scrollTop<=0)||get(el,'.free-tool-tile:last-child').getBoundingClientRect().bottom>scroll.getBoundingClientRect().bottom+1)errors.push(w+' '+size+': last free tool not reachable');scroll.scrollTop=0;
      }
      bySize.push({font:font(target),row,targetHeight,...extras});checked++;
     }
     const normal=bySize[2];
     for(let i=1;i<bySize.length;i++)if(!(bySize[i].font>bySize[i-1].font))errors.push(w+': five font levels not distinct ('+label+')');
     if(label==='settings'||label==='free tools'){
      for(const key of Object.keys(normal||{}).filter(k=>normal[k]!==undefined))if(!(bySize[4][key]>bySize[3][key]&&bySize[3][key]>normal[key]))errors.push(w+': '+label+' '+key+' does not scale for L/XL');
     }
     out[w+': '+label]=bySize;
     if(el.tagName==='DIALOG')el.close();else el.hidden=true;
    }
    f.remove();
   // Render actual category content through the production client. Only same-origin response stubs are used.
   const real=document.createElement("iframe");real.style.cssText=f.style.cssText;
   real.src='/runtime';let ready=new Promise(resolve=>real.onload=resolve);document.body.append(real);await ready;
   const live=real.contentDocument,view=real.contentWindow;
   live.querySelector('#settingsBtn').click();
   if(!live.querySelector('#settingsDialog').open)throw Error('Actual settings did not open');
   // Expose the authenticated settings layout locally, without impersonating an account.
   live.querySelector('#settingsDialog').removeAttribute('data-appearance-guest');
   live.querySelector('#settingsTextSize').open=true;
   for(const size of sizes){
    const input=live.querySelector('input[name="chatTextSize"][value="'+size+'"]');
    input.click();
    if(live.documentElement.dataset.chatTextSize!==size)errors.push(w+' '+size+': real text size control did not apply');
   }
   const usage=live.querySelector('#settingsUsage');
   usage.open=true;
   view.renderUsageOverview({ at:Date.now(),range:'today', rows:[{
    mode:'auto',provider:'groq',model:'very-long-model-identifier-for-wrapping-check',requests:9238,succeeded:9230,failed:8,reported:9238,total_tokens:987654321
   }],features:[{feature:'file-analysis',requests:9238,succeeded:9230,failed:8,reported:9238,total_tokens:987654321}]});
   if(usage.querySelector(".usage-body details,.usage-body summary"))errors.push(w+": usage content still contains disclosures");
   if([...usage.querySelectorAll(".usage-label>.ui-icon,.usage-label>.provider-brand-mark")].some(icon=>icon.getBoundingClientRect().width<24))errors.push(w+": usage icon clipped or shrunk");
   const usageScroll=live.querySelector('.settings-scroll');
   const usageWrap=Array.from(usage.querySelectorAll('.usage-table-wrap')).filter(wrap=>wrap.getClientRects().length>0);
   if(!usageWrap.length)throw Error('Usage detail fixture was not rendered');
   for(const size of sizes){
    live.documentElement.dataset.chatTextSize=size;
    for(const wrap of usageWrap){
     if(wrap.clientWidth>usageScroll.clientWidth||wrap.clientHeight===0)errors.push(w+' '+size+': usage table container is clipped');
     if(wrap.scrollWidth>wrap.clientWidth){wrap.scrollLeft=wrap.scrollWidth;if(wrap.scrollLeft<=0)errors.push(w+' '+size+': usage table is not horizontally scrollable')}
     usageSamples++;
    }
   }
   live.querySelector('#settingsDialog').close();
   const picker=live.querySelector('#chatToolsPanel'), repoList=picker.querySelector('#chatToolsBody');
   view.chatToolChoice(repoList,'organization-with-a-very-long-name/repository-with-a-very-long-name · feature/extremely-long-branch-name',true,()=>{},'folder-plus');
   picker.showModal();
   const repoRow=repoList.querySelector('.chat-tool-choice');
   for(const size of sizes){
    live.documentElement.dataset.chatTextSize=size;
    if(!fit(repoRow.querySelector('.chat-tool-choice-name'),repoRow)||!fit(repoRow.querySelector('.chat-tool-check'),repoRow))errors.push(w+' '+size+': repository row text or selected state clipped');
    repoSamples++;
   }
   picker.close();
   live.querySelector('#navFreeTools').click();
   for(let attempt=0;attempt<20&&!live.querySelector('.free-tool-card');attempt++)await new Promise(resolve=>setTimeout(resolve,50));
   if(!live.querySelector('.free-tool-card'))throw Error('Actual free tool catalog was not rendered');
   const all=Array.from(live.querySelectorAll('.free-filter'));
   const list=live.querySelector('#freeToolsList'), body=live.querySelector('.free-tools-content');
   for(const size of sizes){
    live.documentElement.dataset.chatTextSize=size;
    for(const filter of all){
     filter.click();catalogCategories++;
     if(filter.getAttribute('aria-pressed')!=='true'||filter.scrollWidth>filter.clientWidth+1||filter.scrollHeight>filter.clientHeight+1)errors.push(w+' '+size+': real category not selectable or clipped '+filter.dataset.category);
     const tiles=Array.from(list.querySelectorAll('.free-tool-tile'));
     if(!tiles.length)continue;
     const last=tiles.at(-1);
     body.scrollTop=body.scrollHeight;
     last.getBoundingClientRect();
     if(last.getBoundingClientRect().bottom>body.getBoundingClientRect().bottom+1)errors.push(w+' '+size+': last real tile is unreachable in '+filter.dataset.category);
     body.scrollTop=0;
     for(const tile of new Set([tiles[0],last])){
      tile.scrollIntoView({block:'center',inline:'nearest'});
      const card=tile.querySelector('.free-tool-card');
      for(const selector of ['.free-tool-name','.free-tool-function','.free-tool-icon','.catalog-favorite']){
       const target=tile.querySelector(selector);
       if(!fit(target,tile))errors.push(w+' '+size+': clipped catalog element '+selector+' in '+filter.dataset.category);
      }
      if(card.tagName==='A'&&!card.href.startsWith('https://'))errors.push(w+' '+size+': catalog destination changed');
      catalogTiles++;
     }
    }
   }
   real.remove();
   }
   document.getElementById('result').textContent=JSON.stringify({errors,checked,settingsSubpages,catalogCategories,catalogTiles,usageSamples,repoSamples,out});
  }
  run().catch(e=>{document.getElementById('result').textContent=JSON.stringify({fatal:e.stack})});
`;
const server=createServer((req,res)=>{
 const path=new URL(req.url,"http://localhost").pathname;
 if(path==="/app.js"){res.setHeader("Content-Type","text/javascript; charset=UTF-8");res.end(client);return}
 if(path.startsWith("/api/")){
  res.setHeader("Content-Type","application/json");
  res.end(JSON.stringify(path==="/api/free-tools/overrides"
   ?{ok:true,updates:[],hiddenKeys:[]}
   :{ok:true,user:null,models:[],chats:[],projects:[],quota:null}));
  return;
 }
 if(path==="/fixture"||path==="/runtime"||path==="/"){
  res.setHeader("Content-Type","text/html; charset=UTF-8");
  res.setHeader("Content-Security-Policy","default-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:");
  res.end(path==="/fixture"?index:path==="/runtime"?realIndex:`<!doctype html><pre id="result"></pre><script>${runner}</script>`);
  return;
 }
 res.writeHead(404).end();
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const profile=await mkdtemp(join(tmpdir(),"aigzt-font-layout-"));
try {
 const child=spawn(process.env.CHROMIUM_BIN||"chromium",["--headless","--no-sandbox","--disable-gpu","--disable-dev-shm-usage","--disable-background-networking","--user-data-dir="+profile,"--virtual-time-budget=20000","--dump-dom",`http://127.0.0.1:${server.address().port}/`],{stdio:["ignore","pipe","ignore"]});
 let data=""; for await(const part of child.stdout)data+=part;
 const match=data.match(/<pre id="result">([^<]+)<\/pre>/);
 assert.ok(match,"Chromium did not finish the browser assertions");
 const result=JSON.parse(match[1].replace(/&amp;/g,"&").replace(/&gt;/g,">").replace(/&lt;/g,"<"));
 assert.ok(!result.fatal,result.fatal);
 console.log(JSON.stringify({checked:result.checked,settingsSubpages:result.settingsSubpages,catalogCategories:result.catalogCategories,catalogTiles:result.catalogTiles,usageSamples:result.usageSamples,repoSamples:result.repoSamples,errors:result.errors},null,2));
 assert.deepEqual(result.errors,[]);
}finally{await new Promise(resolve=>server.close(resolve));await rm(profile,{recursive:true,force:true});}
