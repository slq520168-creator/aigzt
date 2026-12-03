const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../worker.js"),"utf8");
const block=source.slice(source.indexOf("/* DeepSeek work tools in the existing chat;"),source.indexOf("async function chat(req,env,user"));
const head="a".repeat(40),key="test-only",repo={full_name:"owner/project",branch:"main",ciphertext:"test-only"};
const mkEdits=n=>Array.from({length:n},(_,i)=>({path:"src/file-"+i+".txt",old:"",replacement:"text "+i}));
function isolated(read=async()=>({tree:[]})){
 return new Function("workError","workSensitive","githubWorkRead","utf",block+";return {deepEdits,deepDefs};")(message=>Error(message),()=>false,read,s=>Buffer.from(s));
}
test("work commit can prepare more than eight edits in one unchanged-HEAD tree",async()=>{
 const api=isolated(async(name,p,keyArg)=>{assert.equal(name,repo.full_name);assert.equal(p,"/git/trees/"+head+"?recursive=1");assert.equal(keyArg,key);return {tree:[]};});
 const plan=api.deepDefs({repo,links:[]}).find(t=>t.function.name==="repo_commit_plan");
 assert.ok(plan.function.parameters.properties.edits.maxItems>=12);
 const prepared=await api.deepEdits(repo,key,head,mkEdits(12));
 assert.deepEqual(prepared.files.map(x=>[x.path,x.mode,x.content]),mkEdits(12).map(x=>[x.path,"100644",x.replacement]));
});
test("work commit preparation rejects invalid later edits without partial acceptance",async()=>{
 const api=isolated();
 await assert.rejects(api.deepEdits(repo,key,head,[...mkEdits(12),{path:".env",old:"",replacement:"invalid"}]),/路径/);
 await assert.rejects(api.deepEdits(repo,key,head,[...mkEdits(12),mkEdits(1)[0]]),/覆盖/);
});
test("work commit rejects an excessive batch before remote calls",async()=>{
 const api=isolated(async()=>assert.fail("over-limit request should not read GitHub"));
 await assert.rejects(api.deepEdits(repo,key,head,mkEdits(129)),/修改参数无效/);
});
test("work commit byte budget rejects oversized UTF-8 request before reading GitHub",async()=>{
 const api=isolated(async()=>assert.fail("over-limit request should not read GitHub"));
 await assert.rejects(api.deepEdits(repo,key,head,[{path:"src/file.txt",old:"",replacement:"中".repeat(33000)}]),/96 KB/);
});
