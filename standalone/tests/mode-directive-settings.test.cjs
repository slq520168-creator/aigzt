const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),{DatabaseSync}=require("node:sqlite");
const read=n=>fs.readFileSync(__dirname+"/../"+n,"utf8");
const worker=read("worker.js"),client=read("client.js"),html=read("index.html");
const cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
test("three modes share one editor and the separate action is only a read retry",()=>{
 assert.deepEqual([...html.matchAll(/data-directive-mode="(auto|free|personal)"/g)].map(m=>m[1]),["auto","free","personal"]);
 assert.match(html,/id="modeDirectiveEdit"[^>]* hidden>重新读取指令/);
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
 assert.match(worker,/new Set\(\[levelInstruction,visionInstruction,customInstruction\]/);
 assert.match(worker,/\[explicitText,\.\.\.context,\.\.\.instructions\]/);
 const backup=cut(worker,'const current=[typed||defaultImageRequest','result=await callExternal("gemini"');
 assert.equal(backup.split("customInstruction").length,2);
 assert.match(backup,/visionInstruction/);
 assert.match(client,/api\("\/api\/mode-directive",\{mode:state\.mode,instruction\}\)/);
});

test("image prompt preferences never leak into ordinary knowledge queries or other subjects",()=>{
 const h=new Function(cut(worker,"function visualPromptPreference","async function loadUserProvider")+";return {modeDirectiveForTurn,imagePromptTaskIntent,ordinaryTaskHistory,recallOtherChatContext}")();
 const imagePreference="以后提示词必须包含人物外貌、自然光线、真实摄影和9:16竖屏";
 assert.equal(h.modeDirectiveForTurn(imagePreference,h.imagePromptTaskIntent("刘德华")),"");
 assert.equal(h.modeDirectiveForTurn(imagePreference,h.imagePromptTaskIntent("王嘉尔简介")),"");
 assert.equal(h.modeDirectiveForTurn(imagePreference,h.imagePromptTaskIntent("给我一套人物作图提示词")),imagePreference);
 assert.equal(h.modeDirectiveForTurn("用中文简洁回答",false),"用中文简洁回答");
 assert.equal(h.recallOtherChatContext("刘德华"),false);
 assert.equal(h.recallOtherChatContext("上次聊天讨论了什么"),true);
 assert.match(worker,/modeDirectiveForTurn\(directive,imagePreferenceTask\)/);
 assert.match(worker,/!recallOtherChatContext\(typed\)\?\{results:\[\]\}/);
});
test("new text task does not carry preceding image task or its failed replies, but real text followups keep their anchor",()=>{
 const h=new Function(cut(worker,"function visualPromptPreference","async function loadUserProvider")+";return ordinaryTaskHistory")();
 const turns=[{id:"old",role:"user",body:"人物作图提示词"},{id:"oldanswer",role:"assistant",body:"此前图片任务的回复"},{id:"follow",role:"user",body:"继续"},{id:"followanswer",role:"assistant",body:"此前任务错误回复"},{id:"new",role:"user",body:"刘德华"},{id:"reply",role:"assistant",body:"演员简介"},{id:"next",role:"user",body:"简介"}];
 assert.deepEqual(h(turns,"new","刘德华",false,false).slice(0,1),[turns[4]]);
 assert.deepEqual(h(turns,"next","简介",false,false),turns.slice(4));
 assert.equal(h(turns,"follow","继续",true,false),turns);
 assert.equal(h(turns,"next","简介",false,true),turns);
 assert.equal(h(turns,"next","简介",true,false),turns);
});

test("a completed generated image is also a task boundary for new normal questions",()=>{
 const h=new Function(cut(worker,"function visualPromptPreference","async function loadUserProvider")+";return ordinaryTaskHistory")();
 const turns=[{id:"draw",role:"user",body:"一座森林小屋"},{id:"picture",role:"assistant",body:"图片已生成（保存在设备）"},{id:"text",role:"user",body:"王嘉尔"}];
 assert.deepEqual(h(turns,"text","王嘉尔",false,false),[turns[2]]);
});
