---
spec: colamd-design
specVersion: "2026-04"
name: "grove"
title: "Grove"
description: "bg #192b1b 深林绿 / bg-alt #1e3221 / parchment #e8e4d6 / parchment-alt #dedad0"
tone: dark
accentTemperature: warm
colors:
  background: "#192b1b"
  text: "#d4cfbf"
  text-secondary: "#b9b6ac"
  text-muted: "#a9a69c"
  border: "#565c57"
  link: "#d9796b"
  code-bg: "#2e382f"
  code-block-bg: "#3e4b40"
  code-block-text: "#d4cfbf"
  blockquote-border: "#c8524a"
  blockquote-bg: "#2e382f"
  table-header-bg: "#2e382f"
  selection-bg: "rgba(200, 82, 74, 0.18)"
  highlight-bg: "rgba(200, 82, 74, 0.18)"
typography:
  font-body: "\"Jost\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#3e4b40"
  surface: "color-mix(in srgb, #d4cfbf 18%, #3e4b40)"
  surface-alt: "color-mix(in srgb, #d4cfbf 28%, #3e4b40)"
  border: "color-mix(in srgb, #d4cfbf 45%, #3e4b40)"
  line: "#d4cfbf"
  fg: "#d4cfbf"
  muted: "color-mix(in srgb, #d4cfbf 70%, #3e4b40)"
  accent: "#c8524a"
  radius: "0px"
---

# Grove

bg #192b1b 深林绿 / bg-alt #1e3221 / parchment #e8e4d6 / parchment-alt #dedad0

## Overview

- **Theme id**: `grove`
- **Tone**: dark · accent temperature: warm · body typography: sans
- **Background / text / link**: `#192b1b` / `#d4cfbf` / `#d9796b`
- **Fonts**: body `"Jost", "Noto Sans SC", sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#192b1b` | Page background |
| colors | `text` | `--text-color` | `#d4cfbf` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#b9b6ac` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#a9a69c` | Muted text |
| colors | `border` | `--border-color` | `#565c57` | Borders and rules |
| colors | `link` | `--link-color` | `#d9796b` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#2e382f` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#3e4b40` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#d4cfbf` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#c8524a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#2e382f` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#2e382f` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(200, 82, 74, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(200, 82, 74, 0.18)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Jost", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#3e4b40` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #d4cfbf 18%, #3e4b40)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #d4cfbf 28%, #3e4b40)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #d4cfbf 45%, #3e4b40)` | Diagram border |
| diagram | `line` | `--pele-line` | `#d4cfbf` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#d4cfbf` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #d4cfbf 70%, #3e4b40)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#c8524a` | Diagram accent |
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
colamd-themes from-design-md grove.design.md -n grove
```

