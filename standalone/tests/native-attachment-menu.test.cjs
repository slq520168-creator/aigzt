const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const h=fs.readFileSync("standalone/index.html","utf8"),c=fs.readFileSync("standalone/client.js","utf8"),s=fs.readFileSync("standalone/style.css","utf8");
test("the same composer has one short menu above it, with four actions and no second draw shortcut",()=>{
 const menu=h.match(/<div id="attachmentActions"[\s\S]*?<\/div>/)?.[0];
 assert.match(h,/<button[^>]*id="attachmentToggle"[^>]*aria-controls="attachmentActions"/);
 assert.deepEqual([...menu.matchAll(/<span>([^<]+)<\/span>/g)].map(m=>m[1]),["照片","拍照","文件","作图"]);
 assert.equal((h.match(/id="imageMode"/g)||[]).length,1);
 assert.match(s,/\.attachment-actions\{[^}]*inset:auto auto calc\(100% \+ 6px\) 0;[^}]*repeat\(4,minmax\(0,1fr\)\)/);
});
test("each attachment action opens its system picker synchronously and preserves the upload handler",()=>{
 assert.match(h,/id="photoAttachment" accept="image\/\*" multiple/);
 assert.match(h,/id="cameraAttachment" accept="image\/\*" capture="environment"/);
 assert.match(h,/id="attachmentInput" type="file" multiple hidden/);
 assert.match(c,/closeAttachmentActions\(\);input\.click\(\)/);
 assert.match(c,/addEventListener\("change",e=>\{[^\n]*uploadSelected\(files\)/);
 assert.match(c,/\$\("imageMode"\)\.addEventListener\("click",\(\)=>\{\s*closeAttachmentActions\(\);setComposerMode/);
 assert.match(h,/id="navDraw"/);
});
