const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const client=fs.readFileSync("standalone/client.js","utf8"),css=fs.readFileSync("standalone/style.css","utf8");
const fn=client.slice(client.indexOf("function positionQuickModels("),client.indexOf("let quickModelPositionFrame="));
function measure(wide,width){
 const props={},el={composerQuickModels:{hidden:false,style:{setProperty:(k,v)=>props[k]=v}},composerModelName:{getBoundingClientRect:()=>({top:743})},prompt:{getBoundingClientRect:()=>({left:235.5,width:803.5})},composerModelLine:{getBoundingClientRect:()=>({left:232})}};
 vm.runInNewContext(fn+";positionQuickModels()",{$:id=>el[id],window:{matchMedia:()=>({matches:wide}),visualViewport:{width,height:844}},document:{documentElement:{}},getComputedStyle:()=>({fontSize:"16",getPropertyValue:()=>"0"})});
 return props;
}
test("wide composer moves one existing toolbar above the textarea and aligns picker with its exact width and left edge",()=>{
 assert.match(css,/\.composer-inner>\.composer-actions\{order:-1\}/);
 assert.match(css,/\.composer-model-line>\.composer-quick-models\{position:absolute/);
 const p=measure(true,1280);assert.equal(p["--quick-model-width"],"803.5px");assert.equal(p["--quick-model-anchor-x"],"3.5px");
});
test("narrow composer preserves centered picker and viewport gutters",()=>{
 const p=measure(false,390);assert.equal(p["--quick-model-width"],"366px");assert.equal(p["--quick-model-x"],"12px");assert.equal(p["--quick-model-anchor-x"],undefined);
});
