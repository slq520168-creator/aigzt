const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const js=fs.readFileSync("standalone/client.js","utf8"),css=fs.readFileSync("standalone/style.css","utf8");
const slice=js.slice(js.indexOf("function closeQuickModels("),js.indexOf("function modelAcceptsNativeImage("));
function measure({height,top,safe,anchor}){
 const vars={},menu={hidden:false,style:{setProperty(k,v){vars[k]=parseInt(v,10)}}};
 const window={visualViewport:{width:390,height,offsetTop:top}};
 const read=()=>({fontSize:"16px",getPropertyValue:k=>k==="--quick-safe-top"?safe+"px":"0px"});
 vm.runInNewContext(slice+";positionQuickModels()",{window,document:{documentElement:{}},getComputedStyle:read,$:id=>id==="composerQuickModels"?menu:{getBoundingClientRect:()=>({top:anchor})}});
 return {y:vars["--quick-model-y"],h:vars["--quick-model-height"]};
}
test("iPhone safe area and visible composer both bound the quick panel, even with the keyboard",()=>{
 for(const args of [{height:844,top:0,safe:54,anchor:714},{height:514,top:0,safe:54,anchor:355},{height:431,top:80,safe:54,anchor:380}]){
  const m=measure(args);assert(m.y>=Math.max(args.top,args.safe)+8,JSON.stringify(m));assert(m.y+m.h<=args.anchor-6,JSON.stringify(m));assert(m.h<=Math.round(args.height*2/3));
 }
});
test("unselected quick options do not retain a touch hover highlight",()=>{
 assert.match(css,/\.composer-mode-menu button:hover:not\(\.quick-model-option\)/);
 assert.match(css,/@media\(hover:hover\) and \(pointer:fine\)\{\.composer-quick-models \.quick-model-option:hover/);
});
