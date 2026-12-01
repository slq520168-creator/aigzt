const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const read=p=>fs.readFileSync("standalone/"+p,"utf8");
test("Legacy generic connectors stay retired; authorized chat connectors replace them",()=>{
 const c=read("client.js"),w=read("worker.js"),h=read("index.html"),s=read("style.css");
 assert.doesNotMatch(c,/TOOL_CONNECTOR_CATALOG|wireToolConnectors|toolConnectorOwner/);
 assert.doesNotMatch(w,/toolConnectorRoute|executeConnectorChat|parseConnectorChat|repositoryModelTask/);
 assert.doesNotMatch(h,/connectorAction|connectorDialog/);
 assert.doesNotMatch(s,/composer-connectors|connector-page/);
 assert.match(w,/请从聊天输入框选择已授权的连接器/);assert.match(w,/installedManusConnectors/);assert.match(h,/id="chatConnectorButton"/);
 assert.match(c,/fetchConnections/);
 for(const id of ["cameraAction","photosAction","filesAction","imageMode"])assert.ok(h.includes('id="'+id+'"'));
});
