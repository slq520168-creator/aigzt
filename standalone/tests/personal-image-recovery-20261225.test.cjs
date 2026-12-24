const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const c=fs.readFileSync('standalone/client.js','utf8'),w=fs.readFileSync('standalone/worker.js','utf8');
const cut=(s,x,y)=>s.slice(s.indexOf(x),s.indexOf(y,s.indexOf(x)));
function retryHarness(mode='personal'){
 const calls=[],S={busy:false,freeToolsMode:false,user:{id:'owner',lightcanvasImage:true,cloudinaryImage:true},attachments:[]};
 const h=new Function('S','selectedChatMode','messageQuestion','messageDraft','writeModelPref','$','updateComposerModel','refreshChatModeUI','sendMessage','flashError','renderAttachments','confirm','PERSONAL_HF_IMAGE_MODEL','CF_IMAGE_TIERS',
  'let selectedImageProvider="free";'+cut(c,c.includes('function personalSiteRetryModel(')?'function personalSiteRetryModel(':'function retiredImageMessage(','/* File content is created')+';return {retryImageMessage,retiredImageMessage,selected:()=>selectedImageProvider};')
 (S,mode,r=>r.question,(...v)=>{calls.push(['draft',...v]);return true},(...v)=>calls.push(['pref',...v]),()=>({setAttribute(){}}),()=>{},()=>{},()=>calls.push(['send']),v=>calls.push(['error',v]),()=>{},()=>true,'hf',{});
 return {h,calls,S};
}
test('LightCanvas and Cloudinary retry their own personal route, even if another model is selected',()=>{
 for(const [model,provider] of [['ming-image-0.2-design','lightcanvas'],['nano-banana-2-lite','cloudinary']]){
  const {h,calls}=retryHarness();
  h.retryImageMessage({isConnected:true,dataset:{usedModel:model},question:'red cup'});
  a.equal(h.selected(),provider);
  a.deepEqual(calls.find(x=>x[0]==='draft'),['draft','red cup',false,'image']);
  a.equal(calls.filter(x=>x[0]==='send').length,1);
 }
});
test('Cloudinary and LightCanvas edit retries preserve original reference and never cross a mode',()=>{
 const id='11111111-1111-4111-8111-111111111111';
 for(const [model,provider] of [['z-image-turbo','lightcanvas'],['nano-banana-2-lite-edit','cloudinary']]){
  const row={isConnected:true,dataset:{usedModel:model},question:'make blue\n[文件：参考图](/api/files/'+id+')'};
  const {h,calls,S}=retryHarness();
  a.equal(h.retiredImageMessage(row),false);
  h.retryImageMessage(row);
  a.equal(h.selected(),provider);a.equal(S.attachments[0].id,id);
  a.equal(calls.filter(x=>x[0]==='send').length,1);
  const wrong=retryHarness('auto');wrong.h.retryImageMessage(row);
  a.equal(wrong.calls.filter(x=>x[0]==='send').length,0);
 }
});
test('Anoman explicit rate rejection releases reservation, an ambiguous 5xx does not',async()=>{
 const run=async status=>{
  const changes=[],failures=[];
  const h=new Function('fetch','dbRun','dbGet','failKreaJob','response',cut(w,'const ANOMAN_IMAGE_MODEL=','const PREXZY_IMAGE_DISPLAY=')+';return anomanStatus;')(
   async()=>new Response('{}',{status}),async(db,sql,...params)=>{changes.push({sql,params});return {meta:{changes:1}}},async()=>({}),async(...v)=>failures.push(v),v=>v);
  const result=await h({DB:{},ANOMAN_IMAGE_API_KEY:'fake',AIGZT_ADMIN_OWNER_ID:'owner'},{id:'owner'},{id:'job',created_at:Date.now(),status:'pending',checked_at:0,external_id:'{"v":17}'},{v:17,p:'cup',phase:'new'});
  return {changes,failures,result};
 };
 const no=await run(429);
 a.equal(no.result.code,'ANOMAN_HTTP_429');a.ok(no.changes.some(x=>x.params.some(p=>typeof p==='string'&&p.includes('"quotaReleased":true'))));a.equal(no.failures.length,0);
 a.ok(no.changes[0].sql.includes('quotaReleased'));
 const maybe=await run(502);a.equal(maybe.result.code,'ANOMAN_HTTP_502');a.equal(maybe.failures.length,1);
 a.ok(!maybe.changes.some(x=>x.params.some(p=>typeof p==='string'&&p.includes('"quotaReleased":true'))));
});
test('LightCanvas distinguishes a provider-reported zero balance from an unrecognized or ineligible quota',()=>{
 const h=new Function('fetch',cut(w,'const LIGHTCANVAS_MODELS=','const ANOMAN_IMAGE_MODEL=')+';return typeof lightcanvasQuotaFailure==="function"?lightcanvasQuotaFailure:null;')();
 a.equal(typeof h,'function');
 a.match(h({eligible:true,remaining:0,default_quality:'standard'}),/用完/);
 a.match(h({eligible:false,remaining:5,default_quality:'standard'}),/资格/);
 a.match(h({eligible:true,remaining:null,default_quality:'standard'}),/无法核实/);
 a.equal(h({eligible:true,remaining:5,default_quality:'standard'}),'');
});
