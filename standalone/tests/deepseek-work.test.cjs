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
