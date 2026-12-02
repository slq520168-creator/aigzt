const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const js=fs.readFileSync("standalone/client.js","utf8");
test("startup restores existing tools route instead of erasing it",()=>{const start=js.slice(js.indexOf('document.addEventListener("DOMContentLoaded",async()=>{'));assert.match(start,/showWelcome\(\);updateModelTitle\(\);restoreWorkspaceRoute\(\);/);assert.doesNotMatch(start,/syncWorkspaceRoute\(""\)/);});
