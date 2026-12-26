---
spec: colamd-design
specVersion: "2026-04"
name: "swiss-lemon-light"
title: "Swiss Lemon Light"
description: "瑞士国际主义 · 柠檬黄 · 亮色（对齐 guizang template-swiss.html 的亮色 .slide）"
tone: light
accentTemperature: warm
colors:
  background: "#fafaf8"
  text: "#0a0a0a"
  text-secondary: "#525252"
  text-muted: "#737373"
  border: "#e0e0e0"
  link: "#837221"
  code-bg: "#f0f0ee"
  code-block-bg: "#f0f0ee"
  code-block-text: "#0a0a0a"
  blockquote-border: "#FFD500"
  blockquote-bg: "transparent"
  table-header-bg: "#FFD500"
  selection-bg: "rgba(255, 213, 0, 0.28)"
  highlight-bg: "rgba(255, 213, 0, 0.22)"
typography:
  font-body: "\"Inter\", \"Helvetica Neue\", \"Helvetica\", \"Arial\", \"Segoe UI Variable\", \"Segoe UI\", system-ui, -apple-system, \"PingFang SC\", \"Hiragino Sans GB\", \"Source Han Sans SC\", \"Noto Sans SC\", \"Microsoft YaHei UI\", \"Microsoft YaHei\", \"微软雅黑\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"IBM Plex Mono\", \"SF Mono\", \"Cascadia Code\", \"Consolas\", \"Courier New\", ui-monospace, monospace"
  font-size: "16px"
spacing:
  column-width: "780px"
diagram:
  bg: "#f0f0ee"
  surface: "#fafaf8"
  surface-alt: "#d4d4d2"
  border: "#0a0a0a"
  line: "#837221"
  fg: "#0a0a0a"
  muted: "#737373"
  accent: "#837221"
  radius: "0px"
---

# Swiss Lemon Light

瑞士国际主义 · 柠檬黄 · 亮色（对齐 guizang template-swiss.html 的亮色 .slide）

## Overview

- **Theme id**: `swiss-lemon-light`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#fafaf8` / `#0a0a0a` / `#837221`
- **Fonts**: body `"Inter", "Helvetica Neue", "Helvetica", "Arial", "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Source Han Sans SC", "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", "微软雅黑", sans-serif` · mono `"JetBrains Mono", "IBM Plex Mono", "SF Mono", "Cascadia Code", "Consolas", "Courier New", ui-monospace, monospace`
- **Metrics**: base size `16px` · column width `780px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#fafaf8` | Page background |
| colors | `text` | `--text-color` | `#0a0a0a` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#525252` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#737373` | Muted text |
| colors | `border` | `--border-color` | `#e0e0e0` | Borders and rules |
| colors | `link` | `--link-color` | `#837221` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f0f0ee` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#f0f0ee` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#0a0a0a` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#FFD500` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `transparent` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#FFD500` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(255, 213, 0, 0.28)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(255, 213, 0, 0.22)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Inter", "Helvetica Neue", "Helvetica", "Arial", "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Source Han Sans SC", "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", "微软雅黑", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "IBM Plex Mono", "SF Mono", "Cascadia Code", "Consolas", "Courier New", ui-monospace, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `780px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#f0f0ee` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#fafaf8` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#d4d4d2` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#0a0a0a` | Diagram border |
| diagram | `line` | `--pele-line` | `#837221` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#0a0a0a` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#737373` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#837221` | Diagram accent |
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
colamd-themes from-design-md swiss-lemon-light.design.md -n swiss-lemon-light
```

