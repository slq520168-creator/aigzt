const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
test('work mode provides briefcase icon only for work trigger and menu row',()=>{
 const html=read('index.html'),css=read('style.css');
 assert.match(html,/id="composerWorkModeIcon" class="ui-icon" data-icon="briefcase" aria-hidden="true"/);
 assert.match(html,/data-chat-mode="work"[^>]*><span class="composer-work-mode-label"><span class="ui-icon" data-icon="briefcase"/);
 assert.match(css,/#composerWorkModeIcon\{display:none\}/);
 assert.match(css,/\.composer-model-line:has\(#composerWorkOperation\) #composerWorkModeIcon\{display:block\}/);
 assert.match(read('client.js'),/else if\(selectedChatMode!=="work"\)workOperation\?\.remove\(\)/);
});
test('work operation font matches composer mode and model labels',()=>{
 const css=read('style.css');
 assert.match(css,/#composerWorkOperation\{font-size:0\.75rem;/);
 assert.match(css,/\.composer-mode-trigger\{[^}]*font-size:0\.75rem/);
 assert.match(css,/\.composer-model-name\{[^}]*font-size:0\.75rem/);
});
