import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL_KINDS, colourStyle, countColours, defaults, readOptions, styleClasses } from '../src/options.ts';

test('nothing saved, or nonsense saved, gives the defaults, which add nothing to the editor', () => {
  for (const x of [null, undefined, 3, [], { off: 'julia', colours: 4, calls: 'no' }]) assert.deepEqual(readOptions(x), defaults());
  assert.equal(colourStyle(defaults()), '');
  assert.equal(styleClasses(defaults()), '');
});

test('what is saved comes back, without unknown languages, kinds and colours', () => {
  const o = readOptions({ off: ['r', 'cobol'], calls: false, colours: { keyword: { light: '#112233', dark: 'red; }' }, nope: { light: '#000000' } } });
  assert.deepEqual(o.off, ['r']);
  assert.equal(o.calls, false);
  assert.deepEqual(o.colours, { keyword: { light: '#112233' } });
  assert.equal(colourStyle(o), '--jmlh-keyword-light: #112233');
  assert.equal(countColours(o), 1);
  assert.deepEqual(readOptions(JSON.parse(JSON.stringify(o))), o);
});

test('styles.css and the settings page agree on where each colour comes from', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  for (const k of ALL_KINDS) {
    assert.match(css, new RegExp(`\\.${k.cls}[^{]*\\{ --jmlh-base: ${k.base.replace(/[()]/g, '\\$&')}; \\}`), k.id);
    for (const m of ['light', 'dark']) assert.ok(css.includes(`var(--jmlh-${k.id}-${m}, var(--jmlh-base))`), `${k.id} ${m}`);
  }
});
