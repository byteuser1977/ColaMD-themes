---
spec: colamd-design
specVersion: "2026-04"
name: "nord"
title: "极地 Nord"
description: "Arctic night: cool blue-grays, frost-cyan links."
tone: dark
accentTemperature: cool
colors:
  background: "#2e3440"
  text: "#d8dee9"
  text-secondary: "#aebdd4"
  text-muted: "#7d8ba1"
  border: "#383e4e"
  link: "#88c0d0"
  code-bg: "rgba(136, 192, 208, 0.12)"
  code-block-bg: "#262c37"
  code-block-text: "#24292f"
  blockquote-border: "#81a1c1"
  blockquote-bg: "#eae6e1"
  table-header-bg: "#3b4252"
  selection-bg: "rgba(136, 192, 208, 0.2)"
  highlight-bg: "rgba(235, 203, 139, 0.25)"
typography:
  font-body: "\"LXGW WenKai\", \"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", Georgia, serif"
  font-mono: "\"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "780px"
diagram:
  bg: "#262c37"
  surface: "color-mix(in srgb, #24292f 18%, #262c37)"
  surface-alt: "color-mix(in srgb, #24292f 28%, #262c37)"
  border: "color-mix(in srgb, #24292f 45%, #262c37)"
  line: "#24292f"
  fg: "#24292f"
  muted: "color-mix(in srgb, #24292f 70%, #262c37)"
  accent: "#88c0d0"
  radius: "6px"
---

# 极地 Nord

Arctic night: cool blue-grays, frost-cyan links.

## Overview

- **Theme id**: `nord`
- **Tone**: dark · accent temperature: cool · body typography: serif
- **Background / text / link**: `#2e3440` / `#d8dee9` / `#88c0d0`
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
| colors | `background` | `--bg-color` | `#2e3440` | Page background |
| colors | `text` | `--text-color` | `#d8dee9` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#aebdd4` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#7d8ba1` | Muted text |
| colors | `border` | `--border-color` | `#383e4e` | Borders and rules |
| colors | `link` | `--link-color` | `#88c0d0` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `rgba(136, 192, 208, 0.12)` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#262c37` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#24292f` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#81a1c1` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#eae6e1` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#3b4252` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(136, 192, 208, 0.2)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(235, 203, 139, 0.25)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `780px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#262c37` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #24292f 18%, #262c37)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #24292f 28%, #262c37)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #24292f 45%, #262c37)` | Diagram border |
| diagram | `line` | `--pele-line` | `#24292f` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#24292f` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #24292f 70%, #262c37)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#88c0d0` | Diagram accent |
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
colamd-themes from-design-md nord.design.md -n nord
```

