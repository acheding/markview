# Changelog

## v1.1.0

- Collapse sections in the outline, or hide the whole outline with Ctrl+Alt+B
- Drag to reorder documents, and delete several at once
- Search lists every match on a line, and finds characters that look the same but are encoded differently, as in text copied from PDFs
- Ctrl+Alt+K inserts a code block, Ctrl+Alt+G switches the interface language
- YAML frontmatter renders as a metadata card; HTML comments are hidden
- Estimated reading time in the preview header
- The divider between editor and preview snaps to an even split
- Fixes: repeated extension in exported PDF names, preview search highlight landing on the wrong match in tables and long code blocks, hard-to-see cursor in dark mode

## v1.0.0

First public release. Try it at https://markview.art

- Live preview with two-way scroll sync; rendering runs in a Web Worker so long documents stay smooth
- Open local .md files and save straight back to them (Chrome / Edge, File System Access API), with conflict checks when the file changes elsewhere
- Share links that pack the whole document into the URL hash, no server involved
- Mermaid diagrams, KaTeX math, clickable task lists, code highlighting
- Ctrl+K search across documents, Ctrl+P command palette, find & replace with regex
- One-key formatting that aligns tables without reflowing prose (safe for CJK)
- Export to Markdown, self-contained HTML and PDF
- Installable PWA, works offline; English and Chinese UI
