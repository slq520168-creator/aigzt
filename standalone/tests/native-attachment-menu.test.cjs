const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const h=fs.readFileSync("standalone/index.html","utf8"),c=fs.readFileSync("standalone/client.js","utf8"),s=fs.readFileSync("standalone/style.css","utf8");
test("plus itself is the native file input with no webpage attachment dialog",()=>{
 const plus=h.match(/<label[^>]*class="plus-tool icon-btn"[^>]*>[\s\S]*?<\/label>/)?.[0];
 assert.match(plus,/data-icon="plus"/);
 assert.match(plus,/id="attachmentInput"[^>]*type="file"[^>]*multiple/);
 assert.doesNotMatch(plus,/\b(?:accept|capture)=/);
 assert.match(s,/\.composer-native-picker\{position:absolute;inset:0;width:100%;height:100%/);
 assert.doesNotMatch(h,/id="(?:attachMenu|attachCancel|cameraAction|photosAction|filesAction)"/);
 assert.match(c,/\$\("attachmentInput"\)\.addEventListener\("change",[\s\S]{0,185}uploadSelected\(files\)/);
 assert.doesNotMatch(c,/showAttachMenu|hideAttachMenu/);
});
test("drawing remains available without being part of the system file picker",()=>{
 assert.match(h,/<button[^>]*id="imageMode"[^>]*aria-label="作图"/);
 assert.match(c,/\$\("imageMode"\)\.addEventListener\("click",\(\)=>\{\s*setComposerMode/);
 assert.match(h,/id="navDraw"/);
});
