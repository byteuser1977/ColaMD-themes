---
spec: colamd-design
specVersion: "2026-04"
name: "neo-grid-bold"
title: "Neo-Grid Bold"
description: "Editorial neo-brutalism — neon-lemon panels on putty-ecru, ink structure,"
tone: light
accentTemperature: warm
colors:
  background: "#ebebe9"
  text: "#0a0a0a"
  text-secondary: "#4f4f4f"
  text-muted: "#6b6b6b"
  border: "#a8a8a5"
  link: "#5a6600"
  code-bg: "#e3e3de"
  code-block-bg: "#cfcfca"
  code-block-text: "#0a0a0a"
  blockquote-border: "#0a0a0a"
  blockquote-bg: "#f5f4ef"
  table-header-bg: "#0a0a0a"
  selection-bg: "rgba(230, 255, 61, 0.35)"
  highlight-bg: "#e6ff3d"
typography:
  font-body: "\"Space Grotesk\", \"Noto Sans SC\", \"Helvetica Neue\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "860px"
diagram:
  bg: "#cfcfca"
  surface: "color-mix(in srgb, #0a0a0a 18%, #cfcfca)"
  surface-alt: "color-mix(in srgb, #0a0a0a 28%, #cfcfca)"
  border: "color-mix(in srgb, #0a0a0a 45%, #cfcfca)"
  line: "#0a0a0a"
  fg: "#0a0a0a"
  muted: "color-mix(in srgb, #0a0a0a 70%, #cfcfca)"
  accent: "#5a6600"
  radius: "0px"
---

# Neo-Grid Bold

Editorial neo-brutalism — neon-lemon panels on putty-ecru, ink structure,

## Overview

- **Theme id**: `neo-grid-bold`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#ebebe9` / `#0a0a0a` / `#5a6600`
- **Fonts**: body `"Space Grotesk", "Noto Sans SC", "Helvetica Neue", sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `860px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#ebebe9` | Page background |
| colors | `text` | `--text-color` | `#0a0a0a` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#4f4f4f` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#6b6b6b` | Muted text |
| colors | `border` | `--border-color` | `#a8a8a5` | Borders and rules |
| colors | `link` | `--link-color` | `#5a6600` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e3e3de` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#cfcfca` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#0a0a0a` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#0a0a0a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#f5f4ef` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#0a0a0a` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(230, 255, 61, 0.35)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#e6ff3d` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Space Grotesk", "Noto Sans SC", "Helvetica Neue", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `860px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#cfcfca` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #0a0a0a 18%, #cfcfca)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #0a0a0a 28%, #cfcfca)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #0a0a0a 45%, #cfcfca)` | Diagram border |
| diagram | `line` | `--pele-line` | `#0a0a0a` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#0a0a0a` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #0a0a0a 70%, #cfcfca)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#5a6600` | Diagram accent |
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
colamd-themes from-design-md neo-grid-bold.design.md -n neo-grid-bold
```

