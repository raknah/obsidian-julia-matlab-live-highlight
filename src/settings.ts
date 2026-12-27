/**
 * The settings page: a sample of code, then a card each for languages, colours and details. The sample is read by the
 * same code as the editor, so it shows exactly what a note will look like. Every change applies at once.
 */
import { App, Setting, debounce, requireApiVersion } from 'obsidian';
import type LiveHighlight from './main.ts';
import { PagedTab, type Card } from './pages.ts';
import { ALL_KINDS, KINDS, colourStyle, countColours, styleClasses, type Kind, type Mode, type Options } from './options.ts';
import { LANGUAGES, reader, tokenizeLine, type Language } from './tokens.ts';
import { SAMPLES } from './samples.ts';

const DETAILS: { key: 'calls' | 'parameters' | 'brackets' | 'italicComments' | 'boldTypes'; name: string; desc: string }[] = [
  { key: 'calls', name: 'Function calls', desc: 'A name followed by a bracket takes the colour of functions.' },
  { key: 'parameters', name: 'Parameters', desc: 'The names between the brackets of a definition get a colour of their own.' },
  { key: 'brackets', name: 'Brackets and commas', desc: 'Off: they look like plain names.' },
  { key: 'italicComments', name: 'Slanted comments', desc: '' },
  { key: 'boldTypes', name: 'Bold types', desc: 'As in Julia’s ::Int.' },
];

export class HighlightTab extends PagedTab {
  private readonly plugin_: LiveHighlight;
  private shown = 'julia';
  /** Draws the sample again without redrawing the page, so a colour picker stays open while it moves. */
  private repaint: () => void = () => {};

  constructor(app: App, plugin: LiveHighlight) { super(app, plugin); this.plugin_ = plugin; if (requireApiVersion('1.11.0')) this.icon = 'code-2'; }

  private get o(): Options { return this.plugin_.options; }
  private change(patch: Partial<Options>): Promise<void> { const done = this.plugin_.change(patch); this.repaint(); return done; }

  protected front(el: HTMLElement): void {
    el.createEl('p', { cls: 'jmlh-intro', text: 'Colours the code blocks in your notes while you edit them. The colours are those of your theme until you pick your own. Your notes are never changed.' });
    this.sample(el);
  }

  protected cards(): Card[] {
    const on = LANGUAGES.filter((l) => !this.o.off.includes(l.id));
    const picked = countColours(this.o);
    const less = DETAILS.filter((d) => !this.o[d.key]).length;
    return [
      { id: 'languages', name: 'Languages', icon: 'languages', desc: 'Which languages this plugin colours. Obsidian looks after the rest.',
        now: () => (on.length === LANGUAGES.length ? `All ${on.length} on` : `${on.length} of ${LANGUAGES.length} on`), draw: (el) => this.languages(el) },
      { id: 'colours', name: 'Colours', icon: 'palette', desc: 'A colour for each kind of word, in light and in dark.',
        now: () => (picked ? `${picked} picked` : 'From your theme'), swatches: () => this.swatches(), draw: (el) => this.colours(el) },
      { id: 'details', name: 'Details', icon: 'sliders-horizontal', desc: 'What is picked out, and how comments and types are drawn.',
        now: () => (less ? `${less} off` : 'All on'), draw: (el) => this.details(el) },
    ];
  }

  // ---- the sample ---------------------------------------------------------------------------------

  private sample(el: HTMLElement): void {
    const box = el.createDiv({ cls: 'jmlh-sample' });
    const bar = box.createDiv({ cls: 'jmlh-tabs', attr: { role: 'group', 'aria-label': 'Language of the sample' } });
    const pre = box.createEl('pre', { cls: 'jmlh-code', attr: { tabindex: '0', 'aria-label': 'Sample' } });
    const tabs = LANGUAGES.map((l) => {
      const b = bar.createEl('button', { cls: 'jmlh-tab', text: l.name.split(' ')[0] });
      b.onclick = () => { this.shown = l.id; this.repaint(); };
      return { l, b };
    });
    this.repaint = () => {
      for (const { l, b } of tabs) { b.toggleClass('is-active', l.id === this.shown); b.setAttr('aria-pressed', String(l.id === this.shown)); }
      const lang = LANGUAGES.find((l) => l.id === this.shown) ?? LANGUAGES[0];
      pre.className = `jmlh-code ${styleClasses(this.o)}`;
      pre.setAttr('style', colourStyle(this.o));
      pre.empty();
      this.write(pre, lang);
    };
    this.repaint();
  }

