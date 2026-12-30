import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const c=fs.readFileSync(new URL('../client.js',import.meta.url),'utf8'),w=fs.readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const section=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
test('switch isolates real active conversation, drafts, attachments and outstanding history requests',()=>{
 const field={value:""},store=new Map(),fetched=[];
 const scope=vm.createContext({S:{user:{id:"u1"},chatId:"auto1",chats:[{id:"auto1"}],attachments:[],activeProjectId:null,archivedView:false},
  selectedChatMode:"auto",normalDraftOwner:null,modeAttachmentDrafts:new Map(),legacyHistoryView:false,legacyChatOpen:false,chatOpenEpoch:9,chatOpenLoading:true,chatFetchSerial:3,historyScope:"old",historyNextCursor:"more",historyLoading:true,
  $:()=>field,setComposerDraft:v=>field.value=v,readModelPref:k=>store.get(k)??null,writeModelPref:(k,v)=>store.set(k,v),localProfileKey:()=>"u1",
  newChat:(keep,preserve)=>{assert.equal(preserve,true)},renderAttachments(){},fetchChats:()=>fetched.push('fetch'),URLSearchParams});
 const code=section(c,'function setChatModeScope(','function chatModelStorageKey(')+section(c,'function modeDraftOwner(','function setFreeToolsMode(')+section(c,'function historyListMode(','function mergeHistoryRows(');
 vm.runInContext(code,scope);
 const evalIn=code=>vm.runInContext(code,scope);
 evalIn('syncNormalDraftOwner(true);$("prompt").value="automatic";S.attachments=[{id:"auto"}];setChatModeScope("free")');
 assert.equal(field.value,"");assert.equal(scope.S.chatId,null);assert.equal(scope.S.chats.length,0);assert.equal(scope.S.attachments.length,0);assert.equal(scope.chatOpenLoading,false);assert.equal(scope.historyNextCursor,null);
 evalIn('$("prompt").value="free";S.attachments=[{id:"free"}];setChatModeScope("personal");$("prompt").value="personal";setChatModeScope("local");$("prompt").value="local";S.attachments=[{id:"local"}];setChatModeScope("auto")');
 assert.equal(field.value,"automatic");assert.equal(scope.S.attachments[0].id,"auto");
 assert.match(evalIn('chatHistoryUrl("p")'),/mode=auto&cursor=p/);
 evalIn('setChatModeScope("free")');assert.equal(field.value,"free");assert.equal(scope.S.attachments[0].id,"free");
 evalIn('setChatModeScope("personal")');assert.equal(field.value,"personal");
 evalIn('setChatModeScope("local")');assert.equal(field.value,"local");assert.equal(scope.S.attachments[0].id,"local");
 assert.equal(fetched.length,5,'local mode never fetches cloud history');
});
test('server guards scope before downstream model calls; recalls and archive are scoped',()=>{
 const chat=section(w,'async function chat(req,','function voice');
 assert.ok(chat.indexOf('requireChatHistoryMode(historyChat')<chat.indexOf('requireSiteGemini(req'));
 const media=section(w,'async function mediaChat(','async function');
 assert.ok(media.indexOf('requireChatHistoryMode(exists,modeScope)')<media.indexOf('prepareAutoMedia(env'));
 const recall=section(w,'async function recentOtherChatContext(','async function getUser(');
 assert.match(recall,/c\.history_mode=\?/);assert.match(recall,/history_mode=\? AND id<>\?/);
 assert.match(w,/c\.project_id=\? AND c\.id<>\? AND c\.history_mode=\?/);
 assert.match(w,/WHERE user_id=\? AND history_mode=\? AND archived_at=0 AND pinned_at=0/);
});
test('local search does not call cloud search; local draw changes mode before using only description',()=>{
 const search=section(c,'function queueChatSearch(','function searchChats(');
 assert.match(search,/selectedChatMode==="local"[\s\S]*renderChatSearchRows\(rows\)[\s\S]*return;/);
 assert.match(search,/mode="\+encodeURIComponent\(mode\)/);
 const draw=section(c,'function appendLocalMessageActions(','function switchChatMode(');
 assert.match(draw,/switchChatMode\("auto"\)[\s\S]*S\.attachments=\[\][\s\S]*setComposerDraft\(text\)/);
 assert.doesNotMatch(draw,/sendMessage\(/);
});
