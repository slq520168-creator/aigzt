const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const h=fs.readFileSync("standalone/index.html","utf8"),c=fs.readFileSync("standalone/client.js","utf8"),s=fs.readFileSync("standalone/style.css","utf8");
test("home keeps its two existing buttons without glass borders",()=>{
 assert.match(h,/class="page-actions-left"[^\n]*id="menuBtn"/);
 assert.match(h,/class="page-actions-right"[^\n]*id="headerNew"/);
 assert.match(s,/\.page-actions :is\(#menuBtn,#headerNew\)\{border:0;background:transparent;box-shadow:none\}/);
});
test("the shared plus button opens one browser dialog without expanding the composer",()=>{
 assert.equal((h.match(/id="attachButton"/g)||[]).length,1);
 assert.match(h,/id="attachButton"[^>]*aria-haspopup="dialog"[^>]*aria-controls="attachMenu"/);
 const menu=h.match(/<dialog class="attach-menu"[\s\S]*?<\/dialog>/)?.[0];
 assert.ok(menu);
 assert.match(menu,/照片[\s\S]*拍照[\s\S]*文件[\s\S]*作图/);
 for(const input of ["photosInput","cameraInput","attachmentInput"])assert.match(menu,new RegExp('id="'+input+'"[^>]*type="file"'));
 assert.match(c,/\$\("attachButton"\).addEventListener\("click",showAttachMenu\)/);
 assert.match(c,/show\("attachMenu"\);\$\("attachButton"\).setAttribute\("aria-expanded","true"\)/);
 assert.match(s,/\.attach-menu\{position:fixed/);
 assert.match(s,/\.attach-shortcuts\{display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
});
test("drawer settings starts at the top; selected directives expand in full without opening the keyboard",()=>{
 assert.match(c,/\$\("settingsBtn"\).addEventListener\("click",\(\)=>void openSettings\(true\)\)/);
 assert.match(c,/if\(fromDrawer\)\{\$\("settingsCustom"\).open=false;dialog.querySelector\("\.settings-scroll"\).scrollTop=0;/);
 assert.match(h,/id="modelInstruction"[^>]*rows="3"/);
 assert.match(s,/textarea\.settings-edit-text\{[^}]*max-height:[^;]*;[^}]*overflow:auto;/);
 assert.match(s,/#modelInstruction\{max-height:none;overflow-y:hidden\}/);
 assert.match(c,/const expandFull=field.id==="modelInstruction";[\s\S]*?if\(!expandFull&&document.activeElement!==field\)return;/);
 assert.match(c,/function locateSettingsEditor\(field\)\{\s*field.focus\(\{preventScroll:true\}\);\s*sizeSettingsEditor\(field\);\s*revealSettingsEditor\(field,true\)/);
});