  private write(pre: HTMLElement, lang: Language): void {
    const text = SAMPLES[lang.id] ?? '';
    if (this.o.off.includes(lang.id)) { pre.setText(text); return; }
    const rd = reader(lang.mode, this.o);
    for (const line of text.split('\n')) {
      let at = 0;
      tokenizeLine(rd, line, (from, to, cls) => {
        if (from > at) pre.appendText(line.slice(at, from));
        pre.createSpan({ cls, text: line.slice(from, to) });
        at = to;
      });
      pre.appendText(`${line.slice(at)}\n`);
    }
  }

  // ---- the sections -------------------------------------------------------------------------------

  private languages(el: HTMLElement): void {
    this.repaint = () => {};
    for (const l of LANGUAGES) {
      new Setting(el).setName(l.name).setDesc(`Blocks that start with ${l.fences.map((f) => `\`\`\`${f}`).join(' or ')}`)
        .addToggle((t) => t.setValue(!this.o.off.includes(l.id)).onChange((v) => void this.change({ off: v ? this.o.off.filter((x) => x !== l.id) : [...this.o.off, l.id] })));
    }
  }

  private details(el: HTMLElement): void {
    this.sample(el);
    for (const d of DETAILS) new Setting(el).setName(d.name).setDesc(d.desc).addToggle((t) => t.setValue(this.o[d.key]).onChange((v) => void this.change({ [d.key]: v })));
  }

  private colours(el: HTMLElement): void {
    this.sample(el);
    for (const g of KINDS) {
      new Setting(el).setName(g.title).setHeading().settingEl.addClass('jmlh-subhead');
      for (const k of g.kinds) this.colourRow(el, k);
    }
    const n = countColours(this.o);
    if (!n) return;
    let sure = false;
    new Setting(el).setName('Reset colours').setDesc('Back to the colours of your theme.').setClass('jmlh-reset-row').addButton((b) => b.setButtonText('Reset').onClick(() => {
      if (!sure) { sure = true; b.setButtonText(`Reset ${n} colour${n > 1 ? 's' : ''}?`).setWarning(); return; }
      void this.change({ colours: {} }).then(() => this.display());
    }));
  }

  private colourRow(el: HTMLElement, k: Kind): void {
    const row = new Setting(el).setName(k.name).setDesc(k.desc ?? '');
    row.settingEl.addClass('jmlh-row');
    const box = row.controlEl.createDiv({ cls: 'jmlh-values' });
    let arrow = () => {};
    for (const mode of ['light', 'dark'] as const) {
      const wrap = box.createDiv({ cls: 'jmlh-colour' });
      wrap.createSpan({ cls: 'jmlh-unit', text: mode === 'light' ? 'Light' : 'Dark' });
      const pick = wrap.createEl('input', { type: 'color', attr: { 'aria-label': `${k.name}, ${mode} mode` } });
      pick.value = this.o.colours[k.id]?.[mode] ?? this.inUse(k, mode);
      const save = debounce(() => { void this.change({ colours: { ...this.o.colours, [k.id]: { ...this.o.colours[k.id], [mode]: pick.value } } }); arrow(); }, 40, true);
      pick.oninput = () => save();
    }
    row.addExtraButton((b) => {
      arrow = () => { const set = !!this.o.colours[k.id]; b.setDisabled(!set); b.extraSettingsEl.toggleClass('is-idle', !set); };
      b.setIcon('rotate-ccw').setTooltip('Back to the colour of your theme').onClick(() => {
        const rest = { ...this.o.colours };
        delete rest[k.id];
        void this.change({ colours: rest }).then(() => this.display());
      });
      arrow();
    });
  }

  private swatches(): string[] {
    const mode: Mode = document.body.hasClass('theme-dark') ? 'dark' : 'light';
    return ALL_KINDS.filter((k) => ['name', 'function', 'keyword', 'string', 'number', 'operator'].includes(k.id)).map((k) => this.o.colours[k.id]?.[mode] ?? this.inUse(k, mode));
  }

  /**
   * The theme's colour for a kind in one mode: asked of a hidden element in that mode, read off one drawn pixel. The
   * element is a second <body>, since many colours are set on `body` and would otherwise come from the mode in use. It
   * stands in the main window: the settings window has no styles yet when it opens.
   */
  private inUse(k: Kind, mode: Mode): string {
    const body = document.body, el = body.appendChild(document.createElement('body'));
    el.className = `${body.className.replace(/\btheme-(light|dark)\b/g, '')} theme-${mode}`;
    el.addClass('jmlh-probe');
    el.style.color = k.base;
    const colour = getComputedStyle(el).color;
    el.remove();
    const c = document.createElement('canvas').getContext('2d');
    if (!c) return '#808080';
    c.fillStyle = colour;
    c.fillRect(0, 0, 1, 1);
    const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
    return `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
  }
}
