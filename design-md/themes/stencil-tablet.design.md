---
spec: colamd-design
specVersion: "2026-04"
name: "stencil-tablet"
title: "Stencil & Tablet"
description: "Bone paper, stencil-cut display type and an earth palette: screen-print field manual."
tone: light
accentTemperature: warm
colors:
  background: "#e2dcc9"
  text: "#0a0a0a"
  text-secondary: "#565656"
  text-muted: "#5f5f5f"
  border: "#8a8780"
  link: "#8f431e"
  code-bg: "#f4efe0"
  code-block-bg: "#dcd6c4"
  code-block-text: "#0a0a0a"
  blockquote-border: "#0a0a0a"
  blockquote-bg: "#f4efe0"
  table-header-bg: "#0a0a0a"
  selection-bg: "rgba(238, 122, 46, 0.28)"
  highlight-bg: "rgba(216, 169, 59, 0.45)"
typography:
  font-body: "\"Inter\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "17px"
spacing:
  column-width: "820px"
diagram:
  bg: "#dcd6c4"
  surface: "color-mix(in srgb, #0a0a0a 18%, #dcd6c4)"
  surface-alt: "color-mix(in srgb, #0a0a0a 28%, #dcd6c4)"
  border: "color-mix(in srgb, #0a0a0a 45%, #dcd6c4)"
  line: "#0a0a0a"
  fg: "#0a0a0a"
  muted: "color-mix(in srgb, #0a0a0a 70%, #dcd6c4)"
  accent: "#8f431e"
  radius: "10px"
---

# Stencil & Tablet

Bone paper, stencil-cut display type and an earth palette: screen-print field manual.

## Overview

- **Theme id**: `stencil-tablet`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#e2dcc9` / `#0a0a0a` / `#8f431e`
- **Fonts**: body `"Inter", "Noto Sans SC", sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `17px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#e2dcc9` | Page background |
| colors | `text` | `--text-color` | `#0a0a0a` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#565656` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#5f5f5f` | Muted text |
| colors | `border` | `--border-color` | `#8a8780` | Borders and rules |
| colors | `link` | `--link-color` | `#8f431e` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f4efe0` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#dcd6c4` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#0a0a0a` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#0a0a0a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#f4efe0` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#0a0a0a` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(238, 122, 46, 0.28)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(216, 169, 59, 0.45)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Inter", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `17px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#dcd6c4` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #0a0a0a 18%, #dcd6c4)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #0a0a0a 28%, #dcd6c4)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #0a0a0a 45%, #dcd6c4)` | Diagram border |
| diagram | `line` | `--pele-line` | `#0a0a0a` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#0a0a0a` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #0a0a0a 70%, #dcd6c4)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#8f431e` | Diagram accent |
| diagram | `radius` | `--pele-radius` | `10px` | Diagram corner radius |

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
colamd-themes from-design-md stencil-tablet.design.md -n stencil-tablet
```

