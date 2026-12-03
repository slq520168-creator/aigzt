const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const worker=fs.readFileSync(require.resolve("../worker.js"),"utf8");
function section(a,b){const i=worker.indexOf(a),j=worker.indexOf(b,i+1);assert.ok(i>=0&&j>i);return worker.slice(i,j)}
test("GitHub reset payload is bounded and only attached to a GitHub limit",()=>{
 const details=vm.runInNewContext(section("function githubRateDetails","function chatStream")+";githubRateDetails",{});
 const now=1700000000000;
 assert.equal(details({code:"REPO_RATE_LIMIT",retryAt:now+30000},now).retryAt,now+30000);
 for(const err of [{retryAt:now+30000},{code:"REPO_RATE_LIMIT",retryAt:now-1},{code:"REPO_RATE_LIMIT",retryAt:"1700000030000"},{code:"REPO_RATE_LIMIT",retryAt:now+8*86400000}])assert.equal(details(err,now).retryAt,undefined);
});
test("tool stops after a GitHub refusal without requesting subsequent tools or simulating completion",()=>{
 const tools=section("async function deepAgent","async function chat(");
 assert.match(tools,/if\(e\?\.code==="REPO_RATE_LIMIT"\).*repositoryLimited=true;break/);
 assert.match(tools,/if\(checkpointChanged&&onCheckpoint\)await onCheckpoint\(completedReads\);\s*if\(repositoryLimited\)break/);
 const read=section("async function deepRun","async function deepVerifyCommitOnBranch");
 assert.match(read,/if\(e\?\.code==="REPO_RATE_LIMIT"\)throw e;skipped\.push/);
 const entry=section("if(deepCtx||originalDeepTask", "if(continuation.body.length"); // checked via fixed source tokens below
 assert.match(entry,/retrySource==="github"\?githubWorkWaitMessage/);
});
