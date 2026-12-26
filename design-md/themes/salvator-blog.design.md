---
spec: colamd-design
specVersion: "2026-04"
name: "salvator-blog"
title: "Salvator Blog"
description: "代码块是每一行一个 div，加粗是一个 span。所以选择器只认 .cm-md-* 钩子，"
tone: light
accentTemperature: cool
colors:
  background: "#ffffff"
  text: "#222222"
  text-secondary: "#666666"
  text-muted: "#666666"
  border: "#cccccc"
  link: "#1a73e8"
  code-bg: "#f8f8f8"
  code-block-bg: "#f0f0f0"
  code-block-text: "#222222"
  blockquote-border: "#1a73e8"
  blockquote-bg: "#f8f8f8"
  table-header-bg: "#f8f8f8"
  selection-bg: "rgba(26, 115, 232, 0.18)"
  highlight-bg: "rgba(26, 115, 232, 0.18)"
typography:
  font-body: "\"Noto Serif SC\", \"Source Han Serif SC\", \"Inter\", \"SF Pro Text\", -apple-system, Georgia, serif"
  font-mono: "\"JetBrains Mono\", \"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#f0f0f0"
  surface: "color-mix(in srgb, #222222 18%, #f0f0f0)"
  surface-alt: "color-mix(in srgb, #222222 28%, #f0f0f0)"
  border: "color-mix(in srgb, #222222 45%, #f0f0f0)"
  line: "#222222"
  fg: "#222222"
  muted: "color-mix(in srgb, #222222 70%, #f0f0f0)"
  accent: "#1a73e8"
  radius: "6px"
---

# Salvator Blog

代码块是每一行一个 div，加粗是一个 span。所以选择器只认 .cm-md-* 钩子，

## Overview

- **Theme id**: `salvator-blog`
- **Tone**: light · accent temperature: cool · body typography: serif
- **Background / text / link**: `#ffffff` / `#222222` / `#1a73e8`
- **Fonts**: body `"Noto Serif SC", "Source Han Serif SC", "Inter", "SF Pro Text", -apple-system, Georgia, serif` · mono `"JetBrains Mono", "SF Mono", "Fira Code", Menlo, Consolas, monospace`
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
| colors | `text` | `--text-color` | `#222222` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#666666` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#666666` | Muted text |
| colors | `border` | `--border-color` | `#cccccc` | Borders and rules |
| colors | `link` | `--link-color` | `#1a73e8` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f8f8f8` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#f0f0f0` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#222222` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#1a73e8` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#f8f8f8` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#f8f8f8` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(26, 115, 232, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(26, 115, 232, 0.18)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Noto Serif SC", "Source Han Serif SC", "Inter", "SF Pro Text", -apple-system, Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#f0f0f0` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #222222 18%, #f0f0f0)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #222222 28%, #f0f0f0)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #222222 45%, #f0f0f0)` | Diagram border |
| diagram | `line` | `--pele-line` | `#222222` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#222222` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #222222 70%, #f0f0f0)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#1a73e8` | Diagram accent |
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
colamd-themes from-design-md salvator-blog.design.md -n salvator-blog
```

