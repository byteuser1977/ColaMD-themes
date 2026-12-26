---
spec: colamd-design
specVersion: "2026-04"
name: "indigo-porcelain-light"
title: "Indigo Porcelain Light"
description: "浅瓷白的「蓝」由文字/标题 #0a1f3d 承担，与 deck 一致。"
tone: light
accentTemperature: cool
colors:
  background: "#f1f1f2"
  text: "#0a1f3d"
  text-secondary: "#2e3f59"
  text-muted: "#667487"
  border: "#d4d5d6"
  link: "#2258c4"
  code-bg: "#dee2e6"
  code-block-bg: "#e7e7ea"
  code-block-text: "#21344f"
  blockquote-border: "#0a1f3d"
  blockquote-bg: "#eaedef"
  table-header-bg: "#e7e7ea"
  selection-bg: "rgba(34, 88, 196, 0.28)"
  highlight-bg: "#c7d6f0"
typography:
  font-body: "\"Source Serif 4\", \"Noto Serif SC\", source-han-serif-sc, \"Songti SC\", Georgia, serif"
  font-mono: "\"IBM Plex Mono\", ui-monospace, \"SFMono-Regular\", Consolas, \"Noto Sans SC\", monospace"
  font-size: "17px"
spacing:
  column-width: "860px"
diagram:
  bg: "#e7e7ea"
  surface: "#eaeaed"
  surface-alt: "#e7e7ea"
  border: "#b8bbbd"
  line: "#2e3f59"
  fg: "#0a1f3d"
  muted: "#667487"
  accent: "#2258c4"
  radius: "6px"
---

# Indigo Porcelain Light

浅瓷白的「蓝」由文字/标题 #0a1f3d 承担，与 deck 一致。

## Overview

- **Theme id**: `indigo-porcelain-light`
- **Tone**: light · accent temperature: cool · body typography: serif
- **Background / text / link**: `#f1f1f2` / `#0a1f3d` / `#2258c4`
- **Fonts**: body `"Source Serif 4", "Noto Serif SC", source-han-serif-sc, "Songti SC", Georgia, serif` · mono `"IBM Plex Mono", ui-monospace, "SFMono-Regular", Consolas, "Noto Sans SC", monospace`
- **Metrics**: base size `17px` · column width `860px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f1f1f2` | Page background |
| colors | `text` | `--text-color` | `#0a1f3d` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#2e3f59` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#667487` | Muted text |
| colors | `border` | `--border-color` | `#d4d5d6` | Borders and rules |
| colors | `link` | `--link-color` | `#2258c4` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#dee2e6` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#e7e7ea` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#21344f` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#0a1f3d` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#eaedef` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#e7e7ea` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(34, 88, 196, 0.28)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#c7d6f0` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Source Serif 4", "Noto Serif SC", source-han-serif-sc, "Songti SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"IBM Plex Mono", ui-monospace, "SFMono-Regular", Consolas, "Noto Sans SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `17px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `860px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#e7e7ea` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#eaeaed` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#e7e7ea` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#b8bbbd` | Diagram border |
| diagram | `line` | `--pele-line` | `#2e3f59` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#0a1f3d` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#667487` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#2258c4` | Diagram accent |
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
colamd-themes from-design-md indigo-porcelain-light.design.md -n indigo-porcelain-light
```

