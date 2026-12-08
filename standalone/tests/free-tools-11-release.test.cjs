const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync("standalone/client.js","utf8");
const mark="const EXTERNAL_FREE_TOOLS=";
const entries=[...src.slice(src.indexOf(mark),src.indexOf("\nconst FREE_TOOL_CATEGORIES")).matchAll(/\{"provider":.*?\}/g)].map(x=>JSON.parse(x[0]));
const expected=[
 ["felo.ai","/search","搜索"],["pixai.art","/generator/image","作图"],["www.miricanvas.com","/en/features/ai-presentation-maker","作图"],
 ["readray.ai","/en/","办公"],["tools.pdf24.org","/zh/","办公"],["app.openplan3d.com","/","办公"],["opencalque.com","/","办公"],
 ["app.openplan.am","/","办公"],["www.archsplace.com","/atelier","办公"],["www.planimity.com","/editor/","办公"],["kyutai.org","/next/tts/","音频"]
];
test("eleven additions each have one direct entry in their actual category",()=>{
 for(const [host,path,category] of expected){
  const found=entries.filter(x=>new URL(x.url).hostname===host);
  assert.equal(found.length,1,host);assert.equal(new URL(found[0].url).pathname,path,host);assert.equal(found[0].category,category,host);assert.ok(found[0].categories.includes(category),host);
 }
});
test("all eleven official brand marks precede any generic logo fetch",()=>{
 const a=src.indexOf("const FREE_TOOL_OFFICIAL_MARKS="),b=src.indexOf("function freeToolLogoSources",a);
 assert.ok(a>=0&&b>a);const marks=new Function(src.slice(a,b)+"return FREE_TOOL_OFFICIAL_MARKS;")();
 const get=new Function("FREE_TOOL_OFFICIAL_MARKS",src.slice(b,src.indexOf("function loadFreeToolLogo",b))+"return freeToolLogoSources;")(marks);
 assert.equal(Object.keys(marks).length,11);
 for(const [host,path] of expected){const [asset]=get({url:"https://"+host+path});assert.equal(asset,marks[host]);assert.match(asset,/^data:image\/(png;base64,|svg\+xml;charset=utf-8,)/)}
});
