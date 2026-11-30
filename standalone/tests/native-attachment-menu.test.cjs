const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const h=fs.readFileSync("standalone/index.html","utf8"),c=fs.readFileSync("standalone/client.js","utf8"),s=fs.readFileSync("standalone/style.css","utf8");
test("attachment menu contains only original native entries and image generation",()=>{
 const menu=h.slice(h.indexOf('id="attachMenu"'),h.indexOf('id="chatForm"'));
 assert.doesNotMatch(menu,/ComfyUI|Replicate|attach-picture|data:image/i);
 for(const [id,target,icon] of [["cameraAction","cameraInput","camera"],["photosAction","photosInput","image"],["filesAction","attachmentInput","paperclip"]]){
  assert.ok(menu.includes('id="'+id+'" for="'+target+'"'));
  assert.ok(menu.includes('data-icon="'+icon+'"'));
 }
 assert.match(menu,/id="imageMode"[^>]*><span class="ui-icon" data-icon="palette"/);
 assert.match(h,/id="cameraInput"[^>]*capture="environment"/);
 assert.match(h,/id="photosInput"[^>]*multiple/);
 assert.match(h,/id="attachmentInput"[^>]*multiple/);
 assert.doesNotMatch(c,/replicateImageMode/);
 assert.match(s,/\.attach-shortcuts \.ui-icon\{/);
 assert.match(c,/\["attachmentInput","cameraInput","photosInput"\]/);
});
