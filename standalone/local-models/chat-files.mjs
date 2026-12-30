// Plain text and source files are read on-device only; binary document formats
// are not relabeled as text or sent to a remote parser.
const allowed=/\.(txt|md|markdown|csv|tsv|json|jsonl|xml|yaml|yml|html|htm|css|js|mjs|ts|tsx|jsx|py|rb|go|rs|java|c|cpp|h|sh|sql|log)$/i;
export function supportsLocalTextFile(file){
 return file instanceof Blob&&((/^text\//.test(file.type)||file.type==='application/json'||file.type==='application/xml'||allowed.test(file.name||'')));
}
export async function readLocalTextFile(file){
 if(!supportsLocalTextFile(file))throw Error('此模型支持文本、表格文本和源代码附件；二进制文档暂不支持');
 if(file.size>1024*1024)throw Error('文本文件超过1 MB，请按章节拆分后使用本机模型');
 let text;
 try{text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())}catch{throw Error('请选择UTF-8格式的文本文件')}
 if(text.includes('\0'))throw Error('此文件不是有效文本');
 return text;
}
