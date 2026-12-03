import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";
const source=await readFile(new URL("../work/mcp-connectors.js",import.meta.url),"utf8");
test("You.com 402 hold never opens a provider connection, and preserves the saved identity",async()=>{
 let egress=0;
 const ctx={URL,Response,AbortController,setTimeout,clearTimeout,fetch:()=>{egress++;throw Error("unexpected egress")}};
 runInNewContext(source+"\nthis.tryCall=mcpDetect;this.showRecord=mcpPresent;",ctx);
 const url="https://api.you.com/mcp/free";
 await assert.rejects(ctx.tryCall({url},""),e=>e.code==="MCP_QUOTA_PAUSED"&&e.status===402);
 assert.equal(egress,0);
 const saved=ctx.showRecord({endpoint:url,status:"verified",name:"saved",tools:'["you-search"]',id:"retained"},new Map([[url,{}]]));
 assert.equal(saved.status,"paused_quota");assert.equal(saved.id,"retained");
 assert.equal(saved.upstreamStatus,402);assert.equal(saved.tools.length,0);
});
