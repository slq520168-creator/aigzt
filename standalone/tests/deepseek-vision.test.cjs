const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const w=read("worker.js"),c=read("client.js"),h=read("index.html");
test("DeepSeek vision capability is precise and both routes transmit native images",()=>{
 for(const source of [w,c]){
  const fn=new Function(source.match(/function deepVisionModel\(model\)\{[^\n]+\}/)[0]+";return deepVisionModel")();
  assert.equal(fn("deepseek-flash"),true);assert.equal(fn("DeepSeek-V4-Pro"),false);assert.equal(fn("deepseek-v4-flash"),true);
 }
 assert.match(w,/id==="deepseek"&&deepVisionModel\(x.id\)/);
 assert.match(w,/!\["openrouter","groq","deepseek"\]\.includes\(provider\)/);
 assert.match(w,/attachNativeChatParts\(chatProviderHistory\(messages\),inputParts\)/);
 assert.match(w,/deepAgent\(env,user,model,selectedMessages,deepCtx,chatId,replyLevel,nativePlan\?\.parts\|\|\[\],recordAttempt,onActivity,persistRound\)/);
 assert.match(c,/requestModel=visionSwitch\?"deepseek-flash"/);
 assert.match(c,/cause\+" · "\+retained/);
 assert.ok(h.includes(w.match(/const ASSET_VERSION="([^"]+)"/)[1]));
 assert.doesNotThrow(()=>new Function(c));assert.doesNotThrow(()=>new Function(w.replace("export default {","return {")));
});
