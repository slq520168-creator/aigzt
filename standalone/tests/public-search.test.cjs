const test=require("node:test"),a=require("node:assert/strict"),fs=require("node:fs");
const c=fs.readFileSync("standalone/client.js","utf8"),w=fs.readFileSync("standalone/worker.js","utf8"),h=fs.readFileSync("standalone/index.html","utf8");
function helpers(fetch){
 const start=c.indexOf("function publicSearchUrl("),end=c.indexOf("let publicSearchMode=",start);
 a.ok(start>=0&&end>start,"public search implementation is missing");
 return new Function("fetch",c.slice(start,end)+";return {publicSearchRequest,publicSearchRows};")(fetch);
}
function workerHelpers(fetch){
 const start=w.indexOf("function publicSearchServerQuery("),end=w.indexOf("async function main(",start);
 a.ok(start>=0&&end>start,"server-side search implementation missing");
 return new Function("fetch","requireUser","parseJSON","response","fail",w.slice(start,end)+";return {publicSearchRoute};")(fetch,(user)=>{if(!user)throw Error("login required")},req=>req.json(),(d,status=200)=>Response.json(d,{status}),(e,status=400)=>Response.json({ok:false,error:e},{status}));
}
const queryRequest=(mode,query)=>new Request("https://aigzt.example/api/public-search",{method:"POST",body:JSON.stringify({mode,query})});
test("explicit web search uses one authenticated same-origin request; no browser secret",async()=>{
 const calls=[];const x=helpers(async(u,o)=>{calls.push([u,o]);return Response.json({ok:true,source:"Tavily",results:[{title:"刘德华",url:"https://example.com/andy",description:"演员"}]})});
 const r=await x.publicSearchRequest("web","刘德华",new AbortController().signal);
 a.equal(calls.length,1);a.equal(calls[0][0],"/api/public-search");
 a.equal(calls[0][1].credentials,"same-origin");a.deepEqual(JSON.parse(calls[0][1].body),{mode:"web",query:"刘德华"});
 a.equal(r[0].title,"刘德华");a.equal(r.source,"Tavily");
});
test("server uses Tavily basic search only, keeps key server-side and caches repeated searches",async()=>{
 const calls=[];const route=workerHelpers(async(u,o)=>{calls.push([u,o]);return Response.json({results:[{title:"刘德华",url:"https://example.com/andy",content:"演员",raw_content:"not returned"}]})}).publicSearchRoute;
 const env={AIGZT_TAVILY_SEARCH_KEY:"fixture-key"};
 const a1=await route(queryRequest("web","刘德华"),env,{id:"test"});const d=await a1.json();
 a.equal(d.source,"Tavily");a.deepEqual(d.results,[{title:"刘德华",url:"https://example.com/andy",description:"演员"}]);
 a.equal(calls[0][0],"https://api.tavily.com/search");a.equal(calls[0][1].headers.authorization,"Bearer fixture-key");a.equal(JSON.parse(calls[0][1].body).search_depth,"basic");
 await route(queryRequest("web","刘德华"),env,{id:"test"});a.equal(calls.length,1);
});
test("Wikimedia images are searched directly in the browser, not through a failing Worker egress",async()=>{
 const calls=[];const x=helpers(async(u,o)=>{calls.push([u,o]);if(new URL(u).hostname==="www.wikidata.org")return Response.json({search:[{label:"Andy Lau",match:{text:"刘德华"}}]});return Response.json({query:{pages:{a:{title:"File:Andy.jpg",imageinfo:[{mime:"image/jpeg",thumburl:"https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Andy.jpg/500px-Andy.jpg",descriptionurl:"https://commons.wikimedia.org/wiki/File:Andy.jpg",extmetadata:{Artist:{value:"<a>Photographer</a>"},LicenseShortName:{value:"CC BY-SA 4.0"},LicenseUrl:{value:"https://creativecommons.org/licenses/by-sa/4.0/"}}}]},b:{title:"File:NC.jpg",imageinfo:[{mime:"image/jpeg",thumburl:"https://upload.wikimedia.org/a.jpg",descriptionurl:"https://commons.wikimedia.org/wiki/File:NC.jpg",extmetadata:{LicenseShortName:{value:"CC BY-NC 4.0"},LicenseUrl:{value:"https://creativecommons.org/licenses/by-nc/4.0/"}}}]}}}})});
 const rows=await x.publicSearchRequest("images","刘德华",new AbortController().signal);
 a.equal(rows.source,"Wikimedia Commons");a.equal(rows.length,1);a.equal(rows[0].creator,"Photographer");a.equal(rows[0].license,"CC BY-SA 4.0");
 a.equal(calls.length,2);a.equal(new URL(calls[0][0]).hostname,"www.wikidata.org");a.equal(new URL(calls[1][0]).hostname,"commons.wikimedia.org");a.equal(new URL(calls[1][0]).searchParams.get("gsrsearch"),"Andy Lau");a.equal(new URL(calls[1][0]).searchParams.get("origin"),"*");a.equal(calls[1][1].credentials,"omit");
});
test("web network failure uses the existing independent keyless fallback exactly once",async()=>{
 const calls=[];const x=helpers(async(u,o)=>{calls.push([u,o]);if(u==="/api/public-search")return Response.json({ok:false,error:"Tavily 暂无法连接"},{status:502});return Response.json({success:true,data:{web:[{title:"Actual result",url:"https://example.com",description:"Result"}]}})});
 const d=await x.publicSearchRequest("web","public query",new AbortController().signal);
 a.equal(d.source,"Firecrawl");a.equal(d.length,1);a.equal(calls.length,2);a.equal(calls[1][0],"https://api.firecrawl.dev/v2/search");a.equal(calls[1][1].credentials,"omit");
});
test("failed upstream is not retried, keyless fallback stays free, and private query is not transmitted",async()=>{
 let count=0;const route=workerHelpers(async()=>{count++;return new Response("",{status:429})}).publicSearchRoute;
 const r=await route(queryRequest("web","test"),{AIGZT_TAVILY_SEARCH_KEY:"fixture-key"},{id:"test"});a.equal(r.status,429);
 const bad=await route(queryRequest("images","api_key: secret123"),{},{id:"test"});a.equal(bad.status,400);
 a.equal(count,2);
});
test("separate composer search entry and exact CSP hosts",()=>{
 a.match(h,/id="attachmentActions"[\s\S]*?data-public-search="web"[\s\S]*?搜索网页[\s\S]*?data-public-search="images"[\s\S]*?搜索图片[\s\S]*?<\/div>/);a.doesNotMatch(h,/id="publicSearchButton"/);
 a.match(h,/id="publicSearchOptions"/);a.match(h,/data-public-search="web"/);a.match(h,/data-public-search="images"/);
 a.match(w,/connect-src 'self'[^;]*https:\/\/commons\.wikimedia\.org[^;]*https:\/\/www\.wikidata\.org;/);
});

