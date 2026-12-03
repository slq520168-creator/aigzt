const {readFileSync}=require("node:fs");
const {test}=require("node:test");
const assert=require("node:assert/strict");

const worker=readFileSync("standalone/worker.js","utf8");
const client=readFileSync("standalone/client.js","utf8");
const html=readFileSync("standalone/index.html","utf8");
const css=readFileSync("standalone/style.css","utf8");

const continuation=new Function(
 worker.slice(worker.indexOf("function unfinishedContinuationFence"),worker.indexOf("function groqMessageCost"))+
 ";return {unfinishedContinuationFence,unfinishedCodeAnchor,mergeCodeContinuation,mergeTextContinuation};"
)();

test("Plain prompt continuations do not require a source-code anchor",()=>{
 for(const opener of ["## Negative Prompt\n\n```","```text"]){
  const previous=opener+"\ntext, watermark, harsh shadows";
  const fence=continuation.unfinishedContinuationFence(previous);
  assert.equal(fence.plain,true);
  assert.equal(continuation.unfinishedCodeAnchor(previous),null);
  assert.equal(continuation.mergeTextContinuation(previous,"distorted faces\n```",fence),previous+"\ndistorted faces\n```");
  assert.equal(continuation.mergeTextContinuation(previous,"```text\ntext, watermark, harsh shadows, distorted faces\n```",fence),previous+", distorted faces\n```");
 }
 assert.equal(continuation.unfinishedContinuationFence("```text\nplain\n```"),null);
});

test("Unfinished source code still rejects a continuation with a mismatched anchor",()=>{
 const previous="```js\nconst result =";
 const anchor=continuation.unfinishedCodeAnchor(previous);
 assert.equal(anchor,"const result =");
 assert.throws(()=>continuation.mergeCodeContinuation(previous,"other code",anchor),{safeRetry:true});
 assert.equal(continuation.mergeCodeContinuation(previous,"const result = 1;\n```",anchor),previous+" 1;\n```");
});

test("The continuation control keeps a gutter and one unsaved excerpt",()=>{
 assert.match(css,/\.message\.assistant>\.message-continuation\{[^}]+padding:8px 36px 8px 0/);
 assert.match(client,/querySelector\(":scope > \.continuation-unsaved"\)\?\.remove\(\)/);
 const version=worker.match(/const ASSET_VERSION="([^"]+)"/)[1];
 assert.ok(html.includes("/app.js?v="+version));
 assert.ok(html.includes("/style.css?v="+version));
});
