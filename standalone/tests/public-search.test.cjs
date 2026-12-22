const test=require("node:test"),a=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),w=fs.readFileSync("standalone/worker.js","utf8"),h=fs.readFileSync("standalone/index.html","utf8");
function helpers(fetch){
 const start=c.indexOf("function publicSearchUrl("),end=c.indexOf("let publicSearchMode=",start);
 a.ok(start>=0&&end>start,"public search implementation is missing");
 return new Function("fetch",c.slice(start,end)+";return {publicSearchRequest,publicSearchRows};")(fetch);
}
test("explicit web search makes one keyless request, no chat or model keys",async()=>{
 const calls=[];const x=helpers(async(u,o)=>{calls.push([u,o]);return Response.json({success:true,data:{web:[{title:"刘德华",url:"https://example.com/andy",description:"演员"}]}})});
 const r=await x.publicSearchRequest("web","刘德华",new AbortController().signal);
 a.equal(calls.length,1);a.equal(calls[0][0],"https://api.firecrawl.dev/v2/search");
 a.equal(calls[0][1].credentials,"omit");a.equal(calls[0][1].referrerPolicy,"no-referrer");
 a.deepEqual(JSON.parse(calls[0][1].body),{query:"刘德华",limit:8,safe:true,highlights:false});
 a.equal(r[0].title,"刘德华");a.equal(r[0].url,"https://example.com/andy");
});
test("image search only presents licensed images and safe source urls",async()=>{
 const id="500100aa-0bd7-426e-8fdc-1f048c4c3950";
 const calls=[];const x=helpers(async(u,o)=>{calls.push([u,o]);return Response.json({results:[{title:"演唱会",id,thumbnail:"https://api.openverse.org/v1/images/"+id+"/thumb/",foreign_landing_url:"https://commons.wikimedia.org/wiki/File:Andy.jpg",creator:"Photographer",license:"by",license_version:"4.0",license_url:"https://creativecommons.org/licenses/by/4.0/"},{title:"bad",thumbnail:"https://other.example/a",foreign_landing_url:"javascript:alert(1)",license:"by"},{title:"NC",id,thumbnail:"https://api.openverse.org/v1/images/"+id+"/thumb/",foreign_landing_url:"https://example.com",license:"by-nc"}]})});
 const r=await x.publicSearchRequest("images","刘德华",new AbortController().signal);
 a.equal(calls.length,1);const u=new URL(calls[0][0]);a.equal(u.origin,"https://api.openverse.org");a.equal(u.searchParams.get("q"),"刘德华");a.equal(u.searchParams.get("license_type"),"commercial");
 a.equal(r.length,1);a.equal(r[0].creator,"Photographer");a.equal(r[0].license,"BY 4.0");a.equal(r[0].image,"https://api.openverse.org/v1/images/"+id+"/thumb/");
});
test("failed upstream is not retried, private query is not transmitted",async()=>{
 let count=0;const x=helpers(async()=>{count++;return new Response("",{status:429})});
 await a.rejects(x.publicSearchRequest("web","test",new AbortController().signal),/429/);
 await a.rejects(x.publicSearchRequest("images","api_key: secret123",new AbortController().signal),/公开/);
 a.equal(count,1);
});
test("separate composer search entry and exact CSP hosts",()=>{
 a.match(h,/id="attachmentActions"[\s\S]*?data-public-search="web"[\s\S]*?搜索网页[\s\S]*?data-public-search="images"[\s\S]*?搜索图片[\s\S]*?<\/div>/);a.doesNotMatch(h,/id="publicSearchButton"/);
 a.match(h,/id="publicSearchOptions"/);a.match(h,/data-public-search="web"/);a.match(h,/data-public-search="images"/);
 a.match(w,/connect-src 'self' https:\/\/api\.firecrawl\.dev https:\/\/api\.openverse\.org;/);
});

test("Wikimedia thumbnails use the direct standard-sized source and broken previews are removed",()=>{
 const x=helpers(()=>{throw Error("no request expected")}),id="500100aa-0bd7-426e-8fdc-1f048c4c3950";
 const original="https://upload.wikimedia.org/wikipedia/commons/b/bb/Andy_Lau.jpg";
 const base={title:"刘德华",id,thumbnail:"https://api.openverse.org/v1/images/"+id+"/thumb/",foreign_landing_url:"https://commons.wikimedia.org/wiki/File:Andy_Lau.jpg",license:"by",license_url:"https://creativecommons.org/licenses/by/4.0/",url:original};
 a.equal(x.publicSearchRows("images",{results:[{...base,width:500}]} )[0].image,original);
 a.equal(x.publicSearchRows("images",{results:[{...base,width:1024}]} )[0].image,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Andy_Lau.jpg/500px-Andy_Lau.jpg");
 a.match(c,/img.addEventListener\("error",[\s\S]{0,300}card.remove\(\)/);
});
test("public search lives in the composer and results are appended into the conversation",()=>{
 a.doesNotMatch(h,/<dialog id="publicSearchDialog"/);
 a.match(h,/id="publicSearchOptions"[^>]*hidden/);
 a.match(h,/id="publicSearchCancel"/);
 a.match(c,/function sendPublicSearch\([\s\S]*?\$\("messageList"\)\.append\(turn\)/);
 a.match(c,/function submitComposerInput\(\)\{[\s\S]{0,180}publicSearchMode[\s\S]{0,100}sendPublicSearch\([\s\S]{0,100}sendMessage\(/);
 a.match(c,/\$\("chatForm"\)\.addEventListener\("submit",e=>\{e\.preventDefault\(\);void submitComposerInput\(\)\}\)/);
 a.match(c,/e\.keyCode!==229\)\{e\.preventDefault\(\);void submitComposerInput\(\)\}/);
});

test("original responsive input layout and full-width two-row tool menu",()=>{
 const css=fs.readFileSync("standalone/style.css","utf8");
 const original='@media (min-width:768px) and (min-height:560px), (min-width:901px) and (pointer:fine), (orientation:landscape) and (min-width:568px){\n .composer-inner>.composer-actions{order:-1}\n}';
 a.ok(css.includes(original),"restore the original desktop/mobile input arrangement");
 a.doesNotMatch(css,/^\.composer-inner>\.composer-actions\{order:-1\}/m);
 a.match(css,/\.attachment-actions\{[^}]*inset:auto -1px calc\(100% \+ 6px\) -1px;[^}]*display:flex;flex-wrap:wrap;[^}]*width:auto/);
 a.match(css,/\.attachment-actions button\{[^}]*flex:1 1 calc\(25% - 3px\)/);
 a.match(css,/\.attachment-actions:has\(\#cloudinaryImage:not\(\[hidden\]\)\):has\(\#lightcanvasImage:not\(\[hidden\]\)\) button\{flex-basis:calc\(20% - 3px\)/);
});
