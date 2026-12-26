---
spec: colamd-design
specVersion: "2026-04"
name: "emerald-editorial"
title: "Emerald Editorial"
description: "墨蓝 Bodoni Moda 900 + 燕麦纸 third surface + 双细线戏单饰条）"
tone: light
accentTemperature: cool
colors:
  background: "#3cd896"
  text: "#0f1a5c"
  text-secondary: "#1b2774"
  text-muted: "#3a4593"
  border: "#163b65"
  link: "#3a4593"
  code-bg: "#f1e9d6"
  code-block-bg: "#f1e9d6"
  code-block-text: "#0f1a5c"
  blockquote-border: "#0f1a5c"
  blockquote-bg: "#f1e9d6"
  table-header-bg: "#f1e9d6"
  selection-bg: "rgba(15, 26, 92, 0.18)"
  highlight-bg: "#f1e9d6"
typography:
  font-body: "\"Manrope\", \"Noto Sans SC\", system-ui, sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#f1e9d6"
  surface: "color-mix(in srgb, #0f1a5c 18%, #f1e9d6)"
  surface-alt: "color-mix(in srgb, #0f1a5c 28%, #f1e9d6)"
  border: "color-mix(in srgb, #0f1a5c 45%, #f1e9d6)"
  line: "#0f1a5c"
  fg: "#0f1a5c"
  muted: "color-mix(in srgb, #0f1a5c 70%, #f1e9d6)"
  accent: "#3cd896"
  radius: "0px"
---

# Emerald Editorial

墨蓝 Bodoni Moda 900 + 燕麦纸 third surface + 双细线戏单饰条）

## Overview

- **Theme id**: `emerald-editorial`
- **Tone**: light · accent temperature: cool · body typography: sans
- **Background / text / link**: `#3cd896` / `#0f1a5c` / `#3a4593`
- **Fonts**: body `"Manrope", "Noto Sans SC", system-ui, sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#3cd896` | Page background |
| colors | `text` | `--text-color` | `#0f1a5c` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#1b2774` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#3a4593` | Muted text |
| colors | `border` | `--border-color` | `#163b65` | Borders and rules |
| colors | `link` | `--link-color` | `#3a4593` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f1e9d6` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#f1e9d6` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#0f1a5c` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#0f1a5c` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#f1e9d6` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#f1e9d6` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(15, 26, 92, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#f1e9d6` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Manrope", "Noto Sans SC", system-ui, sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#f1e9d6` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #0f1a5c 18%, #f1e9d6)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #0f1a5c 28%, #f1e9d6)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #0f1a5c 45%, #f1e9d6)` | Diagram border |
| diagram | `line` | `--pele-line` | `#0f1a5c` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#0f1a5c` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #0f1a5c 70%, #f1e9d6)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#3cd896` | Diagram accent |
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
colamd-themes from-design-md emerald-editorial.design.md -n emerald-editorial
```

