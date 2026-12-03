const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync(require.resolve("../worker.js"),"utf8");
function area(a,b){const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(j>i&&i>=0);return source.slice(i,j)}
const read=(ctx,overrides={})=>vm.runInNewContext(area("async function deepRun","async function deepVerifyCommitOnBranch")+";deepRun",{
 deepRepoCacheScope:async()=>null,workError:(s,status)=>Object.assign(Error(s),{status}),deepRepoKey:async()=>"test-key",deepHead:async()=>"sha",
 deepPath:p=>p,deepOffset:()=>0,deepTree:async()=>({items:[{path:"README.md",type:"blob"}]}),deepSource:async()=>[],deepReadPage:()=>({text:"read"}),
 deepWorkflowActivity:(repo,workflow)=>"tools",deepTaskActivity:(_,op)=>ctx.push(op),...overrides
});
test("actual repo read emits its operation before reading the tree, denied scope emits none",async()=>{
 const events=[];
 const run=read(events,{deepTree:async()=>{events.push("tree-called");return {items:[{path:"README.md",type:"blob"}]}}});
 await run({},{} ,{repo:{full_name:"sample/a"}},"chat","repo_read",{path:"README.md"},()=>{});
 assert.deepEqual(events,["read","tree-called"]);
 events.length=0;await assert.rejects(run({}, {}, {repo:null},"chat","repo_read",{path:"README.md"},()=>{}),/未授权/);assert.deepEqual(events,[]);
});
test("planning a change only organizes: it does not show a write before approval",async()=>{
 const events=[];
 const run=read(events,{deepEdits:async()=>({preview:"preview"}),deepPlan:async()=>({approvalId:"plan"})});
 await run({}, {}, {repo:{full_name:"sample/a"}},"chat","repo_commit_plan",{head:"sha",message:"note",edits:[]},()=>{});
 assert.deepEqual(events,["organize"]);
});
test("approved edits and deployment signals are attached to real writes; known test workflow dispatch is not invented",()=>{
 const code=area("async function deepApprove","function deepNormalizeToolText");
 assert.match(code,/deepTaskActivity\(onActivity,"edit"\);\s+const tree=await gh/);
 assert.match(code,/deepTaskActivity\(onActivity,"deploy"\);const d=await deepHTTP\(url\+"\/deployments\//);
 const activity=vm.runInNewContext(area("function deepWorkflowActivity","async function deepRun")+";deepWorkflowActivity",{BUILD_JOBS_REPO:"slq520168-creator/aigzt",BUILD_JOBS_WORKFLOW:439841311});
 assert.equal(activity({full_name:"slq520168-creator/aigzt"},439841311),"test");
 assert.equal(activity({full_name:"any/repo"},439841311),"tools");
 assert.equal(activity({full_name:"slq520168-creator/aigzt"},413456),"tools");
});
