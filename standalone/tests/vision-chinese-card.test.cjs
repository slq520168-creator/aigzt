const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('standalone/worker.js','utf8'),c=fs.readFileSync('standalone/client.js','utf8');
function helper(){
 const a=w.indexOf('function normalizeVisionRecognition('),b=w.indexOf('function attachmentImageEncoding(',a);
 assert.ok(a>=0&&b>a,'shared recognition validator must exist');
 return new Function(w.slice(a,b)+'return normalizeVisionRecognition;')();
}
const first='## 图片描述：短发人物站在浅灰墙前。\n**正向提示词：** 短发人物，浅灰背景，柔和正面光。\n**反向提示词：** 不增加首饰，不加水印。';
const second='画面描述：桌上放着红色方块。\n中文正向提示词：木桌上的红色方块，柔光。\n负面提示词：不增加字样。';
test('Chinese label variants become one canonical card per original image, without inventing details',()=>{
 const normalize=helper(),answer=normalize(first+'\n\n'+second,2);
 assert.ok(answer);
 assert.equal(answer.match(/image-prompt/g).length,2);
 assert.match(answer,/短发人物，浅灰背景，柔和正面光/);
 assert.match(answer,/木桌上的红色方块，柔光/);
 assert.match(answer,/图片内容：短发人物站在浅灰墙前。/);
 assert.doesNotMatch(answer,/负面|水印|正向|不增加/);
 assert.equal(normalize(first,2),null);
 const a=c.indexOf('function imagePromptLabel('),b=c.indexOf('function isDirectVideoRequest(',a);
 const draw=new Function(c.slice(a,b)+'return imageDrawingPayload;')();
 const block=answer.split('image-prompt\n')[1].split('\x60\x60\x60')[0];
 assert.equal(draw(block),'正向提示词：短发人物，浅灰背景，柔和正面光。');
});
test('accept native Chinese descriptions without mandatory labels or exclusions',()=>{
 const normalize=helper();
 for(const s of ['白衣人物。','图片内容：白衣人物。\n正向提示词：portrait in soft light\n负面提示词：watermark','图片主题：白衣人物。','正向提示词：白衣人物。\n负面提示词：'])assert.match(normalize(s,1),/image-prompt\n白衣人物。/);
 assert.equal(normalize('Only English text',1),null);
 assert.equal(normalize('负面提示词：水印',1),null);
 const fence='\x60\x60\x60';
 assert.equal(normalize([fence+'image-prompt','白衣人物',fence,fence+'image-prompt','小树',fence].join('\n'),2).match(/image-prompt/g).length,2);
});
test('free failover treats nonconforming recognition as request-specific and does not cool or ban the model',()=>{
 const src=w.slice(w.indexOf('async function autoFreeAttachmentReply('),w.indexOf('function legacyQueryPrompt('));
 assert.ok(src.includes('recognitionImages:plan.recognitionImages'));
 assert.match(src,/if\(e\.code==="VISION_FORMAT"\)continue/);
 assert.match(w,/policy\?\.recognitionImages[\s\S]{0,450}normalizeVisionRecognition/);
});
test('nonconforming first free model passes original images and prompt to the next without a partial reply',async()=>{
 const src=w.slice(w.indexOf('async function autoFreeAttachmentReply('),w.indexOf('function legacyQueryPrompt('));
 const routes=[{provider:'openrouter',model:'first:free',key:'first'},{provider:'site-zai',model:'second',key:'second'}], attempts=[], emitted=[];
 const parts=[{type:'image_url',image_url:{url:'data:image/png;base64,fixture'}}],messages=[{role:'user',body:'原问题与识图要求'}];
 const f=new Function('freeRouteStates','visionAttemptRoutes','visionRoutePerformance','siteZaiKey','chatOutputBudget','callExternal','freeRouteRecover','freeRouteFailure',src+'return autoFreeAttachmentReply;')(
  async()=>new Map(),()=>routes,new Map(),()=> 'second-key',()=>4096,async (...args)=>{
   attempts.push(args[1]);assert.equal(args[3],messages);assert.equal(args[10],parts);assert.equal(args[13].recognitionImages,1);
   if(args[1]==='first:free')throw Object.assign(Error('bad format'),{code:'VISION_FORMAT',status:422});
   return {content:helper()(first,1)};
  },async()=>{},async()=>assert.fail('format miss must not cool down a provider'));
 const result=await f({OPENROUTER_FREE_KEY:'router-key'},{parts,visionOnly:true,recognitionImages:1},messages,'standard',value=>emitted.push(value),()=>30000);
 assert.deepEqual(attempts,['first:free','second']);
 assert.deepEqual(emitted,[result.content]);assert.match(result.content,/image-prompt/);
});
test('actual SSE parser validates completed Chinese cards and rejects English',async()=>{
 const chunk=w.slice(w.indexOf('async function readChatCompletionStream('),w.indexOf('async function callExternal('));
 const f=new Function('CHAT_REPLY_CHARS','replyWasLimited','verifiedTokenUsage','measuredUsageBilling','confirmedWebSearch','normalizeVisionRecognition',chunk+';return readChatCompletionStream;')(240000,r=>r==='length',()=>null,()=>null,()=>false,helper());
 const stream=content=>new Response('data: '+JSON.stringify({choices:[{delta:{content},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}});
 await assert.rejects(f(stream('The image shows a person.'),'fixture',()=>{},'openrouter',true,1),{code:'VISION_FORMAT'});
 const result=await f(stream(first),'fixture',()=>{},'openrouter',true,1);
 assert.equal(result.incomplete,false);assert.match(result.content,/image-prompt/);
});

test('numbered descriptions and surrounding prose preserve subject order',()=>{
 const normalize=helper(),f='\x60\x60\x60',card=s=>f+'image-prompt\n'+s+'\n'+f;
 const result='### 图片 1\n\n'+card('红色雨伞')+'\n\n### 图片 2\n\n'+card('蓝色水杯');
 assert.equal(normalize('1、红色雨伞\n2、蓝色水杯',2),result);
 assert.equal(normalize('以下是描述：\n'+card('红色雨伞')+'\n第二张图片：\n'+card('蓝色水杯')+'\n说明完毕',2),result);
 assert.equal(normalize('图片1：红色雨伞\n图片2：同上。',2),null);
 assert.equal(normalize('图片1：红色雨伞\n图片2：红色雨伞',2)?.match(/红色雨伞/g).length,2);
});

test('Z.ai ordinal hints preserve original bytes and apply only to the current recognition turn',()=>{
 const attach=new Function(w.slice(w.indexOf('function attachNativeChatParts('),w.indexOf('const screenshotGuidance='))+';return attachNativeChatParts')();
 const messages=[{role:"user",content:"前文"},{role:"user",content:"识图"}],parts=["A","B"].map(url=>({type:"image_url",image_url:{url}}));
 const out=attach(messages,parts,true);
 assert.equal(out[0],messages[0]);
 assert.deepEqual(out[1].content.map(p=>p.text||p.image_url.url),['识图','图片 1：','A','图片 2：','B']);
 assert.equal(out[1].content[2],parts[0]);assert.equal(out[1].content[4],parts[1]);
 assert.equal(attach(messages,parts)[1].content.length,3);
 assert.equal(attach(messages,parts.slice(0,1),true)[1].content.length,2);
});

test('multi-person prompts keep positions and props together without revealing fixture colors',async()=>{
 const prompt=new Function(w.slice(w.indexOf('const screenshotGuidance='),w.indexOf('function normalizeVisionRecognition('))+'return visionSubjectInstruction()')();
 assert.match(prompt,/从左到右.*手持物及动作/);
 assert.doesNotMatch(prompt,/红伞|绿袋|负面提示词/);
 const fixture=new Function('sha',w.slice(w.indexOf('async function streetVisionFixture('),w.indexOf('async function verifyChatRelay('))+'return streetVisionFixture')(async()=>'wrong');
 await assert.rejects(fixture({MEDIA:{get:async()=>({size:17396,text:async()=>'invalid'})}}),/Unexpected synthetic scene/);
});

test('a stream that aborts after HTTP success converts DOM code 20 to a retryable route error',async()=>{
 const chunk=w.slice(w.indexOf('async function readChatCompletionStream('),w.indexOf('async function callExternal('));
 const read=new Function(chunk+';return readChatCompletionStream;')();
 const stream=new ReadableStream({start(ctrl){ctrl.error(new DOMException('aborted','AbortError'))}});
 await assert.rejects(read(new Response(stream),'test',()=>{},'openrouter',true,1),{code:'UPSTREAM_NETWORK'});
});

test('vision deadline spans headers and empty events, then lets the next model answer',async()=>{
 const code=w.slice(w.indexOf('async function readChatCompletionStream('),w.indexOf('// Storage uploads retain bounded protection'));
 const calls=[],seen=[];
 const mock=async(url,{signal})=>{
  calls.push(signal);
  return new Response(new ReadableStream({start(ctrl){
   ctrl.enqueue(new TextEncoder().encode(': waiting\n\n'));
   if(calls.length===1)signal.addEventListener('abort',()=>ctrl.error(new DOMException('abort','AbortError')));
   else{
    ctrl.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"图片内容：灰墙前放着一把红伞。\\n正向提示词：灰墙前一把展开的红色雨伞，侧面柔光，近景构图。"},"finish_reason":"stop"}]}\n\n'));
    ctrl.close();
   }
  }}));
 };
 const call=new Function('HOSTS','requireModelId','providerModelIsFree','chatProviderHistory','fetch','verifiedTokenUsage','measuredUsageBilling','confirmedWebSearch','CHAT_REPLY_CHARS','replyWasLimited','normalizeVisionRecognition',code+';return callExternal')(
  {openrouter:{host:'example.invalid'}},()=>{},()=>true,x=>x,mock,()=>null,()=>null,()=>false,240000,()=>false,helper());
 const run=()=>call('openrouter','one:free','test-key-000000',[],false,15000,150,x=>seen.push(x),false,false,[],500,true,{autoAttempt:true,firstResponseMs:15,recognitionImages:1});
 await assert.rejects(run(),{code:'UPSTREAM_NETWORK'});
 const answer=await run();
 await new Promise(r=>setTimeout(r,25));
 assert.equal(calls[0].aborted,true);
 assert.equal(calls[1].aborted,false);
 assert.match(answer.content,/雨伞/);
 assert.deepEqual(seen,[]);
});

