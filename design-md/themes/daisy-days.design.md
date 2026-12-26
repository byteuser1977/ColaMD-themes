---
spec: colamd-design
specVersion: "2026-04"
name: "daisy-days"
title: "Daisy Days"
description: "Fredoka One 展示体（仅 400 字重）× Quicksand 正文，糖果粉彩多色（butter/mint/soft-pink/lavender/peach/turquoise/sky）。"
tone: light
accentTemperature: warm
colors:
  background: "#F5F0E6"
  text: "#2D2D2D"
  text-secondary: "#6B6B6B"
  text-muted: "#8F8F8F"
  border: "#2D2D2D"
  link: "#C13A35"
  code-bg: "#F0E9DC"
  code-block-bg: "#E7DECC"
  code-block-text: "#2D2D2D"
  blockquote-border: "#F8635F"
  blockquote-bg: "#F0E9DC"
  table-header-bg: "#FDE68A"
  selection-bg: "rgba(253, 230, 138, 0.4)"
  highlight-bg: "#FDE68A"
typography:
  font-body: "\"Quicksand\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#E7DECC"
  surface: "color-mix(in srgb, #2D2D2D 18%, #E7DECC)"
  surface-alt: "color-mix(in srgb, #2D2D2D 28%, #E7DECC)"
  border: "color-mix(in srgb, #2D2D2D 45%, #E7DECC)"
  line: "#2D2D2D"
  fg: "#2D2D2D"
  muted: "color-mix(in srgb, #2D2D2D 70%, #E7DECC)"
  accent: "#F8635F"
  radius: "20px"
---

# Daisy Days

Fredoka One 展示体（仅 400 字重）× Quicksand 正文，糖果粉彩多色（butter/mint/soft-pink/lavender/peach/turquoise/sky）。

## Overview

- **Theme id**: `daisy-days`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#F5F0E6` / `#2D2D2D` / `#C13A35`
- **Fonts**: body `"Quicksand", "Noto Sans SC", sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#F5F0E6` | Page background |
| colors | `text` | `--text-color` | `#2D2D2D` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#6B6B6B` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#8F8F8F` | Muted text |
| colors | `border` | `--border-color` | `#2D2D2D` | Borders and rules |
| colors | `link` | `--link-color` | `#C13A35` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#F0E9DC` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#E7DECC` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#2D2D2D` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#F8635F` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#F0E9DC` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#FDE68A` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(253, 230, 138, 0.4)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#FDE68A` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Quicksand", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#E7DECC` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #2D2D2D 18%, #E7DECC)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #2D2D2D 28%, #E7DECC)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #2D2D2D 45%, #E7DECC)` | Diagram border |
| diagram | `line` | `--pele-line` | `#2D2D2D` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#2D2D2D` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #2D2D2D 70%, #E7DECC)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#F8635F` | Diagram accent |
| diagram | `radius` | `--pele-radius` | `20px` | Diagram corner radius |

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
colamd-themes from-design-md daisy-days.design.md -n daisy-days
```

