---
spec: colamd-design
specVersion: "2026-04"
name: "soft-editorial"
title: "Soft Editorial"
description: "Cormorant Garamond serif on warm paper with sage, blush, and lemon accents."
tone: light
accentTemperature: warm
colors:
  background: "#f2eedf"
  text: "#2a241b"
  text-secondary: "#5c5345"
  text-muted: "#6e6557"
  border: "#b6b1a4"
  link: "#9c4a72"
  code-bg: "rgba(255, 255, 255, 0.55)"
  code-block-bg: "#e4dfcb"
  code-block-text: "#2a241b"
  blockquote-border: "rgba(42, 36, 27, 0.35)"
  blockquote-bg: "rgba(255, 255, 255, 0.55)"
  table-header-bg: "rgba(255, 255, 255, 0.55)"
  selection-bg: "rgba(225, 164, 194, 0.35)"
  highlight-bg: "rgba(214, 221, 99, 0.55)"
typography:
  font-body: "\"Work Sans\", \"Noto Serif SC\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"SFMono-Regular\", Consolas, monospace"
  font-size: "17px"
spacing:
  column-width: "760px"
diagram:
  bg: "#e4dfcb"
  surface: "color-mix(in srgb, #2a241b 18%, #e4dfcb)"
  surface-alt: "color-mix(in srgb, #2a241b 28%, #e4dfcb)"
  border: "color-mix(in srgb, #2a241b 45%, #e4dfcb)"
  line: "#2a241b"
  fg: "#2a241b"
  muted: "color-mix(in srgb, #2a241b 70%, #e4dfcb)"
  accent: "#9c4a72"
  radius: "18px"
---

# Soft Editorial

Cormorant Garamond serif on warm paper with sage, blush, and lemon accents.

## Overview

- **Theme id**: `soft-editorial`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#f2eedf` / `#2a241b` / `#9c4a72`
- **Fonts**: body `"Work Sans", "Noto Serif SC", sans-serif` · mono `"JetBrains Mono", "SFMono-Regular", Consolas, monospace`
- **Metrics**: base size `17px` · column width `760px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f2eedf` | Page background |
| colors | `text` | `--text-color` | `#2a241b` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#5c5345` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#6e6557` | Muted text |
| colors | `border` | `--border-color` | `#b6b1a4` | Borders and rules |
| colors | `link` | `--link-color` | `#9c4a72` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `rgba(255, 255, 255, 0.55)` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#e4dfcb` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#2a241b` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `rgba(42, 36, 27, 0.35)` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `rgba(255, 255, 255, 0.55)` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `rgba(255, 255, 255, 0.55)` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(225, 164, 194, 0.35)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(214, 221, 99, 0.55)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Work Sans", "Noto Serif SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "SFMono-Regular", Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `17px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `760px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#e4dfcb` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #2a241b 18%, #e4dfcb)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #2a241b 28%, #e4dfcb)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #2a241b 45%, #e4dfcb)` | Diagram border |
| diagram | `line` | `--pele-line` | `#2a241b` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#2a241b` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #2a241b 70%, #e4dfcb)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#9c4a72` | Diagram accent |
| diagram | `radius` | `--pele-radius` | `18px` | Diagram corner radius |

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
colamd-themes from-design-md soft-editorial.design.md -n soft-editorial
```

