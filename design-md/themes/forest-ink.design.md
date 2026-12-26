---
spec: colamd-design
specVersion: "2026-04"
name: "forest-ink"
title: "Forest Ink"
description: "宣纸底 + 松烟墨绿；宋体正文、墨绿强调、深色代码块"
tone: light
accentTemperature: cool
colors:
  background: "#f0f1f0"
  text: "#1a2e1f"
  text-secondary: "#444444"
  text-muted: "#758078"
  border: "#c9c9c7"
  link: "#356b44"
  code-bg: "#e4e8e4"
  code-block-bg: "#1a2e1f"
  code-block-text: "#dde4dd"
  blockquote-border: "#356b44"
  blockquote-bg: "#e3e7e3"
  table-header-bg: "#e4e8e4"
  selection-bg: "rgba(53, 107, 68, 0.18)"
  highlight-bg: "rgba(53, 107, 68, 0.15)"
typography:
  font-body: "\"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", Georgia, \"Times New Roman\", serif"
  font-mono: "\"IBM Plex Mono\", \"JetBrains Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#e5eae6"
  surface: "#d6dfd6"
  surface-alt: "#dde4dd"
  border: "#356b44"
  line: "#6a8a74"
  fg: "#1a2e1f"
  muted: "#565e58"
  accent: "#356b44"
  radius: "6px"
---

# Forest Ink

宣纸底 + 松烟墨绿；宋体正文、墨绿强调、深色代码块

## Overview

- **Theme id**: `forest-ink`
- **Tone**: light · accent temperature: cool · body typography: serif
- **Background / text / link**: `#f0f1f0` / `#1a2e1f` / `#356b44`
- **Fonts**: body `"Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, "Times New Roman", serif` · mono `"IBM Plex Mono", "JetBrains Mono", "Fira Code", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f0f1f0` | Page background |
| colors | `text` | `--text-color` | `#1a2e1f` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#444444` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#758078` | Muted text |
| colors | `border` | `--border-color` | `#c9c9c7` | Borders and rules |
| colors | `link` | `--link-color` | `#356b44` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e4e8e4` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#1a2e1f` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#dde4dd` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#356b44` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#e3e7e3` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#e4e8e4` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(53, 107, 68, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(53, 107, 68, 0.15)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, "Times New Roman", serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"IBM Plex Mono", "JetBrains Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#e5eae6` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#d6dfd6` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#dde4dd` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#356b44` | Diagram border |
| diagram | `line` | `--pele-line` | `#6a8a74` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#1a2e1f` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#565e58` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#356b44` | Diagram accent |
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
colamd-themes from-design-md forest-ink.design.md -n forest-ink
```

