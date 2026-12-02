const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const read=p=>fs.readFileSync("standalone/"+p,"utf8"),js=read("client.js"),css=read("style.css"),html=read("index.html"),worker=read("worker.js");
test("breathing is a third saved theme in light and dark mode, without activating rainbow",()=>{
 const state={currentTheme:"rainbow"},stored={},root={dataset:{}},classes={},controls={settingRainbow:{},settingBreathing:{}};
 const api=new Function("window","document","localStorage","S","$",js.slice(js.indexOf("const appearanceMedia="),js.indexOf("async function persistPrefs"))+";return {applyTheme,setAppearance,storedBackgroundTheme}")({matchMedia:()=>({matches:false})},{documentElement:root,body:{classList:{toggle:(key,value)=>classes[key]=value}},querySelector:()=>null,querySelectorAll:()=>[]},{getItem:k=>stored[k],setItem:(k,v)=>stored[k]=v},state,k=>controls[k]);
 api.applyTheme("breathing");assert.equal(root.dataset.backgroundTheme,"breathing");assert.equal(controls.settingBreathing.checked,true);assert.equal(controls.settingRainbow.checked,false);assert.equal(classes["rainbow-enabled"],false);assert.equal(api.storedBackgroundTheme(),"breathing");
 api.setAppearance("dark");assert.equal(root.dataset.backgroundTheme,"breathing");assert.equal(controls.settingBreathing.disabled,false);
 api.setAppearance("light");api.applyTheme("rainbow");assert.equal(controls.settingBreathing.checked,false);assert.equal(classes["rainbow-enabled"],true);
 api.applyTheme("plain");assert.equal(root.dataset.backgroundTheme,"plain");assert.equal(api.storedBackgroundTheme(),"plain");
 assert.match(worker,/\["rainbow","plain","breathing"\]\.includes\(b\.theme\)/);
 assert.match(html,/id="settingBreathing"/);
});
test("one stationary page color breathes, with reduced-motion support and page coverage",()=>{
 assert.match(css,/@property --aigzt-breath-strength/);assert.match(css,/animation:aigzt-page-breathe 9s ease-in-out infinite/);
 assert.match(css,/@keyframes aigzt-page-breathe\{0%,100%\{--aigzt-breath-strength:8%\}50%\{--aigzt-breath-strength:23%\}\}/);
 for(const name of [".main{",".sidebar{",".modal{",".workspace-view.settings-dialog[open]{","#modelDialog[open]{",".free-tools-board{",".free-tools-filters-area{",".composer-area{"])assert.ok(css.split("\n").some(line=>line.includes(name)&&line.includes("var(--aigzt-")),name);
 assert.match(css,/prefers-reduced-motion:reduce\)\{:root\[data-background-theme="breathing"\]\{animation:none\}\}/);
 assert.doesNotThrow(()=>new Function(js));
});
