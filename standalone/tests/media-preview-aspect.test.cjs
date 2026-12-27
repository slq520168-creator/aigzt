const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(__dirname+'/../client.js','utf8');
const css=fs.readFileSync(__dirname+'/../style.css','utf8');
const helpers=source.slice(source.indexOf('function validMediaPreviewRatio('),source.indexOf('function showChatImageWaiting('));
const ratio=new Function(helpers+';return generationPreviewRatio')();
test('edit preview uses chosen or original source aspect; retry retains ratio',()=>{
 assert.equal(ratio({kind:'edit',selected:'9:16',reference:'704:512'}),'9:16');
 assert.equal(ratio({kind:'edit',selected:'original',reference:'704:512'}),'704:512');
 assert.equal(ratio({kind:'image',previous:'704:512'}),'704:512');
 assert.equal(ratio({kind:'image'}),'');
});
test('video preview uses original choice and actual playback has no forced ratio',()=>{
 assert.equal(ratio({kind:'video',personal:true,selected:'16:9'}),'16:9');
 assert.equal(ratio({kind:'video',personal:true,reference:'704:512'}),'704:512');
 assert.equal(ratio({kind:'video',personal:false}),'16:9');
 const rule=css.match(/\.chat-generated-video\{([^}]+)\}/)[1];
 assert.match(rule,/width:auto;height:auto/);assert.match(rule,/aspect-ratio:auto;object-fit:contain/);assert.match(rule,/max-height:55dvh/);
 assert.match(css,/\.image-loading-card\.media-aspect-wait\{width:min\(100%,440px,var\(--media-preview-vh,440px\)\)/);
 assert.match(source,/frame\.style\.aspectRatio=image\.naturalWidth\+" \/ "\+image\.naturalHeight/);
});
