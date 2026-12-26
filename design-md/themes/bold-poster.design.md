---
spec: colamd-design
specVersion: "2026-04"
name: "bold-poster"
title: "Bold Poster"
description: "colors: bg #FFFFFF / dark #1C1410（暖调墨黑）/ red #D8000F（番茄红）/ light #F5F2EF"
tone: light
accentTemperature: warm
colors:
  background: "#ffffff"
  text: "#1c1410"
  text-secondary: "#6b6664"
  text-muted: "#7a726e"
  border: "#c5c2c0"
  link: "#d8000f"
  code-bg: "#f5f2f0"
  code-block-bg: "#e8e5e3"
  code-block-text: "#1c1410"
  blockquote-border: "#d8000f"
  blockquote-bg: "transparent"
  table-header-bg: "#f5f2f0"
  selection-bg: "rgba(216, 0, 15, 0.16)"
  highlight-bg: "rgba(216, 0, 15, 0.16)"
typography:
  font-body: "\"Libre Baskerville\", \"Noto Serif SC\", serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#e8e5e3"
  surface: "color-mix(in srgb, #1c1410 18%, #e8e5e3)"
  surface-alt: "color-mix(in srgb, #1c1410 28%, #e8e5e3)"
  border: "color-mix(in srgb, #1c1410 45%, #e8e5e3)"
  line: "#1c1410"
  fg: "#1c1410"
  muted: "color-mix(in srgb, #1c1410 70%, #e8e5e3)"
  accent: "#d8000f"
  radius: "0px"
---

# Bold Poster

colors: bg #FFFFFF / dark #1C1410（暖调墨黑）/ red #D8000F（番茄红）/ light #F5F2EF

## Overview

- **Theme id**: `bold-poster`
- **Tone**: light · accent temperature: warm · body typography: serif
- **Background / text / link**: `#ffffff` / `#1c1410` / `#d8000f`
- **Fonts**: body `"Libre Baskerville", "Noto Serif SC", serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#ffffff` | Page background |
| colors | `text` | `--text-color` | `#1c1410` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#6b6664` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#7a726e` | Muted text |
| colors | `border` | `--border-color` | `#c5c2c0` | Borders and rules |
| colors | `link` | `--link-color` | `#d8000f` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f5f2f0` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#e8e5e3` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#1c1410` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#d8000f` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `transparent` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#f5f2f0` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(216, 0, 15, 0.16)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(216, 0, 15, 0.16)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Libre Baskerville", "Noto Serif SC", serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#e8e5e3` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #1c1410 18%, #e8e5e3)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #1c1410 28%, #e8e5e3)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #1c1410 45%, #e8e5e3)` | Diagram border |
| diagram | `line` | `--pele-line` | `#1c1410` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#1c1410` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #1c1410 70%, #e8e5e3)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#d8000f` | Diagram accent |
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
colamd-themes from-design-md bold-poster.design.md -n bold-poster
```

