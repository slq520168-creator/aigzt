const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const js=fs.readFileSync("standalone/client.js","utf8"),html=fs.readFileSync("standalone/index.html","utf8"),css=fs.readFileSync("standalone/style.css","utf8");
test("embedded viewport has one owner; top-level PWA retains existing geometry",()=>{
 assert.match(html,/window\.parent!==window&&new URLSearchParams\(location\.search\)\.get\("embed"\)==="im"/);
 assert.match(js,/function syncMobileHeight\(\)\{[\s\S]*?if\(document\.documentElement\.classList\.contains\("aigzt-im-embedded"\)\)return;/);
 assert.match(css,/html\.aigzt-im-embedded\{--aigzt-visible-height:100%\}/);
 assert.match(js,/window\.parent\.postMessage\(\{type:"im:app-focus",focused\},"https:\/\/youxuansi\.online"\)/);
 assert.match(js,/syncInstalledPwaLayout\(\);wireImEmbeddedViewport\(\);/);
 const f=new Function(js.slice(js.indexOf("function embeddedEditable("),js.indexOf("function wireImEmbeddedViewport("))+"return embeddedEditable")();
 for(const active of [{tagName:"TEXTAREA"},{tagName:"INPUT",type:"email"},{isContentEditable:true}])assert.equal(f(active),true);
 for(const active of [null,{tagName:"BUTTON"},{tagName:"INPUT",type:"file"},{tagName:"INPUT",type:"text",readOnly:true}])assert.equal(f(active),false);
 assert.doesNotThrow(()=>new Function(js));
});
