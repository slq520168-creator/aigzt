const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),s=fs.readFileSync("standalone/style.css","utf8");
test("long user messages fold five lines without changing source or attachments",()=>{
 assert.match(c,/const USER_MESSAGE_PREVIEW_LINES=5/);
 assert.match(c,/body\.scrollHeight>lineHeight\*USER_MESSAGE_PREVIEW_LINES\+1/);
 assert.match(c,/row\.dataset\.sourceText=String\(content\|\|""\)/);
 assert.match(c,/attachUserMessageText\(row,bubble,textBody\)/);
 assert.match(c,/appendMessageCopy\(row,content\)/);
 assert.match(s,/\.user-message-text\.is-collapsed\{max-height:8\.75em;overflow:hidden\}/);
 assert.match(c,/toggle\.textContent=expanded\?"收起":"展开全文"/);
 assert.match(c,/imageGroup\.append\(frame\)/);
 assert.match(c,/if\(imageGroup\.childElementCount\)bubble\.append\(imageGroup\)/);
});
test("seven distinct gradients replace forced gray",()=>{
 const colors=new Function(c.slice(c.indexOf("const MESSAGE_ICON_COLORS="),c.indexOf("let iconGradientSerial="))+";return MESSAGE_ICON_COLORS;")();
 assert.equal(new Set(["copy","languages","share","download","bookmark","refresh-cw","ellipsis"].map(k=>colors[k][0])).size,7);
 assert.doesNotMatch(s,/\.message-copy-btn svg\{stroke:/);
 assert.match(c,/el\.closest\("\.message-copy-btn"\)&&MESSAGE_ICON_COLORS\[name\]/);
});
function run(type,x,dx,dy,mode="chat",selection="",tail=null){
 const code=c.slice(c.indexOf("function wireDrawerGestures(){"),c.indexOf("function flashError("));
 const make=new Function("window","document","Element","$","S","activeBackDialog","openMenu","closeMenu","goBack",code+";return wireDrawerGestures;");
 const handlers={};let opens=0,back=0,claimed=0,closes=0;
 class E{constructor(t){this.type=t;this.scrollWidth=100;this.clientWidth=100;this.parentElement=null}closest(sel){return ((this.type==="bubble"&&sel.split(",").includes(".bubble"))||(this.type==="toolbar"&&sel.split(",").includes(".message-copy-bar"))||(this.type==="avatar"&&sel.split(",").includes(".avatar-ai"))||(this.type==="row"&&sel.split(",").includes(".message"))||(this.type==="photo"&&sel.split(",").some(v=>["img",".chat-generated-image",".bubble"].includes(v)))||(this.type==="sidebar"&&sel.includes("#sidebar"))||(this.type==="video"&&sel.split(",").includes("video")))?this:null}}
 const body=new E("body"),target=new E(type);target.parentElement=body;
 const w={matchMedia:()=>({matches:true}),innerWidth:390,getComputedStyle:()=>({overflowX:"visible"}),getSelection:()=>({toString:()=>selection}),addEventListener(){}};
 const d={body,querySelector:()=>null,addEventListener:(n,f)=>handlers[n]=f};
 make(w,d,E,id=>id==="imageViewer"?{open:false}:{classList:{contains:()=>mode==="open"}},{freeToolsMode:mode==="tools",workMode:false},()=>null,()=>opens++,()=>closes++,()=>back++)();
 const t=(a,b)=>({identifier:1,clientX:a,clientY:b});
 handlers.touchstart({touches:[t(x,120)],target});
 handlers.touchmove({touches:[t(x+dx*.6,120+dy*.6)],target,cancelable:true,preventDefault(){claimed++}});
 const beforeRelease=opens;
 if(tail==="cancel")handlers.touchcancel();
 handlers.touchend({touches:[],changedTouches:[t(x+(tail?.dx??dx),120+(tail?.dy??dy))],target});
 return {opens,back,claimed,beforeRelease,closes};
}
test("drawer opens only on deliberate outer edge swipe",()=>{
 assert.equal(run("bubble",5,140,0).opens,1);
 assert.equal(run("bubble",18,65,0).opens,1);
 assert.equal(run("bubble",23,140,0).opens,1);
 assert.equal(run("bubble",15,0,120).opens,0);
 assert.equal(run("bubble",150,120,0).opens,0);
 assert.equal(run("toolbar",25,120,0).opens,0);
 assert.equal(run("gutter",5,65,0).opens,1);
 assert.equal(run("gutter",18,65,0).opens,1);
 assert.equal(run("avatar",32,75,10).opens,1);
 assert.equal(run("row",42,65,0).opens,1);
 assert.equal(run("row",53,140,0).opens,0);
 assert.equal(run("gutter",18,130,90).opens,1);
 assert.equal(run("gutter",18,0,100).claimed,0);
 assert.equal(run("avatar",32,75,10).claimed,1);
 assert.equal(run("bubble",18,130,0).claimed,1);
 assert.equal(run("bubble",18,100,130).claimed,0);
 assert.equal(run("gutter",5,130,0,"chat","selected").opens,0);
 assert.equal(run("gutter",5,130,0,"tools").back,1);
});
test("client syntax",()=>assert.doesNotThrow(()=>new Function(c)));

test("inline message more opens, closes on second click, dismisses outside and switches rows",()=>{
 const code=c.slice(c.indexOf("let activeMessageMore=null;"),c.indexOf("function appendMessageCopy("));
 const helpers=new Function("$",code+";return {wireMessageMore,closeOutsideMessageMore,closeMessageMore};")(id=>{assert.equal(id,"conversation");return {getBoundingClientRect:()=>({left:0,right:320,top:20})}});
 function make({right=310,left=10,top=200,width=100}={}){
  const events={},attrs={},trigger={isConnected:true,addEventListener:(n,f)=>events[n]=f,setAttribute:(n,v)=>attrs[n]=v,contains:x=>x===trigger,classList:{toggle(){}},getBoundingClientRect:()=>({right})};
  const style={},panel={hidden:false,contains:x=>x===panel,offsetWidth:width,parentElement:{getBoundingClientRect:()=>({left,top})},style:{setProperty:(k,v)=>style[k]=v}};
  helpers.wireMessageMore(trigger,panel);
  return {panel,trigger,attrs,style,click:()=>events.click()};
 }
 const a=make(),b=make();
 a.click();assert.equal(a.panel.hidden,false);assert.equal(a.attrs["aria-expanded"],"true");assert.equal(a.style["--message-menu-left"],"200px");assert.equal(a.style["--message-menu-height"],"168px");
 a.click();assert.equal(a.panel.hidden,true);assert.equal(a.attrs["aria-expanded"],"false");
 a.click();b.click();assert.equal(a.panel.hidden,true);assert.equal(b.panel.hidden,false);
 helpers.closeOutsideMessageMore({target:b.trigger});assert.equal(b.panel.hidden,false);
 helpers.closeOutsideMessageMore({target:b.panel});assert.equal(b.panel.hidden,false);
 helpers.closeOutsideMessageMore({target:{}});assert.equal(b.panel.hidden,true);
 b.click();helpers.closeMessageMore();assert.equal(b.panel.hidden,true);
 const left=make({right:20,left:0,top:22});left.click();assert.equal(left.style["--message-menu-left"],"8px");assert.equal(left.style["--message-menu-height"],"48px");
 const right=make({right:390,left:10});right.click();assert.equal(right.style["--message-menu-left"],"202px");helpers.closeMessageMore();
 assert.match(c,/event\.key==="Escape".*closeMessageMore/);
});
test("message menu is an anchored button popover with bounded size and no layout shift",()=>{
 assert.match(c,/const trigger=node\("button","message-copy-btn message-more-trigger"\)/);
 assert.doesNotMatch(c,/node\("details","message-more-wrap"\)/);
 assert.match(s,/\.message-copy-bar\{[^}]*position:relative/);
 assert.match(s,/\.message-more-panel\{position:absolute;[^}]*left:var\(--message-menu-left,0px\)[^}]*max-height:var\(--message-menu-height,260px\)[^}]*overflow-y:auto/);
 assert.match(s,/\.message-more-panel\[hidden\]\{display:none\}/);
 assert.doesNotMatch(s,/\.message-more-panel\{[^}]*position:fixed/);
});

