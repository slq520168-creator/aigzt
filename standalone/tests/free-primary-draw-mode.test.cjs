const {test}=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const c=fs.readFileSync(path.join(__dirname,'../client.js'),'utf8'),w=fs.readFileSync(path.join(__dirname,'../worker.js'),'utf8');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const body={chatMode:'free',imageProvider:'free',mode:'image',requestId:'11cd97bd-1bdd-4bb3-8f60-53f1e2b94baa',prompt:'蓝色茶杯'};
function media(){
 const writes=[],jobs=[],DB={prepare:sql=>({bind:(...args)=>({sql,args})}),batch:async rows=>writes.push(...rows)};
 const run=new Function('requireUser','parseJSON','MEDIA_UUID','dbGet','requireChatHistoryMode','prexzyAllowed','grexAllowed','anomanAllowed','lightcanvasAllowed','cloudinaryImageAllowed','KREA_STYLES','imageStyledPrompt','rejectRetiredImageEdit','submitKrea',cut(w,'async function mediaChat(','\n\nconst KREA=')+';return mediaChat')(
  u=>assert.ok(u.id),x=>x,/^[\da-f-]{36}$/i,async(_db,_q,id)=>({id,history_mode:id==='auto-chat'?'auto':'free'}),(chat,mode)=>{if(chat.history_mode!==mode)throw Object.assign(Error('wrong mode'),{status:409})},()=>true,()=>false,()=>false,()=>false,()=>false,{none:''},p=>p,()=>{},async(req,_env,_user,_mark,auto,mode)=>{jobs.push({payload:await req.json(),auto,mode});return {jobId:'job',model:'免费作图'}});
 return {writes,jobs,run:(b)=>run(b,{DB},{id:'member'})};
}
test('free primary never changes to auto and sends explicit free media scope; only the local draw shortcut remains intentionally auto',()=>{
 const s=cut(c,'async function sendMessage(','\nfunction ');
 assert.doesNotMatch(s,/switchChatMode\("auto"\)/);
 assert.match(s,/const freePrimaryDraw=selectedChatMode==="free"&&replyDraw&&submittedMode==="image"&&imageProvider==="free"/);
 assert.match(s,/const requestChatMode=replyDraw\?\(freePrimaryDraw\?"free":"auto"\)/);
 assert.match(s,/requestChatMode==="free"&&!freePrexzy&&!freePrimaryDraw&&!dedicatedFreeChoice/);
 assert.match(s,/freePrimaryDraw\?\{chatMode:"free"\}/);
 assert.match(c,/function appendLocalMessageActions\([\s\S]*?switchChatMode\("auto"\)/);
 assert.match(s,/forceFreeOnce\|\|\(!freePrimaryDraw&&!videoTurn&&requestProvider==="free"/);
});
test('free primary submits original public generation once and persists only a free history',async()=>{
 const a=media(),out=await a.run(body);assert.equal(out.pending,true);assert.equal(a.jobs.length,1);assert.equal(a.jobs[0].auto,true);assert.equal(a.jobs[0].mode,'free');assert.equal(a.jobs[0].payload.imageProvider,'free');
 assert.equal(a.writes.find(x=>x.sql.startsWith('INSERT INTO chats')).args.at(-1),'free');
 const existing=media();await existing.run({...body,chatId:'free-chat'});assert.equal(existing.jobs.length,1);assert.equal(existing.writes.some(x=>x.sql.startsWith('INSERT INTO chats')),false);
 const wrong=media();await assert.rejects(wrong.run({...body,chatId:'auto-chat'}),{status:409});assert.equal(wrong.jobs.length,0);
});
test('free primary cannot be a paid, image-edit, video, reference or silent provider-switch route',async()=>{
 for(const change of [{imageProvider:'replicate'},{imageProvider:undefined},{mode:'edit'},{mode:'video'},{allowPaid:true},{apiKey:'fake'},{imageIds:['a']},{imageId:'a'},{endImageId:'a'},{format:'x'},{prexzyPublicConsent:'prexzy-public-v1'},{requestId:'bad'}]){
  const a=media();await assert.rejects(a.run({...body,...change}),{status:403});assert.equal(a.jobs.length,0);
 }
});
test('free drawing job retains the original route order, free usage and does not modify auto/standalone jobs',async()=>{
 const calls=[];const fn=new Function('requireUser','parseJSON','rejectRetiredImageEdit','KREA_SHAPES','KREA_STYLES','dbRun',cut(w,'async function submitKrea(','async function failKreaJob(')+';return submitKrea')(()=>{},x=>x,()=>{},{portrait:[832,1216]},{'portrait-master':'',none:''},async(_db,sql,...args)=>{if(sql.startsWith('INSERT INTO image_jobs'))calls.push(JSON.parse(args[2]));});
 for(const [auto,mode] of [[true,'free'],[true,'auto'],[false,undefined]])await fn(body,{DB:{}},{id:'member'},()=>{},auto,mode);
 assert.equal(calls[0].drawOrder,'auto-no-vexa');assert.equal(calls[0].chatMode,'free');
 assert.equal(calls[1].drawOrder,'auto-no-vexa');assert.equal(calls[1].chatMode,undefined);
 assert.equal(calls[2].drawOrder,'standalone-no-vexa');assert.equal(calls[2].chatMode,undefined);
 assert.match(w,/replicate\?"personal":ref\.chatMode==="free"\?"free":"auto"/);
 assert.match(w,/level==="image"&&provider==="free"&&model==="free:auto"&&chatMode==="free"\?"free":modelUsageMode/);
});
