---
spec: colamd-design
specVersion: "2026-04"
name: "long-table"
title: "Long Table"
description: "Bricolage Grotesque 标题 + Fraunces 衬线正文 + 描边胶囊按钮）"
tone: light
accentTemperature: warm
colors:
  background: "#faf1e2"
  text: "#b53d2a"
  text-secondary: "#8e2d1f"
  text-muted: "#a8452f"
  border: "#b53d2a"
  link: "#b53d2a"
  code-bg: "#f2e5cf"
  code-block-bg: "#e8d7b6"
  code-block-text: "#8e2d1f"
  blockquote-border: "#b53d2a"
  blockquote-bg: "#f2e5cf"
  table-header-bg: "#f2e5cf"
  selection-bg: "rgba(181, 61, 42, 0.16)"
  highlight-bg: "#e8d7b6"
typography:
  font-body: "\"Fraunces\", \"Noto Serif SC\", Georgia, serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#e8d7b6"
  surface: "color-mix(in srgb, #8e2d1f 18%, #e8d7b6)"
  surface-alt: "color-mix(in srgb, #8e2d1f 28%, #e8d7b6)"
  border: "color-mix(in srgb, #8e2d1f 45%, #e8d7b6)"
  line: "#8e2d1f"
  fg: "#8e2d1f"
  muted: "color-mix(in srgb, #8e2d1f 70%, #e8d7b6)"
  accent: "#b53d2a"
  radius: "0px"
---

# Long Table

Bricolage Grotesque 标题 + Fraunces 衬线正文 + 描边胶囊按钮）

## Overview

- **Theme id**: `long-table`
- **Tone**: light · accent temperature: warm · body typography: serif
- **Background / text / link**: `#faf1e2` / `#b53d2a` / `#b53d2a`
- **Fonts**: body `"Fraunces", "Noto Serif SC", Georgia, serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#faf1e2` | Page background |
| colors | `text` | `--text-color` | `#b53d2a` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#8e2d1f` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#a8452f` | Muted text |
| colors | `border` | `--border-color` | `#b53d2a` | Borders and rules |
| colors | `link` | `--link-color` | `#b53d2a` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f2e5cf` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#e8d7b6` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#8e2d1f` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#b53d2a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#f2e5cf` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#f2e5cf` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(181, 61, 42, 0.16)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#e8d7b6` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Fraunces", "Noto Serif SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#e8d7b6` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #8e2d1f 18%, #e8d7b6)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #8e2d1f 28%, #e8d7b6)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #8e2d1f 45%, #e8d7b6)` | Diagram border |
| diagram | `line` | `--pele-line` | `#8e2d1f` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#8e2d1f` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #8e2d1f 70%, #e8d7b6)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#b53d2a` | Diagram accent |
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
colamd-themes from-design-md long-table.design.md -n long-table
```

