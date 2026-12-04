const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const read=n=>fs.readFileSync(require("node:path").join(__dirname,"..",n),"utf8");
const client=read("client.js"),worker=read("worker.js");
const slice=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
class Element {
 constructor(tag,cls,text=""){this.tagName=tag;this.className=cls;this.textContent=text;this.children=[];this.dataset={};this.isConnected=true;const classes=new Set();this.classList={add:v=>classes.add(v),remove:v=>classes.delete(v),contains:v=>classes.has(v)};}
 setAttribute(){}
 get firstChild(){return this.children[0]||null}
 get nextSibling(){return this.parentElement?.children[this.parentElement.children.indexOf(this)+1]||null}
 append(...args){for(const a of args)this.insertBefore(a,null)}
 insertBefore(a,b){if(a===b)return;a.remove();this.children.splice(b===null?this.children.length:this.children.indexOf(b),0,a);a.parentElement=this}
 replaceChildren(...args){for(const a of [...this.children])a.remove();this.append(...args)}
 replaceWith(a){this.parentElement.insertBefore(a,this);this.remove()}
 remove(){if(!this.parentElement)return;const p=this.parentElement;p.children.splice(p.children.indexOf(this),1);this.parentElement=null}
}
const event=(id,type,text,at=1)=>({id,type,text,at,detail:"",files:[]});
function fixture(states){
 const S={user:{id:"a"},chatId:"chat-a"},timers=new Map(),callbacks=[],requests=[];
 let n=0;
 const target=()=>{const m=new Map();return {addEventListener:(k,f)=>{if(!m.has(k))m.set(k,new Set());m.get(k).add(f)},removeEventListener:(k,f)=>m.get(k)?.delete(f),fire:k=>{for(const f of m.get(k)||[])f()}}};
 const document={hidden:false,...target()},window=target(),navigator={onLine:true};
 class Observer{constructor(callback){this.callback=callback;this.active=true;callbacks.push(this)}observe(){}disconnect(){this.active=false}}
 const api=async(path)=>{requests.push(path);if(path.startsWith("/api/work/task"))return {task:{state:"已提交",remote_id:"official-1",url:"https://manus.im/app/official-1"}};if(path==="/api/work/status"){const next=states.shift();if(next instanceof Error)throw next;return next}throw Error("unexpected "+path)};
 const source=slice(client,"const activeChatAgentCards","function showAttachMenu");
 const f=new Function("S","node","toolButton","IntersectionObserver","document","window","navigator","api","setTimeout","clearTimeout","humanError",source+"return {renderChatAgentTask,disposeChatAgentCards}")(
  S,(...a)=>new Element(...a),(text)=>new Element("button","",text),Observer,document,window,navigator,api,
  (cb,ms)=>{timers.set(++n,{cb,ms});return n},i=>timers.delete(i),e=>e.message);
 const flush=()=>new Promise(r=>setImmediate(r));
 return {...f,S,callbacks,requests,document,timers,flush,async visible(i=0){callbacks[i].callback([{isIntersecting:true}]);await flush()},async next(){const [id,t]=timers.entries().next().value;timers.delete(id);t.cb();await flush()}};
}
test("official updates appear without clicking, completed operations fold, IDs merge and sync stops when done",async()=>{
 const first={...event("tool-1","tool_used","读文件"),status:"running",detail:"README.md"};
 const f=fixture([{state:"running",events:[first]},{state:"后台工作仍在运行",events:[{...first,status:"success"},event("r","assistant_message","初步回复",2)]},{state:"stopped",stopReason:"finish",events:[event("r","assistant_message","最终回复",2)]}]);
 const bubble=new Element("div","bubble");f.renderChatAgentTask(bubble,"task");const [status,timeline,result,menu]=bubble.children;
 assert.equal(f.requests.length,0);assert.equal(timeline.open,undefined);
 await f.visible();assert.equal(f.requests.length,2);assert.equal(timeline.hidden,false);assert.match(status.textContent,/执行中/);
 assert.equal(menu.children[0].textContent,"任务操作");assert.doesNotMatch(client.slice(client.indexOf("function renderChatAgentTask")),/刷新进度/);
 await f.next();assert.equal(timeline.children[1].children.length,1);assert.equal(timeline.children[1].firstChild.children[0].textContent," · 成功");assert.match(status.textContent,/后台工作仍在运行/);
 await f.next();assert.equal(result.children.length,1);assert.equal(result.firstChild.textContent,"最终回复");assert.match(status.textContent,/已完成/);assert.equal(f.timers.size,0);
});
test("only the newest continuation syncs, hidden tabs pause and another chat cannot resume sync",async()=>{
 const f=fixture([{state:"running",events:[]},{state:"running",events:[]}]);
 const old=new Element("div","bubble"),next=new Element("div","bubble"),row=new Element("div","message");row.append(old);
 f.renderChatAgentTask(old,"task");f.renderChatAgentTask(next,"task");assert.equal(f.callbacks[0].active,false);assert.equal(row.classList.contains("chat-agent-superseded"),true);
 await f.visible(1);f.document.hidden=true;f.document.fire("visibilitychange");assert.equal(f.requests.length,2);assert.equal(f.timers.size,0);
 f.document.hidden=false;f.document.fire("visibilitychange");await f.flush();assert.equal(f.requests.length,3);
 f.S.chatId="chat-b";await f.next();assert.equal(f.requests.length,3);assert.equal(f.callbacks[1].active,false);
});
test("rate errors retry gradually, revoked access stops and doesn't synthesize progress",async()=>{
 const f=fixture([Object.assign(Error("429"),{code:"RATE_LIMIT"}),Object.assign(Error("重新授权"),{code:"MANUS_AUTH"})]);
 const bubble=new Element("div","bubble");f.renderChatAgentTask(bubble,"task");await f.visible();
 assert.equal(bubble.children[1].hidden,true);assert.match(bubble.firstChild.textContent,/稍后自动重试/);assert.ok([...f.timers.values()][0].ms>=16000);
 await f.next();assert.match(bubble.firstChild.textContent,/重新授权/);assert.equal(f.timers.size,0);
});
test("official event adapter keeps provider IDs, plans, tools and excludes reasoning",()=>{
 const make=new Function(slice(worker,"function manusWorkEvents","function workProgress")+"return manusWorkEvents")();
 const out=make([
  {id:"plan",type:"plan_update",timestamp:1,plan_update:{steps:[{title:"读取文件",status:"doing"}]}},
  {id:"step",type:"new_plan_step",timestamp:2,new_plan_step:{title:"检查配置"}},
  {id:"t",type:"tool_used",timestamp:3,tool_used:{brief:"读取完成",status:"success",description:"README.md"}},
  {id:"private",type:"explanation",timestamp:3,explanation:{content:"not public"}},
 ]);
 assert.deepEqual(out.map(e=>e.id),["plan","step","t"]);
 assert.equal(out[0].detail,"进行中：读取文件");assert.equal(out[1].text,"检查配置");assert.equal(out[2].detail,"README.md");
});
