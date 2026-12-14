'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const p=require('./policy.cjs');
test('only exact official HTTPS origin is trusted',()=>{assert.equal(p.launchURL(),'https://aigzt.youxuansi.online/');for(const u of ['http://aigzt.youxuansi.online','https://aigzt.youxuansi.online.evil.test','https://x@aigzt.youxuansi.online','https://aigzt.youxuansi.online:8443','file:///etc/passwd','javascript:1'])assert.equal(p.official(u),false,u);assert.equal(p.official(p.launchURL()),true);});
test('only trusted main frame can request approved permissions',()=>{assert.equal(p.trustedPermission(p.launchURL(),'media',true),true);assert.equal(p.trustedPermission(p.launchURL(),'media',false),false);assert.equal(p.trustedPermission(p.launchURL(),'clipboard-read',true),false);assert.equal(p.trustedPermission('https://example.org','media',true),false);});
test('sandbox and context isolation prevent remote Node access',()=>{for(const v of ['sandbox','contextIsolation','webSecurity'])assert.equal(p.webPreferences[v],true);for(const v of ['nodeIntegration','nodeIntegrationInWorker','nodeIntegrationInSubFrames','webviewTag','allowRunningInsecureContent'])assert.equal(p.webPreferences[v],false);});
