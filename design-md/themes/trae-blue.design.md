---
spec: colamd-design
specVersion: "2026-04"
name: "trae-blue"
title: "Trae Blue"
description: "纯白底 + Slate 灰阶文字 + Trae Blue（#2563eb）点缀"
tone: light
accentTemperature: cool
colors:
  background: "#ffffff"
  text: "#0f1828"
  text-secondary: "#334155"
  text-muted: "#45536b"
  border: "#d9d9dc"
  link: "#2563eb"
  code-bg: "#ececec"
  code-block-bg: "#f5f5f5"
  code-block-text: "#0f1828"
  blockquote-border: "#2563eb"
  blockquote-bg: "#f5f5f5"
  table-header-bg: "#eff6ff"
  selection-bg: "rgba(37, 99, 235, 0.15)"
  highlight-bg: "#eff6ff"
typography:
  font-body: "\"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", \"SimSun\", Georgia, \"Times New Roman\", serif"
  font-mono: "\"Cascadia Code\", \"JetBrains Mono\", \"Fira Code\", \"SF Mono\", Menlo, Consolas, monospace"
  font-size: "15px"
spacing:
  column-width: "780px"
diagram:
  bg: "#f5f5f5"
  surface: "#eef2f7"
  surface-alt: "#e2e8f0"
  border: "#64748b"
  line: "#94a3b8"
  fg: "#0f1828"
  muted: "#45536b"
  accent: "#2563eb"
  radius: "6px"
---

# Trae Blue

纯白底 + Slate 灰阶文字 + Trae Blue（#2563eb）点缀

## Overview

- **Theme id**: `trae-blue`
- **Tone**: light · accent temperature: cool · body typography: serif
- **Background / text / link**: `#ffffff` / `#0f1828` / `#2563eb`
- **Fonts**: body `"Noto Serif SC", "Source Han Serif SC", "Songti SC", "SimSun", Georgia, "Times New Roman", serif` · mono `"Cascadia Code", "JetBrains Mono", "Fira Code", "SF Mono", Menlo, Consolas, monospace`
- **Metrics**: base size `15px` · column width `780px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#ffffff` | Page background |
| colors | `text` | `--text-color` | `#0f1828` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#334155` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#45536b` | Muted text |
| colors | `border` | `--border-color` | `#d9d9dc` | Borders and rules |
| colors | `link` | `--link-color` | `#2563eb` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#ececec` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#f5f5f5` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#0f1828` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#2563eb` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#f5f5f5` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#eff6ff` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(37, 99, 235, 0.15)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#eff6ff` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Noto Serif SC", "Source Han Serif SC", "Songti SC", "SimSun", Georgia, "Times New Roman", serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"Cascadia Code", "JetBrains Mono", "Fira Code", "SF Mono", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `15px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `780px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#f5f5f5` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#eef2f7` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#e2e8f0` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#64748b` | Diagram border |
| diagram | `line` | `--pele-line` | `#94a3b8` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#0f1828` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#45536b` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#2563eb` | Diagram accent |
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
colamd-themes from-design-md trae-blue.design.md -n trae-blue
```

