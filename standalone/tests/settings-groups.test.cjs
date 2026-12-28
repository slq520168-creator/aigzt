const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {execFileSync}=require("node:child_process"),os=require("node:os"),path=require("node:path");
const read=name=>fs.readFileSync("standalone/"+name,"utf8");
const html=read("index.html"),css=read("style.css"),client=read("client.js"),worker=read("worker.js");
const view=html.slice(html.indexOf('<dialog id="settingsDialog"'),html.indexOf('<dialog id="authDialog"'));
const expected=[
 ["Account","个人与账号",["settingsAccount","settingsCustom","settingsOpenConnections","settingsConnectorManager"]],
 ["Chat","聊天与内容",["settingsAppearance","settingsTextSize","settingsVoice","settingsOpenCoding"]],
 ["Data","数据与存储",["settingsUsage","settingsOpenFiles","archivedChats","savedMessagesBtn","savedMessagesList","settingsExportChat"]],
 ["Help","帮助与说明",["settingsGuide","settingsShortcuts","settingsBackup","settingsLegal"]]
];
test("one settings surface preserves every control in the intended four visible groups",()=>{
 assert.equal((html.match(/id="settingsDialog"/g)||[]).length,1);
 const groups=[...view.matchAll(/<section class="settings-section" aria-labelledby="settingsGroup(\w+)">\s*<h3 class="settings-group-title" id="settingsGroup\1">([^<]+)<\/h3>([\s\S]*?)<\/section>/g)];
 assert.deepEqual(groups.map(g=>[g[1],g[2]]),expected.map(g=>g.slice(0,2)));
 for(const [i,g] of groups.entries())for(const id of expected[i][2]){
  assert.ok(g[3].includes('id="'+id+'"'),id);
  assert.equal(html.split('id="'+id+'"').length,2,id);
 }
 assert.equal(view.split('id="settingsLogout"').length,2);
 assert.ok(view.indexOf('id="settingsLogout"')>view.lastIndexOf("</section>"));
 assert.match(client,/\$\("settingsUsage"\)\.after\(panel\)/);
 assert.match(client,/panel\.id="deviceMediaSettings"/);
 assert.doesNotMatch(view,/settings-about|高级设置/);
 assert.match(css,/\.page-back \.ui-icon svg\{[^}]*stroke:currentColor/);
 assert.doesNotMatch(css,/\.settings-dialog \.settings-back \.ui-icon svg\{[^}]*stroke:/);
 assert.match(css,/\.settings-dialog\[data-appearance-guest\] .settings-section:not\(:has\(#settingsAppearance\)\)/);
});
test("direct controls use shared text and icon layout; current version matches the Worker",()=>{
 for(const id of expected.slice(0,3).flatMap(g=>g[2]).filter(id=>['settingsOpenConnections','settingsConnectorManager','settingsOpenCoding','settingsOpenFiles','archivedChats','savedMessagesBtn','settingsExportChat'].includes(id))){
  const row=view.match(new RegExp('<button[^>]+id="'+id+'"[^>]*>(.*?)<\\/button>','s'))?.[1];
  assert.ok(row?.includes('settings-entry-icon')&&row.includes('settings-row-text')&&/<strong>[^<]+<\/strong>/.test(row)&&!/<small>/.test(row),id);
 }
 const version=worker.match(/const VERSION="aigzt-cf-(\d+\.\d+)/)?.[1];
 assert.ok(version&&view.includes('IMAI __AIGZT_RELEASE_LABEL__'));
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"aigzt-release-label-"));
 try{
  const built=path.join(tmp,"worker.mjs");
  execFileSync(process.execPath,["standalone/build.mjs",built]);
  const output=fs.readFileSync(built,"utf8");
  assert.ok(output.includes("IMAI "+version));
  assert.doesNotMatch(output,/__AIGZT_RELEASE_LABEL__/);
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
