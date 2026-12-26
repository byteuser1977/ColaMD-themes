---
spec: colamd-design
specVersion: "2026-04"
name: "midnight"
title: "午夜 Midnight"
description: "Pure OLED black, Apple-style blue links, maximum contrast."
tone: dark
accentTemperature: cool
colors:
  background: "#000000"
  text: "#d6d6d6"
  text-secondary: "#b1b1b1"
  text-muted: "#7a7a7a"
  border: "#1c1c1c"
  link: "#0a84ff"
  code-bg: "rgba(255, 255, 255, 0.08)"
  code-block-bg: "#111111"
  code-block-text: "#24292f"
  blockquote-border: "#3a3a3a"
  blockquote-bg: "#eae6e1"
  table-header-bg: "#111111"
  selection-bg: "rgba(10, 132, 255, 0.28)"
  highlight-bg: "rgba(255, 214, 10, 0.25)"
typography:
  font-body: "\"LXGW WenKai\", \"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", Georgia, serif"
  font-mono: "\"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "780px"
diagram:
  bg: "#111111"
  surface: "color-mix(in srgb, #24292f 18%, #111111)"
  surface-alt: "color-mix(in srgb, #24292f 28%, #111111)"
  border: "color-mix(in srgb, #24292f 45%, #111111)"
  line: "#24292f"
  fg: "#24292f"
  muted: "color-mix(in srgb, #24292f 70%, #111111)"
  accent: "#0a84ff"
  radius: "6px"
---

# 午夜 Midnight

Pure OLED black, Apple-style blue links, maximum contrast.

## Overview

- **Theme id**: `midnight`
- **Tone**: dark · accent temperature: cool · body typography: serif
- **Background / text / link**: `#000000` / `#d6d6d6` / `#0a84ff`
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
| colors | `background` | `--bg-color` | `#000000` | Page background |
| colors | `text` | `--text-color` | `#d6d6d6` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#b1b1b1` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#7a7a7a` | Muted text |
| colors | `border` | `--border-color` | `#1c1c1c` | Borders and rules |
| colors | `link` | `--link-color` | `#0a84ff` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `rgba(255, 255, 255, 0.08)` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#111111` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#24292f` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#3a3a3a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#eae6e1` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#111111` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(10, 132, 255, 0.28)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(255, 214, 10, 0.25)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `780px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#111111` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #24292f 18%, #111111)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #24292f 28%, #111111)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #24292f 45%, #111111)` | Diagram border |
| diagram | `line` | `--pele-line` | `#24292f` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#24292f` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #24292f 70%, #111111)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#0a84ff` | Diagram accent |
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
colamd-themes from-design-md midnight.design.md -n midnight
```

