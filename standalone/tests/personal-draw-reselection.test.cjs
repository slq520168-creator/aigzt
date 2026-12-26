const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const c=fs.readFileSync('standalone/client.js','utf8');
const source=c.slice(c.indexOf('function requestPersonalDrawSelection('),c.indexOf('const PERSONAL_PROVIDER_ENTRY'));
function setup(api){
 const events=[],S={user:{id:'a',lightcanvasImage:true},savedProviders:{}};
 const methods=new Function('S','readModelPref','globalThis','$','flashError','updateComposerModel','openKeyPanel',source+';return {grexEnglishPrompt,requestPersonalDrawSelection,personalReplyDrawProvider}')(S,()=>'site-image:grex',{Translator:api},()=>({hidden:true,click:()=>events.push('picker')}),()=>{},()=>{},()=>events.push('bind'));
 return {...methods,events,S};
}
test('lost selection opens existing picker and never reroutes a retry',()=>{
 const h=setup();
 a.equal(h.personalReplyDrawProvider('personal',true,'lost'),'');
 h.requestPersonalDrawSelection();a.deepEqual(h.events,['picker']);
 h.S.user.lightcanvasImage=false;h.requestPersonalDrawSelection();a.deepEqual(h.events,['picker','bind']);
});
test('local translation releases translator and detects unavailable language pack',async()=>{
 let closed=false;
 const h=setup({availability:async()=>'available',create:async()=>({translate:async()=> 'red cup',destroy(){closed=true}})});
 a.equal(await h.grexEnglishPrompt('红杯'),'red cup');a.ok(closed);
 a.equal(await setup().grexEnglishPrompt('红杯'),'');
 a.doesNotMatch(c,/轻画仅在自动模式/);
});
