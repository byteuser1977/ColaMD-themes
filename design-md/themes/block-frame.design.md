---
spec: colamd-design
specVersion: "2026-04"
name: "block-frame"
title: "BlockFrame"
description: "4px 黑框 + 8px 硬投影 + 五粉彩满铺轮换 + Inter 900 大写紧排标题 +"
tone: light
accentTemperature: neutral
colors:
  background: "#FFFDF5"
  text: "#000000"
  text-secondary: "#3D3D3D"
  text-muted: "#6E6E6E"
  border: "#000000"
  link: "#000000"
  code-bg: "rgba(0, 0, 0, 0.07)"
  code-block-bg: "#FFFFFF"
  code-block-text: "#000000"
  blockquote-border: "#000000"
  blockquote-bg: "#FFFFFF"
  table-header-bg: "#FFFFFF"
  selection-bg: "rgba(254, 144, 232, 0.35)"
  highlight-bg: "#F7CB46"
typography:
  font-body: "\"Inter\", \"Noto Sans SC\", \"PingFang SC\", sans-serif"
  font-mono: "\"Space Grotesk\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#FFFFFF"
  surface: "rgba(0, 0, 0, 0.18)"
  surface-alt: "rgba(0, 0, 0, 0.28)"
  border: "rgba(0, 0, 0, 0.45)"
  line: "#000000"
  fg: "#000000"
  muted: "rgba(0, 0, 0, 0.55)"
  accent: "#F7CB46"
  radius: "0px"
---

# BlockFrame

4px 黑框 + 8px 硬投影 + 五粉彩满铺轮换 + Inter 900 大写紧排标题 +

## Overview

- **Theme id**: `block-frame`
- **Tone**: light · accent temperature: neutral · body typography: sans
- **Background / text / link**: `#FFFDF5` / `#000000` / `#000000`
- **Fonts**: body `"Inter", "Noto Sans SC", "PingFang SC", sans-serif` · mono `"Space Grotesk", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Neutral accent: formal, minimal documents where color stays out of the way.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#FFFDF5` | Page background |
| colors | `text` | `--text-color` | `#000000` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#3D3D3D` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#6E6E6E` | Muted text |
| colors | `border` | `--border-color` | `#000000` | Borders and rules |
| colors | `link` | `--link-color` | `#000000` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `rgba(0, 0, 0, 0.07)` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#FFFFFF` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#000000` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#000000` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#FFFFFF` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#FFFFFF` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(254, 144, 232, 0.35)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#F7CB46` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Inter", "Noto Sans SC", "PingFang SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"Space Grotesk", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#FFFFFF` | Diagram background |
| diagram | `surface` | `--pele-surface` | `rgba(0, 0, 0, 0.18)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `rgba(0, 0, 0, 0.28)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `rgba(0, 0, 0, 0.45)` | Diagram border |
| diagram | `line` | `--pele-line` | `#000000` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#000000` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `rgba(0, 0, 0, 0.55)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#F7CB46` | Diagram accent |
| diagram | `radius` | `--pele-radius` | `0px` | Diagram corner radius |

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
colamd-themes from-design-md block-frame.design.md -n block-frame
```

