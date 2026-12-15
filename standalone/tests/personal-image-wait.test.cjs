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
  source.match(/const PERSONAL_HF_IMAGE_RATIOS=.*?;/)[0]+'\n'+helper+'\nreturn showPersonalImageWaiting;')(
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

test('only explicit personal reply draws use the scaled placeholder and retries retain the same ratio',()=>{
 assert.match(source,/else if\(personalHfImage\)\{[\s\S]*?stopPersonalImageWait=showPersonalImageWaiting\(loadingBubble,hfImageRatio,\$\("conversation"\)\?\.clientHeight\)/);
 assert.match(source,/const hfImageRatio=retryContext\?\.payload\?\.hfImageRatio\|\|/);
 assert.match(source,/hfReplyDraw:true,hfImageRatio,/);
 assert.match(source,/finally\{stopPersonalImageWait\?\.\(\);stopWorkAnimation/);
});

test('personal result is decoded eagerly and swaps into the same reserved frame without scrolling',async()=>{
 const match=source.match(/async function fillPersonalImageWaiting\([\s\S]*?\n}/);
 assert.ok(match);
 const frame={isConnected:true,children:["timer"],classList:{add(x){this.added=x}},replaceChildren(...children){this.children=children}};
 let decoded=false;
 const img={async decode(){assert.equal(this.loading,"eager");assert.deepEqual(frame.children,["timer"]);decoded=true}};
 const shell={querySelector:()=>img};
 const fill=new Function('node','appendReplyImage',match[0]+';return fillPersonalImageWaiting;')(()=>shell,()=>true);
 assert.equal(await fill({frame},"data:image/png;base64,real"),true);
 assert.equal(decoded,true);
 assert.deepEqual(frame.children,[img]);
 assert.equal(frame.classList.added,"personal-image-result");
 assert.doesNotMatch(match[0],/scroll|followLatestImage/);
 assert.match(source,/const stablePersonalFrame=existingRow.*personal-image-result/);
});
