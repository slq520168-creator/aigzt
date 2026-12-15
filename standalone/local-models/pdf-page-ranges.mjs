export function pageSelection(spec,count){
 if(!Number.isSafeInteger(count)||count<1)throw Error("PDF 没有可读页面");
 if(!spec.trim())return Array.from({length:count},(_,index)=>index);
 const positions=[],seen=new Set();
 for(const part of spec.split(/[,，]/)){
  const m=part.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
  if(!m)throw Error("页码示例：1,3-5");
  const first=Number(m[1]),last=m[2]?Number(m[2]):first;
  if(first<1||last<first||last>count)throw Error("所选页码不在原文件的 1–"+count+" 页范围内");
  for(let p=first;p<=last;p++)if(!seen.has(p)){seen.add(p);positions.push(p-1)}
 }
 return positions;
}
