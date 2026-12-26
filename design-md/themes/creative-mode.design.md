---
spec: colamd-design
specVersion: "2026-04"
name: "creative-mode"
title: "Creative Mode"
description: "Cream 纸面 + 4px 墨框 + 硬偏移投影 + 四色高饱和撞色（green/pink/orange/yellow），"
tone: light
accentTemperature: cool
colors:
  background: "#efe9d9"
  text: "#0f0f0f"
  text-secondary: "#2a2a2a"
  text-muted: "#5a5a5a"
  border: "#0f0f0f"
  link: "#136636"
  code-bg: "#e4dcc4"
  code-block-bg: "#cdc8bb"
  code-block-text: "#0f0f0f"
  blockquote-border: "#0f0f0f"
  blockquote-bg: "#e4dcc4"
  table-header-bg: "#0f0f0f"
  selection-bg: "rgba(245, 197, 24, 0.4)"
  highlight-bg: "#f5c518"
typography:
  font-body: "\"Space Grotesk\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "17px"
spacing:
  column-width: "820px"
diagram:
  bg: "#cdc8bb"
  surface: "color-mix(in srgb, #0f0f0f 18%, #cdc8bb)"
  surface-alt: "color-mix(in srgb, #0f0f0f 28%, #cdc8bb)"
  border: "color-mix(in srgb, #0f0f0f 45%, #cdc8bb)"
  line: "#0f0f0f"
  fg: "#0f0f0f"
  muted: "color-mix(in srgb, #0f0f0f 70%, #cdc8bb)"
  accent: "#1f8a4c"
  radius: "0px"
---

# Creative Mode

Cream 纸面 + 4px 墨框 + 硬偏移投影 + 四色高饱和撞色（green/pink/orange/yellow），

## Overview

- **Theme id**: `creative-mode`
- **Tone**: light · accent temperature: cool · body typography: sans
- **Background / text / link**: `#efe9d9` / `#0f0f0f` / `#136636`
- **Fonts**: body `"Space Grotesk", "Noto Sans SC", sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `17px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#efe9d9` | Page background |
| colors | `text` | `--text-color` | `#0f0f0f` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#2a2a2a` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#5a5a5a` | Muted text |
| colors | `border` | `--border-color` | `#0f0f0f` | Borders and rules |
| colors | `link` | `--link-color` | `#136636` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e4dcc4` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#cdc8bb` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#0f0f0f` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#0f0f0f` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#e4dcc4` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#0f0f0f` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(245, 197, 24, 0.4)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#f5c518` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Space Grotesk", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `17px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#cdc8bb` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #0f0f0f 18%, #cdc8bb)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #0f0f0f 28%, #cdc8bb)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #0f0f0f 45%, #cdc8bb)` | Diagram border |
| diagram | `line` | `--pele-line` | `#0f0f0f` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#0f0f0f` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #0f0f0f 70%, #cdc8bb)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#1f8a4c` | Diagram accent |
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
colamd-themes from-design-md creative-mode.design.md -n creative-mode
```

