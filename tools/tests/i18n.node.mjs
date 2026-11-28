// Node-test (Runda 5): varje fast svensk text i vyerna (text: '…', placeholder, aria-label) finns i i18n-en.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../../', import.meta.url);
const dict = new Map(), pats = [];
const ctx = { I18N: { setKey() {}, add(m, p = []) { for (const [k, v] of Object.entries(m)) dict.set(k, v); pats.push(...p); } } };
vm.runInNewContext(readFileSync(new URL('i18n-en.js', root), 'utf8'), ctx);
const shared = readFileSync(new URL('i18n.js', root), 'utf8');   // gemensam ordlista i i18n.js
const known = (s) => dict.has(s) || shared.includes(`'${s}'`) || pats.some(([re]) => re.test(s)) || s.split(' · ').every((x) => dict.has(x));
test('alla fasta texter i vyerna har engelsk översättning', () => {
  const files = ['app.js', ...readdirSync(new URL('views/', root)).map((f) => 'views/' + f)];
  const miss = [];
  for (const f of files) {
    const src = readFileSync(new URL(f, root), 'utf8');
    for (const m of src.matchAll(/(?:text|placeholder|'aria-label'): '([^'\\]*[åäöÅÄÖ][^'\\]*)'/g)) if (!known(m[1].trim())) miss.push(f + ': ' + m[1]);
  }
  assert.deepEqual(miss, []);
});
