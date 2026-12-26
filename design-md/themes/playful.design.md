---
spec: colamd-design
specVersion: "2026-04"
name: "playful"
title: "Playful"
description: "Peach-clay paper with charcoal ink and Syne display: a hand-crafted studio deck."
tone: light
accentTemperature: neutral
colors:
  background: "#f0c8a0"
  text: "#1a1a1a"
  text-secondary: "#3d3d3d"
  text-muted: "#4f4f4f"
  border: "#8a8a8a"
  link: "#1a1a1a"
  code-bg: "#e8b88e"
  code-block-bg: "#d9a97d"
  code-block-text: "#1a1a1a"
  blockquote-border: "#1a1a1a"
  blockquote-bg: "#e8b88e"
  table-header-bg: "#e8b88e"
  selection-bg: "rgba(26, 26, 26, 0.18)"
  highlight-bg: "#f7dec6"
typography:
  font-body: "\"Space Grotesk\", \"Yozai\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#d9a97d"
  surface: "color-mix(in srgb, #1a1a1a 18%, #d9a97d)"
  surface-alt: "color-mix(in srgb, #1a1a1a 28%, #d9a97d)"
  border: "color-mix(in srgb, #1a1a1a 45%, #d9a97d)"
  line: "#1a1a1a"
  fg: "#1a1a1a"
  muted: "color-mix(in srgb, #1a1a1a 70%, #d9a97d)"
  accent: "#1a1a1a"
  radius: "0px"
---

# Playful

Peach-clay paper with charcoal ink and Syne display: a hand-crafted studio deck.

## Overview

- **Theme id**: `playful`
- **Tone**: light · accent temperature: neutral · body typography: sans
- **Background / text / link**: `#f0c8a0` / `#1a1a1a` / `#1a1a1a`
- **Fonts**: body `"Space Grotesk", "Yozai", "Noto Sans SC", sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Neutral accent: formal, minimal documents where color stays out of the way.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f0c8a0` | Page background |
| colors | `text` | `--text-color` | `#1a1a1a` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#3d3d3d` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#4f4f4f` | Muted text |
| colors | `border` | `--border-color` | `#8a8a8a` | Borders and rules |
| colors | `link` | `--link-color` | `#1a1a1a` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e8b88e` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#d9a97d` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#1a1a1a` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#1a1a1a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#e8b88e` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#e8b88e` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(26, 26, 26, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#f7dec6` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Space Grotesk", "Yozai", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#d9a97d` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #1a1a1a 18%, #d9a97d)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #1a1a1a 28%, #d9a97d)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #1a1a1a 45%, #d9a97d)` | Diagram border |
| diagram | `line` | `--pele-line` | `#1a1a1a` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#1a1a1a` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #1a1a1a 70%, #d9a97d)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#1a1a1a` | Diagram accent |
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
colamd-themes from-design-md playful.design.md -n playful
```

