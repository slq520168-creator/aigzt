import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuntime} from '../local-models/runtime.mjs';
const def={backends:['webgpu','wasm'],validate(i){if(!i?.text)throw Error('bad input');return i},
 async open(backend,progress) {progress({phase:'loading',backend});return {run(i){return {text:i.text,backend}}}}};
test('bad input and unlisted IDs never open a model', async()=>{
 const r=createRuntime({models:{x:def},hasGPU:async()=>true});
 await assert.rejects(r.run('new',{text:'x'}),/未开放/);
 await assert.rejects(r.run('x',{}),/bad input/);
});
test('checks the actual adapter, prefers GPU then can fall back once on initialization',async()=>{
 const opens=[];
 const d={...def,async open(backend,p){opens.push(backend);if(backend==='webgpu')throw Error('init');return def.open(backend,p)}};
 const r=createRuntime({models:{x:d},hasGPU:async()=>true});
 assert.deepEqual(await r.run('x',{text:'你好'}),{text:'你好',backend:'wasm'});
 assert.deepEqual(await r.run('x',{text:'hi'}),{text:'hi',backend:'wasm'});assert.deepEqual(opens,['webgpu','wasm']);
});
test('without GPU opens WASM only and does not retry inference',async()=>{
 const opens=[];
 const d={...def,async open(backend){opens.push(backend);return {run(){throw Error('inference')}}}};
 const r=createRuntime({models:{x:d},hasGPU:async()=>false});
 await assert.rejects(r.run('x',{text:'x'}),/inference/);assert.deepEqual(opens,['wasm']);
});
