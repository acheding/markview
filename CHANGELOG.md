# Changelog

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
