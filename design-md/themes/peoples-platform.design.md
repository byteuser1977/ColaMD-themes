---
spec: colamd-design
specVersion: "2026-04"
name: "peoples-platform"
title: "People's Platform"
description: "WPA 海报 × 政治竞选：钴蓝 / 信号橙 / 警示红 / 暖奶油 / 近黑墨，Alfa Slab One"
tone: light
accentTemperature: cool
colors:
  background: "#f5f2ea"
  text: "#0e0e14"
  text-secondary: "#4a4a56"
  text-muted: "#6b6b78"
  border: "#b4b2ae"
  link: "#2c2cdc"
  code-bg: "#e9e8e5"
  code-block-bg: "#d9d7d1"
  code-block-text: "#0e0e14"
  blockquote-border: "#0e0e14"
  blockquote-bg: "#e9e8e5"
  table-header-bg: "#e9e8e5"
  selection-bg: "rgba(44, 44, 220, 0.18)"
  highlight-bg: "rgba(242, 160, 58, 0.35)"
typography:
  font-body: "\"Archivo Narrow\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"DM Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "18px"
spacing:
  column-width: "820px"
diagram:
  bg: "#d9d7d1"
  surface: "color-mix(in srgb, #0e0e14 18%, #d9d7d1)"
  surface-alt: "color-mix(in srgb, #0e0e14 28%, #d9d7d1)"
  border: "color-mix(in srgb, #0e0e14 45%, #d9d7d1)"
  line: "#0e0e14"
  fg: "#0e0e14"
  muted: "color-mix(in srgb, #0e0e14 70%, #d9d7d1)"
  accent: "#f2a03a"
  radius: "0px"
---

# People's Platform

WPA 海报 × 政治竞选：钴蓝 / 信号橙 / 警示红 / 暖奶油 / 近黑墨，Alfa Slab One

## Overview

- **Theme id**: `peoples-platform`
- **Tone**: light · accent temperature: cool · body typography: sans
- **Background / text / link**: `#f5f2ea` / `#0e0e14` / `#2c2cdc`
- **Fonts**: body `"Archivo Narrow", "Noto Sans SC", sans-serif` · mono `"DM Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `18px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f5f2ea` | Page background |
| colors | `text` | `--text-color` | `#0e0e14` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#4a4a56` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#6b6b78` | Muted text |
| colors | `border` | `--border-color` | `#b4b2ae` | Borders and rules |
| colors | `link` | `--link-color` | `#2c2cdc` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e9e8e5` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#d9d7d1` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#0e0e14` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#0e0e14` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#e9e8e5` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#e9e8e5` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(44, 44, 220, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(242, 160, 58, 0.35)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Archivo Narrow", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"DM Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `18px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#d9d7d1` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #0e0e14 18%, #d9d7d1)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #0e0e14 28%, #d9d7d1)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #0e0e14 45%, #d9d7d1)` | Diagram border |
| diagram | `line` | `--pele-line` | `#0e0e14` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#0e0e14` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #0e0e14 70%, #d9d7d1)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#f2a03a` | Diagram accent |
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
colamd-themes from-design-md peoples-platform.design.md -n peoples-platform
```

