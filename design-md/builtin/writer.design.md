---
spec: colamd-design
specVersion: "2026-04"
name: "writer"
title: "作家 Writer"
description: "iA Writer homage: monospace body, zero decoration."
tone: light
accentTemperature: cool
colors:
  background: "#fcfcfa"
  text: "#1a1a1a"
  text-secondary: "#757571"
  text-muted: "#8e8e8a"
  border: "#e9e9e5"
  link: "#3b6ec4"
  code-bg: "rgba(0, 0, 0, 0.05)"
  code-block-bg: "#f2f2ee"
  code-block-text: "#24292f"
  blockquote-border: "#1a1a1a"
  blockquote-bg: "#eae6e1"
  table-header-bg: "#f2f2ee"
  selection-bg: "rgba(59, 110, 196, 0.15)"
  highlight-bg: "#fff3a3"
typography:
  font-body: "\"LXGW WenKai\", \"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", Georgia, serif"
  font-mono: "\"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "780px"
diagram:
  bg: "#f2f2ee"
  surface: "color-mix(in srgb, #24292f 18%, #f2f2ee)"
  surface-alt: "color-mix(in srgb, #24292f 28%, #f2f2ee)"
  border: "color-mix(in srgb, #24292f 45%, #f2f2ee)"
  line: "#24292f"
  fg: "#24292f"
  muted: "color-mix(in srgb, #24292f 70%, #f2f2ee)"
  accent: "#3b6ec4"
  radius: "6px"
---

# 作家 Writer

iA Writer homage: monospace body, zero decoration.

## Overview

- **Theme id**: `writer`
- **Tone**: light · accent temperature: cool · body typography: serif
- **Background / text / link**: `#fcfcfa` / `#1a1a1a` / `#3b6ec4`
- **Fonts**: body `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` · mono `"SF Mono", "Fira Code", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `780px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#fcfcfa` | Page background |
| colors | `text` | `--text-color` | `#1a1a1a` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#757571` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#8e8e8a` | Muted text |
| colors | `border` | `--border-color` | `#e9e9e5` | Borders and rules |
| colors | `link` | `--link-color` | `#3b6ec4` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `rgba(0, 0, 0, 0.05)` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#f2f2ee` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#24292f` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#1a1a1a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#eae6e1` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#f2f2ee` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(59, 110, 196, 0.15)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#fff3a3` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `780px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#f2f2ee` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #24292f 18%, #f2f2ee)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #24292f 28%, #f2f2ee)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #24292f 45%, #f2f2ee)` | Diagram border |
| diagram | `line` | `--pele-line` | `#24292f` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#24292f` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #24292f 70%, #f2f2ee)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#3b6ec4` | Diagram accent |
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
colamd-themes from-design-md writer.design.md -n writer
```

