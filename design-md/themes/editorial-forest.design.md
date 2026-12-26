---
spec: colamd-design
specVersion: "2026-04"
name: "editorial-forest"
title: "Editorial Forest"
description: "Serif-led editorial system: deep forest green + dusty rose pink on oat-cream paper,"
tone: light
accentTemperature: warm
colors:
  background: "#efe7d4"
  text: "#1a1a17"
  text-secondary: "#55554e"
  text-muted: "#6a6a60"
  border: "#a5ab99"
  link: "#9d4a63"
  code-bg: "#e6dcc4"
  code-block-bg: "#dcd2ba"
  code-block-text: "#1a1a17"
  blockquote-border: "#2e4a2a"
  blockquote-bg: "#e6dcc4"
  table-header-bg: "#e6dcc4"
  selection-bg: "rgba(232, 156, 177, 0.30)"
  highlight-bg: "rgba(232, 156, 177, 0.45)"
typography:
  font-body: "\"Source Serif 4\", \"Source Serif Pro\", \"Noto Serif SC\", Georgia, serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "18px"
spacing:
  column-width: "820px"
diagram:
  bg: "#dcd2ba"
  surface: "color-mix(in srgb, #1a1a17 18%, #dcd2ba)"
  surface-alt: "color-mix(in srgb, #1a1a17 28%, #dcd2ba)"
  border: "color-mix(in srgb, #1a1a17 45%, #dcd2ba)"
  line: "#1a1a17"
  fg: "#1a1a17"
  muted: "color-mix(in srgb, #1a1a17 70%, #dcd2ba)"
  accent: "#e89cb1"
  radius: "6px"
---

# Editorial Forest

Serif-led editorial system: deep forest green + dusty rose pink on oat-cream paper,

## Overview

- **Theme id**: `editorial-forest`
- **Tone**: light · accent temperature: warm · body typography: serif
- **Background / text / link**: `#efe7d4` / `#1a1a17` / `#9d4a63`
- **Fonts**: body `"Source Serif 4", "Source Serif Pro", "Noto Serif SC", Georgia, serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `18px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#efe7d4` | Page background |
| colors | `text` | `--text-color` | `#1a1a17` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#55554e` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#6a6a60` | Muted text |
| colors | `border` | `--border-color` | `#a5ab99` | Borders and rules |
| colors | `link` | `--link-color` | `#9d4a63` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e6dcc4` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#dcd2ba` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#1a1a17` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#2e4a2a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#e6dcc4` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#e6dcc4` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(232, 156, 177, 0.30)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(232, 156, 177, 0.45)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Source Serif 4", "Source Serif Pro", "Noto Serif SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `18px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#dcd2ba` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #1a1a17 18%, #dcd2ba)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #1a1a17 28%, #dcd2ba)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #1a1a17 45%, #dcd2ba)` | Diagram border |
| diagram | `line` | `--pele-line` | `#1a1a17` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#1a1a17` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #1a1a17 70%, #dcd2ba)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#e89cb1` | Diagram accent |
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
colamd-themes from-design-md editorial-forest.design.md -n editorial-forest
```

