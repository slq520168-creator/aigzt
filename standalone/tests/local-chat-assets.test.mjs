import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const a=JSON.parse(fs.readFileSync(new URL('../local-models/assets.json',import.meta.url)));
test('Qwen3 0.6B has pinned compatible ONNX q8 weights and tokenizer',()=>{
 const m=a.models.qwen3_06b;
 assert.ok(m,'Qwen3 0.6B must be registered in the local asset manifest');
 assert.equal(m.repo,'onnx-community/Qwen3-0.6B-ONNX');
 for(const f of ['config.json','tokenizer.json','tokenizer_config.json','generation_config.json','chat_template.jinja','onnx/model_quantized.onnx']){
  const asset=m.files.find(x=>x.path.endsWith('/'+f));
  assert.ok(asset,f);
  assert.ok(asset.url.includes('/resolve/'+m.revision+'/'));
  assert.ok(asset.size>0);
  assert.ok(/^[a-f0-9]{64}$/.test(asset.sha256)||/^[a-f0-9]{40}$/.test(asset.gitBlob));
 }
});
test('SmolVLM includes separately pinned text, vision and embedding files',()=>{
 const m=a.models.smolvlm256;
 assert.ok(m,'SmolVLM must be registered in the local asset manifest');
 for(const f of ['config.json','processor_config.json','preprocessor_config.json','tokenizer.json','tokenizer_config.json','chat_template.json','onnx/decoder_model_merged_quantized.onnx','onnx/embed_tokens_quantized.onnx','onnx/vision_encoder_quantized.onnx']){
  const asset=m.files.find(x=>x.path.endsWith('/'+f));
  assert.ok(asset,f);
  assert.ok(asset.url.includes('/resolve/'+m.revision+'/'));
  assert.ok(asset.size>0);
  assert.ok(/^[a-f0-9]{64}$/.test(asset.sha256)||/^[a-f0-9]{40}$/.test(asset.gitBlob));
 }
});
