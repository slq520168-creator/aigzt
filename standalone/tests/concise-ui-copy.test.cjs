const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const client=fs.readFileSync('standalone/client.js','utf8'),worker=fs.readFileSync('standalone/worker.js','utf8'),html=fs.readFileSync('standalone/index.html','utf8');
const extract=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
test('known GitHub reset is displayed in Beijing time; unknown reset does not fabricate a time',()=>{
 const fn=new Function(extract(client,'function repoCatalogRateMessage(','async function requestRepoCatalogPage(')+';return repoCatalogRateMessage')();
 assert.equal(fn(null),'GitHub 限流 · 未提供恢复时间，稍后重试');
 assert.match(fn({reportedRetryAt:Date.UTC(2026,11,28,13,9,33)}),/21:09:33（北京时间）后重试/);
 assert.doesNotMatch(fn(null),/Token|现有连接|额度/);
 const wait=new Function(extract(worker,'function githubWorkWaitMessage(','function deepWorkRateError(')+';return githubWorkWaitMessage')();
 assert.match(wait(null),/恢复时间未提供/);
 assert.match(wait(Date.UTC(2026,11,28,13,9,33)),/21:09:33（北京时间）/);
 assert.doesNotMatch(wait(null),/Token/);
});
test('short error text leaves quota, frequency, shared pool and billing codes distinct',()=>{
 const fn=new Function(extract(worker,'function classifyModelFailure(','async function externalModelFailure(')+';return classifyModelFailure')();
 const row=(status,kind)=>fn(status,{error:{metadata:{limit_source:kind}}},'openrouter');
 for(const [status,kind,code,phrase] of [[429,'openrouter_free_tier_daily','SHARED_QUOTA','免费日请求限制'],[429,'upstream_provider_shared_pool','SHARED_QUOTA','上游共享池限制'],[429,'openrouter_free_tier_per_minute','RATE_LIMIT','分钟限速'],[402,'openrouter_in_flight_budget','UPSTREAM_CONCURRENCY','并发预算限制'],[402,'openrouter_credits','BILLING','账户信用额度限制'],[402,'openrouter_key_limit','BILLING_LIMIT','Key 消费限额']]){
  const result=row(status,kind);assert.equal(result.code,code);assert.ok(result.message.includes(phrase));assert.ok(result.message.includes(String(status)));assert.ok(result.message.length<65);
 }
 assert.equal(fn(429,{},'cloudflare-workers-ai').code,'LIMIT_UNKNOWN');
 assert.match(fn(429,{},'cloudflare-workers-ai').message,/原因未明确/);
});
test('redundant copy is absent but authorization, cost, attachment warnings and existing buttons remain',()=>{
 assert.doesNotMatch(client,/个人模式与工作任务使用独立授权额度/);
 assert.doesNotMatch(client,/已读取的仓库仍可查看，现有连接不受影响/);
 assert.match(html,/id="allowPaid"/);assert.match(html,/可能产生费用/);
 assert.match(html,/临时附件达 2 GB 自动清理/);
 assert.match(html,/id="settingsOpenConnections"/);assert.match(html,/id="settingsConnectorManager"/);
 assert.match(client,/原图与消息已保留/);
 assert.match(client,/status.title=providerLabel\(requestProvider\)\+" · "\+requestModel\+" · "\+humanError\(e\)/);
});
