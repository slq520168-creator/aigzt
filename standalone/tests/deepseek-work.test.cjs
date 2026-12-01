const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8"),w=read("worker.js"),c=read("client.js"),h=read("index.html");
test("DeepSeek Agent tool definitions and scoped resources",()=>{
 const block=w.slice(w.indexOf("/* DeepSeek work tools in the existing chat;"),w.indexOf("async function chat(req,env,user"));
 const api=new Function("workError",block+";return {deepScope,deepPath,deepDefs};")(m=>Error(m));
 assert.equal(api.deepScope("supabase","abcdefghijklmnopqrst"),"abcdefghijklmnopqrst");
 for(const p of ["../a",".env","a/private.key","a/../b"])assert.throws(()=>api.deepPath(p));
 assert.throws(()=>api.deepScope("worker","invalid"));
 const names=api.deepDefs({repo:{ciphertext:"token"},links:[{kind:"supabase"},{kind:"pages"}]}).map(x=>x.function.name);
 for(const n of ["repo_tree","repo_read","repo_commit_plan","repo_workflows","repo_deploy_plan","database_query","deployment_status","pages_deploy_plan"])assert.ok(names.includes(n),n);
 assert.ok(!api.deepDefs({repo:{ciphertext:""},links:[]}).some(x=>x.function.name==="repo_commit_plan"));
});
test("DeepSeek personal mode and execution protocol",()=>{
 assert.match(w,/provider!=="deepseek"\|\|b.chatMode!=="personal"/);
 assert.match(w,/https:\/\/api.deepseek.com\/chat\/completions/);
 assert.match(w,/tool_call_id:t.id/);assert.match(w,/reasoning_content:msg.reasoning_content/);
 assert.match(w,/database\/query\/read-only/);assert.match(w,/state='executing' WHERE user_id=\? AND id=\? AND state='pending'/);
 assert.match(c,/renderDeepTools\(root\)/);assert.match(c,/deepWork:\{consent:true,links:/);
 assert.ok(h.includes(w.match(/const ASSET_VERSION="([^"]+)"/)[1]));assert.doesNotThrow(()=>new Function(c));assert.doesNotThrow(()=>new Function(w.replace("export default {","return {")));
});

test("DeepSeek work scope isolates independent requests and binds explicit continuations",()=>{
 const block=w.slice(w.indexOf("/* DeepSeek work tools in the existing chat;"),w.indexOf("async function chat(req,env,user"));
 const api=new Function("workError","chatOutputBudget",block+";return {deepTaskScope,deepTaskMatches,deepTaskHistory,deepToolOutputBudget};")(m=>Error(m),(_p,_m,l)=>l==="long"?65536:4096);
 const a={repo:{id:"a",full_name:"owner/aigzt",branch:"main",updated_at:1},links:[]},b={repo:{id:"b",full_name:"owner/canyin",branch:"main",updated_at:1},links:[]};
 const task={scope:api.deepTaskScope(a,"deepseek-flash")};
 assert.ok(api.deepTaskMatches(task,a,"deepseek-flash"));
 assert.ok(!api.deepTaskMatches(task,b,"deepseek-flash"));
 assert.ok(!api.deepTaskMatches(task,{...a,repo:{...a.repo,updated_at:2}},"deepseek-flash"));
 assert.ok(!api.deepTaskMatches(task,a,"deepseek-v4-pro"));
 assert.deepEqual(api.deepTaskHistory("检查餐饮仓库"),[{role:"user",body:"检查餐饮仓库",fullContext:true}]);
 assert.deepEqual(api.deepTaskHistory("继续","原任务","原回复").map(x=>x.body),["原任务","原回复","继续"]);
 assert.equal(api.deepToolOutputBudget("deepseek-flash","long"),32768);
 assert.equal(api.deepToolOutputBudget("deepseek-flash","standard"),8192);
 assert.ok(w.includes("if(!deepCtx&&preference?.memory_enabled!==0)"));
 assert.ok(w.includes("deepTaskMatches(originalDeepTask,deepCtx,model)"));
 assert.ok(c.includes("continueFrom:row.dataset.messageId"));
 assert.ok(c.includes("deepWork:{consent:true,links:[...chatTools.linkIds]}"));
 assert.ok(!c.includes('$("prompt").value="继续上一轮工具任务'));
});

test("DeepSeek review pagination handles long lines and checkpoint evidence",()=>{
 const block=w.slice(w.indexOf("/* DeepSeek work tools in the existing chat;"),w.indexOf("async function chat(req,env,user"));
 const api=new Function("workError","workSensitive",block+";return {deepReadPage,deepSearchPage,deepCheckpointEntries,deepTextCandidate,deepDefs};")(m=>Error(m),()=>false);
 const lines=["a".repeat(70000),"second"],first=api.deepReadPage(lines,1,2),second=api.deepReadPage(lines,first.next.start,first.next.end,first.next.column);
 assert.equal(first.next.start,1);assert.ok(second.next.column>first.next.column);
 const hits=api.deepSearchPage(Array(35).fill("find this"),"find",0);assert.equal(hits.hits.length,24);assert.equal(hits.nextOffset,24);
 assert.equal(api.deepSearchPage(Array(35).fill("find this"),"find",24).hits.length,11);
 assert.ok(api.deepTextCandidate("supabase/migrations/example.sql"));
 assert.deepEqual(api.deepCheckpointEntries(new Map([["repo_read:test","data"],["database_query:test","private result"]])),[["repo_read:test","data"]]);
 assert.ok(api.deepDefs({repo:{},links:[]}).find(x=>x.function.name==="repo_search").function.parameters.properties.offset);
 assert.ok(w.includes('completedReads=new Map(ctx.resumeReads||[])'));assert.ok(w.includes('failedReads.has(readKey)'));
 assert.ok(w.includes('DEEP_REVIEW_FILE_BYTES=8*1024*1024'));assert.ok(w.includes('maxRounds=30,maxCalls=96'));
});
