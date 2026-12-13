const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {DatabaseSync}=require("node:sqlite");
const migration=fs.readFileSync(path.join(__dirname,"../migrations/20261213-attachment-storage-cycle.sql"),"utf8");
const source=fs.readFileSync(path.join(__dirname,"../worker.js"),"utf8");
function exportsFromSource(){
 const worker=source.replace("const HTML=__HTML__;","const HTML='chat';").replace("const CSS=__CSS__;","const CSS='';").replace("const CLIENT=__CLIENT__;","const CLIENT='';").replace("__LOCAL_MODEL_ASSETS__","{}").replace("export default {","const worker={");
 return new Function(worker+";return {uploadFile,readFile,planChatImageFollowup,listUploadedFiles,armAttachmentCleanup,processAttachmentCleanup,leaseAttachmentObject}")();
}
const uid="11111111-1111-4111-8111-111111111111",legacy="22222222-2222-4222-8222-222222222222";
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/1L0AAAAASUVORK5CYII=","base64");
function fixture(){
 const items=new Map(),reads=[],writes=[],deleted=[],owner={id:uid},db=new DatabaseSync(":memory:");
 db.exec(migration);
 const DB={prepare(sql){return {bind(...args){return {
  first:async()=>db.prepare(sql).get(...args)??null,
  all:async()=>({results:db.prepare(sql).all(...args)}),
  run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}})
 }}}}};

 const MEDIA={
  async put(key,body,metadata){writes.push(key);const data=Buffer.from(await new Response(body).arrayBuffer());items.set(key,{key,size:data.length,uploaded:new Date(),...metadata,data})},
  async head(key){reads.push(key);return items.get(key)??null},
  async get(key){reads.push(key);const item=items.get(key);return item?{...item,body:item.data,arrayBuffer:async()=>new Uint8Array(item.data).buffer}:null},
  async delete(keys){deleted.push(...keys);for(const key of keys)items.delete(key)},
  async list({prefix,limit}){return {truncated:false,objects:[...items.values()].filter(a=>a.key.startsWith(prefix)).slice(0,limit)}}
 };
 const upload=()=>{const form=new FormData();form.append("file",new Blob([png],{type:"image/png"}),"sample.png");return new Request("https://example.invalid/api/files/upload",{method:"POST",body:form});};
 return {env:{MEDIA,DB},owner,items,writes,reads,upload,db,deleted};
}
test("a new upload uses the isolated temporary prefix and the same preview and device download URLs",async()=>{
 const {uploadFile,readFile,listUploadedFiles}=exportsFromSource(),{env,owner,items,writes,reads,upload}=fixture();
 items.set(uid+"/"+legacy,{key:uid+"/"+legacy,uploaded:new Date(1),size:png.length,httpMetadata:{contentType:"image/png"},data:png});
 const value=await uploadFile(upload(),env,owner);
 assert.match(value.id,/^[a-f0-9]{8}-[a-f0-9]{4}-8[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
 const key="temporary-attachments/v1/"+uid+"/"+value.id;
 assert.deepEqual(writes,[key]);assert.equal(value.url,"/api/files/"+value.id);
 const response=await readFile(env,owner,value.id,false,true);assert.equal(response.status,200);
 assert.equal(response.headers.get("content-disposition"),"attachment");assert.deepEqual(Buffer.from(await response.arrayBuffer()),png);
 assert.deepEqual(reads,[key]);
 assert.equal((await readFile(env,owner,legacy)).status,200);
 assert.equal((await readFile(env,{id:"private-other-user"},value.id)).status,404);
 const list=await listUploadedFiles(env,owner,"");
 assert.deepEqual(list.files.map(x=>x.id),[value.id,legacy]);
 items.delete(key);
 assert.equal((await readFile(env,owner,value.id)).status,404);
 assert.equal((await readFile(env,owner,legacy)).status,200);
});
test("keeping the new prefix never changes the historical UUID storage key",async()=>{
 const {uploadFile}=exportsFromSource(),{env,owner,upload}=fixture();
 const a=await uploadFile(upload(),env,owner),b=await uploadFile(upload(),env,owner);
 assert.notEqual(a.id,b.id);
 assert.match(source,/CHAT_ATTACHMENT_LINE/);
 assert.equal(source.match(/const key=attachmentObjectKey\(user.id,id\);await leaseAttachmentObject\(env,key\);const obj=await env.MEDIA\?\.head\(key\)/g)?.length,2);
 assert.match(source,/attachmentObjectKey\(userId,imageId\);await leaseAttachmentObject\(env,key\)/);
 assert.match(source,/await leaseAttachmentObject\(env,key\);const obj=await env.MEDIA\?\.get\(key\),mime=/);
 assert.match(source,/await leaseAttachmentObject\(env,key\);const obj=await env.MEDIA.get\(key\)/);
});

test("2 GB clears only confirmed, eligible attachments in this cycle; protected and unrelated objects stay",async()=>{
 const {armAttachmentCleanup,processAttachmentCleanup,leaseAttachmentObject}=exportsFromSource(),{env,items,db,deleted}=fixture();
 const old=uid+"/"+legacy,protectedKey="temporary-attachments/v1/"+uid+"/33333333-3333-8333-8333-333333333333",newKey="temporary-attachments/v1/"+uid+"/44444444-4444-8444-8444-444444444444";
 const avatar="profile-avatars/"+uid,now=Date.now();
 const put=db.prepare("INSERT INTO attachment_storage_objects(object_key,bytes,stored_at,protected_until,confirmed) VALUES(?,?,?,?,1)");
 for(const key of [old,protectedKey,newKey,avatar])items.set(key,{key});
 put.run(old,1_999_999_900,now-10,0);
 put.run(protectedKey,99,now-9,0);
 db.exec("UPDATE attachment_storage_cycle SET seeded=1");
 assert.equal(await armAttachmentCleanup(env,now),false);
 assert.equal((await processAttachmentCleanup(env,{now})).removed,0);
 await leaseAttachmentObject(env,protectedKey,now);
 const threshold=uid+"/55555555-5555-4555-8555-555555555555";
 put.run(threshold,1,now-1,0);items.set(threshold,{key:threshold});
 assert.equal(await armAttachmentCleanup(env,now),true);
 put.run(newKey,100,now+1,0);
 const results=await Promise.all([processAttachmentCleanup(env,{now}),processAttachmentCleanup(env,{now})]);
 assert.equal(results.reduce((sum,x)=>sum+x.removed,0),2);
 assert.deepEqual(deleted,[old,threshold]);
 assert.equal(items.has(protectedKey),true);assert.equal(items.has(newKey),true);assert.equal(items.has(avatar),true);
 const later=now+2*60*60000;
 assert.equal((await processAttachmentCleanup(env,{now:later})).removed,1);
 assert.equal(items.has(avatar),true);assert.equal(items.has(newKey),true);
 assert.equal(db.prepare("SELECT cutoff,bytes FROM attachment_storage_cycle").get().bytes,100);
 assert.equal(db.prepare("SELECT cutoff,bytes FROM attachment_storage_cycle").get().cutoff,null);
});
