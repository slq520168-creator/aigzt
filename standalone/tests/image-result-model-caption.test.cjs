const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const {File}=require("node:buffer");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8");
const slice=(source,a,b)=>{
 const start=source.indexOf(a),end=source.indexOf(b,start);
 assert(start>=0&&end>start);
 return source.slice(start,end);
};
const make=(text="")=>({textContent:text,dataset:{}});
test("image task receipt identifies the successful stage, using the stored ordering",()=>{
 const fn=vm.runInNewContext(slice(w,"const IMAGE_STAGES_V10=","function imageSpaceNextAfterQuota")+slice(w,"const IMAGE_RESULT_MODELS=","async function recordImageAttempt")+";imageResultModel",{AGNES_IMAGE_MODEL:"Agnes"});
 assert.deepEqual([0,1,2].map(stage=>fn({v:11,drawOrder:"auto-no-vexa",stage})),["Z-Image-Turbo","Krea-2","Krea-2-Turbo"]);
 assert.deepEqual([0,1,2,3].map(stage=>fn({v:11,drawOrder:"standalone-no-vexa",stage})),["Z-Image-Turbo","Krea-2-Turbo","GLM Image","Krea-2"]);
 assert.equal(fn({v:14,stage:0}),"Qwen Image Edit 2511");
 assert.equal(fn({v:13}),"SDXL-Flash");
 assert.equal(fn({v:11,drawOrder:"auto-no-vexa",stage:99}),"");
 assert.match(slice(w,"async function imageTransientComplete","async function imageV4Complete"),/model:imageResultModel\(ref\)/);
});
test("caption uses a single short name from the result and survives image caching",()=>{
 const {showImageModel,imageBlobWithModel,cachedImageModel}=vm.runInNewContext(slice(c,"function imageModelShortName","function renderDeviceMedia")+";({showImageModel,imageBlobWithModel,cachedImageModel})",{Blob,File,node:(_tag,_class,text)=>make(text)});
 const bubble=make(),legacy=new Blob(["image"],{type:"image/png"});
 showImageModel(bubble,"Tongyi-MAI/Z-Image-Turbo");
 assert.equal(bubble.dataset.imageModel,"Z-Image-Turbo");
 const bound=imageBlobWithModel(legacy,"Krea-2-Turbo");
 assert.equal(bound.type,legacy.type);
 assert.equal(bound.size,legacy.size);
 assert.equal(cachedImageModel(bound),"Krea-2-Turbo");
 assert.equal(cachedImageModel(legacy),"");
 showImageModel(bubble,cachedImageModel(bound));
 assert.equal(bubble.dataset.imageModel,"Krea-2-Turbo");
 showImageModel(bubble,"免费作图");
 assert.equal(bubble.dataset.imageModel,undefined);
});
test("successful chat image has one row with actions, model, and time but no generic More popup",()=>{
 const makeNode=(tag,cls,text)=>({tag,cls,text,dataset:{},children:[],append(...children){this.children.push(...children)}});
 const bubble={dataset:{imageModel:"Z-Image-Turbo"}},image={closest:()=>bubble},rows=[];
 const row={dataset:{usedModel:"免费作图",createdAt:Date.UTC(2026,11,15,18,39)},classList:{contains:key=>key!=="user"},contains:()=>false,querySelector:key=>key==="img.chat-generated-image"?image:null,append(...items){rows.push(...items)}};
 const render=vm.runInNewContext(slice(c,"function appendMessageTime","// Fold presentation only")+";appendMessageCopy",{node:makeNode,messageReader:null,activeMessageMore:null,messageTool:icon=>makeNode("button",icon),messageTranslationSource:()=>"",replyDrawPrompt:()=>"",retiredImageMessage:()=>false,MESSAGE_READ_ALOUD_ENABLED:false});
 render(row,"");
 assert.equal(rows.length,1);
 assert.equal(rows[0].cls,"message-copy-bar image-result-bar");
 assert.deepEqual(rows[0].children.map(el=>el.cls),["share","download","refresh-cw","image-model-caption","message-time"]);
 assert.equal(rows[0].children[3].text,"Z-Image-Turbo");
 assert.equal(rows[0].children[4].text,"02:39");
});
