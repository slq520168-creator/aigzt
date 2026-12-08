const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const c=fs.readFileSync("standalone/client.js","utf8");
const scope=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)}};
const source=c.slice(c.indexOf('let geminiConsentOwner='),c.indexOf('function setModel('));
const boot=(localStorage,sessionStorage,S)=>vm.runInNewContext(source+";({acceptGeminiRoute,geminiRouteAccepted,geminiConsentKey})",{localStorage,sessionStorage,S});
test("only actual prior acknowledgment is carried across tabs and remains tied to the same account",()=>{
 const local=scope(),old=scope(),S={user:{id:"a"}};
 let first=boot(local,old,S);
 assert.equal(first.geminiRouteAccepted(),false);
 old.setItem(first.geminiConsentKey("a"),"1");
 assert.equal(first.geminiRouteAccepted(),true);
 assert.equal(boot(local,scope(),S).geminiRouteAccepted(),true,"migrated acknowledgment survives a fresh tab");
 S.user={id:"b"};first=boot(local,scope(),S);
 assert.equal(first.geminiRouteAccepted(),false);assert.equal(first.acceptGeminiRoute(),true);
 assert.equal(boot(local,scope(),S).geminiRouteAccepted(),true);
 S.user=null;assert.equal(first.geminiRouteAccepted(),false);
});
test("unconfirmed site Gemini is not a quick-switch option and selecting it cannot open the catalog",()=>{
 const picker=c.slice(c.indexOf('function renderQuickModels('),c.indexOf('function updateComposerModel('));
 assert.match(picker,/quickModelRouteSelectable\(modelRoute\(m\)\)/);
 assert.match(picker,/quickModelRouteSelectable\(S\.provider\)/);
 const select=c.slice(c.indexOf('function setModel('),c.indexOf('let viewportLayoutFrame'));
 assert.doesNotMatch(select,/route==="site-gemini"[^\n]*openModels/);
});
