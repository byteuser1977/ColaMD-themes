---
spec: colamd-design
specVersion: "2026-04"
name: "monochrome"
title: "Monochrome"
description: "Cream paper (#FAFADF) with olive-black ink (#1A1A16); zero chromatic accent —"
tone: light
accentTemperature: neutral
colors:
  background: "#fafadf"
  text: "#1a1a16"
  text-secondary: "#5e5e54"
  text-muted: "#8a8a80"
  border: "#c4c4c4"
  link: "#1a1a16"
  code-bg: "#f2f2d2"
  code-block-bg: "#f0f0d4"
  code-block-text: "#1a1a16"
  blockquote-border: "#1a1a16"
  blockquote-bg: "#f5f0e4"
  table-header-bg: "#f2f2d2"
  selection-bg: "rgba(26, 26, 22, 0.14)"
  highlight-bg: "rgba(26, 26, 22, 0.12)"
typography:
  font-body: "\"Jost\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#f0f0d4"
  surface: "color-mix(in srgb, #1a1a16 8%, #f0f0d4)"
  surface-alt: "color-mix(in srgb, #1a1a16 16%, #f0f0d4)"
  border: "color-mix(in srgb, #1a1a16 45%, #f0f0d4)"
  line: "#1a1a16"
  fg: "#1a1a16"
  muted: "color-mix(in srgb, #1a1a16 70%, #f0f0d4)"
  accent: "#1a1a16"
  radius: "0px"
---

# Monochrome

Cream paper (#FAFADF) with olive-black ink (#1A1A16); zero chromatic accent —

## Overview

- **Theme id**: `monochrome`
- **Tone**: light · accent temperature: neutral · body typography: sans
- **Background / text / link**: `#fafadf` / `#1a1a16` / `#1a1a16`
- **Fonts**: body `"Jost", "Noto Sans SC", sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Neutral accent: formal, minimal documents where color stays out of the way.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#fafadf` | Page background |
| colors | `text` | `--text-color` | `#1a1a16` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#5e5e54` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#8a8a80` | Muted text |
| colors | `border` | `--border-color` | `#c4c4c4` | Borders and rules |
| colors | `link` | `--link-color` | `#1a1a16` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f2f2d2` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#f0f0d4` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#1a1a16` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#1a1a16` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#f5f0e4` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#f2f2d2` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(26, 26, 22, 0.14)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(26, 26, 22, 0.12)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Jost", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#f0f0d4` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #1a1a16 8%, #f0f0d4)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #1a1a16 16%, #f0f0d4)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #1a1a16 45%, #f0f0d4)` | Diagram border |
| diagram | `line` | `--pele-line` | `#1a1a16` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#1a1a16` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #1a1a16 70%, #f0f0d4)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#1a1a16` | Diagram accent |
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
colamd-themes from-design-md monochrome.design.md -n monochrome
```

