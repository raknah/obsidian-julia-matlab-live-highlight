import { Plugin } from 'obsidian';
import type { Extension } from '@codemirror/state';
import { highlighter } from './editor.ts';
import { defaults, readOptions, type Options } from './options.ts';
import { HighlightTab } from './settings.ts';

export default class LiveHighlight extends Plugin {
  options: Options = defaults();
  /** Obsidian keeps this array; changing what is in it and calling updateOptions applies it to every open editor. */
  private readonly extensions: Extension[] = [];

  async onload(): Promise<void> {
    this.options = readOptions(await this.loadData());
    this.extensions.push(...highlighter(this.options));
    this.registerEditorExtension(this.extensions);
    this.addSettingTab(new HighlightTab(this.app, this));
  }

  async change(patch: Partial<Options>): Promise<void> {
    this.options = { ...this.options, ...patch };
    this.extensions.splice(0, this.extensions.length, ...highlighter(this.options));
    this.app.workspace.updateOptions();
    await this.saveData(this.options);
  }
}
