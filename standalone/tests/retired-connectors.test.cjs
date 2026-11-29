const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const read=p=>fs.readFileSync("standalone/"+p,"utf8");
test("External tool connectors are retired, model settings and native attachments remain",()=>{
 const c=read("client.js"),w=read("worker.js"),h=read("index.html"),s=read("style.css");
 assert.doesNotMatch(c,/TOOL_CONNECTOR_CATALOG|wireToolConnectors|toolConnectorOwner/);
 assert.doesNotMatch(w,/toolConnectorRoute|executeConnectorChat|parseConnectorChat|repositoryModelTask/);
 assert.doesNotMatch(h,/connectorAction|connectorDialog/);
 assert.doesNotMatch(s,/composer-connectors|connector-page/);
 assert.match(w,/CONNECTOR_RETIRED/);
 assert.match(c,/fetchConnections/);
 for(const id of ["cameraAction","photosAction","filesAction","imageMode"])assert.ok(h.includes('id="'+id+'"'));
});
