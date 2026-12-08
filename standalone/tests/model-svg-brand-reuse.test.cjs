const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync("standalone/client.js","utf8"),html=fs.readFileSync("standalone/index.html","utf8");
function svgNode(attrs={},children=[]){
 return {a:{...attrs},children,get id(){return this.a.id||""},set id(v){this.a.id=v},get attributes(){return Object.entries(this.a).map(([name,value])=>({name,value,namespaceURI:null}))},setAttribute(n,v){this.a[n]=v},setAttributeNS(ns,n,v){this.a[n]=v},removeAttribute(n){delete this.a[n]},cloneNode(){return svgNode(this.a,this.children.map(x=>x.cloneNode()))},querySelectorAll(sel){const rows=this.children.flatMap(ch=>[ch,...ch.querySelectorAll("*")]);return sel==="[id]"?rows.filter(ch=>ch.id):rows}};
}
test("a local model brand owns its own gradients and never links to hidden home icons",()=>{
 const a=src.indexOf("let modelBrandSvgSerial="),b=src.indexOf("function providerLogo(",a);
 assert.ok(a>=0&&b>a);
 const clone=new Function(src.slice(a,b)+";return cloneLocalModelBrand")();
 const original=svgNode({viewBox:"0 0 24 24",width:"42",height:"42"},[
  svgNode({id:"gradient-a"}),svgNode({id:"gradient-b",href:"#gradient-a"}),
  svgNode({fill:"url(#gradient-a)",stroke:"url(#gradient-b)"}),svgNode({fill:"currentColor"})
 ]);
 const copies=[clone(original),clone(original)];
 const [x,y]=copies;
 assert.notEqual(x.children[0].id,y.children[0].id);
 for(const icon of copies){
  const [ga,gb,p,mono]=icon.children;
  assert.notEqual(ga.id,"gradient-a");assert.notEqual(gb.id,"gradient-b");
  assert.equal(gb.a.href,"#"+ga.id);assert.equal(p.a.fill,"url(#"+ga.id+")");assert.equal(p.a.stroke,"url(#"+gb.id+")");assert.equal(mono.a.fill,"currentColor");
  assert.equal(icon.a.class,"provider-local-logo");assert.equal(icon.a.width,undefined);
 }
 assert.equal(original.children[0].id,"gradient-a");assert.match(html,/data-brand="metaai-color".*fill="url\(#/);
 assert.match(src.slice(b,src.indexOf("function modelBrand(",b)),/cloneLocalModelBrand\(source\)/);
});
