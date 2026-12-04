const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const css=readFileSync("standalone/style.css","utf8");
const rule=selector=>{
 const start=css.indexOf(selector+"{");
 assert.notEqual(start,-1,selector);
 return css.slice(start+selector.length+1,css.indexOf("}",start));
};
const rem=(declarations,name)=>Number(declarations.match(new RegExp("(?:^|;)"+name+":([.\\d]+)rem"))?.[1]);
test("settings groups, headings and touch rows have scalable vertical breathing room",()=>{
 assert.ok(rem(rule(".settings-dialog .settings-scroll"),"gap")>=2.75);
 assert.match(rule(".settings-dialog .settings-group-title"),/margin:0 0 1[.]125rem;/);
 assert.ok(rem(rule(".settings-dialog .settings-row"),"min-height")>=4.875);
});
test("AI reply content has no enclosing strokes, while the user bubble still reads distinctly",()=>{
 for(const selector of [".message.assistant>.bubble",".message.assistant .bubble",".message.assistant .bubble blockquote",".message.assistant .bubble pre.chat-code, .work-step-body pre.chat-code",".chat-table-scroll"]){
  assert.doesNotMatch(rule(selector),/(?:^|;)border(?:-(?:top|right|bottom|left))?:[1-9]/,selector);
 }
 assert.match(rule(".message.user .bubble"),/background:/);
 for(const selector of [".message.assistant .bubble blockquote",".chat-markdown-table th,.chat-markdown-table td",".chat-markdown-table th",".chat-markdown-table.chat-table-wide tr",".chat-markdown-rule"]){
  assert.doesNotMatch(rule(selector),/(?:^|;)(?:background:|border(?:-(?:top|right|bottom|left))?:[1-9])/,selector);
 }
 assert.doesNotMatch(css,/\.chat-markdown-table[^{}]*nth-child\([^{}]+\)[^{}]*\{[^}]*background:/);
 assert.match(rule(".chat-markdown-table th"),/font-weight:650/);
});
