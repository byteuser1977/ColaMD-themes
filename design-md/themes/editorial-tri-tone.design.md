---
spec: colamd-design
specVersion: "2026-04"
name: "editorial-tri-tone"
title: "Editorial Tri-Tone"
description: "（=navy/forest/ink）——模板前提是只有三色，再加色即破功"
tone: light
accentTemperature: warm
colors:
  background: "#f2d86a"
  text: "#7a1f35"
  text-secondary: "#743e4b"
  text-muted: "#6e3a47"
  border: "#bc8452"
  link: "#8f3048"
  code-bg: "rgba(122, 31, 53, 0.08)"
  code-block-bg: "#d9b44f"
  code-block-text: "#7a1f35"
  blockquote-border: "#7a1f35"
  blockquote-bg: "#e3c35c"
  table-header-bg: "#e3c35c"
  selection-bg: "rgba(242, 182, 198, 0.45)"
  highlight-bg: "#f2b6c6"
typography:
  font-body: "\"Bricolage Grotesque\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#d9b44f"
  surface: "color-mix(in srgb, #7a1f35 18%, #d9b44f)"
  surface-alt: "color-mix(in srgb, #7a1f35 28%, #d9b44f)"
  border: "color-mix(in srgb, #7a1f35 45%, #d9b44f)"
  line: "#7a1f35"
  fg: "#7a1f35"
  muted: "color-mix(in srgb, #7a1f35 70%, #d9b44f)"
  accent: "#8f3048"
  radius: "10px"
---

# Editorial Tri-Tone

（=navy/forest/ink）——模板前提是只有三色，再加色即破功

## Overview

- **Theme id**: `editorial-tri-tone`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#f2d86a` / `#7a1f35` / `#8f3048`
- **Fonts**: body `"Bricolage Grotesque", "Noto Sans SC", sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f2d86a` | Page background |
| colors | `text` | `--text-color` | `#7a1f35` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#743e4b` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#6e3a47` | Muted text |
| colors | `border` | `--border-color` | `#bc8452` | Borders and rules |
| colors | `link` | `--link-color` | `#8f3048` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `rgba(122, 31, 53, 0.08)` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#d9b44f` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#7a1f35` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#7a1f35` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#e3c35c` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#e3c35c` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(242, 182, 198, 0.45)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#f2b6c6` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Bricolage Grotesque", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#d9b44f` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #7a1f35 18%, #d9b44f)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #7a1f35 28%, #d9b44f)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #7a1f35 45%, #d9b44f)` | Diagram border |
| diagram | `line` | `--pele-line` | `#7a1f35` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#7a1f35` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #7a1f35 70%, #d9b44f)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#8f3048` | Diagram accent |
| diagram | `radius` | `--pele-radius` | `10px` | Diagram corner radius |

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
colamd-themes from-design-md editorial-tri-tone.design.md -n editorial-tri-tone
```

