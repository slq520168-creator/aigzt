const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),css=fs.readFileSync("standalone/style.css","utf8"),html=fs.readFileSync("standalone/index.html","utf8");
const copy=html.match(/<p class="composer-note">([^<]+)<\/p>/)[1];
const factory=()=>Function("document","node",c.slice(c.indexOf("function syncReplyNote("),c.indexOf("function appendMessage(role,"))+";return syncReplyNote")(
 {querySelector:s=>s===".composer-note"?{textContent:copy}:null},(tag,className,textContent)=>({tag,className,textContent}));
function rowFixture(){return {children:[],querySelector(sel){assert.equal(sel,":scope > .message-reply-note");const x=this.children.find(y=>y.className==="message-reply-note");return x?{remove:()=>{this.children=this.children.filter(y=>y!==x)}}:null;},append(n){this.children.push(n);}}}
test("completed assistant messages get one visual note without changing reply text or being copied",()=>{
 const sync=factory(),row=rowFixture(),body={className:"bubble",textContent:"正文"};row.append(body);
 sync(row,true);sync(row,true);assert.equal(row.children.length,2);
 assert.deepEqual(row.children[1],{tag:"small",className:"message-reply-note",textContent:copy});
 assert.equal(body.textContent,"正文");
 sync(row,false);assert.deepEqual(row.children,[body]);
});
test("only finalized non-pending text branches add the 8px note; streaming and request text do not",()=>{
 const turn=c.slice(c.indexOf("function appendMessage(role,"),c.indexOf("let chatOpenEpoch="));
 assert.match(turn,/syncReplyNote\(row,Boolean\(messageId&&!incomplete&&!row.dataset.messageKind&&String\(content\|\|""\).trim\(\)\)\)/);
 assert.match(turn,/updateAssistantText\(bubble,content,true\)/);
 assert.match(css,/\.message\.assistant>\.message-reply-note\{[^}]*font-size:8px/);
 assert.equal(c.includes(copy),false);
});
