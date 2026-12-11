const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const c=read('client.js'),w=read('worker.js');
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
test('OpenRouter billing status disappears outside its original mode and does not select free models',()=>{
 const source=slice(c,'function scopeTextRouteFailure(','function switchChatMode(');
 const rows=[],conv={querySelectorAll:q=>{assert.equal(q,'[data-text-route-failure-mode]');return rows}};
 const h=new Function('$',source+';return {scopeTextRouteFailure,syncTextRouteFailures}')(()=>conv);
 const row={dataset:{},hidden:false};rows.push(row);
 h.scopeTextRouteFailure(row,'personal','free');assert.equal(row.hidden,true);
 h.syncTextRouteFailures('personal');assert.equal(row.hidden,false);
 h.syncTextRouteFailures('auto');assert.equal(row.hidden,true);
 const router=slice(c,'const routerBilling=','const retry=messageTool');
 assert.match(router,/openModels\(false,requestChatMode\)/);
 assert.doesNotMatch(router,/routerBilling\?"free"|sendMessage\(/);
 assert.match(c,/syncTextRouteFailures\(selectedChatMode\)/);
});
test('Google 400 is retained for explicit same-mode retry without a fabricated 15 minute model lock',()=>{
 const source=slice(c,'const unavailableChatModels=','let modelHistoryOwner')+slice(c,'function unavailableChatModel(','let catalogRefreshAt');
 const now={now:()=>1000};
 const h=new Function('S','Date','humanError',source+';return {noteSiteGeminiPrecondition,unavailableChatModel}')({user:{id:'a'}},now,e=>e.message);
 const m='gemini-3.5-flash-lite';
 assert.equal(h.noteSiteGeminiPrecondition('site-gemini',m,{code:'GEMINI_PRECONDITION',upstreamStatus:400}),false);
 assert.equal(h.unavailableChatModel('site-gemini',m),null);
 assert.equal(h.noteSiteGeminiPrecondition('site-gemini',m,{code:'BILLING',upstreamStatus:402,cooldownUntil:2200}),true);
 assert.equal(h.unavailableChatModel('site-gemini',m)?.code,'GEMINI_BILLING_BLOCK');
 now.now=()=>2200;assert.equal(h.unavailableChatModel('site-gemini',m),null);
 const chat=slice(w,'// Automatic vision may explicitly reclaim','onActivity?.({stage:"save-reply"})');
 assert.match(chat,/siteGemini[^\n]+GEMINI_PRECONDITION[^\n]+safeRetry=true/);
});
test('confirmed Google rejection reclaims the same saved turn exactly once',async()=>{
 const src=slice(w,'async function reservedSubmission(','\nasync function');
 let saved=null,attempt=0;
 const run=new Function('requireUser','parseChatRequest','ensureStabilitySchema','sha','dbGet','dbRun','chatResponseReceipt',src+';return reservedSubmission')(
  ()=>{},async req=>req,async()=>{},async x=>x,async()=>saved,
  async(_db,sql,...args)=>{
   if(sql.startsWith('INSERT'))saved={fingerprint:args[2],state:'pending',created_at:args[3]};
   else if(sql.includes("SET state='retryable'"))Object.assign(saved,{state:'retryable',result_json:args[0]});
   else if(sql.includes("SET state='pending'"))saved.state='pending';
   else if(sql.includes("SET state='complete'"))Object.assign(saved,{state:'complete',result_json:args[0]});
   return {meta:{changes:1}};
  },x=>x);
 const req={requestId:'12345678-1234-1234-1234-123456789121',chatMode:'free',provider:'site-gemini',message:'test'};
 const turn={chatId:'chat',userMessageId:'original-message'};
 const exec=async(entered,previous)=>{entered();if(++attempt===1){assert.equal(previous,null);throw Object.assign(Error('reported refusal'),{code:'GEMINI_PRECONDITION',safeRetry:true,savedTurn:turn})}assert.deepEqual(previous,turn);return {reply:'ok'}};
 const hit=()=>run(req,{DB:{}},{id:'owner'},'chat',exec);
 await assert.rejects(hit(),{code:'GEMINI_PRECONDITION',retryState:'SAVED_RETRYABLE'});
 assert.deepEqual(await hit(),{reply:'ok'});
 assert.deepEqual(await hit(),{reply:'ok',replayed:true});
 assert.equal(attempt,2);
});
