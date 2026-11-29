const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const h=fs.readFileSync("standalone/index.html","utf8"),c=fs.readFileSync("standalone/client.js","utf8"),s=fs.readFileSync("standalone/style.css","utf8");
test("header is a single icon switch with work-only centered title",()=>{
 assert.match(h,/id="workModeTitle"[^>]*hidden>工作<\/span>/);
 assert.match(h,/id="topChatMode"[^>]*hidden>/);
 assert.match(c,/topChatMode"\)\.hidden=!active/);
 assert.match(c,/workModeTitle"\)\.hidden=!active/);
 assert.match(s,/\.page-actions \.top-mode-switch\{border:0;border-radius:0;background:transparent;box-shadow:none\}/);
});
test("attachment panel is above chat form and uses native selection",()=>{
 assert.ok(h.indexOf('id="attachMenu"')<h.indexOf('id="chatForm"')); assert.match(s,/\.attach-menu\{position:relative;[^}]*padding:0 0 8px/);
 assert.match(h,/id="photosAction" for="photosInput"/);
 assert.match(h,/id="photosInput"[^>]*multiple/);
 assert.match(c,/recentAttachmentKey=owner=>/);
 assert.match(c,/S\.user\?\.id!==owner\|\|W\.mode!=="chat"/);
 assert.match(c,/S\.attachments\.push\(item\);renderAttachments\(\);hideAttachMenu\(\)/);
 assert.match(s,/\.recent-attachment-grid\{display:grid;grid-template-columns:repeat\(4/);
});
