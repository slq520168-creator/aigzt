const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const c=fs.readFileSync(require.resolve('../client.js'),'utf8'),w=fs.readFileSync(require.resolve('../worker.js'),'utf8');
const cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
test('unlock keeps saved authorizations, clears the active repo and repo connector, and blocks implicit routing',()=>{
 const tools={owner:'one',repoId:'a',repoFiles:'README.md',repositoryConsent:true,repos:[{id:'a'}],ids:['bbb0df76-66bd-4a24-ae4f-2aac4750d90b','mail'],taskChatId:'chat',taskId:'task'};
 const m=new Map(),deps={sessionStorage:{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)},chatTools:tools,syncChatToolsBadge:()=>{},renderChatTools:()=>{},syncMobileHeight:()=>{}};
 assert.match(c,/function setRepositoryUnlocked/);
 const get=new Function(...Object.keys(deps),cut(c,'function repositoryUnlockedKey','function chooseChatRepository')+';return {setRepositoryUnlocked,storedRepositoryUnlocked,personalRepositoryTurn}')(...Object.values(deps));
 get.setRepositoryUnlocked(true);
 assert.deepEqual(tools.repos,[{id:'a'}]);assert.deepEqual(tools.ids,['mail']);assert.equal(tools.repoId,'');assert.equal(tools.repositoryConsent,false);
 assert.equal(get.storedRepositoryUnlocked('one'),true);assert.equal(get.storedRepositoryUnlocked('two'),false);
 assert.deepEqual(get.personalRepositoryTurn({enabled:true,unlocked:true,deep:true,matched:true,selected:true,approved:true,approval:false}),{autoRepo:false,manualRepo:false});
 assert.deepEqual(get.personalRepositoryTurn({enabled:true,unlocked:false,deep:true,matched:true,selected:true,approved:true,approval:false}),{autoRepo:false,manualRepo:true});
});
test('unlocked mode does not accidentally reattach a repository by replaying work or inference',()=>{
 assert.match(c,/if\(chatTools\.repositoryUnlocked&&repositoryRequestLocked\(retryContext\?\.payload\)\)/);
 assert.match(c,/task\?\.scope\?\.repo.*scope\?\.repos\?\.length/);
 assert.match(w,/if\(b\.deepWork\.autoRepo===true&&b\.deepWork\.noRepository!==true\)/);
 assert.match(w,/if\(b\.deepWork\.noRepository===true&&\(b\.repositoryId\|\|b\.repositoryFiles\)\)/);
});
