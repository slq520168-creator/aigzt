const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {test} = require('node:test');
const source = readFileSync(require.resolve('../client.js'), 'utf8');

test('personal image wait fits selected ratios, counts elapsed time and cleans up', () => {
 const helper = source.match(/function showPersonalImageWaiting\([\s\S]*?\n}/)?.[0];
 assert.ok(helper, 'personal reply-draw uses a separate waiting frame');
 let now = 0, tick = null;
 const make = (tag, className, textContent) => ({
  tag, className, textContent, attributes: {}, children: [], isConnected: true, style: {},
  setAttribute(k,v){this.attributes[k]=v;},
  append(el){this.children.push(el);},
  remove(){this.isConnected=false;}
 });
 const paint = new Function('node','window','Date','followLatestImage',
  source.match(/const PERSONAL_HF_IMAGE_RATIOS=.*?;/)[0]+'\n'+source.match(/function fitPersonalImageWidth\([\s\S]*?\n}/)[0]+'\n'+helper+'\nreturn showPersonalImageWaiting;')(
  make, {setInterval(fn,ms){assert.equal(ms,1000);tick=fn;return 12;},clearInterval(id){assert.equal(id,12);tick=null;}},
  {now:()=>now}, ()=>{}
 );
 for(const [ratio, expected] of [['1:1','1 / 1'],['3:4','3 / 4'],['4:3','4 / 3'],['9:16','9 / 16'],['16:9','16 / 9'],['wrong','3 / 4']]){
  now=0;
  const bubble={replaceChildren(frame){this.frame=frame;}};
  const end=paint(bubble,ratio);
  assert.equal(bubble.frame.style.aspectRatio,expected);
  assert.equal(bubble.frame.children[0].textContent,'作图中 · 0秒');
  now=3500;tick();
  assert.equal(bubble.frame.children[0].textContent,'作图中 · 3秒');
  end();
  assert.equal(tick,null);
  assert.equal(bubble.frame.isConnected,false);
 }
});

test('personal image-only turns use the scaled placeholder and retries retain the same ratio',()=>{
 assert.match(source,/else if\(slotRatio\)\{[\s\S]*?stopPersonalImageWait=showPersonalImageWaiting\(loadingBubble,slotRatio,viewport\?\.clientHeight\)/);
 assert.match(source,/const hfImageRatio=retryContext\?\.payload\?\.hfImageRatio\|\|/);
 assert.match(source,/hfReplyDraw:true,hfImageRatio,/);
 assert.match(source,/finally\{stopPersonalImageWait\?\.\(\);stopWorkAnimation/);
});

test('personal result is decoded eagerly and swaps into the same reserved frame without scrolling',async()=>{
 const match=source.match(/async function fillPersonalImageWaiting\([\s\S]*?\n}/);
 assert.ok(match);
 const frame={isConnected:true,children:["timer"],classList:{add(x){this.added=x}},append(item){this.children.push(item);},replaceChildren(...children){this.children=children}};
 let loaded=false;
 const img={classList:new Set()};img.classList.remove=img.classList.delete;
 const shell={querySelector:()=>img};
 const fill=new Function('node','appendReplyImage','waitPersonalFrameImage',match[0]+';return fillPersonalImageWaiting;')(()=>shell,()=>true,async image=>{
  assert.equal(image.loading,"eager");assert.deepEqual(frame.children,["timer",img]);loaded=true;return true;
 });
 assert.equal(await fill({frame},"data:image/png;base64,real"),true);
 assert.equal(loaded,true);
 assert.deepEqual(frame.children,[img]);
 assert.equal(frame.classList.added,"personal-image-result");
 assert.doesNotMatch(match[0],/scroll|followLatestImage/);
 assert.match(source,/const stablePersonalFrame=existingRow.*personal-image-result/);
});

test('the same waiting frame covers only confirmed image-only turns in personal mode',()=>{
 const helper=source.match(/function personalOutputFrame\([\s\S]*?\n}/)?.[0];
 assert.ok(helper);
 const fit=new Function(source.match(/const PERSONAL_HF_IMAGE_RATIOS=.*?;/)[0]+helper+';return personalOutputFrame;')();
 const base={mode:'personal',text:true};
 assert.equal(fit({...base,hf:true,ratio:'9:16'}),'9:16');
 assert.equal(fit({...base,cloud:true}),'1:1');
 assert.equal(fit({...base,routerImageOnly:true}),'1:1');
 assert.equal(fit({...base,routerMultimodal:true}),null);
 assert.equal(fit({...base,hf:true,mode:'auto'}),null);
 assert.equal(fit({...base,cloud:true,text:false}),null);
});

test('one original frame stays present even when browser decoding rejects but loading succeeds',async()=>{
 const f=source.match(/async function waitPersonalFrameImage\([\s\S]*?\n}/)?.[0];
 assert.ok(f);
 const wait=new Function(f+';return waitPersonalFrameImage;')();
 const img=new EventTarget();
 Object.assign(img,{complete:false,naturalWidth:0,decode:async()=>{throw Error('decoder rejected detached image');}});
 const ready=wait(img,new AbortController().signal);
 await Promise.resolve();
 Object.assign(img,{complete:true,naturalWidth:700});
 img.dispatchEvent(new Event('load'));
 assert.equal(await ready,true);
});

test('only waiting-time viewport changes can move the new frame, not the final image swap',()=>{
 assert.match(source,/new ResizeObserver\(align\)/);
 assert.match(source,/frame\.closest\("\.message"\)!==list\.lastElementChild/);
 const fill=source.match(/async function fillPersonalImageWaiting\([\s\S]*?\n}/)[0];
 assert.doesNotMatch(fill,/scroll|followLatestImage/);
});
