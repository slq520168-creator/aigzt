const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../client.js"),"utf8");
function helpers(){
 const code=source.match(/\/\* OpenRouter work handoff UI \*\/([\s\S]*?)\/\* End OpenRouter work handoff UI \*\//)?.[1];
 return new Function(code+";return {workHandoffRequest,workConnectedHandoffOptions,workConnectedHandoffRequest,workContinuationSameLane,workConnectedHandoffDisclosure};")();
}
const privateTask={scope:{model:"deepseek-chat",repo:{id:"priv",private:1},links:[]}},publicTask={...privateTask,portableReadOnly:true,scope:{...privateTask.scope,repo:{id:"pub"}}};
const verified={verified:true,consent:true},context={personalView:true,incomplete:true,providers:{groq:verified,openai:verified}};
test("authorized private repository task offers only supported, authorized connected options, not the free lane",()=>{
 const h=helpers(), options=h.workConnectedHandoffOptions(privateTask,context);
 assert.deepEqual(options.map(x=>[x.provider,x.model]),[["groq","openai/gpt-oss-20b"],["groq","openai/gpt-oss-120b"],["openai","gpt-4.1-mini"],["groq","qwen/qwen3.8-27b"],["groq","llama-3.3-70b-versatile"],["groq","llama-3.1-8b-instant"],["openai","gpt-4.1"],["openai","gpt-4o"],["openai","gpt-4o-mini"],["groq","minimaxai/minimax-m2.7"],["groq","meta-models/muse-spark-open"]]);
 assert.equal(h.workHandoffRequest(privateTask,{...context,verified:true}),null);
 assert.equal(h.workHandoffRequest(publicTask,{...context,verified:true}).allowPaid,false);
 const route=h.workConnectedHandoffRequest(privateTask,context,options[2].id);
 assert.deepEqual(route,{provider:"openai",model:"gpt-4.1-mini",allowPaid:true,deepWork:{consent:true,autoRepo:true,links:[],handoff:"connected-work"}});
 assert.equal(h.workConnectedHandoffRequest(privateTask,context,"openai:unverified-model"),null);
});
test("connected handoff requires existing verified and consented account plus intact scoped repository",()=>{
 const h=helpers();
 for(const c of [{...context,personalView:false},{...context,incomplete:false},{...context,providers:{openai:{verified:true,consent:false}}},{...context,providers:{groq:{verified:false,consent:true},openai:{verified:true,consent:1}}}])assert.deepEqual(h.workConnectedHandoffOptions(privateTask,c),[]);
 for(const broken of [null,{scope:{...privateTask.scope,repo:null}},{scope:{...privateTask.scope,links:[{id:"db"}]}},{scope:{...privateTask.scope,repo:null,repos:Array.from({length:5},(_,i)=>({id:"r"+i}))}}])assert.deepEqual(h.workConnectedHandoffOptions(broken,context),[]);
 assert.equal(h.workConnectedHandoffOptions(privateTask,{...context,providers:{groq:verified}}).length,7);
});
test("uncertain connected receipt cannot cross provider/model, original DeepSeek, or OpenRouter lanes",()=>{
 const h=helpers(),choices=h.workConnectedHandoffOptions(privateTask,context),first=h.workConnectedHandoffRequest(privateTask,context,choices[0].id);
 const pending={...first,chatId:"chat",continueFrom:"message"};
 assert.equal(h.workContinuationSameLane(pending,"chat","message",choices[0].id),true);
 for(const id of [choices[1].id,choices[2].id,false,true])assert.equal(h.workContinuationSameLane(pending,"chat","message",id),false);
 assert.equal(h.workContinuationSameLane(pending,"chat","moved",choices[0].id),false);
});
test("connected disclosure names destination, original/private data, personal charges, no GitHub Token, and separate approval",()=>{
 const h=helpers(),pick=h.workConnectedHandoffOptions(privateTask,context)[2];
 const text=h.workConnectedHandoffDisclosure(pick);
 for(const part of ["OpenAI","原指令","私有","可能扣费","GitHub Token 不发送","单独确认"])assert.ok(text.includes(part),part);
 assert.match(source,/appendConnectedWorkHandoffControls\(line,row,text\)/);
 assert.match(source,/route\.allowPaid===true/);
});
