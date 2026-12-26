const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("standalone/client.js","utf8");
function section(start,end){return src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)))}
class N {
 constructor(tag,klass="",text=""){this.tagName=tag.toUpperCase();this.className=klass;this.children=[];this.value=text;this.dataset={};this.classList={remove(){},toggle(){},add(){}};}
 append(...xs){this.children.push(...xs)}
 replaceChildren(){this.children=[]}
 setAttribute(){}
 addEventListener(){}
 get textContent(){return this.value+this.children.map(x=>typeof x==="string"?x:x.textContent).join("")}
}
const walk=n=>[n,...n.children.flatMap(x=>typeof x==="string"?[]:walk(x))];
test("Kado replies render real headings, paragraphs, bold, lists and tables without auto-fetch",()=>{
 let images=0;
 const sandbox={node:(t,c,v)=>new N(t,c,v),document:{createTextNode:s=>s},appendChatLinks:(n,s)=>n.append(s),appendReplyImage(){images++;return true},selectedChatMode:"free",freeVisionReplyParts(){throw Error("Kado must not enter vision renderer")},normalizePromptSections(){throw Error("Kado must preserve actual response sections")}};
 vm.createContext(sandbox);
 vm.runInContext(section("function normalizeAssistantMarkdown(","// Recover model-generated prompt sections")+section("function renderAssistantText(","// One Markdown renderer"),sandbox);
 const bubble=new N("div"),answer="### 上海\n\n- **地标**：外滩\n- 交通便利\n\n| 城市 | 特点 |\n| --- | --- |\n| 上海 | 现代 |\n\nSponsored: [详情](https://kado.so/r/example) — 条款。\n\n![图](https://kado.so/r/example-image)";
 sandbox.renderAssistantText(bubble,answer,false,true);
 const nodes=walk(bubble);
 for(const tag of ["H4","UL","LI","STRONG","TABLE","TH","TD","P"])assert.ok(nodes.some(x=>x.tagName===tag),tag);
 assert.equal(images,0);assert.match(bubble.textContent,/Sponsored: \[详情\]\(https:\/\/kado.so\/r\/example\) — 条款/);
 assert.doesNotMatch(bubble.textContent,/### 上海|\*\*地标\*\*/);
 assert.match(src,/row\.dataset\.usedModel=model;row\.dataset\.incomplete=incomplete\?"1":"0";\n   updateAssistantText\(bubble,content,true\)/);
});
test("Kado uses first-party locally bundled icon and displays its own name",()=>{
 const match=src.match(/"site-kado":"data:image\/svg\+xml;base64,([A-Za-z0-9+/=]+)"/);
 assert.ok(match);const svg=Buffer.from(match[1],"base64").toString("utf8");
 assert.match(svg,/<svg/);assert.match(svg,/#5B3DF5/);assert.doesNotMatch(svg,/<script|https?:\/\/[^"]+\.js/i);
 assert.match(src,/function modelBrand\(m\)\{\n if\(m\.provider==="site-kado"\)return "site-kado"/);
 const name=new Function(section("function compactModelName(","function closeQuickModels(")+";return compactModelName")();
 assert.equal(name("Kado · 免费（赞助）","kado","site-kado"),"Kado");
});
