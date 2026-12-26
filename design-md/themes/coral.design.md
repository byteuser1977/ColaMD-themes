---
spec: colamd-design
specVersion: "2026-04"
name: "coral"
title: "Coral"
description: "Three surface registers — coral fire / ink black / warm cream — meeting at hard"
tone: light
accentTemperature: warm
colors:
  background: "#f5f0e8"
  text: "#1a1a1a"
  text-secondary: "#6b6b6b"
  text-muted: "#8f8f8f"
  border: "#bebab5"
  link: "#c13f3f"
  code-bg: "#e8e0d4"
  code-block-bg: "#ddd5c7"
  code-block-text: "#1a1a1a"
  blockquote-border: "#e85d5d"
  blockquote-bg: "#e8e0d4"
  table-header-bg: "#e8e0d4"
  selection-bg: "rgba(232, 93, 93, 0.18)"
  highlight-bg: "rgba(232, 93, 93, 0.22)"
typography:
  font-body: "\"Inter\", \"Yozai\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#ddd5c7"
  surface: "color-mix(in srgb, #e85d5d 14%, #ddd5c7)"
  surface-alt: "color-mix(in srgb, #e85d5d 26%, #ddd5c7)"
  border: "color-mix(in srgb, #1a1a1a 45%, #ddd5c7)"
  line: "#1a1a1a"
  fg: "#1a1a1a"
  muted: "color-mix(in srgb, #1a1a1a 70%, #ddd5c7)"
  accent: "#e85d5d"
  radius: "0px"
---

# Coral

Three surface registers — coral fire / ink black / warm cream — meeting at hard

## Overview

- **Theme id**: `coral`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#f5f0e8` / `#1a1a1a` / `#c13f3f`
- **Fonts**: body `"Inter", "Yozai", "Noto Sans SC", sans-serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f5f0e8` | Page background |
| colors | `text` | `--text-color` | `#1a1a1a` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#6b6b6b` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#8f8f8f` | Muted text |
| colors | `border` | `--border-color` | `#bebab5` | Borders and rules |
| colors | `link` | `--link-color` | `#c13f3f` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e8e0d4` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#ddd5c7` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#1a1a1a` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#e85d5d` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#e8e0d4` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#e8e0d4` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(232, 93, 93, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(232, 93, 93, 0.22)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Inter", "Yozai", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#ddd5c7` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #e85d5d 14%, #ddd5c7)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #e85d5d 26%, #ddd5c7)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #1a1a1a 45%, #ddd5c7)` | Diagram border |
| diagram | `line` | `--pele-line` | `#1a1a1a` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#1a1a1a` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #1a1a1a 70%, #ddd5c7)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#e85d5d` | Diagram accent |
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
colamd-themes from-design-md coral.design.md -n coral
```