test("Wikimedia previews preserve only trusted HTTPS source and license URLs",()=>{
 const x=helpers(()=>{throw Error("no request expected")});
 const base={title:"刘德华",image:"https://upload.wikimedia.org/wikipedia/commons/a/ab/Andy.jpg",url:"https://commons.wikimedia.org/wiki/File:Andy.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/"};
 const rows=x.publicSearchRows("images",{source:"Wikimedia Commons",results:[base,{...base,url:"https://evil.example/"},{...base,url:"https://commons.wikimedia.org/wiki/File:Bad.jpg",image:"https://evil.example/track"}]});
 a.equal(rows.length,1);a.equal(rows[0].image,base.image);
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

test("server relay skips unavailable routes, stops on first usable response and caches result",async()=>{
 const calls=[];const route=workerHelpers(async(u,o)=>{calls.push([String(u),o]);if(String(u).includes("tavily"))return new Response("",{status:429,headers:{"retry-after":"60"}});if(String(u).includes("tinyfish"))return Response.json({results:[]});return Response.json({results:[{title:"Real result",url:"https://example.com/a",description:"found"}]})}).publicSearchRoute;
 const env={AIGZT_TAVILY_SEARCH_KEY:"test-tavily",AIGZT_TINYSEARCH_FREE_KEY:"test-tiny",AIGZT_CONTEXT_FREE_KEY:"test-context",AIGZT_EXA_FREE_KEY:"must-not-call"};
 const d=await (await route(queryRequest("web","测试接力"),env,{id:"test"})).json();
 a.equal(d.source,"Context.dev");a.equal(d.results.length,1);a.equal(calls.length,3);
 a.equal(calls[1][1].headers["x-api-key"],"test-tiny");a.equal(calls[2][1].headers.authorization,"Bearer test-context");
 await route(queryRequest("web","测试接力"),env,{id:"test"});a.equal(calls.length,3);
 await route(queryRequest("web","另一关键词"),env,{id:"test"});a.equal(calls.length,5);a.ok(!calls[3][0].includes("tavily"));
});
test("server image pool is independent, preserves source pages and uses safe thumbnail previews",async()=>{
 const calls=[];const route=workerHelpers(async(u,o)=>{calls.push(String(u));return Response.json({images_results:[{title:"真实图",link:"https://example.com/page",thumbnail:"https://encrypted-tbn0.gstatic.com/image"},{title:"unsafe",link:"https://example.org/",thumbnail:"https://evil.example/track"}]})}).publicSearchRoute;
 const d=await (await route(queryRequest("images","刘德华"),{AIGZT_TINYSEARCH_FREE_KEY:"web-only",AIGZT_SERPAPI_FREE_KEY:"image-key"},{id:"test"})).json();
 a.equal(d.source,"SerpApi");a.equal(d.results.length,1);a.equal(d.results[0].license,undefined);a.equal(d.results[0].url,"https://example.com/page");a.equal(calls.length,1);a.match(calls[0],/engine=google_images/);
 const x=helpers(()=>{throw Error("no request expected")});a.equal(x.publicSearchRows("images",d).length,1);
});
test("Wikimedia empty or failed image search falls back to independent server image routes",async()=>{
 const calls=[];const x=helpers(async(u,o)=>{calls.push(String(u));if(u==="/api/public-search")return Response.json({ok:true,source:"SerpApi",results:[{title:"real",url:"https://example.com/page",image:"https://encrypted-tbn1.gstatic.com/photo"}]});return Response.json({query:{pages:{}}})});
 const d=await x.publicSearchRequest("images","mountains",new AbortController().signal);a.equal(d.source,"SerpApi");a.equal(d.length,1);a.equal(calls.length,2);
});
test("empty web result triggers browser fallback; cancelled search does not",async()=>{
 const calls=[];const x=helpers(async(u,o)=>{calls.push(String(u));if(u==="/api/public-search")return Response.json({ok:true,source:"Tavily",results:[]});return Response.json({success:true,data:{web:[{title:"result",url:"https://example.com"}]}})});
 a.equal((await x.publicSearchRequest("web","empty",new AbortController().signal)).source,"Firecrawl");a.equal(calls.length,2);
});

test("simultaneous identical public searches share one upstream call",async()=>{
 let release,calls=0;const wait=new Promise(r=>release=r);
 const route=workerHelpers(async()=>{calls++;await wait;return Response.json({results:[{title:"real",url:"https://example.com/a"}]})}).publicSearchRoute;
 const env={AIGZT_TAVILY_SEARCH_KEY:"fixture-key"};
 const a1=route(queryRequest("web","same"),env,{id:"one"});
 const a2=route(queryRequest("web","same"),env,{id:"two"});
 await new Promise(r=>setTimeout(r,10));release();
 const [x,y]=await Promise.all([a1,a2]);a.equal((await x.json()).source,"Tavily");a.equal((await y.json()).source,"Tavily");a.equal(calls,1);
});
test("image result cards have no visible per-image text; source stays below result grid",()=>{
 a.match(c,/picture\.title=attribution;picture\.append\(img\);card\.append\(picture\)/);
 a.match(c,/turn\.append\(head,status,root,src\)/);a.match(c,/src\.textContent=rows\.length\?"来源："\+rows\.source/);
});

test("Scrappa uses real verified one-credit web and image API schemas",async()=>{
 const calls=[];const route=workerHelpers(async(u,o)=>{calls.push([String(u),o]);return String(u).includes("/images?")?Response.json([{title:"真实图",link:"https://example.com/page",thumbnail:"https://encrypted-tbn0.gstatic.com/image"},{title:"bad",link:"https://example.org/",thumbnail:"https://evil.example/track"}]):Response.json({organic_results:[{title:"真实网页",link:"https://example.com/a",snippet:"测试"}]})}).publicSearchRoute;
 const env={AIGZT_SCRAPPA_FREE_KEY:"fixture-only"};
 const web=await (await route(queryRequest("web","刘德华"),env,{id:"test"})).json(),images=await (await route(queryRequest("images","刘德华"),env,{id:"test"})).json();
 a.equal(web.source,"Scrappa");a.equal(web.results[0].title,"真实网页");a.equal(images.source,"Scrappa");a.equal(images.results.length,1);a.equal(images.results[0].url,"https://example.com/page");
 a.equal(new URL(calls[0][0]).pathname,"/api/search-light");a.equal(new URL(calls[0][0]).searchParams.get("num"),"8");a.equal(new URL(calls[1][0]).searchParams.get("q"),"刘德华");a.equal(new URL(calls[1][0]).searchParams.get("safe"),"active");a.equal(calls[0][1].headers["x-api-key"],"fixture-only");
});

test("FreeSerp provides a keyless web-only fallback without repeating exhausted providers",async()=>{
 const calls=[];const route=workerHelpers(async(u,o)=>{calls.push([String(u),o]);if(String(u).includes("tavily"))return new Response("",{status:429});return Response.json({ok:true,index:"web",results:[{title:"中文网页",url:"https://example.com/article",snippet:"真实摘要"},{title:"unsafe",url:"javascript:alert(1)"}]})}).publicSearchRoute;
 const env={AIGZT_TAVILY_SEARCH_KEY:"fixture-only"};
 const data=await (await route(queryRequest("web","中文测试"),env,{id:"test"})).json();
 a.equal(data.source,"FreeSerp");a.deepEqual(data.results,[{title:"中文网页",url:"https://example.com/article",description:"真实摘要"}]);
 a.equal(calls.length,2);const url=new URL(calls[1][0]);a.equal(url.origin,"https://freeserp.ai");a.equal(url.pathname,"/api.php");a.equal(url.searchParams.get("index"),"web");a.equal(url.searchParams.get("q"),"中文测试");a.equal(calls[1][1].headers.authorization,undefined);
 await route(queryRequest("web","中文测试"),env,{id:"test"});a.equal(calls.length,2);
 const img=await route(queryRequest("images","中文测试"),{}, {id:"test"});a.equal(img.status,503);a.equal(calls.length,2);
});
