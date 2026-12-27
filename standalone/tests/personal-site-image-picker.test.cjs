const {test}=require("node:test"),a=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),w=fs.readFileSync("standalone/worker.js","utf8");
const chunk=(s,from,to)=>s.slice(s.indexOf(from),s.indexOf(to,s.indexOf(from)));
test("authorized site images appear in the existing personal picker, independent of bound models",()=>{
 const S={user:{id:"owner",prexzyImage:true,anomanImage:true},savedProviders:{}};
 const helpers=new Function("S","readModelPref",chunk(c,"function personalReplyDrawProvider(","const PERSONAL_PROVIDER_ENTRY=")+";return {personalDrawAccounts,personalReplyDrawProvider,personalSiteDrawChoice,personalSiteDrawShape}")(S,()=>"site-image:anoman");
 a.deepEqual(helpers.personalDrawAccounts().map(([id])=>id),["site-image:prexzy","site-image:anoman"]);
 a.equal(helpers.personalReplyDrawProvider("personal",true),"site-image:anoman");
 a.equal(helpers.personalReplyDrawProvider("auto",true),"");
 a.deepEqual(helpers.personalSiteDrawChoice("anoman").ratios,["1:1","4:7","7:4"]);
 a.equal(helpers.personalSiteDrawShape("4:7"),"portrait");
 S.user={id:"other"};a.deepEqual(helpers.personalDrawAccounts(),[]);
});
test("owner-only provider job uses chosen shape and style, without automatic or paid routes",async()=>{
 const calls=[],DB={prepare:sql=>({bind:(...args)=>({sql,args})}),batch:async rows=>{calls.push(...rows)}};
 const allow=(env,user)=>user.id==="owner";
 const fn=new Function("requireUser","parseJSON","MEDIA_UUID","prexzyAllowed","grexAllowed","anomanAllowed","lightcanvasAllowed","cloudinaryImageAllowed","KREA_STYLES","imageStyledPrompt","rejectRetiredImageEdit","PREXZY_IMAGE_DISPLAY","PREXZY_IMAGE_KIND",chunk(w,"async function mediaChat(","\n\nconst KREA=")+";return mediaChat")(()=>{},r=>r,/^[\da-f-]{36}$/i,allow,allow,allow,allow,allow,{none:"",studio:"studio"},(prompt,style)=>style==="none"?prompt:prompt+", studio",()=>{},"Prexzy","image-prexzy-free");
 const payload={chatMode:"personal",imageProvider:"prexzy",mode:"image",requestId:"11cd97bd-1bdd-4bb3-8f60-53f1e2b94baa",prompt:"杯子",shape:"landscape169",style:"studio"};
 await a.rejects(fn(payload,{DB},{id:"other"}),{status:403});
 await a.rejects(fn({...payload,chatMode:"auto"},{DB},{id:"owner"}),{status:403});
 await a.rejects(fn({...payload,imageProvider:"free"},{DB},{id:"owner"}),{status:403});
 a.equal(calls.length,0);
 const res=await fn(payload,{DB},{id:"owner"});
 a.equal(res.pending,true);
 const job=calls.find(x=>x.sql.startsWith("INSERT INTO image_jobs"));
 const ref=JSON.parse(job.args[2]);a.equal(ref.chatMode,"personal");a.equal(ref.p,"杯子, studio");a.equal(ref.s,"landscape169");
 a.match(c,/siteDraw\?\{\.\.\.dedicatedDrawSettings,.*?chatMode:freePrexzy\?"free":"personal"/);
});
