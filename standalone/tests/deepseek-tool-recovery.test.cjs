const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const w=fs.readFileSync(path.join(__dirname,"..","worker.js"),"utf8");
const block=w.slice(w.indexOf("/* DeepSeek work tools in the existing chat;"),w.indexOf("async function chat(req,env,user"));
const api=new Function("workError","crypto",block+";return {deepDefs,deepParseTextCalls,deepReadCallKey};")(m=>Error(m),require("node:crypto").webcrypto);
const defs=api.deepDefs({repo:{ciphertext:"token"},links:[{kind:"supabase"}]});
test("single and double pipe DSML variants recover only scoped reads",()=>{
 for(const pipe of ["｜","｜｜","|","||"]){
  const tag=(n,close="")=>"<"+close+pipe+"DSML"+pipe+n;
  const raw=tag("function_calls")+">"+tag("invoke")+' name="repo_tree">'+tag("parameter")+' name="path" string="true">'+tag("parameter","/")+">"+tag("invoke","/")+">"+tag("function_calls","/")+">";
  const out=api.deepParseTextCalls(raw,defs);
  assert.equal(out.calls[0].function.name,"repo_tree");assert.deepEqual(JSON.parse(out.calls[0].function.arguments),{path:""});
 }
});
test("malformed or write text never executes",()=>{
 assert.equal(api.deepParseTextCalls("<｜DSML｜function_calls>",defs).invalid,true);
 assert.equal(api.deepParseTextCalls('<DSML_calls><DSML_invoke name="repo_deploy_plan"><DSML_parameter name="workflow_id" string="false">1</DSML_parameter></DSML_invoke></DSML_calls>',defs).invalid,true);
 assert.equal(api.deepParseTextCalls('<DSML_calls><DSML_invoke name="repo_tree"><DSML_parameter name="path" string="true"></DSML_parameter></DSML_invoke></DSML_calls> extra',defs).invalid,true);
});
test("dedup keys are stable and exclude mutations",()=>{
 assert.equal(api.deepReadCallKey("repo_read",{path:"a",start:1,end:5}),api.deepReadCallKey("repo_read",{end:5,start:1,path:"a"}));
 assert.equal(api.deepReadCallKey("repo_commit_plan",{}),null);
 assert.equal(api.deepReadCallKey("database_query",{write:true}),null);
 assert.match(w,/formatRepairs>=2/);assert.match(w,/completedReads\.has\(readKey\)/);assert.match(w,/ctx\.repoHead\?\?=await deepHead/);
});
