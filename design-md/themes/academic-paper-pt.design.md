---
spec: colamd-design
specVersion: "2026-04"
name: "academic-paper-pt"
title: "Academic Paper Pt"
description: "学术论文（GB/T 7713）打印导向变体 — 纯白底、近黑正文、宋体正文 + 黑体标题、三线表"
tone: light
accentTemperature: neutral
colors:
  background: "#ffffff"
  text: "#000000"
  text-secondary: "#333333"
  text-muted: "#666666"
  border: "#cccccc"
  link: "#000000"
  code-bg: "#eeeeee"
  code-block-bg: "#f5f5f5"
  code-block-text: "#000000"
  blockquote-border: "#000000"
  blockquote-bg: "#fafafa"
  table-header-bg: "transparent"
  selection-bg: "rgba(0, 0, 0, 0.12)"
  highlight-bg: "#e0e0e0"
typography:
  font-body: "\"SimSun\", \"Songti SC\", \"Source Han Serif SC\", \"Noto Serif SC\", Georgia, \"Times New Roman\", serif"
  font-mono: "\"Courier New\", \"Consolas\", \"Source Code Pro\", monospace"
  font-size: "16px"
spacing:
  column-width: "794px"
diagram:
  bg: "#f5f5f5"
  surface: "#eeeeee"
  surface-alt: "#e0e0e0"
  border: "#000000"
  line: "#000000"
  fg: "#000000"
  muted: "#666666"
  accent: "#000000"
  radius: "0px"
---

# Academic Paper Pt

学术论文（GB/T 7713）打印导向变体 — 纯白底、近黑正文、宋体正文 + 黑体标题、三线表

## Overview

- **Theme id**: `academic-paper-pt`
- **Tone**: light · accent temperature: neutral · body typography: serif
- **Background / text / link**: `#ffffff` / `#000000` / `#000000`
- **Fonts**: body `"SimSun", "Songti SC", "Source Han Serif SC", "Noto Serif SC", Georgia, "Times New Roman", serif` · mono `"Courier New", "Consolas", "Source Code Pro", monospace`
- **Metrics**: base size `16px` · column width `794px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Neutral accent: formal, minimal documents where color stays out of the way.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#ffffff` | Page background |
| colors | `text` | `--text-color` | `#000000` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#333333` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#666666` | Muted text |
| colors | `border` | `--border-color` | `#cccccc` | Borders and rules |
| colors | `link` | `--link-color` | `#000000` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#eeeeee` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#f5f5f5` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#000000` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#000000` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#fafafa` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `transparent` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(0, 0, 0, 0.12)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#e0e0e0` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"SimSun", "Songti SC", "Source Han Serif SC", "Noto Serif SC", Georgia, "Times New Roman", serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"Courier New", "Consolas", "Source Code Pro", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `794px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#f5f5f5` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#eeeeee` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#e0e0e0` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#000000` | Diagram border |
| diagram | `line` | `--pele-line` | `#000000` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#000000` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#666666` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#000000` | Diagram accent |
| diagram | `radius` | `--pele-radius` | `0px` | Diagram corner radius |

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
colamd-themes from-design-md academic-paper-pt.design.md -n academic-paper-pt
```

