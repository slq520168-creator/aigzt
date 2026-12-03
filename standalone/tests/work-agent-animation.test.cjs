const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const file=fs.readFileSync(path.join(__dirname,"../client.js"),"utf8");
function fixture(){
 class Element{
  constructor(kind,cls=""){this.kind=kind;this.className=cls;this.children=[];this.dataset={};this.attrs={};this.parent=null;this.isConnected=true;this.hidden=false}
  setAttribute(key,value){this.attrs[key]=value}
  append(child){child.parent=this;this.children.push(child)}
  after(child){child.parent=this.parent;this.parent.children.splice(this.parent.children.indexOf(this)+1,0,child)}
  remove(){if(this.parent){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null}}
  querySelector(selector){const cls=selector.split(".").at(-1);return this.children.find(c=>c.className.split(" ").includes(cls))||null}
 }
 const top=new Element("span"),conversation=new Element("div"),elements={workAgentTop:top,conversation};
 const bindings={mode:"personal",epoch:0,S:{user:{id:"account"},model:"deepseek-chat",provider:"deepseek",composerMode:"text",freeToolsMode:false},chatTools:{agent:""}};
 const block=file.match(/\/\* Work animation controller \*\/([\s\S]*?)\/\* End work animation controller \*\//)?.[1];
 assert.ok(block,"animation controller implemented");
 const runtime=new Function("$","node","makeAssistantPortrait","setPortraitState","bindings",`
  const S=bindings.S,chatTools=bindings.chatTools;
  let selectedChatMode=bindings.mode,chatOpenEpoch=bindings.epoch;
  ${block}
  return {workStageFromActivity,startWorkAnimation,updateWorkAnimation,stopWorkAnimation,syncWorkAnimation,
   changeMode(mode){selectedChatMode=mode;syncWorkAnimation()},advanceChat(){++chatOpenEpoch;syncWorkAnimation()}};
 `)(id=>elements[id],(tag,cls)=>new Element(tag,cls),()=>new Element("span","avatar-ai"),(row,state)=>{row.querySelector(".avatar-ai").dataset.state=state},bindings);
 const row=()=>{const e=new Element("div");e.append(new Element("span","avatar-ai"));e.append(new Element("div","bubble"));return e};
 return {runtime,top,conversation,bindings,row};
}
test("real reported activity maps to distinct stage, never synthesizes stages on heartbeat",()=>{
 const {runtime:r}=fixture();
 for(const operation of ["read","edit","check","organize","test","deploy"])assert.equal(r.workStageFromActivity({stage:"tool",operation}),operation);
 assert.equal(r.workStageFromActivity({stage:"tool",operation:"unknown"}),"tools");
 assert.equal(r.workStageFromActivity({stage:"model"}),"thinking");
 assert.equal(r.workStageFromActivity({stage:"save-reply"}),"organize");
 assert.equal(r.workStageFromActivity({stage:"output"}),"reply");
 for(const stage of ["heartbeat","save-input","attachments","prepare","context","recover",undefined])assert.equal(r.workStageFromActivity({stage}),null,stage);
});
test("personal chat idle portrait is reused; active reply adornment is separate from reply content",()=>{
 const {runtime:r,top,row}=fixture(),current=row();
 r.syncWorkAnimation();assert.equal(top.hidden,false);assert.equal(top.dataset.workStage,"idle");
 const portrait=top.querySelector(".avatar-ai");
 const run=r.startWorkAnimation(current);
 assert.equal(current.dataset.workStage,"thinking");assert.equal(top.querySelector(".avatar-ai"),portrait);
 assert.equal(current.querySelector(".work-agent-reply").attrs["aria-hidden"],"true");
 r.updateWorkAnimation(run,{stage:"tool",operation:"check"});assert.equal(top.dataset.workStage,"check");
 r.updateWorkAnimation(run,{stage:"heartbeat"});assert.equal(current.dataset.workStage,"check");
 r.updateWorkAnimation(run,{stage:"output"});assert.equal(portrait.dataset.state,"speaking");
 r.stopWorkAnimation(run);
 assert.equal(top.dataset.workStage,"idle");assert.equal(portrait.dataset.state,"idle");
 assert.equal(current.querySelector(".work-agent-reply"),null);assert.equal(current.dataset.workStage,undefined);
 assert.equal(current.dataset.workAnimated,"true","ended work row remains non-animated");
 assert.ok(current.querySelector(".bubble"));
});
test("switching modes, chats, models and detaching a row instantly ends activity and rejects late events",()=>{
 const {runtime:r,top,bindings,row}=fixture(),first=row(),second=row();
 const old=r.startWorkAnimation(first),next=r.startWorkAnimation(second);
 r.stopWorkAnimation(old);assert.equal(second.dataset.workStage,"thinking");assert.equal(first.dataset.workStage,undefined);
 r.changeMode("auto");assert.equal(top.hidden,true);assert.equal(second.dataset.workStage,undefined);
 r.changeMode("personal");r.updateWorkAnimation(next,{stage:"tool",operation:"deploy"});assert.equal(top.dataset.workStage,"idle");
 const modelSwitch=r.startWorkAnimation(second);bindings.S.model="deepseek-flash";r.syncWorkAnimation();
 r.updateWorkAnimation(modelSwitch,{stage:"model"});assert.equal(second.dataset.workStage,undefined);
 const chatSwitch=r.startWorkAnimation(second);r.advanceChat();r.updateWorkAnimation(chatSwitch,{stage:"model"});
 assert.equal(second.dataset.workStage,undefined);
 const detached=r.startWorkAnimation(first);first.isConnected=false;r.updateWorkAnimation(detached,{stage:"tool",operation:"read"});
 assert.equal(top.dataset.workStage,"idle");
});
test("work events are consumed by initial requests and continuations, not ordinary replies",()=>{
 const send=file.slice(file.indexOf("async function sendMessage("),file.indexOf("// Keep confirmed failures scoped"));
 const resume=file.slice(file.indexOf("async function continueTextReply("),file.indexOf("// Resolve each turn independently;"));
 assert.match(send,/submittedPayload\.deepWork.*startWorkAnimation\(loading\)/s);
 assert.match(send,/updateWorkAnimation\(workRun,event\)/);
 assert.match(resume,/taskContext.*startWorkAnimation\(row\)/s);
 assert.match(resume,/stopWorkAnimation\(workRun\)/);
});
