const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const read=f=>fs.readFileSync("standalone/"+f,"utf8"),js=read("client.js"),css=read("style.css"),html=read("index.html");
test("five local settings follow active accounts, preserve older sizes and scale the shared canvas",()=>{
 const code=js.slice(js.indexOf("const CHAT_TEXT_SIZE_KEY="),js.indexOf("const appearanceMedia="));
 const memory=new Map(),state={user:{id:"alice"}},root={dataset:{}};
 const f=new Function("localStorage","document","S","requestAnimationFrame","refreshUserMessageFolds",code+";return {savedChatTextSize,applyChatTextSize,accountChatTextSizeKey,normalizeChatTextSize}")({getItem:key=>memory.get(key)??null},{documentElement:root},state,()=>{},()=>{});
 assert.equal(f.savedChatTextSize(),"normal");
 memory.set("aigzt:chat-text-size","small");assert.equal(f.savedChatTextSize(),"xs");
 memory.set(f.accountChatTextSizeKey(),"lg");assert.equal(f.savedChatTextSize(),"lg");
 state.user={id:"bob"};memory.set(f.accountChatTextSizeKey(),"large");assert.equal(f.savedChatTextSize(),"xl");
 state.user={id:"alice"};f.applyChatTextSize(f.savedChatTextSize());assert.equal(root.dataset.chatTextSize,"lg");
 assert.deepEqual([...html.matchAll(/name="chatTextSize" value="([^"]+)"/g)].map(m=>m[1]),["xs","sm","normal","lg","xl"]);
 for(const level of ["xs","sm","lg","xl"])assert.match(css,new RegExp('data-chat-text-size="'+level+'"\\]\\{font-size:'));
 assert.equal(f.normalizeChatTextSize("bogus"),"normal");
});
test("both picked avatar controls are direct native file inputs, with date-busted account sync",()=>{
 const section=html.slice(html.indexOf('id="settingsAccount"'),html.indexOf('id="settingsCustom"'));
 assert.match(section,/<label class="avatar-native-picker settings-avatar-picker"[^>]*>[\s\S]*?id="settingsAvatarThumb"[\s\S]*?id="avatarInput"[^>]*type="file"/);
 assert.doesNotMatch(section,/>更换头像</);
 assert.match(js,/const targets=\[\$\("accountAvatar"\),\$\("settingsAvatarThumb"\)\]/);
 assert.match(js,/img\.src="\/api\/avatar\?v="\+Date\.now\(\)/);
 assert.match(js,/if\(S.user\?\.id!==owner\)return;\s*const verified=await refreshAvatar/);
});
