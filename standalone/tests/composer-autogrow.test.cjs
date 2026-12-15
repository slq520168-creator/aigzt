const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const src=fs.readFileSync("standalone/client.js","utf8");
const css=fs.readFileSync("standalone/style.css","utf8");
const start=src.indexOf("function sizeComposerPrompt(");
const end=src.indexOf("function syncNormalDraftOwner()",start);
const install=field=>Function("$",src.slice(start,end)+";return {sizeComposerPrompt,setComposerDraft}")(()=>field);

test("sizes typed, restored, and cleared chat drafts, preserving the scroll point when editing inside",()=>{
 const field={value:"draft",clientWidth:300,scrollTop:42,selectionEnd:2,scrollHeight:182,style:{}};
 const {sizeComposerPrompt,setComposerDraft}=install(field);
 sizeComposerPrompt(true);
 assert.equal(field.style.height,"182px");
 assert.equal(field.scrollTop,42);
 field.selectionEnd=field.value.length;
 sizeComposerPrompt(true);
 assert.equal(field.scrollTop,182);
 field.scrollHeight=40;
 setComposerDraft("");
 assert.equal(field.value,"");
 assert.equal(field.style.height,"40px");
});

test("the single chat textarea is capped at six line heights plus padding",()=>{
 assert.match(css,/\.composer textarea\{[^}]*max-height:min\(calc\(6 \* var\(--prompt-line-height\) \+ 2 \* var\(--prompt-padding-block\)\)/);
 assert.doesNotMatch(css,/#chatForm #prompt\{[^}]*resize:vertical/);
 assert.match(src,/composerPrompt\.addEventListener\("input",\(\)=>\{sizeComposerPrompt\(true\);saveNormalDraft\(\)\}\)/);
});
