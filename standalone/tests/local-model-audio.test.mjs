import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWave} from '../local-models/wave.mjs';
test('rejects invalid and silent Kokoro output instead of claiming success',()=>{
 for(const a of [[NaN,0.4],[Infinity,0.4],[0,0]])assert.throws(()=>makeWave([new Float32Array(a)],24000),/无效|静音/);
});
test('emits finite 24 kHz mono PCM WAV bytes',async()=>{
 const blob=makeWave([new Float32Array([0.25,-0.25])],24000);
 const bytes=await blob.arrayBuffer(),d=new DataView(bytes);
 assert.equal(blob.type,'audio/wav');assert.equal(bytes.byteLength,48);
 assert.equal(d.getUint32(24,true),24000);assert.equal(d.getInt16(44,true),8192);assert.equal(d.getInt16(46,true),-8192);
});
