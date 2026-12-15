const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8");
const cut=(a,b)=>w.slice(w.indexOf(a),w.indexOf(b,w.indexOf(a)));
const fresh=()=>Function(cut("function isolateFreshImageTurn(","function ordinaryTaskHistory(")+";return isolateFreshImageTurn")();
test("fresh uploads keep this prompt and all five images, not the old cafe response",()=>{
 const only=fresh(),messageId="new-five";
 const parts=Array.from({length:5},(_,i)=>({type:"image_url",image_url:{url:"data:image/png;base64,"+Buffer.from("new-image-"+(i+1)).toString("base64")}}));
 assert.equal(only({messageId,imageCount:5,attachmentCount:5,typed:""}),true);
 assert.equal(only({messageId,imageCount:5,attachmentCount:5,typed:"根据这五张图片分别给作图提示词"}),true);
 const attach=Function(cut("function attachNativeChatParts(","const screenshotGuidance=")+";return attachNativeChatParts")();
 const newTurn={role:"user",content:"根据这五张图片分别给作图提示词"};
 const wire=attach([newTurn],parts,true);
 assert.equal(wire.length,1);
 assert.equal(wire[0].content[0].text,newTurn.content);
 assert.deepEqual(wire[0].content.filter(x=>x.type==="image_url"),parts);
});
test("no new images, deliberate historical comparisons, creation, mixed files and work preserve prior behavior",()=>{
 const only=fresh(),base={messageId:"new",imageCount:2,attachmentCount:2,typed:"识图"};
 for(const opts of [{messageId:null},{imageCount:0,attachmentCount:0},{attachmentCount:3},{continuation:true},{work:true},{video:true},{outputImages:true},{imageOnly:true},{typed:"和上一批图对比一下"},{typed:"把之前的图片和现在这张比较"}])assert.equal(only({...base,...opts}),false,JSON.stringify(opts));
});
test("fresh context bypasses previous turns and project or memory reads without mutating saved history",()=>{
 const c=cut("async function chat(req,","/* User-authorized Gemini TTS.");
 assert.match(c,/const freshImageTurn=isolateFreshImageTurn\(/);
 assert.match(c,/const previous=deepCtx\|\|freshImageTurn\?null/);
 assert.match(c,/freshImageTurn\?\[\{id:messageId,role:"user",body:modelMessage\}\]/);
 assert.match(c,/if\(!freshImageTurn&&!continuationFence\?\.imagePrompt&&!siteGemini&&!siteZai&&!deepCtx&&preference/);
 assert.doesNotMatch(c,/DELETE FROM messages/);
});
