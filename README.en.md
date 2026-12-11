# MarkView

[简体中文](https://github.com/acheding/markview/blob/master/README.md) | **English**

<!-- github-only:start -->

[![CI](https://github.com/acheding/markview/actions/workflows/ci.yml/badge.svg)](https://github.com/acheding/markview/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/acheding/markview)](LICENSE)
[![Live demo](https://img.shields.io/badge/demo-markview.art-4c8bf5)](https://markview.art)

**Try it now: [markview.art](https://markview.art)** — runs right in your browser, nothing to install, no sign-up.

<picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/dark.en.png" />
    <img src="docs/screenshots/light.en.png" alt="MarkView screenshot: editor on the left, live preview on the right" />
</picture>

<!-- github-only:end -->

A Markdown live-preview tool that runs entirely in your browser: write on the left, see it rendered on the right instantly. Every document is stored in your own browser — no sign-up, no network, no server. Dark / light themes, a command palette, share links, and it can be installed to your desktop for offline use.

## Features

### Editing & Preview

- **Live preview**: type on the left, rendered on the right instantly; scrolling is synced both ways, so you always see what you're writing
- **Smooth typing**: rendering happens in the background, so even long documents never lag
- **A capable editor**: line numbers, Markdown syntax highlighting, and per-language highlighting in code blocks (JS / Python / CSS / HTML and more); auto-closing brackets and quotes, `Tab` / `Shift + Tab` indentation
- **Smart completion**: typing `](` completes document paths and heading anchors; code blocks get completion for their language
- **One-key formatting**: `Ctrl + Alt + F` tidies the whole document — aligned tables, consistent list markers, normalized blank lines, plus JS / JSON / CSS / HTML code blocks. Prose line breaks are left alone (safe for CJK paragraphs), the cursor stays put, and a single `Ctrl + Z` undoes it all
- **Images**: paste or drop images to compress and embed them in the document, so they are saved and shared along with it; the editor folds the long image data into a small placeholder
- **Code blocks**: `Ctrl + Alt + K` inserts a fenced code block with the cursor on the language tag — just type `json` / `js` (with a selection, the selection is wrapped in the fence); the preview shows a language badge and a copy button on hover
- **Task lists**: `- [ ]` / `- [x]` render as checkboxes you can tick right in the preview; the state is written back to the source (undoable), nested tasks included
- **Math**: inline `$…$` and block `$$…$$` formulas (rendered by KaTeX)
- **Mermaid diagrams**: code blocks tagged `mermaid` are drawn as flowcharts / sequence diagrams that follow the light / dark theme
- **Dark / light theme**: one click in the top-right corner; follows your system the first time, then remembers your choice
- **English / Chinese UI**: the `中` / `EN` button in the top-right corner switches the interface language; it follows your browser language the first time, then remembers your choice
- **Focused reading**: collapse the editor to keep only the preview, or hide the outline to give the text full width; pane and outline widths are draggable, and phones switch to a stacked layout automatically

### Document Management

- **Multiple documents**: create, switch and delete documents, each with its own undo history; drag to reorder, or delete several at once
- **Auto-save**: saved as you type, with the status shown next to the file name (a ✓ flashes briefly when saving finishes; it only stands out when something needs attention — not written back, save failed, permission needed); close and reopen, and your content is still there
- **Open local files** (Chrome / Edge and similar): `Ctrl + O` opens a Markdown file from your computer; after editing, `Ctrl + S` writes straight back to it, and `Ctrl + Shift + S` saves it as a new file and opens that; once installed as a desktop app, double-clicking a `.md` file opens it in MarkView
- **No surprises**: when you return to the window, MarkView checks whether the file was changed elsewhere — if only the other side changed it reloads silently; if both did, it asks you, and never overwrites anything quietly; you are also told when a file is moved, renamed or deleted, and can save it elsewhere or keep it in MarkView only; deleting a document in MarkView never touches the file on your computer (Firefox / Safari can't write back yet — use "import + export" instead)
- **Multiple tabs**: open several tabs at once; document state syncs in real time and the content you're editing is never overwritten
- **Auto naming**: file names are derived from the heading or text, with a number added for duplicates; documents linked to a local file always keep the file's name
- **Import & export**: click the button or simply drag files into the window to import; the "More" menu exports Markdown, self-contained HTML (readable offline), or PDF (selectable text, small size)
- **Share links**: compress the whole document into a link in one click; whoever opens it sees the full text, without going through any server
- **Works offline**: install it to your desktop / phone home screen and keep using it without a connection

### Navigation & Search

- **Global search**: `Ctrl + K` searches file names and content across documents; picking a result jumps to the exact line and highlights it on both sides
- **Find & replace**: `Ctrl + F` finds / replaces in the current document with a live match count, supporting match case / whole word / regex; `F3` / `Shift + F3` jump between matches
- **Command palette**: `Ctrl + P`, then type a keyword to run any command — new, export, switch theme, switch language and more; frequently used commands rise to the top
- **Outline**: generated from headings — click to jump, with the current position highlighted as you scroll; sections can be collapsed, and the highlight then lands on the parent section
- **Heading anchors**: hover a heading in the preview and click `#` to copy a link straight to it
- **Reading progress**: a progress bar at the top of the preview fills as you scroll; scroll far enough and "Back to top" appears in the bottom-right corner
- **Document stats**: live line, word, character and image counts, plus an estimated reading time

> On macOS, `Ctrl` in the shortcuts above means `Cmd`.

## Quick Reference

| Action                    | How                                                                                                 |
| ------------------------- | --------------------------------------------------------------------------------------------------- |
| Switch document           | Click the file name dropdown on the left of the panel header                                        |
| New / clear               | Editor header buttons, or `Ctrl + Alt + N` to create, `Ctrl + Alt + X` to clear                     |
| Reorder / delete multiple | In the file name dropdown, drag to reorder, or use "Delete multiple" at the bottom                  |
| Open local file           | "Open local file" button in the header or `Ctrl + O`; edits can be saved back (Chrome / Edge)       |
| Import files              | "Import" button in the header, `Ctrl + Alt + O`, or drag files into the window                      |
| Save                      | Automatic; `Ctrl + S` saves immediately (writes back to the file when linked to one)                |
| Save as                   | `Ctrl + Shift + S` saves as a new file and opens it (falls back to a download where unsupported)    |
| Export                    | The `⋯` More menu in the header: export Markdown / HTML / PDF                                       |
| Insert image              | Paste, or drag an image into the window                                                             |
| Share document            | Share button in the header or `Ctrl + Alt + C` to copy a self-contained link                        |
| Global search             | `Ctrl + K`, press Enter or click a result to jump to the line                                       |
| Find & replace            | `Ctrl + F`, with match case / whole word / regex; `F3` jumps to the next match                      |
| Command palette           | `Ctrl + P`, type keywords to fuzzy-match commands                                                   |
| Format document           | `Ctrl + Alt + F`, or "Format document" in the command palette                                       |
| Insert code block         | `Ctrl + Alt + K`, or "Insert code block" in the command palette                                     |
| Switch theme              | Theme button in the top-right corner, `Ctrl + Alt + L`, or the command palette                      |
| Switch language           | `中` / `EN` button in the top-right corner, `Ctrl + Alt + G`, or "Switch to Chinese" in the palette |
| Collapse / expand editor  | `<` in the editor header collapses, `>` in the preview header restores, or `Ctrl + \`               |
| Hide / show outline       | The outline button at the far right of the preview header, `Ctrl + Alt + B`, or the command palette |
| Adjust layout             | Drag the divider between editor and preview; drag the outline's left edge to resize it              |
| Copy heading link         | Hover a heading in the preview and click the `#` anchor                                             |

## Where is my data stored?

MarkView runs entirely in your browser, and documents are stored in this site's local browser storage. That means:

- Clearing the browser's site data deletes all documents
- Switching browsers or devices won't bring your content along
- Remember to export backups of important documents, or keep a share link as an archive

Documents linked to a local file are the exception: the real content is that file on your computer, and once written back with `Ctrl + S` it survives clearing browser data — just open the file again.

<!-- github-only:start -->

## Why MarkView

I wanted a Markdown editor I could open from a URL and start writing in: nothing to install, no account, nothing uploaded. So every document in MarkView lives only in your own browser, and share links compress the whole document into the link itself, without going through a server.

## Development

Requires Node 22 and pnpm.

1. `pnpm install` to install dependencies
2. `pnpm dev` to start the dev server
3. `pnpm check` to run lint, format check, tests and build (the same command CI runs)

Stack: Vue 3, CodeMirror 6, marked, KaTeX, Mermaid, Vite, vite-plugin-pwa.

## Contributing

Issues and pull requests are welcome. Please run `pnpm check` before opening a PR, and open an issue first for larger changes.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)

<!-- github-only:end -->

## Markdown Syntax Demo

The content below shows the common Markdown syntax MarkView supports. Edit it in the editor on the left and watch the result on the right.

### 1. Headings

# H1 Heading

## H2 Heading

### H3 Heading

### 2. Lists

- Unordered item 1
- Unordered item 2
    - Nested item 2.1
    - Nested item 2.2
- Unordered item 3

1. Ordered item 1
2. Ordered item 2
3. Ordered item 3

- [x] Task list: done
- [ ] Task list: to do (try clicking the checkbox in the preview — the state is written back to the source on the left)

### 3. Code Blocks

```javascript
function greet(name) {
    console.log(`Hello, ${name}!`)
    return `Welcome ${name}`
}

greet('Vue 3 developer')
```

```python
def fibonacci(n):
    a, b = 0, 1
    for _ in range(n):
        yield a
        a, b = b, a + b

print(list(fibonacci(10)))
```

### 4. Tables

| Name     | Type            | Description                            |
| -------- | --------------- | -------------------------------------- |
| Vue      | Framework       | The progressive JavaScript framework   |
| Vite     | Build tool      | Next-generation frontend tooling       |
| Markdown | Markup language | A lightweight markup language          |

### 5. Blockquotes

> Technology isn't about complexity; it's about solving problems elegantly.
> -- A developer

### 6. Links & Images

[Visit the Vue website](https://vuejs.org/)

![Vue Logo](https://vuejs.org/images/logo.png)

### 7. Other Styles

- **Bold text**
- _Italic text_
- ~~Strikethrough~~
- `Inline code`

---

## Mermaid Flowcharts

Tag a code block with the `mermaid` language to draw flowcharts, sequence diagrams and more. The preview renders them as graphics that follow the light / dark theme:

```mermaid
flowchart TD
    A[Write Markdown] --> B{Is it a mermaid code block?}
    B -->|Yes| C[Render as a diagram]
    B -->|No| D[Highlight as code]
    C --> E[Show in preview]
    D --> E
```

## Math (KaTeX)

Wrap inline formulas in a single `$`, such as mass–energy equivalence $E = mc^2$ or the Pythagorean theorem $c = \sqrt{a^2 + b^2}$; put block formulas between `$$` lines:

$$
\int_{a}^{b} f(x)\,\mathrm{d}x = F(b) - F(a)
$$

$$
\sum_{i=1}^{n} i = \frac{n(n+1)}{2}
$$
