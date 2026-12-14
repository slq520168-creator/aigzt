const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const html=fs.readFileSync("standalone/index.html","utf8"),client=fs.readFileSync("standalone/client.js","utf8"),css=fs.readFileSync("standalone/style.css","utf8");
test("model actions are above the only scroller; tools do not appear in the hall",()=>{
 const hall=html.slice(html.indexOf('<dialog id="modelDialog"'),html.indexOf('</dialog>',html.indexOf('<dialog id="modelDialog"')));
 assert.ok(hall.indexOf('id="addModelTop"')>=0&&hall.indexOf('id="addModelTop"')<hall.indexOf('id="modelScroll"'));
 assert.ok(hall.indexOf('id="modelSourceSelect"')<hall.indexOf('id="modelScroll"'));
 assert.doesNotMatch(hall,/模型系列|其他工具|官方网页工具|imageQuick|chat.mistral.ai|code.mistral.ai/);
 assert.ok(html.includes('id="navDraw"'));
 assert.match(client,/function syncModelHallView[\s\S]{0,950}\$\("modelList"\).hidden=/);
 assert.match(client,/function renderHallProviders[\s\S]{0,2500}hallModelVendor/);
 assert.match(client,/function modelMatches[\s\S]{0,3600}vendor:/);
 assert.ok(css.includes("scroll-padding-block:"));
});
test("credential control is single; existing bindings and admin visibility remain",()=>{
 const a=client.indexOf('function renderProviderDirectory'),b=client.indexOf('function connected(',a),section=client.slice(a,b);
 assert.doesNotMatch(section,/button\("保存"/);
 assert.match(section,/if\(!hasSaved&&url\)/);
 assert.match(section,/if\(hasSaved\)\{const manage=button\("管理"/);
 assert.match(section,/provider-account-group/);
 assert.doesNotMatch(client,/绑定 Hugging Face · 个人作图/);
 assert.match(html,/<a id="settingsAdmin" href="\/admin" class="settings-entry settings-row settings-direct" hidden>/);
 assert.ok(client.includes('adminEntry.hidden=S.user?.adminEntry!==true'));
});
test("photo controls are pushed right without moving chat model selector",()=>{
 assert.match(html,/<div id="composerPersonalDrawControls" class="composer-personal-draw-controls" hidden>/);
 assert.match(css,/\.composer-personal-draw-controls\{[^}]*margin-inline-start:auto/);
 assert.doesNotMatch(client,/line\.prepend\(hfRatio\)/);
 assert.ok(client.includes("hfReplyDraw:true"));
});
