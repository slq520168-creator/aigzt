const {test}=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const c=fs.readFileSync(path.join(__dirname,'../client.js'),'utf8'),w=fs.readFileSync(path.join(__dirname,'../worker.js'),'utf8'),m=fs.readFileSync(path.join(__dirname,'../work/mcp-connectors.js'),'utf8');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const uuid="bd77be9d-693e-4db4-b3af-6a6f02b5fa4a",connectionId="12d3a6f0-f66f-4a1a-89e1-b50676f713a3",body={chatMode:"personal",imageProvider:"aicreate",mode:"image",requestId:uuid,mcpConnectionId:connectionId,prompt:"A ceramic cup",shape:"landscape169",style:"none"};
const png=Buffer.from([137,80,78,71,13,10,26,10]);
function media(bound=true){
 const writes=[],checks=[],DB={prepare:sql=>({bind:(...args)=>({sql,args})}),batch:async rows=>writes.push(...rows)};
 const run=new Function('requireUser','parseJSON','MEDIA_UUID','dbGet','requireChatHistoryMode','boundAICreateImage','mcpAICreateInput','aicreateShapeRatio','AICREATE_IMAGE_DISPLAY','AICREATE_IMAGE_KIND','KREA_STYLES','imageStyledPrompt','rejectRetiredImageEdit','submitKrea',cut(w,'async function mediaChat(','\n\nconst KREA=')+';return mediaChat')(
  u=>assert.ok(u.id),x=>x,/^[\da-f-]{36}$/i,async()=>({id:"existing",history_mode:"free"}),(chat,mode)=>{if(chat.history_mode!==mode)throw Object.assign(Error("wrong history scope"),{status:409})},
  async(_env,user,id)=>{checks.push([user.id,id]);return bound&&id===connectionId?{id}:null},b=>{assert.equal(b.input.ratio,"16:9");assert.equal(b.input.prompt,body.prompt);assert.equal(b.mode,"personal")},
  ()=>"16:9","AICreate · FLUX","image-aicreate-mcp-free",{none:""},p=>p,()=>{},()=>{throw Error("must not use the automatic pool")});
 return {writes,checks,run:b=>run(b,{DB},{id:"member"})};
}
test("direct original chat media endpoint writes personal history and one job with bound AICreate account",async()=>{
 const h=media(),d=await h.run(body);assert.equal(d.model,"AICreate · FLUX");assert.equal(d.pending,true);assert.equal(h.checks.length,1);
 const j=h.writes.find(x=>x.sql.startsWith("INSERT INTO image_jobs"));assert.deepEqual(JSON.parse(j.args[2]),{v:20,phase:"new",chatMode:"personal",p:body.prompt,s:"landscape169",connectionId});assert.equal(j.args.at(-1),"image-aicreate-mcp-free");
 assert.equal(h.writes.find(x=>x.sql.startsWith("INSERT INTO chats")).args.at(-1),"personal");
 assert.equal(h.writes.filter(x=>x.sql.startsWith("INSERT INTO messages")).length,2);
});
test("AICreate media cannot cross mode or attach files or skip personal connection",async()=>{
 for(const diff of [{chatMode:"free"},{chatMode:"auto"},{mode:"edit"},{mode:"video"},{imageIds:[uuid]},{allowPaid:true},{mcpConnectionId:"wrong"}]){
  const h=media();await assert.rejects(h.run({...body,...diff}),{status:403});assert.equal(h.writes.length,0);
 }
 const h=media(false);await assert.rejects(h.run(body),{status:403});assert.equal(h.writes.length,0);
 const scope=media();await assert.rejects(scope.run({...body,chatId:"existing"}),{status:409});
});
function statusHarness({bound=true,claim=true}={}){
 const calls=[],writes=[],fail=[];
 const src=cut(w,"const AICREATE_IMAGE_DISPLAY=","async function mediaChat(");
 const fn=new Function("dbGet","mcpEnsureSchema","MCP_ID","MCP_AICREATE_ENDPOINT","mcpAICreateInput","mcpAllowedEndpoints","mcpDetect","dbRun","failKreaJob","response","fromB64","detectImage","imageDimensions","rememberEdit","recordModelUsage","transientImageUrl",src+";return aicreateStatus")(
  async(_db,_q,uid,id,ep)=>{assert.equal(uid,"member");assert.equal(id,connectionId);assert.equal(ep,"https://aicreate.com/api/mcp");return bound?{id,endpoint:ep,ciphertext:"",status:"verified",tools:'["generate_image"]'}:null},
  async()=>{},/^[\da-f-]{36}$/i,"https://aicreate.com/api/mcp",b=>({name:"generate_image",arguments:{prompt:b.input.prompt,width:1536,height:864}}),
  ()=>new Map([["https://aicreate.com/api/mcp",{url:"https://aicreate.com/api/mcp",auth:"public"}]]),
  async(endpoint,token,selected)=>{calls.push({endpoint,token,selected});return {image:"data:image/png;base64,"+png.toString("base64"),width:1536,height:864}},
  async(_db,q,...args)=>{writes.push({q,args});return {meta:{changes:q.includes("status='recovering',checked_at")?(claim?1:0):1}}},
  async(_e,_j,msg)=>fail.push(msg),x=>x,s=>Buffer.from(s,"base64"),()=> "image/png",()=>({width:1536,height:864}),async()=>{},async()=>{},(b,mime)=>"data:"+mime+";base64,"+b.toString("base64"));
 const job={id:uuid,user_id:"member",charged_day:"image-aicreate-mcp-free",status:"pending",checked_at:0,created_at:Date.now(),external_id:"original"},ref={v:20,chatMode:"personal",p:body.prompt,s:"landscape169",connectionId};
 return {calls,writes,fail,run:(changed={})=>fn({DB:{}},{id:"member"},{...job,...changed},ref)};
}
test("HD job uses one durable claim, no fallback, no replay while recovering, no generation after unbind",async()=>{
 const h=statusHarness(),r=await h.run();assert.equal(r.done,true);assert.equal(r.model,"AICreate · FLUX");assert.equal(h.calls.length,1);assert.equal(h.calls[0].token,"");assert.equal(h.calls[0].selected.arguments.width,1536);assert.match(h.writes[0].q,/status='pending'.*charged_day='image-aicreate-mcp-free'/);
 const blocked=statusHarness({claim:false});assert.equal((await blocked.run()).pending,true);assert.equal(blocked.calls.length,0);
 const recovering=statusHarness();assert.equal((await recovering.run({status:"recovering",checked_at:Date.now()})).pending,true);assert.equal(recovering.calls.length,0);
 const unbound=statusHarness({bound:false});assert.equal((await unbound.run()).failed,true);assert.equal(unbound.calls.length,0);
 assert.match(w,/job.charged_day!==AICREATE_IMAGE_KIND/);assert.match(w,/if\(ref.v===20\)return aicreateStatus/);
});
test("existing drawing model picker uses original input and ratio/draft/history; no independent AICreate dialog; native high resolutions",()=>{
 const pick=cut(c,"function chooseAICreateDraw(","function renderZSkyBinding(");
 assert.match(pick,/setComposerMode\("image"\)/);assert.match(pick,/selectedImageProvider="aicreate"/);assert.doesNotMatch(pick,/show\(|showModal\(|zskyMediaDialog/);
 assert.doesNotMatch(c,/function openAICreateMedia\(/);
 assert.equal(pick.includes("aicreateImageMode"),false,"picker selection must not address removed plus button");
 const selection=cut(c,"function selectPersonalDrawAccount(","function updateComposerModel(");
 assert.match(selection,/if\(id==="site-image:aicreate"\)\{chooseAICreateDraw\(\);return\}/);
 assert.match(c,/siteDraw.provider==="aicreate"\?\{mcpConnectionId:siteDraw.connectionId\}/);
 assert.match(c,/siteDraw\?\.provider==="aicreate"\?/);
 for(const d of ['"1:1":[1536,1536]','"3:4":[1152,1536]','"4:3":[1536,1152]','"16:9":[1536,864]','"9:16":[864,1536]'])assert.ok(m.includes(d),d);
});
