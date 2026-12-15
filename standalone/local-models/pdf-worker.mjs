// Local processing only. The pinned PDF-lib UMD package is loaded on the first user action.
import "./pdf-lib-1.17.1.min.js";
import {pageSelection} from "./pdf-page-ranges.mjs";
const {PDFDocument}=globalThis.PDFLib??{};
self.onmessage=async event=>{
 try{
  const {files,range}=event.data;
  if(!PDFDocument||!files?.length||range&&files.length!==1)throw Error("请选择 PDF 文件；提取指定页时只选一个文件。");
  const output=await PDFDocument.create();
  for(let i=0;i<files.length;i++){
   const file=files[i];
   self.postMessage({status:"progress",done:i,total:files.length});
   let doc;
   try{doc=await PDFDocument.load(await file.arrayBuffer(),{ignoreEncryption:false,updateMetadata:false,throwOnInvalidObject:true});}
   catch{throw Error("无法读取 "+file.name+"。请使用未加密、未损坏的 PDF。");}
   const selected=pageSelection(range,doc.getPageCount());
   // Copy actual page content; nothing from the PDF is executed by this worker.
   const pages=await output.copyPages(doc,selected);
   for(const page of pages)output.addPage(page);
  }
  const bytes=await output.save();self.postMessage({status:"done",bytes,pages:output.getPageCount()},[bytes.buffer]);
 }catch(error){self.postMessage({status:"error",message:error.message||"未能处理 PDF"})}
};
