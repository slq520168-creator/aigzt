const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const text=fs.readFileSync(path.join(__dirname,process.env.CATALOG_FILE||"../work/work-provider-evidence.js"),"utf8");
function run(fetch){const c={fetch,AbortSignal,TextDecoder,Response,Date};vm.runInNewContext(text+"\nthis.check=readYouAccountCredit",c);return c.check}
test("read-only billing request has a fixed HTTPS destination and reports cents, never an account ID",async()=>{
 const get=run(async(url,opts)=>{assert.equal(url,"https://api.you.com/v1/billing/account_balance");assert.equal(opts.method,"GET");assert.equal(opts.redirect,"manual");assert.equal(opts.headers["X-API-Key"],"test-key-9876");return Response.json({data:{type:"tenant",id:"PRIVATE-ID",attributes:{balance:155.25}}})});
 const r=await get("test-key-9876");assert.equal(r.balanceCents,155.25);assert.equal(r.currency,"USD");assert.equal(r.resetAt,null);assert.ok(!JSON.stringify(r).includes("PRIVATE-ID"));
});
test("invalid, missing and nonnumeric provider balances are errors instead of zero",async()=>{
 for(const x of [null,undefined,"34",-1])await assert.rejects(run(async()=>Response.json({data:{attributes:{balance:x}}}))("test-key-9876"),e=>e.status===502);
 let calls=0;await assert.rejects(run(async()=>{calls++})("bad\r\nHEADER"),e=>e.status===400);assert.equal(calls,0);
});
test("auth denial, rate reset and unsafe redirects are accurately reported",async()=>{
 for(const [status,expected] of [[401,401],[403,403],[429,429],[302,502]]){
  const call=run(async()=>new Response(null,{status,headers:{location:"https://other.example", "retry-after":"120"}}));
  await assert.rejects(call("test-key-9876"),e=>e.status===expected&&(status!==429||e.retryAfter===120));
 }
});
