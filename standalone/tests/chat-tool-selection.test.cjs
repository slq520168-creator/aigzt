const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const c=read("client.js"),w=read("worker.js"),h=read("index.html"),s=read("style.css");
test("automatic and image modes never expose work icons",()=>{
 const fn=new Function(c.slice(c.indexOf("function chatToolVisibility("),c.indexOf("function chatToolVisible("))+";return chatToolVisibility")();
 assert.deepEqual(fn("auto","text",false,true,true,true),{repo:false,connector:false});
 assert.deepEqual(fn("personal","image",false,true,true,true),{repo:false,connector:false});
 assert.deepEqual(fn("free","text",false,true,true,false),{repo:true,connector:false});
 assert.deepEqual(fn("personal","text",false,true,false,false),{repo:false,connector:true});
 assert.deepEqual(fn("personal","text",false,true,false,true),{repo:true,connector:true});
});
test("one composer and inline picker, no legacy dialog",()=>{
 assert.match(h,/id="chatRepoButton"[^>]* hidden/);assert.match(h,/id="chatConnectorButton"[^>]* hidden/);
 assert.ok(h.indexOf('id="chatToolsPanel"')<h.indexOf('id="chatForm"'));
 assert.doesNotMatch(h,/id="chatToolsDialog"/);assert.match(s,/composer-connection\[hidden\]/);
 assert.match(c,/useRepo&&requestChatMode!=="auto"/);assert.match(w,/自动模式不开放仓库和连接器/);
 assert.match(c,/chatTools\.connectors\.length,chatTools\.agent/);
});
test("source and embedded assets compile and use the same version",()=>{
 assert.doesNotThrow(()=>new Function(c));assert.doesNotThrow(()=>new Function(w.replace("export default {","return {")));
 const v=w.match(/const ASSET_VERSION="([^"]+)"/)[1];assert.ok(h.includes("/app.js?v="+v)&&h.includes("/style.css?v="+v));
});
