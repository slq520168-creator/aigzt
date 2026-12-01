const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const html=fs.readFileSync("standalone/index.html","utf8"),css=fs.readFileSync("standalone/style.css","utf8"),js=fs.readFileSync("standalone/client.js","utf8");
test("mobile page zoom is locked without disabling scrolling or custom image preview zoom",()=>{
 assert.match(html,/minimum-scale=1,maximum-scale=1,user-scalable=no/);
 assert.match(css,/touch-action:pan-x pan-y/);assert.doesNotMatch(css,/pinch-zoom/);
 assert.match(js,/addEventListener\("gesturestart",preventPageGesture,\{passive:false\}\)/);
 assert.match(js,/iv\.scale=Math\.max\(1,Math\.min\(4/);
 assert.match(js,/visualViewport\.addEventListener\("resize",syncMobileHeight/);
});
test("search and composer retain their dimensions at all input lengths",()=>{
 const search=css.match(/\.free-tools-search input\{([^}]+)\}/)[1],prompt=css.match(/\.composer textarea\{([^}]+)\}/)[1];
 assert.match(search,/height:31px!important;min-height:31px!important;max-height:31px!important/);
 assert.match(search,/font-size:16px!important/);
 assert.match(prompt,/height:28px;min-height:28px;max-height:28px/);assert.match(prompt,/overflow-y:auto/);
 assert.doesNotMatch(js,/resizePrompt|settlePromptSize|promptLayoutFrame/);
 assert.doesNotMatch(css,/resize:vertical/);assert.match(css,/textarea,select\{font-size:16px/);
 assert.doesNotThrow(()=>new Function(js));
});
