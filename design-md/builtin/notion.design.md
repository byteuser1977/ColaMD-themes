---
spec: colamd-design
specVersion: "2026-04"
name: "notion"
title: "简白 Notion"
description: "Clean minimal workspace, warm off-black text on white."
tone: light
accentTemperature: neutral
colors:
  background: "#ffffff"
  text: "#37352f"
  text-secondary: "#777674"
  text-muted: "#9b9a97"
  border: "#eeeeed"
  link: "#37352f"
  code-bg: "#f7f6f3"
  code-block-bg: "#f7f6f3"
  code-block-text: "#24292f"
  blockquote-border: "#37352f"
  blockquote-bg: "#eae6e1"
  table-header-bg: "#f7f6f3"
  selection-bg: "rgba(35, 131, 226, 0.14)"
  highlight-bg: "#fdecc8"
typography:
  font-body: "\"LXGW WenKai\", \"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", Georgia, serif"
  font-mono: "\"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "780px"
diagram:
  bg: "#f7f6f3"
  surface: "color-mix(in srgb, #24292f 18%, #f7f6f3)"
  surface-alt: "color-mix(in srgb, #24292f 28%, #f7f6f3)"
  border: "color-mix(in srgb, #24292f 45%, #f7f6f3)"
  line: "#24292f"
  fg: "#24292f"
  muted: "color-mix(in srgb, #24292f 70%, #f7f6f3)"
  accent: "#37352f"
  radius: "6px"
---

# 简白 Notion

Clean minimal workspace, warm off-black text on white.

## Overview

- **Theme id**: `notion`
- **Tone**: light · accent temperature: neutral · body typography: serif
- **Background / text / link**: `#ffffff` / `#37352f` / `#37352f`
- **Fonts**: body `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` · mono `"SF Mono", "Fira Code", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `780px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Neutral accent: formal, minimal documents where color stays out of the way.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#ffffff` | Page background |
| colors | `text` | `--text-color` | `#37352f` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#777674` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#9b9a97` | Muted text |
| colors | `border` | `--border-color` | `#eeeeed` | Borders and rules |
| colors | `link` | `--link-color` | `#37352f` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f7f6f3` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#f7f6f3` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#24292f` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#37352f` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#eae6e1` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#f7f6f3` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(35, 131, 226, 0.14)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#fdecc8` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `780px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#f7f6f3` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #24292f 18%, #f7f6f3)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #24292f 28%, #f7f6f3)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #24292f 45%, #f7f6f3)` | Diagram border |
| diagram | `line` | `--pele-line` | `#24292f` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#24292f` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #24292f 70%, #f7f6f3)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#37352f` | Diagram accent |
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
colamd-themes from-design-md notion.design.md -n notion
```

