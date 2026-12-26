---
spec: colamd-design
specVersion: "2026-04"
name: "capsule"
title: "Capsule"
description: "Memphis-meets-editorial：奶油纸底 + 九色糖果盘，一切容器皆胶囊（9999px/2rem 圆角"
tone: light
accentTemperature: warm
colors:
  background: "#f5f5f0"
  text: "#1a1a1a"
  text-secondary: "#5c5c5c"
  text-muted: "#6e6e6e"
  border: "#1e1e1e"
  link: "#c0392b"
  code-bg: "#ededea"
  code-block-bg: "#e0e0dc"
  code-block-text: "#1a1a1a"
  blockquote-border: "#e85d4e"
  blockquote-bg: "#ededea"
  table-header-bg: "#ededea"
  selection-bg: "rgba(232, 93, 78, 0.18)"
  highlight-bg: "#c4d94e"
typography:
  font-body: "\"Space Grotesk\", \"Yozai\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#ffffff"
  surface: "color-mix(in srgb, #1a1a1a 8%, #ffffff)"
  surface-alt: "color-mix(in srgb, #1a1a1a 16%, #ffffff)"
  border: "color-mix(in srgb, #1a1a1a 45%, #ffffff)"
  line: "#1a1a1a"
  fg: "#1a1a1a"
  muted: "color-mix(in srgb, #1a1a1a 70%, #ffffff)"
  accent: "#e85d4e"
  radius: "16px"
---

# Capsule

Memphis-meets-editorial：奶油纸底 + 九色糖果盘，一切容器皆胶囊（9999px/2rem 圆角

## Overview

- **Theme id**: `capsule`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#f5f5f0` / `#1a1a1a` / `#c0392b`
- **Fonts**: body `"Space Grotesk", "Yozai", "Noto Sans SC", sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f5f5f0` | Page background |
| colors | `text` | `--text-color` | `#1a1a1a` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#5c5c5c` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#6e6e6e` | Muted text |
| colors | `border` | `--border-color` | `#1e1e1e` | Borders and rules |
| colors | `link` | `--link-color` | `#c0392b` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#ededea` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#e0e0dc` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#1a1a1a` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#e85d4e` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#ededea` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#ededea` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(232, 93, 78, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#c4d94e` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Space Grotesk", "Yozai", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#ffffff` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #1a1a1a 8%, #ffffff)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #1a1a1a 16%, #ffffff)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #1a1a1a 45%, #ffffff)` | Diagram border |
| diagram | `line` | `--pele-line` | `#1a1a1a` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#1a1a1a` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #1a1a1a 70%, #ffffff)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#e85d4e` | Diagram accent |
| diagram | `radius` | `--pele-radius` | `16px` | Diagram corner radius |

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
colamd-themes from-design-md capsule.design.md -n capsule
```

