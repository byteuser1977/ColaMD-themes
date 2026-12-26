---
spec: colamd-design
specVersion: "2026-04"
name: "solarized-dark"
title: "夜航 Solarized Dark"
description: "Deep teal-black sea, muted cyan text, orange and blue stars."
tone: dark
accentTemperature: cool
colors:
  background: "#002b36"
  text: "#c2d5d7"
  text-secondary: "#a4bbc3"
  text-muted: "#586e75"
  border: "#0a3845"
  link: "#3093da"
  code-bg: "rgba(88, 110, 117, 0.22)"
  code-block-bg: "#073642"
  code-block-text: "#24292f"
  blockquote-border: "#2aa198"
  blockquote-bg: "#eae6e1"
  table-header-bg: "#073642"
  selection-bg: "rgba(38, 139, 210, 0.25)"
  highlight-bg: "rgba(181, 137, 0, 0.3)"
typography:
  font-body: "\"LXGW WenKai\", \"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", Georgia, serif"
  font-mono: "\"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "780px"
diagram:
  bg: "#073642"
  surface: "color-mix(in srgb, #24292f 18%, #073642)"
  surface-alt: "color-mix(in srgb, #24292f 28%, #073642)"
  border: "color-mix(in srgb, #24292f 45%, #073642)"
  line: "#24292f"
  fg: "#24292f"
  muted: "color-mix(in srgb, #24292f 70%, #073642)"
  accent: "#3093da"
  radius: "6px"
---

# 夜航 Solarized Dark

Deep teal-black sea, muted cyan text, orange and blue stars.

## Overview

- **Theme id**: `solarized-dark`
- **Tone**: dark · accent temperature: cool · body typography: serif
- **Background / text / link**: `#002b36` / `#c2d5d7` / `#3093da`
- **Fonts**: body `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` · mono `"SF Mono", "Fira Code", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `780px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Cool accent: technical documentation, product notes and engineering reports.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#002b36` | Page background |
| colors | `text` | `--text-color` | `#c2d5d7` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#a4bbc3` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#586e75` | Muted text |
| colors | `border` | `--border-color` | `#0a3845` | Borders and rules |
| colors | `link` | `--link-color` | `#3093da` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `rgba(88, 110, 117, 0.22)` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#073642` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#24292f` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#2aa198` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#eae6e1` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#073642` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(38, 139, 210, 0.25)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(181, 137, 0, 0.3)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `780px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#073642` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #24292f 18%, #073642)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #24292f 28%, #073642)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #24292f 45%, #073642)` | Diagram border |
| diagram | `line` | `--pele-line` | `#24292f` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#24292f` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #24292f 70%, #073642)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#3093da` | Diagram accent |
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
colamd-themes from-design-md solarized-dark.design.md -n solarized-dark
```

