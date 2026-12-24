const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const c=fs.readFileSync('standalone/client.js','utf8'),w=fs.readFileSync('standalone/worker.js','utf8');
const cut=(s,x,y)=>s.slice(s.indexOf(x),s.indexOf(y,s.indexOf(x)));
test('selecting either bound Cloudflare image model immediately activates image mode for an ordinary prompt',()=>{
 const S={user:{id:'owner'},composerMode:'text',savedProviders:{dev:{model:'@cf/black-forest-labs/flux-2-dev'},fast:{model:'@cf/black-forest-labs/flux-1-schnell'}}},chosen=[];
 const body=cut(c,'function selectPersonalDrawAccount(','function updateComposerModel(');
 const run=new Function('S','personalDrawAccounts','writeModelPref','personalSiteDrawChoice','cloudflareCatalogImage','setComposerMode','updateComposerModel','let selectedImageProvider="free";'+body+';return typeof selectPersonalDrawAccount==="function"?selectPersonalDrawAccount:null;')(S,()=>Object.entries(S.savedProviders),(...v)=>chosen.push(v),()=>null,(p,m)=>p in S.savedProviders&&m===S.savedProviders[p].model,mode=>S.composerMode=mode,()=>{});
 assert.equal(typeof run,'function');
 for(const id of ['dev','fast']){S.composerMode='text';run(id,'owner');assert.equal(S.composerMode,'image');assert.equal(chosen.at(-1)[1],id)}
 S.composerMode='text';run('dev','other');assert.equal(S.composerMode,'text');
});
test('billing permission failure is not reported as insufficient image quota or accepted for paid use',async()=>{
 const snippet=cut(w,'function cloudflareImagePlanFromSubscriptions(','// Official supported catalog');
 const h=new Function('fetch','sha',snippet+';return {cloudflareImagePlan,cloudflarePlanFailure:typeof cloudflarePlanFailure==="function"?cloudflarePlanFailure:null};')(
  async()=>new Response('{}',{status:403}),async()=> 'hash');
 const plan=await h.cloudflareImagePlan({base_url:'https://api.cloudflare.com/client/v4/accounts/0123456789abcdef0123456789abcdef/ai/v1'},'fake');
 assert.equal(plan,'permission');assert.match(h.cloudflarePlanFailure(plan),/Billing Read/);assert.match(h.cloudflarePlanFailure('paid'),/付费套餐/);
 assert.equal(h.cloudflarePlanFailure('free'),'');
});
