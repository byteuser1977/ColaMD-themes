---
spec: colamd-design
specVersion: "2026-04"
name: "raw-grid"
title: "Raw Grid"
description: "Neo-brutalist deck with thick borders, offset shadows, and a pink/sage/ink palette."
tone: light
accentTemperature: warm
colors:
  background: "#ffffff"
  text: "#0a0a0a"
  text-secondary: "#404040"
  text-muted: "#666666"
  border: "#0a0a0a"
  link: "#a2352b"
  code-bg: "rgba(242, 212, 207, 0.55)"
  code-block-bg: "#f5f5f5"
  code-block-text: "#0a0a0a"
  blockquote-border: "#0a0a0a"
  blockquote-bg: "#e5edd6"
  table-header-bg: "#0a0a0a"
  selection-bg: "rgba(242, 212, 207, 0.75)"
  highlight-bg: "#e5edd6"
typography:
  font-body: "\"Segoe UI\", \"Noto Sans SC\", \"PingFang SC\", \"Microsoft YaHei\", system-ui, sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#f5f5f5"
  surface: "color-mix(in srgb, #0a0a0a 18%, #f5f5f5)"
  surface-alt: "color-mix(in srgb, #0a0a0a 28%, #f5f5f5)"
  border: "color-mix(in srgb, #0a0a0a 45%, #f5f5f5)"
  line: "#0a0a0a"
  fg: "#0a0a0a"
  muted: "color-mix(in srgb, #0a0a0a 70%, #f5f5f5)"
  accent: "#a2352b"
  radius: "0px"
---

# Raw Grid

Neo-brutalist deck with thick borders, offset shadows, and a pink/sage/ink palette.

## Overview

- **Theme id**: `raw-grid`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#ffffff` / `#0a0a0a` / `#a2352b`
- **Fonts**: body `"Segoe UI", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", Consolas, monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#ffffff` | Page background |
| colors | `text` | `--text-color` | `#0a0a0a` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#404040` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#666666` | Muted text |
| colors | `border` | `--border-color` | `#0a0a0a` | Borders and rules |
| colors | `link` | `--link-color` | `#a2352b` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `rgba(242, 212, 207, 0.55)` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#f5f5f5` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#0a0a0a` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#0a0a0a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#e5edd6` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#0a0a0a` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(242, 212, 207, 0.75)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#e5edd6` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Segoe UI", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#f5f5f5` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #0a0a0a 18%, #f5f5f5)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #0a0a0a 28%, #f5f5f5)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #0a0a0a 45%, #f5f5f5)` | Diagram border |
| diagram | `line` | `--pele-line` | `#0a0a0a` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#0a0a0a` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #0a0a0a 70%, #f5f5f5)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#a2352b` | Diagram accent |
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
colamd-themes from-design-md raw-grid.design.md -n raw-grid
```

