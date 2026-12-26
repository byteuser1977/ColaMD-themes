---
spec: colamd-design
specVersion: "2026-04"
name: "elegant"
title: "雅致 Elegant"
description: "Warm serif with terracotta accents, inspired by classic writing apps."
tone: light
accentTemperature: warm
colors:
  background: "#f0edea"
  text: "#2c2c2c"
  text-secondary: "#6c6c6c"
  text-muted: "#777"
  border: "#dedad5"
  link: "#bc4424"
  code-bg: "#e8e4df"
  code-block-bg: "#2c2c2c"
  code-block-text: "#e0dcd7"
  blockquote-border: "#c44b2b"
  blockquote-bg: "#eae6e1"
  table-header-bg: "#eae6e1"
  selection-bg: "rgba(196, 75, 43, 0.2)"
  highlight-bg: "#f0d9a8"
typography:
  font-body: "\"LXGW WenKai\", \"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", Georgia, serif"
  font-mono: "\"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "780px"
diagram:
  bg: "#2c2c2c"
  surface: "color-mix(in srgb, #e0dcd7 18%, #2c2c2c)"
  surface-alt: "color-mix(in srgb, #e0dcd7 28%, #2c2c2c)"
  border: "color-mix(in srgb, #e0dcd7 45%, #2c2c2c)"
  line: "#e0dcd7"
  fg: "#e0dcd7"
  muted: "color-mix(in srgb, #e0dcd7 70%, #2c2c2c)"
  accent: "#bc4424"
  radius: "6px"
---

# 雅致 Elegant

Warm serif with terracotta accents, inspired by classic writing apps.

## Overview

- **Theme id**: `elegant`
- **Tone**: light · accent temperature: warm · body typography: serif
- **Background / text / link**: `#f0edea` / `#2c2c2c` / `#bc4424`
- **Fonts**: body `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` · mono `"SF Mono", "Fira Code", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `780px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f0edea` | Page background |
| colors | `text` | `--text-color` | `#2c2c2c` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#6c6c6c` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#777` | Muted text |
| colors | `border` | `--border-color` | `#dedad5` | Borders and rules |
| colors | `link` | `--link-color` | `#bc4424` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e8e4df` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#2c2c2c` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#e0dcd7` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#c44b2b` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#eae6e1` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#eae6e1` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(196, 75, 43, 0.2)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#f0d9a8` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `780px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#2c2c2c` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #e0dcd7 18%, #2c2c2c)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #e0dcd7 28%, #2c2c2c)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #e0dcd7 45%, #2c2c2c)` | Diagram border |
| diagram | `line` | `--pele-line` | `#e0dcd7` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#e0dcd7` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #e0dcd7 70%, #2c2c2c)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#bc4424` | Diagram accent |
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

