const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),{DatabaseSync}=require("node:sqlite");
const read=n=>fs.readFileSync(__dirname+"/../"+n,"utf8");
const worker=read("worker.js"),client=read("client.js"),html=read("index.html");
const cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
test("three mode settings are visible; the original single editor opens explicitly",()=>{
 assert.deepEqual([...html.matchAll(/data-directive-mode="(auto|free|personal)"/g)].map(m=>m[1]),["auto","free","personal"]);
 assert.match(html,/id="modeDirectiveEdit"[^>]*>填写指令/);
 assert.match(html,/id="modeDirectiveEditor" hidden/);
 assert.equal((html.match(/id="modelInstruction"/g)||[]).length,1);
});
test("a mode-level saved instruction is account-isolated and clearing does not resurrect legacy auto text",async()=>{
 assert.match(worker,/async function readModeDirective\(/);
 const db=new DatabaseSync(":memory:");
 db.exec("CREATE TABLE model_directives(user_id TEXT,provider TEXT,model_id TEXT,instruction TEXT, PRIMARY KEY(user_id,provider,model_id)); INSERT INTO model_directives VALUES ('a','free','free:auto','legacy auto'),('a','openrouter','m','legacy model'),('a','@mode','free','free A'),('a','@mode','personal','personal A'),('b','@mode','free','free B')");
 const readDirective=new Function("dbGet",cut(worker,"function validDirectiveMode","async function loadUserProvider")+";return readModeDirective")((d,q,...params)=>d.prepare(q).get(...params));
 assert.equal(await readDirective(db,"a","auto"),"legacy auto");
 assert.equal(await readDirective(db,"a","free"),"free A");
 assert.equal(await readDirective(db,"a","personal"),"personal A");
 assert.equal(await readDirective(db,"b","free"),"free B");
 assert.equal(await readDirective(db,"b","auto"),"");
 assert.equal(await readDirective(db,"a","work"),"");
 db.exec("INSERT INTO model_directives VALUES ('a','@mode','auto','')");
 assert.equal(await readDirective(db,"a","auto"),"");
});
test("chat reads the validated mode, not the model id; work keeps its old settings",()=>{
 assert.match(worker,/readModeDirective\(env\.DB,user\.id,resourceMode\)/);
 assert.match(worker,/resourceMode==="work"\?\(await dbGet/);
 assert.match(worker,/visionInstruction,customInstruction,explicitText/);
 assert.match(client,/api\("\/api\/mode-directive",\{mode:state\.mode,instruction\}\)/);
});
