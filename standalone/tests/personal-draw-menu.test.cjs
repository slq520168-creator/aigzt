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
test("compact label shows the selected ratio, or style when ratio is unavailable",()=>{
 const code=c.slice(c.indexOf("function personalDrawSettingsLabel("),c.indexOf("function syncPersonalDrawMenu("));
 const label=new Function(code+";return personalDrawSettingsLabel")();
 assert.equal(label({hidden:false,value:"16:9"},{selectedOptions:[{textContent:"电影感"}]}),"16:9");
 assert.equal(label({hidden:true,value:"16:9"},{selectedOptions:[{textContent:"电影感"}]}),"电影感");
 assert.equal(label(null,null),"原风格");
});
