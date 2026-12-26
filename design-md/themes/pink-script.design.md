---
spec: colamd-design
specVersion: "2026-04"
name: "pink-script"
title: "Pink Script"
description: "（template.html + design.md）—— nocturnal couture editorial：热粉油墨 #ED3D8C"
tone: light
accentTemperature: warm
colors:
  background: "#f5edf1"
  text: "#060507"
  text-secondary: "#645c6b"
  text-muted: "#645c6b"
  border: "#ada7ab"
  link: "#b3155a"
  code-bg: "#e4dde1"
  code-block-bg: "#d1cace"
  code-block-text: "#060507"
  blockquote-border: "#ff66a8"
  blockquote-bg: "#e4dde1"
  table-header-bg: "#e4dde1"
  selection-bg: "rgba(255, 102, 168, 0.18)"
  highlight-bg: "rgba(255, 102, 168, 0.18)"
typography:
  font-body: "\"Inter\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "22px"
spacing:
  column-width: "820px"
diagram:
  bg: "#d1cace"
  surface: "color-mix(in srgb, #060507 18%, #d1cace)"
  surface-alt: "color-mix(in srgb, #060507 28%, #d1cace)"
  border: "color-mix(in srgb, #060507 45%, #d1cace)"
  line: "#060507"
  fg: "#060507"
  muted: "color-mix(in srgb, #060507 70%, #d1cace)"
  accent: "#b3155a"
  radius: "6px"
---

# Pink Script

（template.html + design.md）—— nocturnal couture editorial：热粉油墨 #ED3D8C

## Overview

- **Theme id**: `pink-script`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#f5edf1` / `#060507` / `#b3155a`
- **Fonts**: body `"Inter", "Noto Sans SC", sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `22px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f5edf1` | Page background |
| colors | `text` | `--text-color` | `#060507` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#645c6b` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#645c6b` | Muted text |
| colors | `border` | `--border-color` | `#ada7ab` | Borders and rules |
| colors | `link` | `--link-color` | `#b3155a` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e4dde1` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#d1cace` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#060507` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#ff66a8` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#e4dde1` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#e4dde1` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(255, 102, 168, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(255, 102, 168, 0.18)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Inter", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `22px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#d1cace` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #060507 18%, #d1cace)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #060507 28%, #d1cace)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #060507 45%, #d1cace)` | Diagram border |
| diagram | `line` | `--pele-line` | `#060507` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#060507` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #060507 70%, #d1cace)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#b3155a` | Diagram accent |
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
colamd-themes from-design-md pink-script.design.md -n pink-script
```

