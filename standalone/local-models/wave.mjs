export function makeWave(chunks,rate){
 if(rate!==24000||!chunks.length||chunks.some(c=>!(c instanceof Float32Array)))throw Error('模型返回无效音频');
 const total=chunks.reduce((n,c)=>n+c.length,0);
 if(!total||total>24000*120)throw Error('模型返回无效音频长度');
 const buf=new ArrayBuffer(44+total*2), v=new DataView(buf);
 const str=(p,t)=>{for(let i=0;i<t.length;i++)v.setUint8(p+i,t.charCodeAt(i))};
 str(0,'RIFF');v.setUint32(4,36+total*2,true);str(8,'WAVE');str(12,'fmt ');
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);
 v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,total*2,true);
 let pos=44,peak=0;
 for(const chunk of chunks)for(const f of chunk){
  if(!Number.isFinite(f))throw Error('模型返回无效音频数据');
  peak=Math.max(peak,Math.abs(f));v.setInt16(pos,Math.max(-32768,Math.min(32767,Math.round(f*32768))),true);pos+=2;
 }
 if(peak<0.0005)throw Error('模型返回静音');
 return new Blob([buf],{type:'audio/wav'});
}
