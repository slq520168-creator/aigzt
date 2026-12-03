const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const worker=fs.readFileSync(require.resolve("../worker.js"),"utf8"),client=fs.readFileSync(require.resolve("../client.js"),"utf8");
function part(s,start,end){const a=s.indexOf(start),b=s.indexOf(end,a+start.length);assert(a>=0&&b>a,`missing ${start}`);return s.slice(a,b)}
const sourceId="cda566a4-1dea-41f1-9d03-19557bde14fc";
function makeServer(overrides={}) {
 const c={DEEP_UUID:/^[a-f0-9-]{36}$/,dbGet:async()=>({iv:"encrypted-iv",ciphertext:"encrypted-key"}),revealKey:async()=>"stored-credential",workError:(s,status=400)=>Object.assign(Error(s),{status}),githubRepoCatalog:async b=>({repos:[{private:true}],nextPage:b.page===1?2:null}),deepGithubAccountName:async()=>"verified-account",...overrides};
 const block=part(worker,"async function repoCatalogForAccount","async function repoConnect");
 return vm.runInNewContext(block+";repoCatalogForAccount",c);
}
test("stored credential never leaves server or crosses AIGZT owners; page one returns the verified GitHub login",async()=>{
 const owner={id:"aigzt-owner"};const calls=[];
 const run=makeServer({
  dbGet:async(_,sql,...bindings)=>{assert.match(sql,/user_id=\? AND id=\?/);assert.deepEqual(bindings,[owner.id,sourceId]);return {iv:"i",ciphertext:"c"}},
  revealKey:async(_,id,scope)=>{assert.equal(id,owner.id);assert.equal(scope,"work-repo:"+sourceId);return "stored"},
  githubRepoCatalog:async b=>{calls.push([b.token,b.page]);return {repos:[],nextPage:b.page===1?2:null};},
 });
 assert.equal((await run({},owner,{savedId:sourceId,page:1})).githubLogin,"verified-account");
 assert.equal((await run({},owner,{savedId:sourceId,page:2})).githubLogin,undefined);
 assert.deepEqual(calls,[["stored",1],["stored",2]]);
});
test("missing or mixed stored authority never resolves another credential or forwards a caller token",async()=>{
 let opened=0;
 const run=makeServer({dbGet:async()=>null,revealKey:async()=>{opened++}});
 await assert.rejects(run({},{id:"another"},{savedId:sourceId,page:1}),e=>e.status===404);
 await assert.rejects(run({},{id:"another"},{savedId:sourceId,token:"external",page:1}),e=>e.status===400);
 assert.equal(opened,0);
});
test("picker derives public namespace without guessing and keeps saved direction and authorization per selected repo",()=>{
 const block=part(client,"function repoCatalogNamespaces","function clearRepoDiscovery");
 const {repoCatalogNamespaces,repositoryNeedsToken}=Function(block+";return {repoCatalogNamespaces,repositoryNeedsToken}")();
 assert.deepEqual(repoCatalogNamespaces([{full_name:"known/project"}],[]),["known"]);
 assert.deepEqual(repoCatalogNamespaces([{full_name:"known/project"},{full_name:"other/project"}],[]),[]);
 assert.deepEqual(repoCatalogNamespaces([],["Alice","alice","bob"]),["alice","bob"]);
 assert.equal(repositoryNeedsToken({private:true}),true);
 assert.equal(repositoryNeedsToken({private:1,has_token:1}),false);
 assert.equal(repositoryNeedsToken({private:false}),false);
 const picker=part(client,"function renderRepositoryPicker","function renderChatTools");
 assert.doesNotMatch(picker,/GitHub 用户名|chatRepoCatalogUsername|www\.github/);
 assert.match(picker,/type="submit"/);
});
