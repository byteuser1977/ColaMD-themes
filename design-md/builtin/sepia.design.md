---
spec: colamd-design
specVersion: "2026-04"
name: "sepia"
title: "羊皮纸 Sepia"
description: "Kindle / Apple Books warm paper, serif body for long-form reading."
tone: light
accentTemperature: warm
colors:
  background: "#f6efe0"
  text: "#4f4032"
  text-secondary: "#7b6b54"
  text-muted: "#9a8a72"
  border: "#e7ddc7"
  link: "#9c5e29"
  code-bg: "rgba(122, 90, 51, 0.1)"
  code-block-bg: "#ece2cb"
  code-block-text: "#24292f"
  blockquote-border: "#c9a86a"
  blockquote-bg: "#efe6d0"
  table-header-bg: "#ece2cb"
  selection-bg: "rgba(160, 98, 45, 0.15)"
  highlight-bg: "#f2dfa8"
typography:
  font-body: "\"LXGW WenKai\", \"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", Georgia, serif"
  font-mono: "\"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "780px"
diagram:
  bg: "#ece2cb"
  surface: "color-mix(in srgb, #24292f 18%, #ece2cb)"
  surface-alt: "color-mix(in srgb, #24292f 28%, #ece2cb)"
  border: "color-mix(in srgb, #24292f 45%, #ece2cb)"
  line: "#24292f"
  fg: "#24292f"
  muted: "color-mix(in srgb, #24292f 70%, #ece2cb)"
  accent: "#9c5e29"
  radius: "6px"
---

# 羊皮纸 Sepia

Kindle / Apple Books warm paper, serif body for long-form reading.

## Overview

- **Theme id**: `sepia`
- **Tone**: light · accent temperature: warm · body typography: serif
- **Background / text / link**: `#f6efe0` / `#4f4032` / `#9c5e29`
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
| colors | `background` | `--bg-color` | `#f6efe0` | Page background |
| colors | `text` | `--text-color` | `#4f4032` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#7b6b54` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#9a8a72` | Muted text |
| colors | `border` | `--border-color` | `#e7ddc7` | Borders and rules |
| colors | `link` | `--link-color` | `#9c5e29` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `rgba(122, 90, 51, 0.1)` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#ece2cb` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#24292f` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#c9a86a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#efe6d0` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#ece2cb` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(160, 98, 45, 0.15)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#f2dfa8` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `780px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#ece2cb` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #24292f 18%, #ece2cb)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #24292f 28%, #ece2cb)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #24292f 45%, #ece2cb)` | Diagram border |
| diagram | `line` | `--pele-line` | `#24292f` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#24292f` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #24292f 70%, #ece2cb)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#9c5e29` | Diagram accent |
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
colamd-themes from-design-md sepia.design.md -n sepia
```

