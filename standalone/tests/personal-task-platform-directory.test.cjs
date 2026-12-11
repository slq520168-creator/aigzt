const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),h=fs.readFileSync("standalone/index.html","utf8"),css=fs.readFileSync("standalone/style.css","utf8");
const cut=(a,b)=>c.slice(c.indexOf(a),c.indexOf(b,c.indexOf(a)));
function mock(){
 const elements=new Map(),node=(tag,cls,text)=>({tag,cls,textContent:text||"",dataset:{},children:[],hidden:false,append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},addEventListener(name,fn){this[name]=fn}});
 const get=id=>{if(!elements.has(id))elements.set(id,node("div"));return elements.get(id)};
 const s={user:{id:"test"}},tools={owner:"test",manusConnected:true};
 const fn=new Function("S","chatTools","fixedPersonalProviderStatus","node","compactBrand","$","keyPanelScope",cut("const PERSONAL_TASK_PLATFORMS=","function renderProviderPicker(")+"return {PERSONAL_TASK_PLATFORMS,renderModelHallTaskPlatforms,renderKeyTaskPlatforms}")(s,tools,()=>"",node,()=>node("span"),get,"personal");
 return {...fn,get,s,tools};
}
test("only actually connectable services remain in the personal directory",()=>{
 const x=mock();assert.deepEqual(x.PERSONAL_TASK_PLATFORMS.map(p=>p.id),["manus","you"]);
 assert.deepEqual(x.PERSONAL_TASK_PLATFORMS.filter(p=>p.action).map(p=>p.id),["manus","you"]);
 for(const p of x.PERSONAL_TASK_PLATFORMS){assert.ok(p.url.startsWith("https://"));if(!p.action)assert.match(p.status,/未接入|无已核实任务 API/)}
 assert.doesNotMatch(cut("const PERSONAL_TASK_PLATFORMS=","function renderProviderPicker("),/setModel\(|S\.provider\s*=|api\("\/api\/chat/);
});
test("fixed directory appears only in personal model hall and add-model page; Manus original row is retained",()=>{
 const x=mock();x.renderModelHallTaskPlatforms("auto");assert.equal(x.get("modelHallTaskPlatforms").hidden,true);
 x.renderModelHallTaskPlatforms("free");assert.equal(x.get("modelHallTaskPlatforms").hidden,true);
 x.renderModelHallTaskPlatforms("personal");assert.equal(x.get("modelHallTaskPlatforms").hidden,false);
 const hall=x.get("modelHallTaskPlatformList");assert.equal(hall.children.length,1);assert.ok(hall.children.every(r=>r.dataset.platform!=="manus"));
 x.renderKeyTaskPlatforms();assert.equal(x.get("keyTaskPlatformList").children.length,2);
 x.get("keyForm").hidden=true;x.renderKeyTaskPlatforms();assert.equal(x.get("keyTaskPlatforms").hidden,true);
 assert.match(h,/id="modelHallTaskPlatforms"[\s\S]*?id="modelHallManus"/);
 assert.match(c,/renderModelHallManus\(scope\);renderModelHallTaskPlatforms\(scope\)/);
 assert.match(c,/openFixedProviderPanel\("you"\)/);assert.match(c,/openModels\(false,"personal"\)/);
 assert.match(css,/\.task-platform-section\[hidden\]\{display:none!important\}/);
});

test("five external-only platforms are each represented once in the canonical free-tool directory",()=>{
 const seed=new Function(cut("const CURATED_FREE_TOOLS=","// Favorites are independent")+";return EXTERNAL_FREE_TOOLS")();
 const urls=["https://www.workbuddy.cn/work/","https://chatgpt.com/dots","https://www.qianwen.com/chat/workbench","https://www.dola.com/chat/","https://qwenwork.cn/app"];
 for(const url of urls){const rows=seed.filter(x=>x.url===url);assert.equal(rows.length,1,url);assert.equal(rows[0].category,"智能体")}
 assert.equal(seed.find(x=>x.url===urls[1]).access,"paid");
 for(const url of urls.slice(2,4))assert.equal(seed.find(x=>x.url===url).access,undefined);
});
