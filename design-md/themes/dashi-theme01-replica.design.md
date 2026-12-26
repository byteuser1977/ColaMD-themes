---
spec: colamd-design
specVersion: "2026-04"
name: "dashi-theme01-replica"
title: "dashi 轻拟态风复刻"
description: "代码块是每一行一个 div，加粗是一个 span。所以选择器只认 .cm-md-* 钩子，"
tone: light
accentTemperature: cool
colors:
  background: "#e4ebf7"
  text: "#172033"
  text-secondary: "#647086"
  text-muted: "#4e5769"
  border: "#c9d1de"
  link: "#5b8def"
  code-bg: "#d6dde8"
  code-block-bg: "#c6ccd7"
  code-block-text: "#172033"
  blockquote-border: "#5b8def"
  blockquote-bg: "#d6dde8"
  table-header-bg: "#d6dde8"
  selection-bg: "rgba(91, 141, 239, 0.18)"
  highlight-bg: "rgba(178, 236, 88, 0.42)"
typography:
  font-body: "\"Noto Sans SC\",\"PingFang SC\",\"Microsoft YaHei\",system-ui,sans-serif"
  font-mono: "\"Space Mono\",\"IBM Plex Mono\",ui-monospace,SFMono-Regular,monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#c6ccd7"
  surface: "color-mix(in srgb, #172033 18%, #c6ccd7)"
  surface-alt: "color-mix(in srgb, #172033 28%, #c6ccd7)"
  border: "color-mix(in srgb, #172033 45%, #c6ccd7)"
  line: "#172033"
  fg: "#172033"
  muted: "color-mix(in srgb, #172033 70%, #c6ccd7)"
  accent: "#5b8def"
  radius: "30px"
---

# dashi 轻拟态风复刻

代码块是每一行一个 div，加粗是一个 span。所以选择器只认 .cm-md-* 钩子，

## Overview

- **Theme id**: `dashi-theme01-replica`
- **Tone**: light · accent temperature: cool · body typography: sans
- **Background / text / link**: `#e4ebf7` / `#172033` / `#5b8def`
- **Fonts**: body `"Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif` · mono `"Space Mono","IBM Plex Mono",ui-monospace,SFMono-Regular,monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#e4ebf7` | Page background |
| colors | `text` | `--text-color` | `#172033` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#647086` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#4e5769` | Muted text |
| colors | `border` | `--border-color` | `#c9d1de` | Borders and rules |
| colors | `link` | `--link-color` | `#5b8def` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#d6dde8` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#c6ccd7` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#172033` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#5b8def` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#d6dde8` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#d6dde8` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(91, 141, 239, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(178, 236, 88, 0.42)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"Space Mono","IBM Plex Mono",ui-monospace,SFMono-Regular,monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#c6ccd7` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #172033 18%, #c6ccd7)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #172033 28%, #c6ccd7)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #172033 45%, #c6ccd7)` | Diagram border |
| diagram | `line` | `--pele-line` | `#172033` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#172033` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #172033 70%, #c6ccd7)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#5b8def` | Diagram accent |
| diagram | `radius` | `--pele-radius` | `30px` | Diagram corner radius |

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
colamd-themes from-design-md dashi-theme01-replica.design.md -n dashi-theme01-replica
```

