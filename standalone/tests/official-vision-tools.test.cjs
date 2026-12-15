const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const client = fs.readFileSync(require('node:path').join(__dirname, '../client.js'), 'utf8');
const worker = fs.readFileSync(require('node:path').join(__dirname, '../worker.js'), 'utf8');
test('Moondream appears once as an external vision tool with a bundled brand icon', () => {
  assert.equal(client.split('url:"https://moondream.ai/playground"').length - 1, 1);
  assert.match(client, /provider:"Moondream",name:"Moondream · 官网识图",category:"识图".*access:"daily".*不是本站 API/);
  assert.match(client, /"moondream\.ai":"data:image\/png;base64,/);
  assert.doesNotMatch(worker, /api\.moondream\.ai/);
});
test('the existing Gemini official homepage is tagged for photo questions without adding a second link', () => {
  assert.match(client, /"https:\/\/gemini\.google\.com\/app":\{"mainstream":true,"categories":\[[^\]]*"识图"[^\]]*\].*官网限额免费，与 AI Studio API 无关/);
});
