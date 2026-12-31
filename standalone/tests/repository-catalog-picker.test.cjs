const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../client.js"),"utf8");
function helpers(){
 const block=source.match(/\/\* Repository discovery helpers \*\/([\s\S]*?)\/\* End repository discovery helpers \*\//)?.[1];
 assert.ok(block,"catalog helpers are not implemented");
 return new Function(block+";return {repoCatalogKey,readRepoCatalogPages,mergeRepoCatalog};")();
}
const repo=(name,branch="main")=>({full_name:name,branch});
test("discovery follows all sequential pages without a first-page cap",async()=>{
 const {readRepoCatalogPages}=helpers(),requests=[],pages=[];
 const result=await readRepoCatalogPages(async body=>{
  requests.push(body);return {repos:[repo("OWNER/repo-"+body.page)],nextPage:body.page<4?body.page+1:null};
 },{username:"OWNER"},()=>true,items=>pages.push(...items));
 assert.equal(result,true);
 assert.deepEqual(requests.map(x=>x.page),[1,2,3,4]);
 assert.ok(requests.every(x=>x.username==="OWNER"&&!("token" in x)));
 assert.equal(pages.length,4);
});
test("changing the account or closing the picker discards in-flight results",async()=>{
 const {readRepoCatalogPages}=helpers();let current=true,reported=false;
 const result=await readRepoCatalogPages(async()=>{
  current=false;return {repos:[repo("owner/stale")],nextPage:2};
 },{token:"test-only-token"},()=>current,()=>{reported=true});
 assert.equal(result,false);assert.equal(reported,false);
});
test("non-contiguous pagination stops instead of repeating or silently truncating",async()=>{
 const {readRepoCatalogPages}=helpers();let calls=0;
 await assert.rejects(readRepoCatalogPages(async()=>{calls++;return {repos:[],nextPage:1}}, {},()=>true,()=>{}),/分页/);
 assert.equal(calls,1);
});
test("connected names and branches are preserved while available duplicates are merged",()=>{
 const {mergeRepoCatalog}=helpers();
 const saved=[{...repo("Owner/Connected"),id:"existing"}];
 const discovered=mergeRepoCatalog(saved,[repo("owner/connected"),repo("OWNER/open")],[repo("owner/open"),repo("owner/private"),repo("owner/connected","dev")]);
 assert.deepEqual(discovered.map(r=>[r.full_name,r.branch,r.authorized]),[
  ["owner/connected","dev",true],["owner/open","main",true],["owner/private","main",true]
 ]);
 assert.equal(saved[0].id,"existing");
});

test("opening or reopening the repository picker never starts upstream catalog discovery; only the explicit button does",()=>{
 const panel=source.slice(source.indexOf("function renderRepositoryPicker("),source.indexOf("function renderChatTools("));
 assert.doesNotMatch(panel,/if\(!d\.phase&&t\.loaded\.repo&&t\.repoCatalogValidated\)start\(\)/);
 assert.match(panel,/toolButton\("读取其他仓库",\(\)=>start\(true\)\)/);
 assert.match(panel,/else if\(repo\.id\)chooseChatRepository\(repo\)/);
});
