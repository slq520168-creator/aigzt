const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),s=fs.readFileSync("standalone/style.css","utf8"),h=fs.readFileSync("standalone/index.html","utf8");
test("desktop sidebar remains docked on normal navigation and toggles explicitly",()=>{
 const classes=new Set(),attributes={};let desktop=true;
 const shell={classList:{contains:x=>classes.has(x),add:(...x)=>x.forEach(v=>classes.add(v)),remove:(...x)=>x.forEach(v=>classes.delete(v)),toggle:x=>classes.has(x)?classes.delete(x):classes.add(x)}};
 const shade={hidden:true},button={setAttribute:(k,v)=>attributes[k]=v};
 const $=id=>({shell,sideShade:shade,menuBtn:button,attachMenu:{hidden:true}}[id]);
 const code=c.slice(c.indexOf("function desktopLayout()"),c.indexOf("function wireDrawerGestures()"));
 const f=new Function("$","window","document","closeMessageMore","historyActionAnchor",code+";return {sidebarIsVisible,toggleSidebar,closeMenu,openMenu,syncSidebarButton};")($,{matchMedia:()=>({matches:desktop})},{activeElement:null},()=>{},null);
 f.syncSidebarButton();assert.equal(f.sidebarIsVisible(),true);
 f.closeMenu();assert.equal(f.sidebarIsVisible(),true);
 f.toggleSidebar();assert.equal(f.sidebarIsVisible(),false);assert.equal(attributes["aria-expanded"],"false");
 f.closeMenu();assert.equal(f.sidebarIsVisible(),false);
 f.openMenu();assert.equal(f.sidebarIsVisible(),true);assert.equal(shade.hidden,true);
 desktop=false;f.closeMenu();assert.equal(f.sidebarIsVisible(),false);
 f.toggleSidebar();assert.equal(f.sidebarIsVisible(),true);assert.equal(shade.hidden,false);
 f.toggleSidebar();assert.equal(f.sidebarIsVisible(),false);assert.equal(shade.hidden,true);
});
test("desktop layout and history use one sidebar",()=>{
 assert.match(s,/\.shell>\.sidebar\{position:relative;inset:auto;flex:0 0 280px/);
 assert.match(s,/\.shell\.desktop-sidebar-collapsed>\.sidebar\{display:none\}/);
 assert.match(s,/\.shell>\.main \.messages\{max-width:920px/);
 assert.match(c,/historyScope!==scope\|\|!sidebarIsVisible\(\)/);
 assert.match(c,/!anchor\.isConnected\|\|!sidebarIsVisible\(\)/);
 assert.match(h,/id="menuBtn"[^>]*aria-controls="sidebar"/);
 assert.equal((h.match(/id="sidebar"/g)||[]).length,1);
 assert.doesNotThrow(()=>new Function(c));
});
