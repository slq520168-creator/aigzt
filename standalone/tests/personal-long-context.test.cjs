const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const w=fs.readFileSync("standalone/worker.js","utf8"),c=fs.readFileSync("standalone/client.js","utf8");
const helper=new Function(w.slice(w.indexOf("const CHAT_REQUEST_BYTES="),w.indexOf("const dbGet="))+";return {parseChatRequest,personalLongChat,longPromptPreview,longPromptStored,saveLongChatPrompt,readLongChatPrompt}")();
test("personal text supports multi-megabyte input while other modes retain limits",async()=>{
 const message="text ".repeat(800000);
 const request=mode=>new Request("https://example.invalid",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chatMode:mode,provider:"deepseek",model:"deepseek-flash",message})});
 assert.equal((await helper.parseChatRequest(request("personal"))).message,message);
 await assert.rejects(helper.parseChatRequest(request("auto")),e=>e.status===413);
 await assert.rejects(helper.parseChatRequest(new Request("https://example.invalid",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chatMode:"personal",provider:"deepseek",message:"x".repeat(9*1024*1024)})})),e=>e.status===413);
});
test("long original is isolated by owner and compact preview is safe for D1",async()=>{
 const id="11111111-1111-1111-1111-111111111111",message="长内容".repeat(600000),map=new Map();
 const env={MEDIA:{put:async(k,v,o)=>map.set(k,{size:Buffer.byteLength(v),customMetadata:o.customMetadata,text:async()=>v}),get:async k=>map.get(k)}};
 await helper.saveLongChatPrompt(env,{id:"owner"},id,message);
 const body=helper.longPromptPreview(message,id),row={role:"user",id,body};
 assert.ok(body.length<3000);assert.equal(await helper.readLongChatPrompt(env,{id:"owner"},row),message);
 await assert.rejects(helper.readLongChatPrompt(env,{id:"other"},row));
 assert.equal(helper.longPromptStored({...row,id:"22222222-2222-2222-2222-222222222222"}),false);
});
test("actual current input is preserved and both chat endpoints share the request policy",()=>{
 assert.match(w,/kind==="chat"\?await parseChatRequest\(req\)/);
 assert.match(w,/current.body=message;current.fullContext=true/);
 assert.match(w,/i===newest\|\|m.fullContext===true\?body/);
 assert.match(w,/initialHistorySize\+190000/);
 assert.match(c,/result.userMessageBody/);
 assert.doesNotThrow(()=>new Function(w.replace("export default {","return {")));
 assert.doesNotThrow(()=>new Function(c));
});
test("long-message SSE and large text attachment share the same bounded personal path",()=>{
 assert.match(w,/userMessageBody:result.userMessageBody/);
 assert.match(w,/attachmentText\(entry,textLimit\)/);
 assert.match(w,/longPersonal&&inputBytes>PERSONAL_CHAT_REQUEST_BYTES/);
 assert.match(w,/largePrompt&&await readLongChatPrompt\(env,user,last\)!==message/);
 assert.match(c,/fullUserMessageText/);
 assert.match(c,/payload.deepWork\|\|largePersonal/);
});
