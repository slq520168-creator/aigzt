const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync('standalone/worker.js','utf8');
const extract=(from,to,name)=>new Function(source.slice(source.indexOf(from),source.indexOf(to))+`;return ${name}`)();
const cases=[
 ['personal model',()=>extract('const CUSTOM_MODELS_SCHEMA=','async function customModelRow(','ensureCustomModelSchema'),db=>db],
 ['chat receipts',()=>extract('let stabilitySchema=null;','function cleanCatalogFavorite(','ensureStabilitySchema'),db=>({DB:db})]
];
for(const [name,load,wrap] of cases){
 test(`${name}: an unfinished earlier request must not hold later requests hostage`,async()=>{
  let calls=0, release;
  const operation=()=>++calls===1?new Promise(resolve=>{release=resolve}):Promise.resolve({success:true});
  const db={prepare:()=>({run:operation}),batch:operation};
  const ensure=load();
  const first=ensure(wrap(db));
  const second=ensure(wrap(db));
  try{assert.equal(calls,2,'second request must own its initialization');await second;await ensure(wrap(db));assert.equal(calls,2,'completed readiness is cached without another database request');}
  finally{release({success:true});await first;await second;}
 });
 test(`${name}: a failed initialization is retryable`,async()=>{
  let calls=0;
  const operation=()=>++calls===1?Promise.reject(Error('request ended')):Promise.resolve({success:true});
  const db={prepare:()=>({run:operation}),batch:operation};
  const ensure=load();
  await assert.rejects(ensure(wrap(db)),/request ended/);
  await ensure(wrap(db));await ensure(wrap(db));assert.equal(calls,2);
 });
}
