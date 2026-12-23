/**
 * Reading code: which languages there are, where the code blocks of a note are, and which class each piece of a line
 * gets. No Obsidian in here, so the tests and the sample on the settings page use exactly what the editor uses.
 */
import { StringStream, type StreamParser } from '@codemirror/language';
import { julia } from '@codemirror/legacy-modes/mode/julia';
import { octave } from '@codemirror/legacy-modes/mode/octave';
import { python } from '@codemirror/legacy-modes/mode/python';
import { r } from '@codemirror/legacy-modes/mode/r';
import { standardSQL } from '@codemirror/legacy-modes/mode/sql';

export interface Language { id: string; name: string; fences: string[]; mode: StreamParser<unknown> }

/**
 * To add a language: import its mode above and add a line here. MATLAB has no parser of its own; Octave's is the usual
 * stand-in. Parameters are found after the words `function` and `def` (see tokenizeLine).
 */
export const LANGUAGES: Language[] = [
  { id: 'julia', name: 'Julia', fences: ['julia', 'jl'], mode: julia as StreamParser<unknown> },
  { id: 'matlab', name: 'MATLAB and Octave', fences: ['matlab', 'm', 'octave'], mode: octave as StreamParser<unknown> },
  { id: 'python', name: 'Python', fences: ['python', 'py'], mode: python as StreamParser<unknown> },
  { id: 'r', name: 'R', fences: ['r'], mode: r as StreamParser<unknown> },
  { id: 'sql', name: 'SQL', fences: ['sql'], mode: standardSQL as StreamParser<unknown> },
];

/** What is picked out beyond what the parser says. */
export interface Detail { calls: boolean; parameters: boolean; brackets: boolean }

/** Parser token types drawn as they come. "variable" and "builtin" are split further in classFor. */
const STYLED = new Set(['keyword', 'def', 'number', 'string', 'string-2', 'comment', 'operator', 'meta', 'property', 'error']);
/** The parsers say nothing about these. */
const PUNCT = new Set(['(', ')', '[', ']', '{', '}', ',', ';']);

const TAB_SIZE = 4;
const INDENT_UNIT = 4;

/** Up to 3 spaces, 3 or more backticks or tildes, then the language. */
const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})\s*([^\s`~]*)/;

export interface CodeBlock { lang: string; firstLine: number; lastLine: number } // line numbers from 1, both included

/** The code blocks of a note. Every line is read, so a block that starts above the visible part is still found. */
export function findBlocks(lines: number, line: (n: number) => string): CodeBlock[] {
  const blocks: CodeBlock[] = [];
  let open: { char: string; len: number; lang: string; at: number } | null = null;
  for (let i = 1; i <= lines; i++) {
    const text = line(i);
    if (!open) {
      const m = FENCE_OPEN.exec(text);
      if (m) open = { char: m[1][0], len: m[1].length, lang: m[2].toLowerCase(), at: i };
      continue;
    }
    // The closing fence: the same character, at least as many, and nothing else on the line.
    const { char, len, lang, at } = open;
    const t = text.trim();
    if (t.length < len || [...t].some((c) => c !== char)) continue;
    if (i > at + 1) blocks.push({ lang, firstLine: at + 1, lastLine: i - 1 });
    open = null;
  }
  // A block still being typed runs to the end of the note.
  if (open && lines > open.at) blocks.push({ lang: open.lang, firstLine: open.at + 1, lastLine: lines });
  return blocks;
}

/** Whether we are inside the brackets of a function definition. Armed by `function` or `def`, taken up by the next "(". */
interface Signature { inside: boolean; depth: number; expected: boolean }

export interface Reader { mode: StreamParser<unknown>; state: unknown; sig: Signature; detail: Detail }

export function reader(mode: StreamParser<unknown>, detail: Detail): Reader {
  return { mode, state: mode.startState ? mode.startState(INDENT_UNIT) : {}, sig: { inside: false, depth: 0, expected: false }, detail };
}

/** "(" here, or ".(" as in Julia's sin.(x). */
function isCallAt(text: string, pos: number): boolean {
  return text[text[pos] === '.' ? pos + 1 : pos] === '(';
}

function classFor(token: string, word: string, text: string, end: number, { sig, detail }: Reader): string | null {
  const base = token.split(' ', 1)[0];
  if (base === 'variable') {
    if (isCallAt(text, end)) return detail.calls ? 'jmlh-funccall' : 'jmlh-variable';
    // Plain names get a class too: left alone they would take Obsidian's colour for uncoloured code, --code-property.
    return detail.parameters && sig.inside && sig.depth === 1 ? 'jmlh-property' : 'jmlh-variable';
  }
  // The Julia parser calls both `::Type` and true/false/Inf "builtin".
  if (base === 'builtin') return word.startsWith('::') ? 'jmlh-type' : 'jmlh-constant';
  return STYLED.has(base) ? `jmlh-${base}` : null;
}

/** Reads one line and reports its pieces from left to right. Lines must come in order: strings and signatures can span several. */
export function tokenizeLine(rd: Reader, text: string, emit: (from: number, to: number, cls: string) => void): void {
  const { mode, state, sig } = rd;
  if (!text.length) { mode.blankLine?.(state, INDENT_UNIT); return; }
  const stream = new StringStream(text, TAB_SIZE, INDENT_UNIT);
  while (!stream.eol()) {
    stream.start = stream.pos;
    const token = mode.token(stream, state);
    if (stream.pos === stream.start) stream.pos++; // a parser that does not move must not hang the editor
    if (token) {
      const word = text.slice(stream.start, stream.pos);
      // Not `class`: what stands in its brackets are base classes.
      if (word === 'function' || word === 'def') sig.expected = true;
      const cls = classFor(token, word, text, stream.pos, rd);
      if (cls) emit(stream.start, stream.pos, cls);
      continue;
    }
    for (let k = stream.start; k < stream.pos; k++) {
      const ch = text.charAt(k);
      if (ch === '(') {
        if (sig.expected && !sig.inside) { sig.inside = true; sig.depth = 1; sig.expected = false; }
        else if (sig.inside) sig.depth++;
      } else if (ch === ')' && sig.inside && --sig.depth <= 0) { sig.inside = false; sig.depth = 0; }
      if (PUNCT.has(ch)) emit(k, k + 1, rd.detail.brackets ? 'jmlh-punctuation' : 'jmlh-variable');
    }
  }
}
