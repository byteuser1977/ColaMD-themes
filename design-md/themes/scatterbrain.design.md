---
spec: colamd-design
specVersion: "2026-04"
name: "scatterbrain"
title: "Scatterbrain"
description: "Post-it notes pinned on cork / paper / warm-glow surfaces; Shrikhand display,"
tone: light
accentTemperature: warm
colors:
  background: "#faf8f3"
  text: "#2d2a26"
  text-secondary: "#5c5750"
  text-muted: "#6d6861"
  border: "#bab8b4"
  link: "#8a6100"
  code-bg: "#f7f5f0"
  code-block-bg: "#efe9dd"
  code-block-text: "#2d2a26"
  blockquote-border: "#2d2a26"
  blockquote-bg: "#f7f5f0"
  table-header-bg: "#f7f5f0"
  selection-bg: "rgba(255, 224, 102, 0.45)"
  highlight-bg: "#ffe066"
typography:
  font-body: "\"Zilla Slab\", \"Yozai\", \"Noto Serif SC\", serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#efe9dd"
  surface: "color-mix(in srgb, #2d2a26 18%, #efe9dd)"
  surface-alt: "color-mix(in srgb, #2d2a26 28%, #efe9dd)"
  border: "color-mix(in srgb, #2d2a26 45%, #efe9dd)"
  line: "#2d2a26"
  fg: "#2d2a26"
  muted: "color-mix(in srgb, #2d2a26 70%, #efe9dd)"
  accent: "#ffe066"
  radius: "3px"
---

# Scatterbrain

Post-it notes pinned on cork / paper / warm-glow surfaces; Shrikhand display,

## Overview

- **Theme id**: `scatterbrain`
- **Tone**: light · accent temperature: warm · body typography: serif
- **Background / text / link**: `#faf8f3` / `#2d2a26` / `#8a6100`
- **Fonts**: body `"Zilla Slab", "Yozai", "Noto Serif SC", serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#faf8f3` | Page background |
| colors | `text` | `--text-color` | `#2d2a26` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#5c5750` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#6d6861` | Muted text |
| colors | `border` | `--border-color` | `#bab8b4` | Borders and rules |
| colors | `link` | `--link-color` | `#8a6100` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f7f5f0` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#efe9dd` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#2d2a26` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#2d2a26` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#f7f5f0` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#f7f5f0` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(255, 224, 102, 0.45)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#ffe066` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Zilla Slab", "Yozai", "Noto Serif SC", serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#efe9dd` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #2d2a26 18%, #efe9dd)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #2d2a26 28%, #efe9dd)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #2d2a26 45%, #efe9dd)` | Diagram border |
| diagram | `line` | `--pele-line` | `#2d2a26` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#2d2a26` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #2d2a26 70%, #efe9dd)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#ffe066` | Diagram accent |
| diagram | `radius` | `--pele-radius` | `3px` | Diagram corner radius |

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
colamd-themes from-design-md scatterbrain.design.md -n scatterbrain
```

