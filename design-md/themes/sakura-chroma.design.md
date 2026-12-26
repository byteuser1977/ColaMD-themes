---
spec: colamd-design
specVersion: "2026-04"
name: "sakura-chroma"
title: "Sakura Chroma"
description: "red #E5392A / pink #E54489 / orange #F09131 / yellow #F0BC2A"
tone: light
accentTemperature: warm
colors:
  background: "#f1e6cb"
  text: "#3a2516"
  text-secondary: "#745d4d"
  text-muted: "#8a7362"
  border: "#baac95"
  link: "#b3271b"
  code-bg: "#e5d6b0"
  code-block-bg: "#d6c9b0"
  code-block-text: "#3a2516"
  blockquote-border: "#3a2516"
  blockquote-bg: "#e5d6b0"
  table-header-bg: "#e5d6b0"
  selection-bg: "rgba(229, 57, 42, 0.18)"
  highlight-bg: "rgba(240, 188, 42, 0.45)"
typography:
  font-body: "\"Albert Sans\", \"LXGW WenKai\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", \"LXGW WenKai\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#d6c9b0"
  surface: "color-mix(in srgb, #3a2516 18%, #d6c9b0)"
  surface-alt: "color-mix(in srgb, #3a2516 28%, #d6c9b0)"
  border: "color-mix(in srgb, #3a2516 45%, #d6c9b0)"
  line: "#3a2516"
  fg: "#3a2516"
  muted: "color-mix(in srgb, #3a2516 70%, #d6c9b0)"
  accent: "#e5392a"
  radius: "0px"
---

# Sakura Chroma

red #E5392A / pink #E54489 / orange #F09131 / yellow #F0BC2A

## Overview

- **Theme id**: `sakura-chroma`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#f1e6cb` / `#3a2516` / `#b3271b`
- **Fonts**: body `"Albert Sans", "LXGW WenKai", "Noto Sans SC", sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", "LXGW WenKai", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f1e6cb` | Page background |
| colors | `text` | `--text-color` | `#3a2516` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#745d4d` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#8a7362` | Muted text |
| colors | `border` | `--border-color` | `#baac95` | Borders and rules |
| colors | `link` | `--link-color` | `#b3271b` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e5d6b0` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#d6c9b0` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#3a2516` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#3a2516` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#e5d6b0` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#e5d6b0` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(229, 57, 42, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(240, 188, 42, 0.45)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Albert Sans", "LXGW WenKai", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", "LXGW WenKai", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#d6c9b0` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #3a2516 18%, #d6c9b0)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #3a2516 28%, #d6c9b0)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #3a2516 45%, #d6c9b0)` | Diagram border |
| diagram | `line` | `--pele-line` | `#3a2516` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#3a2516` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #3a2516 70%, #d6c9b0)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#e5392a` | Diagram accent |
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
colamd-themes from-design-md sakura-chroma.design.md -n sakura-chroma
```

