const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const read=p=>fs.readFileSync(require("node:path").join(__dirname,"..",p),"utf8");
const c=read("client.js"),h=read("index.html");
test("composer exposes one compact settings trigger; model, ratio and style sit inside its panel",()=>{
 const controls=h.slice(h.indexOf('id="composerPersonalDrawControls"'),h.indexOf('class="composer-inner"'));
 assert.match(controls,/id="personalDrawSettingsLabel">3:4</);
 assert.match(controls,/id="personalDrawSettingsPanel"[^>]*hidden/);
 assert.deepEqual([...controls.matchAll(/data-draw-setting="([^"]+)"/g)].map(m=>m[1]),["model","ratio","style"]);
 assert.match(c,/function renderPersonalDrawOptions[\s\S]*?select\.dispatchEvent\(new Event\("change"/);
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
