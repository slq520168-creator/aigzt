const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../client.js"),"utf8");
function helpers(){
 const code=source.match(/\/\* OpenRouter work handoff UI \*\/([\s\S]*?)\/\* End OpenRouter work handoff UI \*\//)?.[1];
 assert.ok(code);
 return new Function(code+";return {workHandoffPublicTask, workHandoffRequest, workContinuationSameLane};")();
}
const repo={id:"fixture",name:"example/repo",branch:"main"};
const task={portableReadOnly:true,scope:{model:"deepseek-chat",repo,links:[]}};
const context={personalView:true,verified:true,incomplete:true};
test("explicit handoff only offers the fixed zero-cost OpenRouter route, with no links",()=>{
 const {workHandoffRequest:request}=helpers();
 assert.deepEqual(request(task,context),{provider:"openrouter",model:"particle-ai/particle-1:free",allowPaid:false,deepWork:{consent:true,autoRepo:true,links:[],handoff:"openrouter-free"}});
 for(const options of [{verified:false},{personalView:false},{incomplete:false}])assert.equal(request(task,{...context,...options}),null);
});
test("untrusted, hidden, linked, empty, private or staged-write tasks cannot offer handoff",()=>{
 const {workHandoffPublicTask:qualify}=helpers();
 for(const candidate of [null,{...task,portableReadOnly:1},{...task,portableReadOnly:false},{...task,pendingPlan:true},{...task,scope:{...task.scope,links:[{id:"db"}]}},{...task,scope:{...task.scope,repo:null}},{...task,scope:{...task.scope,repo:{...repo,private:true}}},{...task,scope:{...task.scope,repo:{...repo,has_token:1}}}])assert.equal(qualify(candidate),false);
 assert.equal(qualify(task),true);
 assert.equal(qualify({...task,scope:{...task.scope,repo:null,repos:[repo,{...repo,id:"other",name:"example/other"}]}}),true);
});
test("original continuation and OpenRouter actions cannot exchange bound receipts",()=>{
 const {workContinuationSameLane:same}=helpers(),handoff={deepWork:{handoff:"openrouter-free"},chatId:"chat",continueFrom:"message"},standard={...handoff,deepWork:{consent:true}};
 assert.equal(same(null,"chat","message",false),true);
 assert.equal(same(handoff,"chat","message",true),true);
 assert.equal(same(handoff,"chat","message",false),false);
 assert.equal(same(standard,"chat","message",true),false);
 assert.equal(same(standard,"other","message",false),false);
});
test("the existing incomplete row has visible disclosure and an explicit consent action only",()=>{
 const ui=source.slice(source.indexOf("function appendWorkHandoffControls("),source.indexOf("function syncWorkHandoffActions("));
 assert.match(source,/WORK_HANDOFF_DISCLOSURE="原指令和公开仓库证据将发送给 OpenRouter/);
 assert.match(ui,/WORK_HANDOFF_DISCLOSURE/);
 assert.match(ui,/同意免费接替/);
 assert.match(ui,/aria-describedby/);
 assert.match(source,/appendWorkHandoffControls\(line,row,text\)/);
 assert.doesNotMatch(ui,/\bconfirm\(|\.showModal\(|\bfetch\(|\bapi\(/);
});