test("only a completed right swipe opens the drawer, without moving on cancellation or reversal",()=>{
 const result=run("bubble",18,65,0);
 assert.equal(result.beforeRelease,0);assert.equal(result.opens,1);
 assert.equal(run("bubble",18,80,0,"chat","","cancel").opens,0);
 assert.equal(run("bubble",18,80,0,"chat","",{dx:5,dy:0}).opens,0);
 assert.equal(run("bubble",18,80,0,"chat","",{dx:85,dy:70}).opens,0);
 assert.equal(run("bubble",18,20,0).opens,0);
 assert.equal(run("bubble",150,150,0).claimed,0);
 assert.match(s,/transition:transform \.18s/);
 assert.doesNotMatch(s,/\.shell\.menu-open \.sidebar\{[^}]*box-shadow/);
});

test("edge swipe works over chat photos without opening on interior or vertical image gestures",()=>{
 assert.equal(run("photo",12,75,0).beforeRelease,0);
 assert.equal(run("photo",12,75,0).opens,1);
 assert.equal(run("photo",80,140,0).opens,0);
 assert.equal(run("photo",12,0,120).opens,0);
 assert.equal(run("photo",12,0,120).claimed,0);
 assert.equal(run("photo",12,5,0).opens,0);
 assert.equal(run("video",12,140,0).opens,0);
 assert.match(s,/\.conversation\{[^}]*touch-action:pan-y(?:;|})/);
});


