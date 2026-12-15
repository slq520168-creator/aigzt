const {test}=require("node:test"),a=require("node:assert/strict"),fs=require("node:fs");
const read=p=>fs.readFileSync(require("node:path").join(__dirname,"..",p),"utf8");
const c=read("client.js"),w=read("worker.js"),css=read("style.css"),html=read("index.html"),model="Tongyi-MAI/Z-Image-Turbo",cf="@cf/black-forest-labs/flux-2-klein-4b";
test("selected personal draw authorization is remembered, never silently replaced, and has exact retry priority",()=>{
 const S={user:{id:"u"},savedProviders:{first:{verified:true,personalHfImage:true,model},second:{verified:true,personalHfImage:true,model},cf:{verified:true,model:cf,outputImages:true}}};
 let pref="second";
 const code=c.slice(c.indexOf("function personalReplyDrawProvider("),c.indexOf("const PERSONAL_PROVIDER_ENTRY="));
 const choose=Function("S","PERSONAL_HF_IMAGE_MODEL","readModelPref","cloudflareCatalogImage",code+";return personalReplyDrawProvider")(S,model,()=>pref,p=>p==="cf");
 a.equal(choose("personal",true),"second");a.equal(choose("personal",true,"first"),"first");
 pref="cf";a.equal(choose("personal",true),"cf");a.equal(choose("auto",true),"");
 delete S.savedProviders.cf;a.equal(choose("personal",true),"");
 a.match(w,/cloudReplyDraw.*cloudImageFreeOnly/s);
});
test("preview thumbnails use a fixed contained box and useful accessible actions",()=>{
 a.match(css,/\.iv-thumb img\{width:100%;height:100%;min-width:0;min-height:0;object-fit:contain/);
 a.match(css,/\.iv-thumb\{[^}]*box-sizing:border-box[^}]*overflow:hidden/);
 a.match(html,/id="ivDownload"[^>]*>.*data-icon="download"/);
});
