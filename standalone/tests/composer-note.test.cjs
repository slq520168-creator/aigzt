const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

const html = readFileSync('standalone/index.html', 'utf8');
const css = readFileSync('standalone/style.css', 'utf8');
const markup = '<p class="composer-note">内容由AI生成，仅供参考，存在偏差，请仔细甄别。</p>';

test('the three chat modes share one note immediately below the composer', () => {
  const form = html.match(/<form class="composer" id="chatForm">[\s\S]*?<\/form>/)[0];
  for (const mode of ['auto', 'free', 'personal']) {
    assert.ok(form.includes(`data-chat-mode="${mode}"`));
  }
  assert.ok(html.slice(html.indexOf(form) + form.length).trimStart().startsWith(markup));
  assert.equal(html.split(markup).length, 2);
});

test('the composer note uses the existing theme color with no decoration', () => {
  const rule = css.match(/^\.composer-note\{([^}]*)\}/m)[1];
  assert.match(rule, /color:var\(--appearance-muted,var\(--muted\)\)/);
  assert.equal(Number(rule.match(/font-size:([0-9.]+)rem/)[1]) * 16, 10);
  assert.match(rule, /text-align:center/);
  assert.doesNotMatch(rule, /border|background/);
});
