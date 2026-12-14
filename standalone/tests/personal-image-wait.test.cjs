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
 assert.match(source,/else if\(personalHfImage\)stopPersonalImageWait=showPersonalImageWaiting\(loadingBubble,hfImageRatio\)/);
 assert.match(source,/const hfImageRatio=retryContext\?\.payload\?\.hfImageRatio\|\|/);
 assert.match(source,/hfReplyDraw:true,hfImageRatio,/);
 assert.match(source,/finally\{stopPersonalImageWait\?\.\(\);stopWorkAnimation/);
});
