const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"..","worker.js"),"utf8");
function section(first,last){const a=source.indexOf(first),b=source.indexOf(last,a+first.length);assert.ok(a>=0&&b>a);return source.slice(a,b)}
const blocked=Object.assign(Error("GitHub disabled"),{code:"ROUTE_DISABLED",status:409});
function runtime(allowed=false){const calls=[];const scope={
 workError:(message,status)=>Object.assign(Error(message),{status}),
 requireAdminRoute:async(_,kind,key)=>{calls.push([kind,key]);if(!allowed)throw blocked},
 revealKey:async()=>{calls.push("credential");return "test"},
 githubWorkRead:async()=>{calls.push("github");throw Error("unexpected network")},
 dbGet:async()=>{calls.push("checkpoint or plan");return null},URL, Date, Number, Error,
 };
 vm.runInNewContext(section("async function assertDeepGithub","async function deepRead")+
  section("async function deepLoadCheckpoint","async function deepEdits")+
  section("function deepWorkRetryAt","async function deepAgent")+
  "\nthis.key=deepRepoKey;this.load=deepLoadCheckpoint;this.at=deepWorkRetryAt;this.decorate=deepWorkRateError",scope);
 return {scope,calls};
}
test("disabled GitHub gates both credentials and saved repository checkpoint data",async()=>{
 const {scope,calls}=runtime(),env={AIGZT_ADMIN_ROUTE_CONTROLS:"1"},repo={id:"test",ciphertext:"encrypted"};
 await assert.rejects(scope.key(env,{id:"owner"},repo),e=>e.code==="ROUTE_DISABLED");
 await assert.rejects(scope.load(env,{id:"owner"},"chat","message",{repo,repoHead:"a".repeat(40)},"deepseek-chat"),e=>e.code==="ROUTE_DISABLED");
 assert.deepEqual(calls,[["connector","github"],["connector","github"]]);
});
test("active scoped connections still obtain credentials and check the same user's checkpoint",async()=>{
 const {scope,calls}=runtime(true),env={AIGZT_ADMIN_ROUTE_CONTROLS:"1"},repo={id:"test",ciphertext:"encrypted"};
 assert.equal(await scope.key(env,{id:"owner"},repo),"test");
 assert.deepEqual(Array.from(await scope.load(env,{id:"owner"},"chat","message",{repo,repoHead:"a".repeat(40)},"deepseek-chat")),[]);
 assert.deepEqual(calls,[["connector","github"],"credential",["connector","github"],"checkpoint or plan"]);
});
test("work rate-limit time is based solely on a valid future Retry-After, never billing or guessed quota",()=>{
 const {scope}=runtime(),now=1760000000000;
 for(const value of [null,"0","-2","Infinity","1e2","604801","Thu, 01 Jan 1970 00:00:00 GMT"])assert.equal(scope.at(value,now),null);
 assert.equal(scope.at("45",now),now+45000);
 const next=now+90000;assert.equal(scope.at(new Date(next).toUTCString(),now),next);
 const error=Object.assign(Error("upstream"),{code:"RATE_LIMIT",upstreamStatus:429});
 assert.equal(scope.decorate(error,{headers:{get:()=> "45"}},now).workRetryAt,now+45000);
 const billing=Object.assign(Error("billing"),{code:"BILLING",upstreamStatus:402});
 assert.equal(scope.decorate(billing,{headers:{get:()=> "45"}},now).workRetryAt,undefined);
});
test("cached repo tool and approval replay paths consult disable policy before returning or seeking evidence",()=>{
 const agent=section("async function deepAgent","async function chat(");
 assert.match(agent,/if\(readKey\.startsWith\("repo_"\)\)await assertDeepGithub\(env\);\s+if\(seenReads/);
 const approval=section("async function deepApprove","function deepParseTextCalls(");
 assert.ok(approval.indexOf('await assertDeepGithub(env)')>=0&&approval.indexOf('await assertDeepGithub(env)')<approval.indexOf('if(row.state!=="pending")'));
});
