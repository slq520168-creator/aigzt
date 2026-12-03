const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../worker.js'),'utf8');
const client=fs.readFileSync(require.resolve('../client.js'),'utf8');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
function traceFns(){return new Function('workSensitive',cut(source,'function workTraceField','async function deepRun')+';return {workTraceStep,workTraceResult};')(()=>false)}
function streamFn(){return new Function('deepNormalizeToolText','CHAT_REPLY_CHARS','workError',cut(source,'async function deepReadModelStream','async function deepAgent')+';return deepReadModelStream;')(s=>s.replace(/<\|DSML\|/ig,'<DSML_'),120000,s=>Error(s))}
function upstream(){let control;return {body:new ReadableStream({start(c){control=c}}),part(e){control.enqueue(new TextEncoder().encode('data: '+JSON.stringify(e)+'\n\n'))},end(){control.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));control.close()},break(){control.close()}}}
const model='deepseek-flash', wait=()=>new Promise(r=>setImmediate(r));
test('work text is delivered before the upstream finishes, and usage and finish state survive',async()=>{
 const u=upstream(),chunks=[];let ended=false;
 const p=streamFn()(u,model,'deepseek',t=>chunks.push(t)).then(r=>(ended=true,r));
 u.part({model,choices:[{delta:{content:'已找到测试文件'}}]});await wait();
 assert.deepEqual(chunks,['已找到测试文件']);assert.equal(ended,false);
 u.part({model,choices:[{delta:{content:'，继续。'},finish_reason:'stop'}]});
 u.part({model,usage:{total_tokens:91},choices:[]});u.end();
 const r=await p;assert.equal(r.choices[0].message.content,'已找到测试文件，继续。');assert.equal(r.usage.total_tokens,91);
});
test('native tool fragments reconstruct but never reach the visible reply',async()=>{
 const u=upstream(),chunks=[];const p=streamFn()(u,model,'deepseek',t=>chunks.push(t));
 const frame=(id,name,args,finish)=>({model,choices:[{delta:{tool_calls:[{index:0,id,function:{name,arguments:args}}]},...(finish?{finish_reason:finish}:{})}]});
 u.part(frame('call_1','repo_read','{"path":'));u.part(frame(undefined,undefined,'"README.md"}','tool_calls'));u.end();
 const r=await p;assert.deepEqual(chunks,[]);assert.equal(r.choices[0].message.tool_calls[0].function.arguments,'{"path":"README.md"}');
});
test('markup tool instructions and an interrupted tool round never leak or execute as completed',async()=>{
 const u=upstream(),chunks=[];const p=streamFn()(u,model,'deepseek',t=>chunks.push(t));
 for(const content of ['checking ','<','|DSML','|function_calls> args'])u.part({model,choices:[{delta:{content}}]});
 u.break();await assert.rejects(p,/未确认完成/);assert.deepEqual(chunks,['checking ']);
});
test('source operation starts before awaited work; zero counts, failed operations, and submitted-but-not-verified results are distinct',()=>{
 const {workTraceStep,workTraceResult}=traceFns(),events=[];const cb=e=>events.push(e);
 const step=workTraceStep(cb,'read','读取文件','docs/example.md');assert.equal(events[0].status,'running');
 step('done',workTraceResult('repo_read',{start:1,end:5,total:20}));
 assert.equal(events[0].id,events[1].id);assert.equal(events[1].target,'docs/example.md');
 assert.match(workTraceResult('repo_search',{matches:[],examinedFiles:['x']}),/0/);
 step('failed','读取失败');assert.equal(events.length,2);
 assert.match(source,/submitted.{0,90}未确认|submitted.{0,90}待核验/s);
 assert.match(client,/function updateWorkTrace\(/);assert.match(client,/"details","work-live-trace"/);
});
