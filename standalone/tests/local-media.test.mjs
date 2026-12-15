import {strict as assert} from 'node:assert';
import test from 'node:test';
import {captionCues,serializeMediaCaptions,encodePCM16Wav} from '../local-models/local-media.mjs';

test('sidecar SRT/VTT exports edited cues at original millisecond positions',()=>{
 const cues=captionCues('1\r\n00:00:01,230 --> 00:00:02,901\r\n第一句\r\n\r\n2\r\n00:00:05,007 --> 00:00:06,109\r\n2 & 3 <b>说明</b>\r\n');
 assert.deepEqual(cues,[{start:1.23,end:2.901,text:'第一句'},{start:5.007,end:6.109,text:'2 & 3 说明'}]);
 cues[1].text='编辑 <后的> & 内容';
 const vtt=serializeMediaCaptions(cues,'vtt');
 assert.match(vtt,/WEBVTT\n\n00:00:01\.230 --> 00:00:02\.901/);
 assert.match(vtt,/编辑 &lt;后的&gt; &amp; 内容/);
 assert.deepEqual(captionCues(vtt),cues);
 assert.deepEqual(captionCues(serializeMediaCaptions(cues,'srt')),cues);
 assert.throws(()=>serializeMediaCaptions([{start:3,end:2,text:'x'}],'vtt'),/时间/);
});
test('PCM WAV preserves stereo samples and timing, no fake silence',async()=>{
 const {blob,peak}=encodePCM16Wav([new Float32Array([-.25,.5,0]),new Float32Array([0,-1,.375])],16000);
 const data=new Uint8Array(await blob.arrayBuffer());const view=new DataView(data.buffer);
 assert.equal(new TextDecoder().decode(data.subarray(0,12)).replace(/[\x00-\x1f]+/g,' '),'RIFF0 WAVE');
 assert.equal(view.getUint16(22,true),2);assert.equal(view.getUint32(24,true),16000);assert.equal(view.getUint16(34,true),16);assert.equal(view.getUint32(40,true),12);
 assert.deepEqual([0,1,2,3,4,5].map(i=>view.getInt16(44+2*i,true)),[-8192,0,16384,-32768,0,12288]);assert.equal(peak,1);
 assert.throws(()=>encodePCM16Wav([new Float32Array([0,-1]),new Float32Array([0])],16000),/音频/);
});
