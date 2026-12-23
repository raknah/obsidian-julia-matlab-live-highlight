/** The options, what they are when nothing is set, and how they reach the editor. No Obsidian in here. */
import { LANGUAGES, type Detail } from './tokens.ts';

export type Mode = 'light' | 'dark';

/** A kind of token with a colour of its own. `base` is where the colour comes from until one is picked: the same as in styles.css. */
export interface Kind { id: string; name: string; desc?: string; base: string; cls: string }
export interface KindGroup { title: string; kinds: Kind[] }

const from = (slot: string, hex: string): string => `var(--vault-code-${slot}, var(--code-${slot}, ${hex}))`;

export const KINDS: KindGroup[] = [
  { title: 'Names', kinds: [
    { id: 'name', name: 'Plain names', desc: 'Variables, and everything not listed below.', base: from('normal', '#007279'), cls: 'jmlh-variable' },
    { id: 'function', name: 'Functions', desc: 'Where they are defined and where they are called.', base: from('function', '#ff9c1a'), cls: 'jmlh-def' },
    { id: 'parameter', name: 'Parameters', desc: 'The names between the brackets of a definition.', base: from('property', '#00958f'), cls: 'jmlh-property' },
    { id: 'type', name: 'Types', desc: 'As in Julia’s ::Int.', base: 'var(--vault-code-type, #7c8c7f)', cls: 'jmlh-type' },
    { id: 'macro', name: 'Macros and decorators', desc: 'As in @test and @cache.', base: 'var(--vault-code-meta, #0c969b)', cls: 'jmlh-meta' },
  ] },
  { title: 'Words and values', kinds: [
    { id: 'keyword', name: 'Keywords', desc: 'Such as if, for, end and SELECT.', base: from('keyword', '#e54a9a'), cls: 'jmlh-keyword' },
    { id: 'constant', name: 'Constants and built-ins', desc: 'Such as true, false and Inf.', base: from('important', '#e7a400'), cls: 'jmlh-constant' },
    { id: 'number', name: 'Numbers', base: from('value', '#54c6c2'), cls: 'jmlh-number' },
    { id: 'string', name: 'Text in quotes', base: from('string', '#a9cf00'), cls: 'jmlh-string' },
  ] },
  { title: 'Marks and comments', kinds: [
    { id: 'operator', name: 'Operators', desc: 'Such as =, + and <.', base: from('operator', '#ff2424'), cls: 'jmlh-operator' },
    { id: 'punctuation', name: 'Brackets and commas', base: from('punctuation', '#ff0000'), cls: 'jmlh-punctuation' },
    { id: 'comment', name: 'Comments', base: from('comment', '#77aaaaaa'), cls: 'jmlh-comment' },
  ] },
];
export const ALL_KINDS: Kind[] = KINDS.flatMap((g) => g.kinds);

export interface Options extends Detail {
  /** Languages left to Obsidian, by id. */
  off: string[];
  /** Only the colours that were picked. */
  colours: Record<string, Partial<Record<Mode, string>>>;
  italicComments: boolean;
  boldTypes: boolean;
}

export const defaults = (): Options => ({ off: [], colours: {}, calls: true, parameters: true, brackets: true, italicComments: true, boldTypes: true });

const HEX = /^#[0-9a-f]{6}$/i;

/** Whatever the data file holds, made safe: an unknown language, kind or colour is left out. */
export function readOptions(raw: unknown): Options {
  const out = defaults();
  if (!raw || typeof raw !== 'object') return out;
  const x = raw as Record<string, unknown>;
  for (const k of ['calls', 'parameters', 'brackets', 'italicComments', 'boldTypes'] as const) if (typeof x[k] === 'boolean') out[k] = x[k];
  if (Array.isArray(x.off)) out.off = LANGUAGES.map((l) => l.id).filter((id) => (x.off as unknown[]).includes(id));
  if (x.colours && typeof x.colours === 'object') {
    for (const { id } of ALL_KINDS) {
      const c = (x.colours as Record<string, Partial<Record<Mode, unknown>> | undefined>)[id];
      for (const m of ['light', 'dark'] as const) { const v = c?.[m]; if (typeof v === 'string' && HEX.test(v)) (out.colours[id] ??= {})[m] = v; }
    }
  }
  return out;
}

/** The picked colours as CSS variables, for the editor and for the sample. Empty when none is picked. */
export function colourStyle(o: Options): string {
  return Object.entries(o.colours).flatMap(([id, c]) => Object.entries(c).map(([mode, hex]) => `--jmlh-${id}-${mode}: ${hex}`)).join('; ');
}

export function styleClasses(o: Options): string {
  return [o.italicComments ? '' : 'jmlh-upright', o.boldTypes ? '' : 'jmlh-light-types'].filter(Boolean).join(' ');
}

export const countColours = (o: Options): number => Object.values(o.colours).reduce((n, c) => n + Object.keys(c).length, 0);
