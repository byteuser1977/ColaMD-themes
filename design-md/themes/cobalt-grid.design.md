---
spec: colamd-design
specVersion: "2026-04"
name: "cobalt-grid"
title: "Cobalt Grid"
description: "Electric cobalt serifs on a graph-paper canvas, anchored by stair-stepped pixel-glitch decorations and slim hairline rules."
tone: light
accentTemperature: cool
colors:
  background: "#f0ebde"
  text: "#1f2be0"
  text-secondary: "#4a54d6"
  text-muted: "#4e58db"
  border: "#a7a8df"
  link: "#1f2be0"
  code-bg: "#e6e0ce"
  code-block-bg: "#dcd5bc"
  code-block-text: "#1f2be0"
  blockquote-border: "#1f2be0"
  blockquote-bg: "#e6e0ce"
  table-header-bg: "#e6e0ce"
  selection-bg: "rgba(31, 43, 224, 0.14)"
  highlight-bg: "rgba(31, 43, 224, 0.18)"
typography:
  font-body: "\"Hanken Grotesk\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"DM Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#dcd5bc"
  surface: "color-mix(in srgb, #1f2be0 18%, #dcd5bc)"
  surface-alt: "color-mix(in srgb, #1f2be0 28%, #dcd5bc)"
  border: "color-mix(in srgb, #1f2be0 45%, #dcd5bc)"
  line: "#1f2be0"
  fg: "#1f2be0"
  muted: "color-mix(in srgb, #1f2be0 70%, #dcd5bc)"
  accent: "#1f2be0"
  radius: "0px"
---

# Cobalt Grid

Electric cobalt serifs on a graph-paper canvas, anchored by stair-stepped pixel-glitch decorations and slim hairline rules.

## Overview

- **Theme id**: `cobalt-grid`
- **Tone**: light · accent temperature: cool · body typography: sans
- **Background / text / link**: `#f0ebde` / `#1f2be0` / `#1f2be0`
- **Fonts**: body `"Hanken Grotesk", "Noto Sans SC", sans-serif` · mono `"DM Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f0ebde` | Page background |
| colors | `text` | `--text-color` | `#1f2be0` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#4a54d6` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#4e58db` | Muted text |
| colors | `border` | `--border-color` | `#a7a8df` | Borders and rules |
| colors | `link` | `--link-color` | `#1f2be0` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e6e0ce` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#dcd5bc` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#1f2be0` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#1f2be0` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#e6e0ce` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#e6e0ce` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(31, 43, 224, 0.14)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(31, 43, 224, 0.18)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Hanken Grotesk", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"DM Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#dcd5bc` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #1f2be0 18%, #dcd5bc)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #1f2be0 28%, #dcd5bc)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #1f2be0 45%, #dcd5bc)` | Diagram border |
| diagram | `line` | `--pele-line` | `#1f2be0` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#1f2be0` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #1f2be0 70%, #dcd5bc)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#1f2be0` | Diagram accent |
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
colamd-themes from-design-md cobalt-grid.design.md -n cobalt-grid
```

