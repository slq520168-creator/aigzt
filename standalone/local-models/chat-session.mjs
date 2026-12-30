// Account-isolated on-device records. This module has no network dependency.
export function createLocalChatSession({storage=globalThis.localStorage,owner='guest',id=()=>crypto.randomUUID(),now=()=>Date.now()}={}){
 const key='aigzt:local-chat:v1:'+String(owner);
 const read=()=>{const raw=storage.getItem(key);if(!raw)return [];const data=JSON.parse(raw);if(!Array.isArray(data))throw Error('本机记录格式无效');return data};
 const write=rows=>{storage.setItem(key,JSON.stringify(rows));return rows};
 const get=chatId=>read().find(row=>row.id===chatId)||null;
 const requireRow=chatId=>{const row=get(chatId);if(!row)throw Error('本机对话不存在');return row};
 const patch=(chatId,change)=>{
  const rows=read(),i=rows.findIndex(row=>row.id===chatId);
  if(i<0)throw Error('本机对话不存在');
  rows[i]={...rows[i],...change,updated_at:now()};write(rows);return rows[i];
 };
 const history=()=>read().map(({messages,...row})=>row).sort((a,b)=>b.updated_at-a.updated_at);
 function create(model){
  const rows=read(),chat={id:'local:'+id(),model,title:'新对话',created_at:now(),updated_at:now(),messages:[]};
  write([...rows,chat]);return chat;
 }
 function append(chatId,message){
  const row=requireRow(chatId);
  if(!['user','assistant'].includes(message?.role)||typeof message.content!=='string')throw Error('本机消息格式无效');
  const record={role:message.role,content:message.content,createdAt:now(),...(message.attachmentId?{attachmentId:message.attachmentId,attachmentName:String(message.attachmentName||'附件'),attachmentType:String(message.attachmentType||'')}:{}),...(message.model?{model:String(message.model)}:{})};
  return patch(chatId,{title:!row.messages.length&&record.role==='user'?record.content.trim().slice(0,48)||'本机对话':row.title,messages:[...row.messages,record]});
 }
 function regenerate(chatId){
  const row=requireRow(chatId),messages=row.messages.slice();
  if(messages.at(-1)?.role==='assistant')messages.pop();
  if(messages.at(-1)?.role!=='user')throw Error('找不到本机原问题');
  return {...row,messages};
 }
 function replaceLastReply(chatId,content,model,attachment=null){
  const row=regenerate(chatId);
  return patch(chatId,{messages:[...row.messages,{role:'assistant',content,model,createdAt:now(),...(attachment||{})}]});
 }
 function remove(chatId){write(read().filter(row=>row.id!==chatId))}
 return {get,history,create,append,regenerate,replaceLastReply,remove};
}
