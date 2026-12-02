const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),s=fs.readFileSync("standalone/style.css","utf8"),h=fs.readFileSync("standalone/index.html","utf8");
test("desktop sidebar remains docked on normal navigation and toggles explicitly",()=>{
 const classes=new Set(),attributes={};let desktop=true;
 const shell={classList:{contains:x=>classes.has(x),add:(...x)=>x.forEach(v=>classes.add(v)),remove:(...x)=>x.forEach(v=>classes.delete(v)),toggle:x=>classes.has(x)?classes.delete(x):classes.add(x)}};
 const shade={hidden:true},button={setAttribute:(k,v)=>attributes[k]=v};
 const $=id=>({shell,sideShade:shade,menuBtn:button,attachMenu:{hidden:true}}[id]);
 const code=c.slice(c.indexOf("function desktopLayout()"),c.indexOf("function wireDrawerGestures()"));
 const f=new Function("$","window","document","closeMessageMore","historyActionAnchor","closeChatToolsPanel",code+";return {sidebarIsVisible,toggleSidebar,closeMenu,openMenu,syncSidebarButton};")($,{matchMedia:()=>({matches:desktop})},{activeElement:null},()=>{},null,()=>{});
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
 assert.match(s,/\.shell>\.sidebar\{position:relative;inset:auto;flex:0 0 clamp\(220px/);
 assert.match(s,/\.shell\.desktop-sidebar-collapsed>\.sidebar,\.shell\.desktop-sidebar-collapsed>\.desktop-sidebar-resize\{display:none\}/);
 assert.match(s,/\.shell>\.main \.messages\{max-width:var\(--desktop-chat-column\)/);
 assert.match(c,/historyScope!==scope\|\|!sidebarIsVisible\(\)/);
 assert.match(c,/!anchor\.isConnected\|\|!sidebarIsVisible\(\)/);
 assert.match(h,/id="menuBtn"[^>]*aria-controls="sidebar"/);
 assert.equal((h.match(/id="sidebar"/g)||[]).length,1);
 assert.doesNotThrow(()=>new Function(c));
});

test("sidebar bounds preserve the chat area at narrow desktop widths",()=>{
 const f=new Function(c.slice(c.indexOf("function desktopSidebarWidth("),c.indexOf("function wireDesktopResize("))+";return desktopSidebarWidth")();
 assert.equal(f(999,1440),420);
 assert.equal(f(420,901),361);
 assert.equal(f(100,1440),220);
 assert.equal(f(NaN,1440),260);
 assert.match(h,/id="desktopSidebarResize"[^>]*role="separator"/);
 assert.match(c,/handle\.addEventListener\("pointermove"/);
 assert.match(c,/handle\.addEventListener\("pointercancel"/);
 assert.match(c,/handle\.addEventListener\("keydown"/);
});
test("desktop home and composer use the existing responsive shell",()=>{
 assert.match(s, /#chatForm #prompt\{[^}]*resize:vertical/);
 assert.match(s,/\.shell>\.main>\.conversation\.empty-chat:not\(\[hidden\]\)\{flex:0 0 auto/);
 assert.match(s,/\.home-ai-brands\{order:2;grid-template-columns:repeat\(auto-fit/);
 assert.match(s,/\.composer\{order:1;/);
 assert.match(s,/grid-template-columns:repeat\(auto-fit,minmax\(min\(100%,320px\),1fr\)\)/);
 assert.equal((h.match(/id="chatForm"/g)||[]).length,1);
});
