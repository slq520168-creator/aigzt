const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const client=fs.readFileSync("standalone/client.js","utf8"),html=fs.readFileSync("standalone/index.html","utf8");
const source=client.slice(client.indexOf("const PRODUCT_IMAGE_TEMPLATES"),client.indexOf("function renderAttachments"));
function setup({mode="auto",text="",attachments=[],user={id:"member"}}={}){
 const el=()=>({value:"",hidden:false,disabled:false,handlers:{},addEventListener(name,fn){this.handlers[name]=fn},focus(){},click(){this.clicked=true},dispatchEvent(){}});
 const ids=Object.fromEntries(["imageTemplates","imageTemplatePhoto","prompt","imageTemplateList","imageTemplateSwitch"].map(id=>[id,el()]));
 const buttons=[{...el(),dataset:{imageTemplate:"white"}},{...el(),dataset:{imageTemplate:"studio"}},{...el(),dataset:{imageTemplate:"cover"}}];
 ids.imageTemplateList.querySelectorAll=()=>buttons;ids.imageTemplateList.querySelector=()=>buttons[0];ids.prompt.value=text;
 const requests=[],shown=[],errors=[];
 const context={S:{user,attachments:attachments.slice()},selectedChatMode:mode,chatOpenLoading:false,chatOpenEpoch:1,Event,
  $:id=>ids[id],show:id=>shown.push(id),hide(){},flashError:text=>errors.push(text),
  switchChatMode:x=>context.selectedChatMode=x,setComposerMode:x=>context.S.composerMode=x,
  chatVideoFile:()=>false,chatVideoCaption:()=>false,
  uploadSelected:async()=>context.S.attachments.push({type:"image/png"}),
  sendMessage:()=>requests.push({prompt:ids.prompt.value,mode:context.S.composerMode,route:context.selectedChatMode})};
 vm.runInNewContext(source+"\nwireProductImageTemplates(()=>{});",context);
 return {context,ids,buttons,requests,shown,errors};
}
test("three visibly different templates produce distinct reference-edit prompts",()=>{
 const {context}=setup();
 const keys=[...html.matchAll(/data-image-template="([^"]+)"/g)].map(m=>m[1]);
 const prompts=keys.map(k=>context.productImageTemplatePrompt(k));
 assert.equal(new Set(prompts).size,3);
 for(const prompt of prompts){assert.match(prompt,/商品照片/);assert.match(prompt,/保留商品原有外形/);}
 assert.equal(context.productImageTemplatePrompt("constructor"),"");
});
test("selecting a photo sends one auto-mode edit, not a personal request",async()=>{
 const {ids,buttons,requests}=setup();
 ids.imageTemplates.handlers.click();buttons[0].handlers.click();
 assert.equal(ids.imageTemplatePhoto.clicked,true);
 assert.equal(requests.length,0);
 ids.imageTemplatePhoto.files=[{type:"image/png"}];
 await ids.imageTemplatePhoto.handlers.change();
 assert.equal(requests.length,1);
 assert.equal(requests[0].route,"auto");
 assert.equal(requests[0].mode,"image");
 await ids.imageTemplatePhoto.handlers.change();
 assert.equal(requests.length,1);
});
test("existing photo is reused; unsent text is not overwritten",()=>{
 const ready=setup({attachments:[{type:"image/jpeg"}]});
 ready.ids.imageTemplates.handlers.click();ready.buttons[1].handlers.click();
 assert.equal(ready.requests.length,1);
 assert.equal(ready.ids.imageTemplatePhoto.clicked,undefined);
 const dirty=setup({text:"原草稿"});
 dirty.ids.imageTemplates.handlers.click();dirty.buttons[0].handlers.click();
 assert.equal(dirty.ids.prompt.value,"原草稿");
 assert.equal(dirty.requests.length,0);
 assert.equal(dirty.errors.length,1);
});
test("personal mode requires an explicit switch, and stale selection never generates",async()=>{
 const r=setup({mode:"personal"});
 r.ids.imageTemplates.handlers.click();
 assert.equal(r.buttons[0].disabled,true);
 r.buttons[0].handlers.click();
 assert.equal(r.ids.imageTemplatePhoto.clicked,undefined);
 r.ids.imageTemplateSwitch.handlers.click();r.buttons[0].handlers.click();
 r.context.chatOpenEpoch++;
 r.ids.imageTemplatePhoto.files=[{type:"image/png"}];
 await r.ids.imageTemplatePhoto.handlers.change();
 assert.equal(r.requests.length,0);
});
test("failed uploads never generate",async()=>{
 const r=setup();
 r.context.uploadSelected=async()=>{};
 r.ids.imageTemplates.handlers.click();r.buttons[2].handlers.click();
 r.ids.imageTemplatePhoto.files=[{type:"image/png"}];
 await r.ids.imageTemplatePhoto.handlers.change();
 assert.equal(r.requests.length,0);
});
