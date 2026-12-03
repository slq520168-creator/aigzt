const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../client.js"),"utf8");
function helpers(){
 const code=source.match(/\/\* Repository discovery helpers \*\/([\s\S]*?)\/\* End repository discovery helpers \*\//)?.[1];
 return new Function(code+";return {saveRepoCatalogMemory,readRepoCatalogMemory,clearRepoCatalogMemory,newRepoCatalogScan,readRepoCatalogSources};")();
}
const stamp=1760000000000;
const repo=(name,privateRepo=false)=>({id:name,full_name:"example/"+name,branch:"main",url:"https://github.com/example/"+name,private:privateRepo,has_token:privateRepo?1:0,updated_at:stamp,token:"never-cache-me"});
const saved=[repo("connected",true)],publicRows=[repo("public")],authorizedRows=[repo("private",true)];
const snapshot={publicRows,authorizedRows};
function record(h,owner="a",savedRows=saved){
 const scan=h.newRepoCatalogScan(savedRows);scan.verified.add("example");scan.publicLogins.add("example");
 for(const s of scan.sources)s.page=null;
 h.saveRepoCatalogMemory(owner,savedRows,snapshot,scan,stamp);
}
test("catalog memory is owner/revision-scoped and excludes token and authorization internals",()=>{
 const h=helpers();
 record(h);
 const remembered=h.readRepoCatalogMemory("a",saved,stamp+100);
 assert.equal(remembered.public.rows[0].full_name,"example/public");
 assert.equal(remembered.authorized.rows[0].full_name,"example/private");
 assert.doesNotMatch(JSON.stringify(remembered),/never-cache-me|ciphertext|has_token/);
 assert.equal(h.readRepoCatalogMemory("b",saved,stamp+100),null);
 assert.equal(h.readRepoCatalogMemory("a",saved,stamp+100),null);
 record(h);
 assert.equal(h.readRepoCatalogMemory("a",[{...saved[0],updated_at:stamp+1}],stamp+100),null);
 assert.equal(h.readRepoCatalogMemory("a",saved,stamp+100),null);
});
test("private memory expires sooner and expired data is not served or age-extended",()=>{
 const h=helpers();record(h);
 let remembered=h.readRepoCatalogMemory("a",saved,stamp+29999);assert.ok(remembered.authorized&&remembered.public);
 const restored=h.newRepoCatalogScan(saved,remembered);restored.publicLogins.add("example");
 h.saveRepoCatalogMemory("a",saved,snapshot,restored,stamp+29999);
 remembered=h.readRepoCatalogMemory("a",saved,stamp+30000);
 assert.ok(remembered.public);assert.equal(remembered.authorized,null);
 assert.equal(h.readRepoCatalogMemory("a",saved,stamp+120000),null);
});
test("no revision: never reuse private names; authorized data is never cached as anonymous public",()=>{
 const h=helpers(),unversioned=[{...saved[0],updated_at:null}],scan=h.newRepoCatalogScan(unversioned);
 scan.verified.add("example");scan.publicLogins.add("example");
 for(const s of scan.sources)s.page=null;
 h.saveRepoCatalogMemory("a",unversioned,{publicRows:[authorizedRows[0]],authorizedRows},scan,stamp);
 const remembered=h.readRepoCatalogMemory("a",unversioned,stamp+1);
 assert.equal(remembered.authorized,null);
 assert.deepEqual(remembered.public.rows,[]);
 h.clearRepoCatalogMemory();
 assert.equal(h.readRepoCatalogMemory("a",unversioned,stamp+2),null);
});
test("fresh public and private snapshots make zero GitHub requests; expired private refreshes only its saved ID",async()=>{
 const h=helpers();record(h);
 const logs=[],read=async body=>{logs.push(body);return {repos:[],nextPage:null,githubLogin:"example"};};
 const run=cache=>h.readRepoCatalogSources(h.newRepoCatalogScan(saved,cache),()=>["example"],read,()=>true,()=>{},()=>{});
 await run(h.readRepoCatalogMemory("a",saved,stamp+1));assert.deepEqual(logs,[]);
 await run(h.readRepoCatalogMemory("a",saved,stamp+30001));assert.deepEqual(logs,[{savedId:"connected",page:1}]);
});