test('remove phone chrome from the default subject while retaining action, background, style and UI subjects',()=>{
 const normalize=helper();
 const answer=normalize('左侧女子手持红伞，右侧男子提着绿色手提袋，背景有灰色建筑，顶部显示时间14:41、4G信号、98%电池，右下角心形图标，底部文字“HOME + FEED”，整体为卡通风格，平视视角。',1);
 assert.match(answer,/红伞.*绿色手提袋.*灰色建筑.*卡通风格.*平视视角/);
 assert.doesNotMatch(answer,/时间|4G|电池|心形图标|HOME/);
 assert.match(normalize('手机应用界面设计，底部导航栏有五个入口。',1),/底部导航栏/);
 assert.match(normalize('画面右侧人物举起手臂，胸前有红色爱心图案。',1),/爱心图案/);
});

test('quoted status metadata and upstream image labels never enter the draw text',()=>{
 const normalize=helper();
 const topic='image-1: 左侧女子撑红伞，右侧男子抬手，顶部显示时间“14:41”和信号“4G 98%”，整体为扁平化插画风格。';
 assert.equal(normalize(topic,1),'\x60\x60\x60image-prompt\n左侧女子撑红伞，右侧男子抬手，整体为扁平化插画风格。\n\x60\x60\x60');
 assert.match(normalize('左侧女子衣服上印有“4G”图案，背景墙上有时钟。',1),/“4G”图案/);
});
test('JSON vision subjects stay independent and only their text reaches drawing',()=>{
 const normalize=helper(),draw=new Function(c.slice(c.indexOf('function imagePromptLabel('),c.indexOf('function isDirectVideoRequest('))+'return imageDrawingPayload;')();
 const card=s=>'~~~image-prompt\n'+s+'\n~~~';
 const a=JSON.stringify({图片主题:'两人并肩站立。',负面提示词:'水印'},null,2),b='{"prompt":"一只猫。","ui":"导航栏"}';
 for(const raw of [a,card(a),'~~~json\n'+a+'\n~~~'])assert.equal(normalize(raw,1),'```image-prompt\n两人并肩站立。\n```');
 assert.equal(draw(a),'正向提示词：两人并肩站立。');
 assert.deepEqual([...normalize(card(a)+'\n'+card(b),2).matchAll(/image-prompt\n(.+)/g)].map(m=>draw(m[1])),['正向提示词：两人并肩站立。','正向提示词：一只猫。']);
 for(const raw of ['{"negative_prompt":"文字"}','{"主题":"断开']){assert.equal(normalize(raw,1),null);assert.equal(draw(raw),'')}
});
test('original scene stays outside the draw payload, custom changes stay in their own card',()=>{
 const normalize=helper(),draw=new Function(c.slice(c.indexOf('function imagePromptLabel('),c.indexOf('function isDirectVideoRequest('))+'return imageDrawingPayload;')();
 const card=(i,desc,prompt)=>'### 图片 '+i+'\n**图片内容：**'+desc+'\n\n~~~image-prompt\n'+prompt+'\n~~~';
 const a='左侧人物穿白色外套，右手撑红伞。', b='蓝色水杯摆在桌上。';
 const x='水彩插画，左侧人物身穿白色外套，右手撑黄色雨伞，远处灰墙，柔和侧光。', y='水彩插画，木桌中央放着蓝色陶瓷杯，窗外晨光照亮杯沿。';
 const out=normalize(card(1,a,x)+'\n'+card(2,b,y),2,true);
 assert.ok(out.indexOf(a)<out.indexOf(x)&&out.indexOf(x)<out.indexOf(b)&&out.indexOf(b)<out.indexOf(y));
 assert.deepEqual([...out.matchAll(/image-prompt\n(.+)/g)].map(m=>draw(m[1])),[x,y].map(v=>'正向提示词：'+v));
 assert.match(normalize(card(1,a,'黄伞'),1,true),/红伞。[^]*image-prompt\n黄伞/);
 assert.ok(normalize(card(1,a,x)+'\n'+card(2,'',y),2,true).includes(y));
 assert.equal(normalize(JSON.stringify({图片内容:a,prompt:x}),1,true),normalize(card(1,a,x),1,true));
});
test('completed live recognition without a separate label does not trigger provider retries',()=>{
 const normalize=helper(),scene='白色外套的人站在木门前，右手举着红伞，侧面光照亮伞柄。';
 for(const raw of [scene,'图片内容：'+scene,'~~~image-prompt\n'+scene+'\n~~~','图片内容：'+scene+'\n正向提示词：红伞']){
  assert.equal(normalize(raw,1,true),'```image-prompt\n'+scene+'\n```');
 }
 assert.equal(normalize(scene,2,true),null);
});
