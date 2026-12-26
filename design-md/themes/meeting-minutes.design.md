---
spec: colamd-design
specVersion: "2026-04"
name: "meeting-minutes"
title: "Meeting Minutes"
description: "代码块是每一行一个 div，加粗是一个 span。所以选择器只认 .cm-md-* 钩子，"
tone: light
accentTemperature: neutral
colors:
  background: "#ffffff"
  text: "#000000"
  text-secondary: "#666666"
  text-muted: "#666666"
  border: "#cccccc"
  link: "#000000"
  code-bg: "#f5f5f5"
  code-block-bg: "#ececec"
  code-block-text: "#000000"
  blockquote-border: "#000000"
  blockquote-bg: "#f5f5f5"
  table-header-bg: "#f5f5f5"
  selection-bg: "rgba(0, 0, 0, 0.18)"
  highlight-bg: "rgba(0, 0, 0, 0.18)"
typography:
  font-body: "\"Fangsong\", \"FangSong\", \"Inter\", \"SF Pro Text\", -apple-system, \"Noto Serif SC\", \"Source Han Serif SC\", Georgia, serif"
  font-mono: "\"JetBrains Mono\", \"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#ececec"
  surface: "color-mix(in srgb, #000000 18%, #ececec)"
  surface-alt: "color-mix(in srgb, #000000 28%, #ececec)"
  border: "color-mix(in srgb, #000000 45%, #ececec)"
  line: "#000000"
  fg: "#000000"
  muted: "color-mix(in srgb, #000000 70%, #ececec)"
  accent: "#000000"
  radius: "6px"
---

# Meeting Minutes

代码块是每一行一个 div，加粗是一个 span。所以选择器只认 .cm-md-* 钩子，

## Overview

- **Theme id**: `meeting-minutes`
- **Tone**: light · accent temperature: neutral · body typography: serif
- **Background / text / link**: `#ffffff` / `#000000` / `#000000`
- **Fonts**: body `"Fangsong", "FangSong", "Inter", "SF Pro Text", -apple-system, "Noto Serif SC", "Source Han Serif SC", Georgia, serif` · mono `"JetBrains Mono", "SF Mono", "Fira Code", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Neutral accent: formal, minimal documents where color stays out of the way.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#ffffff` | Page background |
| colors | `text` | `--text-color` | `#000000` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#666666` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#666666` | Muted text |
| colors | `border` | `--border-color` | `#cccccc` | Borders and rules |
| colors | `link` | `--link-color` | `#000000` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f5f5f5` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#ececec` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#000000` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#000000` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#f5f5f5` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#f5f5f5` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(0, 0, 0, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(0, 0, 0, 0.18)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Fangsong", "FangSong", "Inter", "SF Pro Text", -apple-system, "Noto Serif SC", "Source Han Serif SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#ececec` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #000000 18%, #ececec)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #000000 28%, #ececec)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #000000 45%, #ececec)` | Diagram border |
| diagram | `line` | `--pele-line` | `#000000` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#000000` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #000000 70%, #ececec)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#000000` | Diagram accent |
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
colamd-themes from-design-md meeting-minutes.design.md -n meeting-minutes
```

