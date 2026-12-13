const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const js=fs.readFileSync('standalone/client.js','utf8');
const h=new Function(js.slice(js.indexOf('function imagePromptLabel('),js.indexOf('function renderAssistantText('))+'return {normalizePromptSections,imagePromptPayload,imageDrawingPayload,isDirectImageRequest,automaticImagePrompt}')();
test('repairs label-only blocks and keeps the actual prompt copyable',()=>{
 const mark='\x60\x60\x60';const out=h.normalizePromptSections([mark,'人物：美月','中文正向提示词:',mark,'','真实高清摄影','',mark,'English prompt:',mark,'','ultra-realistic photo']).join('\n');
 assert.ok(out.includes(mark+'image-prompt\n真实高清摄影'));assert.ok(out.includes(mark+'image-prompt\nultra-realistic photo'));
 assert.match(js,/b\.closest\("pre"\)\?\.querySelector\("code"\)/);
});
test('old bilingual labels retain only the drawable subject in the visible card and request',()=>{
 const fence='\x60\x60\x60';
 const content=['中文正向提示词：一座森林小屋，暖色光线，电影感构图','负面提示词：模糊、透视错误','视频按钮、字幕、水印'];
 const reply=[fence+'image-prompt',...content,fence];
 assert.deepEqual(h.normalizePromptSections(reply,true),[fence+'image-prompt','一座森林小屋，暖色光线，电影感构图',fence]);
 assert.equal(h.imagePromptPayload(content.join('\n')),'一座森林小屋，暖色光线，电影感构图');
 assert.equal(h.imageDrawingPayload(content.join('\n')),'正向提示词：一座森林小屋，暖色光线，电影感构图');
 assert.equal(h.imageDrawingPayload('负面提示词：水印'),'');
 assert.match(js,/const text=imageDrawingPayload\(event\.currentTarget/);
 assert.match(js,/pre\.prepend\(generate\);renderIcons\(generate\)/);
});
test('explicit image requests route to media and prompt writing stays text',()=>{
 assert.equal(h.isDirectImageRequest('帮我画一张海边照片'),true);
 assert.equal(h.isDirectImageRequest('生成20套人物作图提示词'),false);
 assert.equal(h.isDirectImageRequest('只生成提示词，不直接生成图片'),false);
 assert.equal(h.imagePromptPayload('姓名：美月\n中文正向提示词：高清摄影\nEnglish prompt: photo\n负面提示词：模糊'),'高清摄影');
});

test('image resource questions remain text while genuine creation remains media',()=>{
 for(const p of ["作图最快免费的开源网站","作图免费的平台有哪些","画图工具推荐","绘图最快的开源模型","生成图片免费网站","图片生成平台怎么用","推荐免费作图模型","帮我查找作图网站","作图平台价格","作图软件？","作图最快免费的开源网站？","生成网站代码","生成20套人物作图提示词"]){assert.equal(h.isDirectImageRequest(p),false,p);assert.equal(h.automaticImagePrompt(p),false,p)}
 for(const p of ["帮我画一张海边照片","作图 一个森林里的小屋","绘制一张人物插画","生成一张海边图片","画一个免费网站的首页效果图","生成一张网站宣传海报"])assert.equal(h.isDirectImageRequest(p),true,p);
});

test('ordinary assistant text has an actionable draw entry while existing prompt cards stay separate',()=>{
 const fn=new Function('imagePromptPayload',js.slice(js.indexOf('function replyDrawPrompt('),js.indexOf('function appendMessageCopy('))+';return replyDrawPrompt')(h.imagePromptPayload);
 const row=(kind='',incomplete='0',hasPrompt=false,role='assistant')=>({classList:{contains:x=>x===role},dataset:{messageKind:kind,incomplete},querySelector:()=>hasPrompt?{}:null});
 const description='一座森林小屋，暖色光线，电影感构图';
 assert.equal(fn(row(),description),description);
 assert.equal(fn(row('','0',true),description),'');
 assert.equal(fn(row('image'),description),'');assert.equal(fn(row('','1'),description),'');assert.equal(fn(row('','0',false,'user'),description),'');
 assert.match(js,/messageTool\("image","使用此回复作图",\(\)=>drawFromReply\(row,drawPrompt\)\)/);
 assert.match(js,/drawFromReply\(event.currentTarget.closest\("\.message"\),text\)/);
});
