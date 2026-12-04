const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),css=fs.readFileSync("standalone/style.css","utf8");
test("reply dots live beside the avatar; terminal and actual work stages remove them",()=>{
 const source=c.slice(c.indexOf("function setPortraitState(row,state){"),c.indexOf("/* Work animation controller */"));
 let indicator=null,timer=null;
 const avatar={dataset:{state:"idle"},isConnected:true,after(el){assert.equal(indicator,null);indicator=el}};
 const row={dataset:{},querySelector(s){if(s===":scope > .avatar-ai")return avatar;if(s===":scope > .assistant-reply-dots")return indicator;assert.fail(s)}};
 const node=(tag,cls)=>({tag,cls,children:[],attrs:{},setAttribute(k,v){this.attrs[k]=v},append(...children){this.children.push(...children)},remove(){indicator=null}});
 const f=new Function("node","window",source+"return setPortraitState")(node,{setTimeout(fn){timer=fn}});
 f(row,"thinking");assert.deepEqual(indicator.children.map(x=>x.tag),["i","i","i"]);assert.equal(indicator.attrs["aria-hidden"],"true");
 const same=indicator;f(row,"speaking");assert.equal(indicator,same);
 for(const state of ["finished","idle","error","creating"]){f(row,"thinking");f(row,state);assert.equal(indicator,null)}
 f(row,"thinking");row.dataset.workStage="tool";f(row,"thinking");assert.equal(indicator,null);
 delete row.dataset.workStage;f(row,"thinking");assert.ok(indicator);
 f(row,"finished");assert.equal(avatar.dataset.state,"finished");timer();assert.equal(avatar.dataset.state,"idle");
 assert.match(css,/\.message\.assistant>\.assistant-reply-dots\{grid-column:1;grid-row:1/);
 assert.doesNotMatch(source,/fetch\(|api\(/);
});
