const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync(require.resolve('../worker.js'),'utf8'),c=fs.readFileSync(require.resolve('../client.js'),'utf8');
function code(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return s.slice(i,j)}
function backup(stubs){
 const deps={SITE_AION:{id:'aion'},verifiedSiteZaiModels:async()=>[],adminRoutingAllowed:async()=>true,siteAionKey:async()=>'allowed',...stubs};
 return new Function(...Object.keys(deps),code(w,'function dedicatedPlainText(','async function requireSiteZai(')+';return {dedicatedBackupRoutes,dedicatedBackup}')(...Object.values(deps))
}
test('an unavailable optional route cannot veto the selected free provider or grant permission',async()=>{
 const fail=async()=>{throw Error('offline')};
 const {dedicatedBackupRoutes:plan}=backup({verifiedSiteZaiModels:fail,adminRoutingAllowed:fail});
 for(const provider of ['site-zai','site-aion'])assert.deepEqual(await plan({}, {},{chatMode:'free',provider},[],'text'),[]);
});
test('empty response switches once, output uses remaining budget, visible output prevents replay',async()=>{
 for(const partial of [true,false]){
  const calls=[],tokens=[];
  const send=async(...a)=>{calls.push(a);if(calls.length===1){if(partial)a[7]('abc');throw Object.assign(Error(),{code:'UPSTREAM_EMPTY'})}return {content:'ok'}};
  const {dedicatedBackup:run}=backup({callExternal:send,callDedicatedFreeText:send,siteZaiKey:()=>''});
  const result=run({}, {},{chatMode:'free',provider:'site-zai'},[],[],'standard',()=>18000,null,{code:'UPSTREAM_NETWORK'},'hi',0,t=>tokens.push(t),[{googleKey:'allowed',id:'g',googleText:'hi'},{aionKey:'allowed',id:'a'}]);
  if(partial){await assert.rejects(result,{code:'UPSTREAM_EMPTY'});assert.deepEqual(tokens,['abc']);assert.equal(calls.length,1)}
  else{assert.equal((await result).content,'ok');assert.equal(calls.length,2)}
  assert.equal(calls[0][11],18000);assert.equal(calls[0][13].firstResponseMs,9000);
 }
});
test('site resources do not consume personal request counts',()=>{
 const mode=new Function(code(w,'function modelUsageMode(','function utcUsageDay(')+';return modelUsageMode')();
 const group=new Function(code(c,'function usageSum(','function usageToken(')+code(c,'function usageProviderGroups(','function renderUsageOverview(')+';return usageProviderGroups')();
 const rows=['site-aion','site-ovh','site-zai','site-gemini','claude'].map(provider=>({provider,mode:mode(provider,'m',provider==='claude'?'personal':'free'),requests:1}));
 assert.deepEqual(rows.map(r=>r.mode),['free','free','free','free','personal']);
 assert.equal(group({rows},'personal').rows.length,1);assert.equal(group({rows},'shared').rows.length,4);
});
test('personal Gradio activity follows the bound operation',()=>{
 const tags=new Function('personalMedia','body','const nativeParts=[],video=null,context=[],nativeFiles=[],deepCtx=null;'+code(w,'const features=[];\n if(nativeParts','const recordAttempt=async(channel')+'return features');
 for(const [kind,feature] of [['image','image-generation'],['edit','image-edit'],['video','video-generation'],['','chat']])assert.deepEqual(tags(kind,{}),[feature]);
});
test('one receipt per primary operation, excluding shared calls and model tests',()=>{
 const {DatabaseSync}=require('node:sqlite'),db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE model_usage_receipts(user_id,day,mode,provider,features,succeeded,total_tokens)');
 const put=db.prepare("INSERT INTO model_usage_receipts VALUES(1,'today','personal',?,?,?,?)");
 put.run('site-aion','["chat"]',1,400);put.run('user','["chat","web-search"]',1,7);
 put.run('user','["vision","image-edit"]',0,null);put.run('user','["image-generation"]',1,null);put.run('user','["model-test"]',1,11);
 const sql=code(w,'SELECT f.value AS feature,','`).bind(user.id,win.first');
 const split=new Function(code(w,'function splitUsageFeatures(','async function modelUsageOverview(')+'return splitUsageFeatures')();
 const d=split(db.prepare(sql).all(1,'today','today'));db.close();
 assert.equal(d.features.find(r=>r.feature==='chat').requests,2);
 assert.equal(d.personalUsage.length,3);assert.equal(d.personalUsage.find(r=>r.feature==='chat').total_tokens,7);
 assert.equal(d.personalUsage.find(r=>r.feature==='image-edit').failed,1);
 assert.equal(d.personalUsage.find(r=>r.feature==='image-generation').total_tokens,null);
});
test('Claude cumulative output preserves initial input and code formatting',async()=>{
 const read=new Function('const CHAT_REPLY_CHARS=10000;'+code(w,'function verifiedTokenUsage(','function replyMedia(')+code(w,'function measuredUsageBilling(','function usageReceipt(')+w.match(/function replyWasLimited.*$/m)[0]+'\n'+code(w,'async function readChatCompletionStream(','async function callExternal(')+';return readChatCompletionStream')();
 const events=[{type:'message_start',message:{usage:{input_tokens:12,output_tokens:1}}},{type:'content_block_delta',delta:{type:'text_delta',text:'code\n  x'}},{type:'message_delta',usage:{output_tokens:6},delta:{stop_reason:'end_turn'}},{type:'message_stop'}];
 const r=await read(new Response(events.map(e=>'data: '+JSON.stringify(e)+'\n\n').join('')),'m',()=>{},'claude');
 assert.equal(r.usage.total,18);assert.equal(r.content,'code\n  x');assert.equal(r.incomplete,false);
});
