---
spec: colamd-design
specVersion: "2026-04"
name: "word-contract"
title: "Word Contract"
description: "合同/协议文档样式 — 仿宋正文、黑体标题、居中大标题、条款首行缩进"
tone: light
accentTemperature: cool
colors:
  background: "#ffffff"
  text: "#000000"
  text-secondary: "#333333"
  text-muted: "#666666"
  border: "#cccccc"
  link: "#2b579a"
  code-bg: "#f5f5f5"
  code-block-bg: "#1e1e1e"
  code-block-text: "#f0f0f0"
  blockquote-border: "#2b579a"
  blockquote-bg: "#f5f5f5"
  table-header-bg: "#f5f5f5"
  selection-bg: "rgba(43, 87, 154, 0.15)"
  highlight-bg: "rgba(43, 87, 154, 0.15)"
typography:
  font-body: "\"FangSong_GB2312\", \"FangSong\", \"Songti SC\", \"Noto Serif SC\", Georgia, serif"
  font-mono: "\"JetBrains Mono\", \"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#1e1e1e"
  surface: "color-mix(in srgb, #f0f0f0 18%, #1e1e1e)"
  surface-alt: "color-mix(in srgb, #f0f0f0 28%, #1e1e1e)"
  border: "color-mix(in srgb, #f0f0f0 45%, #1e1e1e)"
  line: "#f0f0f0"
  fg: "#f0f0f0"
  muted: "color-mix(in srgb, #f0f0f0 70%, #1e1e1e)"
  accent: "#2b579a"
  radius: "6px"
---

# Word Contract

合同/协议文档样式 — 仿宋正文、黑体标题、居中大标题、条款首行缩进

## Overview

- **Theme id**: `word-contract`
- **Tone**: light · accent temperature: cool · body typography: serif
- **Background / text / link**: `#ffffff` / `#000000` / `#2b579a`
- **Fonts**: body `"FangSong_GB2312", "FangSong", "Songti SC", "Noto Serif SC", Georgia, serif` · mono `"JetBrains Mono", "SF Mono", "Fira Code", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#ffffff` | Page background |
| colors | `text` | `--text-color` | `#000000` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#333333` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#666666` | Muted text |
| colors | `border` | `--border-color` | `#cccccc` | Borders and rules |
| colors | `link` | `--link-color` | `#2b579a` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f5f5f5` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#1e1e1e` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#f0f0f0` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#2b579a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#f5f5f5` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#f5f5f5` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(43, 87, 154, 0.15)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(43, 87, 154, 0.15)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"FangSong_GB2312", "FangSong", "Songti SC", "Noto Serif SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#1e1e1e` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #f0f0f0 18%, #1e1e1e)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #f0f0f0 28%, #1e1e1e)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #f0f0f0 45%, #1e1e1e)` | Diagram border |
| diagram | `line` | `--pele-line` | `#f0f0f0` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#f0f0f0` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #f0f0f0 70%, #1e1e1e)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#2b579a` | Diagram accent |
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
colamd-themes from-design-md word-contract.design.md -n word-contract
```

