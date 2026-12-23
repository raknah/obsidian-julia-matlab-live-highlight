import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, findBlocks, reader, tokenizeLine, type Detail } from '../src/tokens.ts';
import { SAMPLES } from '../src/samples.ts';
import { ALL_KINDS } from '../src/options.ts';

const ALL: Detail = { calls: true, parameters: true, brackets: true };
/** Each coloured piece as "text:kind". */
function read(id: string, code: string, detail = ALL): string[] {
  const rd = reader(LANGUAGES.find((l) => l.id === id)!.mode, detail), out: string[] = [];
  for (const line of code.split('\n')) tokenizeLine(rd, line, (a, b, cls) => out.push(`${line.slice(a, b)}:${cls.replace('jmlh-', '')}`));
  return out;
}
const blocks = (s: string) => { const l = s.split('\n'); return findBlocks(l.length, (n) => l[n - 1]); };

test('blocks: backticks, tildes, longer fences, and one still being typed', () => {
  assert.deepEqual(blocks('a\n```Julia\nx\ny\n```\nb'), [{ lang: 'julia', firstLine: 3, lastLine: 4 }]);
  assert.deepEqual(blocks('~~~r\nx\n```\n~~~'), [{ lang: 'r', firstLine: 2, lastLine: 3 }]);
  assert.deepEqual(blocks('````python\n```\nx\n````'), [{ lang: 'python', firstLine: 2, lastLine: 3 }]);
  assert.deepEqual(blocks('```sql\nSELECT'), [{ lang: 'sql', firstLine: 2, lastLine: 2 }]);
  assert.deepEqual(blocks('```julia\n```\n```'), []);
});

test('Julia: definitions, parameters, types, calls, broadcasting, macros', () => {
  const t = read('julia', 'function f(a::Int, b)\n  y = sin.(a) .+ g(b)\nend\n@test true');
  for (const x of ['function:keyword', 'f:def', 'a:property', '::Int:type', 'b:property', 'sin:funccall', 'g:funccall', 'y:variable', 'end:keyword', '@test:meta', 'true:constant']) assert.ok(t.includes(x), `${x} in ${t.join(' ')}`);
  assert.equal(t.filter((x) => x === 'b:property').length, 1, 'b is a parameter only in the signature');
});

test('a signature over two lines, and brackets inside it', () => {
  const t = read('python', 'def f(a,\n      b=(1, 2), c=3):\n  return a');
  assert.deepEqual(t.filter((x) => x.endsWith(':property')), ['a:property', 'b:property', 'c:property']);
});

test('each detail can be left out', () => {
  assert.ok(read('julia', 'g(b)', { ...ALL, calls: false }).includes('g:variable'));
  assert.ok(read('python', 'def f(a):', { ...ALL, parameters: false }).includes('a:variable'));
  assert.ok(read('r', 'x[1]', { ...ALL, brackets: false }).includes('[:variable'));
});

test('pieces come in order and never overlap, in every sample', () => {
  for (const l of LANGUAGES) {
    const rd = reader(l.mode, ALL);
    for (const line of SAMPLES[l.id].split('\n')) { let at = 0; tokenizeLine(rd, line, (a, b) => { assert.ok(a >= at && b > a && b <= line.length); at = b; }); }
  }
});

test('the samples together show every kind there is a colour for', () => {
  const seen = new Set(LANGUAGES.flatMap((l) => read(l.id, SAMPLES[l.id]).map((x) => x.slice(x.lastIndexOf(':') + 1))));
  for (const k of ALL_KINDS) assert.ok(seen.has(k.cls.replace('jmlh-', '')), k.id);
});