test("uploaded images use a compact wrapping group without changing originals or generated image layout",()=>{
 assert.match(s,/\.chat-user-image-group\{[^}]*flex-wrap:wrap[^}]*max-width:100%/);
 assert.match(s,/\.chat-user-image-attachment\{[^}]*width:clamp\(54px,17vw,76px\)[^}]*aspect-ratio:1/);
 assert.match(s,/\.chat-user-image-attachment:only-child\{width:clamp\(86px,28vw,112px\)\}/);
 assert.match(s,/\.chat-user-image-attachment \.chat-upload-image\{[^}]*object-fit:contain/);
 assert.match(c,/img\.src=url;img\.alt=name;img\.loading="lazy"/);
 assert.match(c,/img\.matches\("\.chat-generated-image,\.chat-upload-image"\)/);
});

test("image zoom remains local to the preview, not the chat page",()=>{
 const begin=c.indexOf(' const stage=$("ivStage");\n stage.addEventListener("dblclick"');
 const end=c.indexOf("\n}\n\nfunction drawTile",begin);
 assert.ok(begin>=0&&end>begin);
 const handlers={},stage={dataset:{},addEventListener(n,f){handlers[n]=f}},iv={scale:1};
 let transforms=0,prevented=0;
 new Function("$","iv","ivDistance","ivTransform",c.slice(begin,end))(id=>{assert.equal(id,"ivStage");return stage},iv,(a,b)=>Math.abs(a.clientX-b.clientX),()=>transforms++);
 const pinch=(x,y)=>({touches:[{clientX:x},{clientX:y}],preventDefault(){prevented++}});
 handlers.touchstart(pinch(20,70));handlers.touchmove(pinch(20,145));
 assert.equal(iv.scale,2.5);assert.equal(transforms,1);assert.equal(prevented,1);
 handlers.touchend({touches:[]});assert.equal(iv.touch,null);
 stage.dataset.kind="document";handlers.touchstart(pinch(20,70));handlers.touchmove(pinch(20,145));
 assert.equal(transforms,1);assert.match(fs.readFileSync("standalone/index.html","utf8"),/user-scalable=no/);
});

test("the drawer accepts short natural swipes but keeps vertical history scrolling",()=>{
 assert.equal(run("bubble",48,28,16).opens,1);
 assert.equal(run("bubble",53,90,0).opens,0);
 assert.equal(run("sidebar",175,-45,25,"open").closes,1);
 const vertical=run("sidebar",175,-15,-95,"open");
 assert.equal(vertical.closes,0);
 assert.equal(vertical.claimed,0);
 assert.match(s,/\.sidebar,\.sidebar-chat-scroll,\.side-shade\{touch-action:pan-y\}/);
});
