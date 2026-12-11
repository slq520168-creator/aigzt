const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require("node:path").join(__dirname,"../client.js"),"utf8");
test("personal quick rows retain their short provider status, with icons for image generation and history",()=>{
 const start=src.indexOf("function quickPersonalModelSubtitle(");
 assert.ok(start>=0);
 const fn=new Function(src.slice(start,src.indexOf("\n}",start)+2)+";return quickPersonalModelSubtitle;")();
 assert.equal(fn("Cloudflare Workers AI","已连接"),"Cloudflare Workers AI · 已连接");
 assert.equal(fn("Cloudflare Workers AI","待验证"),"Cloudflare Workers AI · 待验证");
 assert.match(src,/scope==="personal"\?quickPersonalModelSubtitle\(/);
 assert.match(src,/scope==="personal"&&m.custom&&m.outputImages\)badges.append\(quickModelBadge\("image","文生图"\)\)/);
 assert.match(src,/scope==="personal"&&m.catalogOnly&&status.linked.*quickModelBadge\("info","模型尚未单独验证"\)/);
 assert.match(src,/if\(categoryNotice&&scope!=="personal"\)options.unshift/);
});
