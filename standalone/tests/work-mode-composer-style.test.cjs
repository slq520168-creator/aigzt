const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
test('all modes share one existing composer icon slot; work and local never inherit another mode icon',()=>{
 const html=read('index.html'),client=read('client.js');
 assert.equal((html.match(/id="composerModelCatalog"/g)||[]).length,1);
 assert.doesNotMatch(html,/composerWorkModeIcon|composer-work-mode-label/);
 assert.match(html,/data-chat-mode="work"[^>]*><span>工作模式<\/span>/);
 assert.match(client,/brand=selectedChatMode==="work"\?"work":chatTools\.agent==="codespaces"/);
 assert.match(client,/setBrandSlot\(catalog,brand==="work"\?skillIconMark\("briefcase"\):brand==="github"\?githubBrand\(\):modelBrandMark\(brand\),brand\)/);
 assert.match(client,/function renderLocalComposer\(\)\{[\s\S]*?setBrandSlot\(catalog,skillIconMark\("brain-circuit"\),"local"\)/);
 assert.match(client,/else if\(selectedChatMode!=="work"\)workOperation\?\.remove\(\)/);
});
test('work operation font matches composer mode and model labels',()=>{
 const css=read('style.css');
 assert.match(css,/#composerWorkOperation\{font-size:0\.75rem;/);
 assert.match(css,/\.composer-mode-trigger\{[^}]*font-size:0\.75rem/);
 assert.match(css,/\.composer-model-name\{[^}]*font-size:0\.75rem/);
});
