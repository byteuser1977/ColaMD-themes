---
spec: colamd-design
specVersion: "2026-04"
name: "guizang"
title: "Guizang"
description: "ColaMD theme Guizang"
tone: light
accentTemperature: warm
colors:
  background: "#f5f5f4"
  text: "#2b2520"
  text-secondary: "#5a5048"
  text-muted: "#6f665e"
  border: "#d2d2cf"
  link: "#8b4513"
  code-bg: "#e3e3e0"
  code-block-bg: "#2b2520"
  code-block-text: "#d8d0c4"
  blockquote-border: "#8b4513"
  blockquote-bg: "#ebebe8"
  table-header-bg: "#ebebe8"
  selection-bg: "rgba(139, 69, 19, 0.18)"
  highlight-bg: "rgba(139, 69, 19, 0.15)"
typography:
  font-body: "\"LXGW WenKai\", \"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", Georgia, serif"
  font-mono: "\"JetBrains Mono\", \"Fira Code\", \"SF Mono\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#f0ebe3"
  surface: "#ede8df"
  surface-alt: "#e8e0d4"
  border: "#b0a89f"
  line: "#8a7b6a"
  fg: "#2b2520"
  muted: "#6f665e"
  accent: "#8b4513"
  radius: "6px"
---

# Guizang

ColaMD theme Guizang

## Overview

- **Theme id**: `guizang`
- **Tone**: light · accent temperature: warm · body typography: serif
- **Background / text / link**: `#f5f5f4` / `#2b2520` / `#8b4513`
- **Fonts**: body `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` · mono `"JetBrains Mono", "Fira Code", "SF Mono", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f5f5f4` | Page background |
| colors | `text` | `--text-color` | `#2b2520` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#5a5048` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#6f665e` | Muted text |
| colors | `border` | `--border-color` | `#d2d2cf` | Borders and rules |
| colors | `link` | `--link-color` | `#8b4513` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e3e3e0` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#2b2520` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#d8d0c4` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#8b4513` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#ebebe8` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#ebebe8` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(139, 69, 19, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(139, 69, 19, 0.15)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Fira Code", "SF Mono", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#f0ebe3` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#ede8df` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#e8e0d4` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#b0a89f` | Diagram border |
| diagram | `line` | `--pele-line` | `#8a7b6a` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#2b2520` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#6f665e` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#8b4513` | Diagram accent |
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
colamd-themes from-design-md guizang.design.md -n guizang
```

