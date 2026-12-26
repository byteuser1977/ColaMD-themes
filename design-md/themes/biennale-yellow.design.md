---
spec: colamd-design
specVersion: "2026-04"
name: "biennale-yellow"
title: "Biennale Yellow"
description: "Solar yellow on warm parchment with deep indigo serif and atmospheric sun-glow gradients."
tone: light
accentTemperature: warm
colors:
  background: "#e9e5db"
  text: "#1b2566"
  text-secondary: "#464c77"
  text-muted: "#5a608a"
  border: "#a7adc9"
  link: "#a84e2e"
  code-bg: "#dcd6c4"
  code-block-bg: "#c9c5ba"
  code-block-text: "#1b2566"
  blockquote-border: "#1b2566"
  blockquote-bg: "#dcd6c4"
  table-header-bg: "#dcd6c4"
  selection-bg: "rgba(241, 238, 46, 0.35)"
  highlight-bg: "#f8f39b"
typography:
  font-body: "\"Archivo\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#c9c5ba"
  surface: "color-mix(in srgb, #1b2566 18%, #c9c5ba)"
  surface-alt: "color-mix(in srgb, #1b2566 28%, #c9c5ba)"
  border: "color-mix(in srgb, #1b2566 45%, #c9c5ba)"
  line: "#1b2566"
  fg: "#1b2566"
  muted: "color-mix(in srgb, #1b2566 70%, #c9c5ba)"
  accent: "#f1ee2e"
  radius: "0px"
---

# Biennale Yellow

Solar yellow on warm parchment with deep indigo serif and atmospheric sun-glow gradients.

## Overview

- **Theme id**: `biennale-yellow`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#e9e5db` / `#1b2566` / `#a84e2e`
- **Fonts**: body `"Archivo", "Noto Sans SC", sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#e9e5db` | Page background |
| colors | `text` | `--text-color` | `#1b2566` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#464c77` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#5a608a` | Muted text |
| colors | `border` | `--border-color` | `#a7adc9` | Borders and rules |
| colors | `link` | `--link-color` | `#a84e2e` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#dcd6c4` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#c9c5ba` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#1b2566` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#1b2566` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#dcd6c4` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#dcd6c4` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(241, 238, 46, 0.35)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#f8f39b` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Archivo", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#c9c5ba` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #1b2566 18%, #c9c5ba)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #1b2566 28%, #c9c5ba)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #1b2566 45%, #c9c5ba)` | Diagram border |
| diagram | `line` | `--pele-line` | `#1b2566` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#1b2566` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #1b2566 70%, #c9c5ba)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#f1ee2e` | Diagram accent |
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
colamd-themes from-design-md biennale-yellow.design.md -n biennale-yellow
```

