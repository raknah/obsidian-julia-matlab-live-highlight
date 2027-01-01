# Julia and MATLAB Live Highlight

Colours the code blocks in your [Obsidian](https://obsidian.md) notes while you edit them: **Julia, MATLAB/Octave, Python, R and SQL**, in the colours of your theme or your own.

**[See it in use](https://raknah.github.io/entropic/live-highlight.html)**: a comparison with the plugin and without it, and the same colours in every language.

![MATLAB and Python in Live Preview, without the plugin and with it](images/before-after.jpg)

*Left: Obsidian alone. Right: with the plugin.*

[What it adds](#what-it-adds) · [Install](#install) · [Use it](#use-it) · [Settings](#settings) · [For CSS snippets](#for-css-snippets) · [Limits](#limits) · [Development](#development)

![A small model of a neuron is typed in Julia, and each word takes its colour as it is finished](images/code.gif)

## What it adds

Obsidian colours code with one engine in Reading view and another while you edit. The second knows fewer languages and fewer kinds of word. This plugin adds, while you edit:

- **MATLAB and Octave**, which are otherwise plain text.
- **Functions**, where they are defined and where they are called, including Julia's `sin.(x)`.
- **Parameters** in a definition, apart from other names.
- **Types** such as `::Int`, and **macros** such as `@test`, in Julia.
- **Plain names in the plain colour.**

![Julia, without the plugin and with it](images/julia.jpg)

![R and SQL](images/r-sql.jpg)

## Install

Needs Obsidian 1.8.7 or later.

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](../../releases/latest).
2. Put them in `<your vault>/.obsidian/plugins/julia-matlab-live-highlight/`.
3. Restart Obsidian and turn on **Julia and MATLAB Live Highlight** in *Settings > Community plugins*.

With [BRAT](https://github.com/TfTHacker/obsidian42-brat), use *Add beta plugin* and this repository's address in place of steps 1 and 2.

## Use it

Name the language after the opening backticks:

````markdown
```julia
y = sin.(x) .+ 1
```
````

| Language | Names it answers to |
| --- | --- |
| Julia | `julia`, `jl` |
| MATLAB, Octave | `matlab`, `m`, `octave` |
| Python | `python`, `py` |
| R | `r` |
| SQL | `sql` |

It works in notes and in canvas cards. Your files are never changed: only their look on screen is.

## Settings

![The settings page, in light and dark](images/settings.jpg)

The sample at the top is drawn by the same code as your notes, so it shows what you will get.

- **Languages**: turn one off to leave it to Obsidian.
- **Colours**: a colour for each kind of word, one for light and one for dark. Until you pick one, it follows your theme. The arrow that appears beside a picked colour brings the theme's back.
- **Details**: turn off the colouring of function calls, parameters or brackets, slanted comments, or bold types.

![The Colours section](images/colours.jpg)

A change shows at once in every open note. Colours picked here apply while you edit, not in Reading view.

## For CSS snippets

Each kind of word takes the first of these that exists:

1. the colour picked in the settings
2. `--vault-code-*`, to colour the editor apart from Reading view
3. `--code-*`, Obsidian's own variables, which most themes set
4. a fixed colour

| Kind | Variable ending |
| --- | --- |
| Plain names | `normal` |
| Functions | `function` |
| Parameters | `property` |
| Keywords | `keyword` |
| Constants and built-ins | `important` |
| Numbers | `value` |
| Text in quotes | `string` |
| Operators | `operator` |
| Brackets and commas | `punctuation` |
| Comments | `comment` |
| Types | `type`, only as `--vault-code-type` |
| Macros and decorators | `meta`, only as `--vault-code-meta` |

To set the colours of both views at once, set `--code-*`:

```css
.theme-light { --code-keyword: #c0548c; --code-function: #ff9c1a; }
.theme-dark  { --code-keyword: #e2669e; --code-function: #ffa733; }
```

This is the author's own palette, in light and dark:

![Julia in the author's colours, light and dark](images/palette.jpg)

## Limits

The parsers read code word by word and do not understand it, so some things are coloured roughly:

- **Julia**: the short form `f(x) = …` gets no parameter colours. `pi` and `im` count as plain names.
- **MATLAB**: read with the Octave parser. Some built-in functions, such as `abs` and `disp`, take the colour of a constant or a keyword, and so does the word `function`.
- **Python**: some methods take the colour of parameters.
- Reading view is left alone. It has its own engine.
- Tested on a Mac with Obsidian 1.16. Not tested on phones or tablets.
- Nothing goes online.

If something is coloured wrongly, please [open an issue](../../issues) with a line of the code.

## Related

- [Theme Settings](https://github.com/raknah/obsidian-theme-settings): a settings page for your theme.
- [Canvas Tools](https://github.com/raknah/obsidian-canvas-tools): open portals like links, cards that fit their text, mouse and trackpad scrolling.
- [Custom SRS](https://github.com/raknah/obsidian-custom-srs): spaced repetition on your canvases.

## Development

```bash
npm install
npm run check   # types, build, tests
```

The build lands in `dist/`. To add a language, import its mode from `@codemirror/legacy-modes` and add a line to `LANGUAGES` in `src/tokens.ts`, and a sample in `src/samples.ts`.

## Licence

[MIT](LICENSE). The language parsers are CodeMirror's, also MIT: see [THIRD-PARTY.md](THIRD-PARTY.md).
