---
spec: colamd-design
specVersion: "2026-04"
name: "swiss-design"
title: "Swiss Design"
description: "瑞士国际主义风格 — 白底、黑字、Swiss Red 单点强调、无衬线、直角、大留白"
tone: light
accentTemperature: warm
colors:
  background: "#ffffff"
  text: "#0d0d0d"
  text-secondary: "#5c5c5c"
  text-muted: "#999999"
  border: "#dedede"
  link: "#e30613"
  code-bg: "#f4f4f4"
  code-block-bg: "#eaeaea"
  code-block-text: "#0d0d0d"
  blockquote-border: "#0d0d0d"
  blockquote-bg: "transparent"
  table-header-bg: "#0d0d0d"
  selection-bg: "rgba(227, 6, 19, 0.15)"
  highlight-bg: "rgba(227, 6, 19, 0.15)"
typography:
  font-body: "\"AlimamaFangYuanTiVF\", \"Helvetica Neue\", \"Inter\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", \"PingFang SC\", \"Microsoft YaHei\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "780px"
diagram:
  bg: "#eaeaea"
  surface: "#ffffff"
  surface-alt: "#f4f4f4"
  border: "#0d0d0d"
  line: "#0d0d0d"
  fg: "#0d0d0d"
  muted: "#5c5c5c"
  accent: "#e30613"
  radius: "0px"
---

# Swiss Design

瑞士国际主义风格 — 白底、黑字、Swiss Red 单点强调、无衬线、直角、大留白

## Overview

- **Theme id**: `swiss-design`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#ffffff` / `#0d0d0d` / `#e30613`
- **Fonts**: body `"AlimamaFangYuanTiVF", "Helvetica Neue", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif` · mono `"JetBrains Mono", "SF Mono", "Fira Code", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `780px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#ffffff` | Page background |
| colors | `text` | `--text-color` | `#0d0d0d` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#5c5c5c` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#999999` | Muted text |
| colors | `border` | `--border-color` | `#dedede` | Borders and rules |
| colors | `link` | `--link-color` | `#e30613` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f4f4f4` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#eaeaea` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#0d0d0d` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#0d0d0d` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `transparent` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#0d0d0d` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(227, 6, 19, 0.15)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(227, 6, 19, 0.15)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"AlimamaFangYuanTiVF", "Helvetica Neue", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `780px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#eaeaea` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#ffffff` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#f4f4f4` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#0d0d0d` | Diagram border |
| diagram | `line` | `--pele-line` | `#0d0d0d` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#0d0d0d` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#5c5c5c` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#e30613` | Diagram accent |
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
colamd-themes from-design-md swiss-design.design.md -n swiss-design
```

