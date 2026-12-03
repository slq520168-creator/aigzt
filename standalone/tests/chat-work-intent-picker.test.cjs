const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../client.js"),"utf8");
const work=()=>new Function(source.match(/\/\* Chat work routing helpers \*\/([\s\S]*?)\/\* End chat work routing helpers \*\//)?.[1]+";return {chatRepoWorkIntent,deepContinuationContext};")();
const repos=[{full_name:"example/IM"},{full_name:"example/aigzt"},{full_name:"example/foo.bar"}];
test("work intent recognizes exact engineering requests and approved action tokens",()=>{
 const {chatRepoWorkIntent:match}=work();
 for(const prompt of ["检查 GitHub 仓库","排查IM的登录问题","修复登录问题","排查验证码发送失败","修一下聊天页面","帮我修好 API JSON 返回错误","Fix the login page","部署 aigzt 到生产","检查 example/IM","给 IM 增加中英切换","修改 foo.bar 的 README","把 aigzt 的设置改成简洁模式","请提交 main 并部署正式站","比较所有已连接仓库","Run tests for example/IM","确认执行 18b28ffd-3294-45ec-b8d8-9f00208dbb58"])assert.ok(match(prompt,repos),prompt);
});
test("ordinary chat and generic programming guidance do not open tools",()=>{
 const {chatRepoWorkIntent:match}=work();
 for(const prompt of ["你好，介绍一下 IM","帮我检查语法","检查英语语法","排查电脑声音问题","修一下这张图片","请检查图片","帮我写个 JavaScript 示例","GitHub 仓库是什么？","如何部署网站？","解释一下 git commit","给 image 示例增加注释","分析 example/im 的名称含义","能不能介绍一下GitHub仓库"])assert.equal(match(prompt,repos),false,prompt);
});
test("chosen connectors suppress implicit repository scope, not an explicitly named repository",()=>{
 const {chatRepoWorkIntent:match}=work();
 assert.equal(match("排查接口返回错误",repos,false),false);
 assert.equal(match("排查 IM 的接口返回错误",repos,false),true);
 assert.equal(match("部署",repos,false),false);
});
test("continuation restores original scope instead of current repo selection",()=>{
 const {deepContinuationContext:resume}=work(),task={portableReadOnly:false,scope:{model:"deepseek-chat",repos:[{id:"a",name:"example/IM"},{id:"b",name:"example/aigzt"}],links:[{id:"db"}]}};
 const expected={consent:true,autoRepo:true,links:["db"]};
 assert.deepEqual(resume(task,"deepseek-chat"),expected);
 assert.equal(resume(task,"deepseek-flash"),null);
 assert.equal(resume({...task,portableReadOnly:true},"deepseek-flash"),null,"linked private resources must not cross model scope");
 assert.deepEqual(resume({portableReadOnly:true,scope:{...task.scope,links:[]}},"deepseek-flash"),{...expected,links:[]});
 assert.deepEqual(resume({scope:{model:"deepseek-chat",repo:{id:"a"},links:[]}},"deepseek-chat"),{...expected,links:[]});
});
test("newly connected repository stays in existing picker",()=>{
 const body=source.slice(source.indexOf("async function connect(repo,token)"),source.indexOf("function showAuthorization(repo)"));
 assert.doesNotMatch(body,/chooseChatRepository|closeChatToolsPanel|\$\("prompt"\)/);
 assert.match(body,/renderChatTools\(\)/);
});
