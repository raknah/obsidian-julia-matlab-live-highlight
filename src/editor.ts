/**
 * Colours in the editor. Obsidian has no public way to add a language to Live Preview, so the code blocks are found in
 * the text itself and coloured with decorations. These sit inside Obsidian's own spans, so their colour wins. Only
 * public parts of Obsidian and CodeMirror are used.
 */
import { Decoration, EditorView, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { RangeSetBuilder, type Extension } from '@codemirror/state';
import { LANGUAGES, findBlocks, reader, tokenizeLine } from './tokens.ts';
import { colourStyle, styleClasses, type Options } from './options.ts';

const marks = new Map<string, Decoration>();
function mark(cls: string): Decoration {
  let m = marks.get(cls);
  if (!m) marks.set(cls, (m = Decoration.mark({ class: cls })));
  return m;
}

function decorate(view: EditorView, o: Options): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const doc = view.state.doc;
  const visible = (from: number, to: number) => view.visibleRanges.some((r) => r.from <= to && r.to >= from);
  for (const block of view.visibleRanges.length ? findBlocks(doc.lines, (n) => doc.line(n).text) : []) {
    const lang = LANGUAGES.find((l) => l.fences.includes(block.lang) && !o.off.includes(l.id));
    if (!lang || !visible(doc.line(block.firstLine).from, doc.line(block.lastLine).to)) continue;
    // Read from the top of the block, so a string or signature that began out of sight is still right.
    const rd = reader(lang.mode, o);
    for (let n = block.firstLine; n <= block.lastLine; n++) {
      const line = doc.line(n);
      const show = visible(line.from, line.to);
      tokenizeLine(rd, line.text, (from, to, cls) => { if (show) builder.add(line.from + from, line.from + to, mark(cls)); });
    }
  }
  return builder.finish();
}

export function highlighter(o: Options): Extension[] {
  const plugin = ViewPlugin.fromClass(class {
    decorations: DecorationSet;
    constructor(view: EditorView) { this.decorations = decorate(view, o); }
    update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged) this.decorations = decorate(u.view, o); }
  }, { decorations: (v) => v.decorations });
  const [style, cls] = [colourStyle(o), styleClasses(o)];
  const attrs: Record<string, string> = {};
  if (style) attrs.style = style;
  if (cls) attrs.class = cls;
  return [plugin, EditorView.editorAttributes.of(attrs)];
}
