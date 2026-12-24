const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const read=p=>fs.readFileSync(require("node:path").join(__dirname,"..",p),"utf8");
const c=read("client.js"),h=read("index.html");
test("composer exposes one compact settings trigger; model, ratio and style sit inside its panel",()=>{
 const controls=h.slice(h.indexOf('id="composerPersonalDrawControls"'),h.indexOf('class="composer-inner"'));
 assert.match(controls,/id="personalDrawSettingsLabel">3:4</);
 assert.match(controls,/id="personalDrawSettingsPanel"[^>]*hidden/);
 assert.deepEqual([...controls.matchAll(/data-draw-setting="([^"]+)"/g)].map(m=>m[1]),["model","ratio","style"]);
 assert.equal((controls.match(/data-draw-list/g)||[]).length,3);
 assert.doesNotMatch(c,/panel\.dataset\.setting/);
 assert.match(c,/function renderPersonalDrawOptions[\s\S]*?current\.dispatchEvent\(new Event\("change"/);
 assert.match(c,/const hfImageRatio=retryContext\?\.payload\?\.hfImageRatio\|\|\$\("composerPersonalHfRatio"\)/);
});
test("the closed personal draw control shows only the selected ratio",()=>{
 const code=c.slice(c.indexOf("function personalDrawSettingsLabel("),c.indexOf("function renderPersonalDrawOptions("));
 const ratio={hidden:false,value:"16:9"};
 const title={textContent:""};
 let aria,closed=0,rendered=0;
 const controls={hidden:false},panel={hidden:true,querySelectorAll:()=>[]};
 const dom={composerPersonalDrawControls:controls,personalDrawSettingsPanel:panel,
  composerPersonalHfRatio:ratio,personalDrawSettingsLabel:title,
  personalDrawSettingsToggle:{setAttribute:(name,value)=>{if(name==="aria-label")aria=value}}};
 const sync=new Function("$","closePersonalDrawSettings","renderPersonalDrawOptions",
  code+";return syncPersonalDrawMenu")(id=>dom[id],()=>closed++,()=>rendered++);
 sync();
 assert.equal(title.textContent,"16:9");
 assert.equal(aria,"图片设置，当前比例：16:9");
 assert.equal(rendered,0);
 panel.hidden=false;ratio.value="1:1";sync();
 assert.equal(title.textContent,"1:1");
 assert.equal(rendered,1);
 ratio.hidden=true;sync();
 assert.equal(title.textContent,"");
 assert.equal(aria,"图片设置");
 controls.hidden=true;sync();
 assert.equal(closed,1);
});
test("three independent columns remain visible, select directly and preserve scroll",()=>{
 const css=read("style.css");
 assert.match(css,/\.personal-draw-settings-panel\{inset:auto calc\(-1 \* \(var\(--composer-pad-x\) \+ 1px\)\).*?width:auto/);
 assert.match(css,/\.personal-draw-settings-options\{display:grid;grid-template-columns:minmax\(0,1\.45fr\) minmax\(0,\.8fr\) minmax\(0,1fr\)/);
 assert.match(css,/\.personal-draw-settings-list\{[^}]*overflow-y:auto[^}]*touch-action:pan-y/);
 function elem(tag="",text=""){return {tag,textContent:text,dataset:{},style:{},children:[],scrollTop:0,attributes:{},append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},addEventListener(n,fn){this[n]=fn},setAttribute(k,v){this.attributes[k]=v},querySelector(q){return q==="span"?this.children.find(x=>x.tag==="span"):this.list},querySelectorAll(q){return q==="button[data-value]"?this.children.filter(x=>x.tag==="button"&&x.dataset.value!==undefined):[]}}}
 const pairs={model:["HF","Prexzy"],ratio:["1:1","9:16"],style:["原风格","动漫"]},fields={model:"composerPersonalDrawModel",ratio:"composerPersonalHfRatio",style:"composerPersonalHfStyle"};
 const dom={},columns=[];
 for(const [key,values] of Object.entries(pairs)){const column=elem();column.dataset.drawSetting=key;column.list=elem();columns.push(column);dom[fields[key]]={hidden:false,options:values.map(value=>({value,textContent:value})),value:values[0],dispatchEvent(){}}}
 dom.personalDrawSettingsPanel={hidden:false,querySelectorAll:()=>columns};
 const code=c.slice(c.indexOf("const personalDrawSettingFields="),c.indexOf("function closePersonalDrawSettings("));
 const render=new Function("$","node","S","selectedChatMode","personalReplyDrawProvider",code+";return renderPersonalDrawOptions")(id=>dom[id],(tag,cls,text)=>elem(tag,text),{savedProviders:{}},"personal",()=>"hf");
 // Replace the production sync callback with a harmless closed-panel fixture after each click;
 // rendering itself is re-run explicitly to verify all three lists.
 dom.composerPersonalDrawControls={hidden:false};dom.personalDrawSettingsLabel={textContent:""};dom.personalDrawSettingsToggle={setAttribute(){}};
 render();
 assert.deepEqual(columns.map(col=>col.list.children.length),[2,2,2]);
 const saved=columns[0].list.children[0];columns[0].list.scrollTop=23;
 for(const column of columns){const second=column.list.children[1];second.click();assert.equal(second.attributes["aria-pressed"],"true");assert.equal(column.list.children[0].attributes["aria-pressed"],"false")}
 assert.equal(columns[0].list.children[0],saved);assert.equal(columns[0].list.scrollTop,23);
 dom.composerPersonalHfRatio.hidden=true;render();
 assert.equal(columns[1].list.children[0].textContent,"模型默认");assert.equal(columns[0].list.children.length,2);assert.equal(columns[2].list.children.length,2);
});

test("centered options have no dividers and touch scroll is bounded independently of drawer gestures",()=>{
 const css=read("style.css"),rule=selector=>css.slice(css.indexOf(selector+"{"),css.indexOf("}",css.indexOf(selector+"{"))+1);
 assert.match(rule(".personal-draw-settings-panel"),/height:min\(30rem,55dvh\)/);
 assert.match(rule(".personal-draw-settings-options"),/grid-template-rows:minmax\(0,1fr\).*height:100%/);
 assert.match(rule(".personal-draw-settings-list"),/flex:1 1 0.*overflow-y:auto.*touch-action:pan-y/);
 assert.match(rule(".personal-draw-settings-list button"),/justify-content:center.*text-align:center/);
 assert.doesNotMatch(rule(".personal-draw-settings-column"),/border/);
 assert.doesNotMatch(rule(".personal-draw-settings-list .personal-draw-task-label"),/border/);
 assert.match(c,/const excluded="[^"]*#personalDrawSettingsPanel/);
});
