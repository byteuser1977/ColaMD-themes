---
spec: colamd-design
specVersion: "2026-04"
name: "bear"
title: "熊红 Bear"
description: "Crisp white with confident red accent, Bear style."
tone: light
accentTemperature: warm
colors:
  background: "#ffffff"
  text: "#262626"
  text-secondary: "#767676"
  text-muted: "#8a8a8a"
  border: "#eeecea"
  link: "#d43d2a"
  code-bg: "rgba(212, 61, 42, 0.07)"
  code-block-bg: "#2e2a28"
  code-block-text: "#efe9e4"
  blockquote-border: "#d43d2a"
  blockquote-bg: "#eae6e1"
  table-header-bg: "#f7f5f3"
  selection-bg: "rgba(212, 61, 42, 0.12)"
  highlight-bg: "#ffe9a8"
typography:
  font-body: "\"LXGW WenKai\", \"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", Georgia, serif"
  font-mono: "\"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "780px"
diagram:
  bg: "#2e2a28"
  surface: "color-mix(in srgb, #efe9e4 18%, #2e2a28)"
  surface-alt: "color-mix(in srgb, #efe9e4 28%, #2e2a28)"
  border: "color-mix(in srgb, #efe9e4 45%, #2e2a28)"
  line: "#efe9e4"
  fg: "#efe9e4"
  muted: "color-mix(in srgb, #efe9e4 70%, #2e2a28)"
  accent: "#d43d2a"
  radius: "6px"
---

# 熊红 Bear

Crisp white with confident red accent, Bear style.

## Overview

- **Theme id**: `bear`
- **Tone**: light · accent temperature: warm · body typography: serif
- **Background / text / link**: `#ffffff` / `#262626` / `#d43d2a`
- **Fonts**: body `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` · mono `"SF Mono", "Fira Code", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `780px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#ffffff` | Page background |
| colors | `text` | `--text-color` | `#262626` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#767676` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#8a8a8a` | Muted text |
| colors | `border` | `--border-color` | `#eeecea` | Borders and rules |
| colors | `link` | `--link-color` | `#d43d2a` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `rgba(212, 61, 42, 0.07)` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#2e2a28` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#efe9e4` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#d43d2a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#eae6e1` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#f7f5f3` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(212, 61, 42, 0.12)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#ffe9a8` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `780px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#2e2a28` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #efe9e4 18%, #2e2a28)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #efe9e4 28%, #2e2a28)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #efe9e4 45%, #2e2a28)` | Diagram border |
| diagram | `line` | `--pele-line` | `#efe9e4` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#efe9e4` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #efe9e4 70%, #2e2a28)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#d43d2a` | Diagram accent |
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
colamd-themes from-design-md bear.design.md -n bear
```

