const test=require('node:test'),assert=require('node:assert/strict'),{readFileSync}=require('node:fs');
const src=readFileSync(require('node:path').join(__dirname,'../worker.js'),'utf8');
const client=readFileSync(require('node:path').join(__dirname,'../client.js'),'utf8');
function helpers(){
 const a=src.indexOf('function cloudflareImagePlanFromSubscriptions('),b=src.indexOf('// Official supported catalog',a);
 assert.ok(a>=0&&b>a,'must evaluate actual subscription evidence');
 return new Function(src.slice(a,b)+';return {cloudflareImagePlanFromSubscriptions}')();
}
const free={state:'Provisioned',price:0,rate_plan:{id:'WORKERS_FREE'}};
const paid={state:'Paid',price:5,rate_plan:{id:'WORKERS_PAID'}};
const result=(...rows)=>({success:true,result:rows});
test('only authoritative current free subscription can suppress confirmation',()=>{
 const {cloudflareImagePlanFromSubscriptions:plan}=helpers();
 assert.equal(plan(result(free)),'free');
 assert.equal(plan(result(paid)),'paid');
 assert.equal(plan(result(free,paid)),'paid');
 assert.equal(plan(result(free,{state:'Paid',rate_plan:{id:'PARTNERS_WORKERS_ENT'}})),'paid');
 for(const value of [result(),null,{success:false,result:[free]},result({...free,state:'Expired'}),result({...free,price:5}),{...result(free),result_info:{total_pages:2}}])assert.equal(plan(value),'unknown');
});
test('official 3036 is identified separately without blocking subsequent provider requests',()=>{
 assert.match(src,/status===429&&code===3036/);
 assert.match(src,/cloudflare_daily_neurons/);
 assert.doesNotMatch(src,/cloudflareImageExhausted/);
});
test('a browser cannot remove paid confirmation without backend checking the bound token',()=>{
 assert.match(src,/cloudflareImagePlan\(customConnection,key\)/);
 assert.match(client,/cloudImageFreeOnly/);
 assert.match(src,/b\.cloudImageFreeOnly===true/);
});
