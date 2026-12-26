---
spec: colamd-design
specVersion: "2026-04"
name: "elegant"
title: "Elegant"
description: "暖米色底 + 朱砂红点缀，衬线正文、宽松行距、无衬线干扰"
tone: light
accentTemperature: warm
colors:
  background: "#f1f1f0"
  text: "#2c2c2c"
  text-secondary: "#444444"
  text-muted: "#777777"
  border: "#d4d4d2"
  link: "#b0401f"
  code-bg: "#e6e6e4"
  code-block-bg: "#2c2c2c"
  code-block-text: "#e0dcd7"
  blockquote-border: "#b0401f"
  blockquote-bg: "#eaeae9"
  table-header-bg: "#eaeae9"
  selection-bg: "rgba(176, 64, 31, 0.2)"
  highlight-bg: "rgba(176, 64, 31, 0.15)"
typography:
  font-body: "\"LXGW WenKai\", \"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", Georgia, \"Times New Roman\", serif"
  font-mono: "\"JetBrains Mono\", \"Fira Code\", \"SF Mono\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#2c2c2c"
  surface: "#3a3a3a"
  surface-alt: "#4a4a4a"
  border: "#b0401f"
  line: "#999999"
  fg: "#e0dcd7"
  muted: "#b5afa8"
  accent: "#b0401f"
  radius: "6px"
---

# Elegant

暖米色底 + 朱砂红点缀，衬线正文、宽松行距、无衬线干扰

## Overview

- **Theme id**: `elegant`
- **Tone**: light · accent temperature: warm · body typography: serif
- **Background / text / link**: `#f1f1f0` / `#2c2c2c` / `#b0401f`
- **Fonts**: body `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, "Times New Roman", serif` · mono `"JetBrains Mono", "Fira Code", "SF Mono", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f1f1f0` | Page background |
| colors | `text` | `--text-color` | `#2c2c2c` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#444444` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#777777` | Muted text |
| colors | `border` | `--border-color` | `#d4d4d2` | Borders and rules |
| colors | `link` | `--link-color` | `#b0401f` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e6e6e4` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#2c2c2c` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#e0dcd7` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#b0401f` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#eaeae9` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#eaeae9` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(176, 64, 31, 0.2)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(176, 64, 31, 0.15)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, "Times New Roman", serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Fira Code", "SF Mono", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#2c2c2c` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#3a3a3a` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#4a4a4a` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#b0401f` | Diagram border |
| diagram | `line` | `--pele-line` | `#999999` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#e0dcd7` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#b5afa8` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#b0401f` | Diagram accent |
| diagram | `radius` | `--pele-radius` | `6px` | Diagram corner radius |

## Diagram colors (Pele)

Diagrams (Mermaid / Pele SVG) read the nine `--pele-*` variables from `:root` at render time — never write `themeVariables` or Mermaid `classDef` blocks into a theme. The `diagram` section above carries them explicitly; when omitted, ColaMD derives them from `--code-block-bg`, `--code-block-text` and `--link-color`.

## ColaMD 2.8 contract constraints

- Variables live in `:root`; keep every token in the frontmatter `colors` / `typography` / `spacing` / `diagram` sections.
- No `pt` units — use `px`, `em`, or `rem`.
- No `!important` (the only exception is `print-color-adjust` inside `@media print`).
- Font stacks must include CJK fallbacks and end with a generic family (`serif` / `sans-serif` / `monospace`).
- Editor selectors are `#editor .cm-content` and `.cm-md-*`; CodeMirror 6 has no `<h1>` or `<blockquote>` elements.
- Blockquotes and code blocks are one `div` per line — never add vertical padding.

## Import back into ColaMD

```bash
colamd-themes from-design-md elegant.design.md -n elegant
```

