---
spec: colamd-design
specVersion: "2026-04"
name: "cartesian"
title: "Cartesian"
description: "Quiet museum-catalog：暖砂石纸底 + Playfair Display 400 墨色标题 + Inter 正文，"
tone: light
accentTemperature: neutral
colors:
  background: "#ede8e0"
  text: "#1a1a1a"
  text-secondary: "#5a5a5a"
  text-muted: "#666666"
  border: "#b8b0a4"
  link: "#6b635a"
  code-bg: "#e2dbd1"
  code-block-bg: "#d6cfc3"
  code-block-text: "#1a1a1a"
  blockquote-border: "#b8b0a4"
  blockquote-bg: "#e2dbd1"
  table-header-bg: "#e2dbd1"
  selection-bg: "rgba(138, 129, 120, 0.2)"
  highlight-bg: "rgba(138, 129, 120, 0.28)"
typography:
  font-body: "\"Inter\", \"Noto Serif SC\", serif"
  font-mono: "\"JetBrains Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "15px"
spacing:
  column-width: "820px"
diagram:
  bg: "#d6cfc3"
  surface: "color-mix(in srgb, #1a1a1a 12%, #d6cfc3)"
  surface-alt: "color-mix(in srgb, #1a1a1a 22%, #d6cfc3)"
  border: "#b8b0a4"
  line: "#b8b0a4"
  fg: "#1a1a1a"
  muted: "color-mix(in srgb, #1a1a1a 55%, #d6cfc3)"
  accent: "#1a1a1a"
  radius: "0px"
---

# Cartesian

Quiet museum-catalog：暖砂石纸底 + Playfair Display 400 墨色标题 + Inter 正文，

## Overview

- **Theme id**: `cartesian`
- **Tone**: light · accent temperature: neutral · body typography: serif
- **Background / text / link**: `#ede8e0` / `#1a1a1a` / `#6b635a`
- **Fonts**: body `"Inter", "Noto Serif SC", serif` · mono `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `15px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Neutral accent: formal, minimal documents where color stays out of the way.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#ede8e0` | Page background |
| colors | `text` | `--text-color` | `#1a1a1a` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#5a5a5a` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#666666` | Muted text |
| colors | `border` | `--border-color` | `#b8b0a4` | Borders and rules |
| colors | `link` | `--link-color` | `#6b635a` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#e2dbd1` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#d6cfc3` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#1a1a1a` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#b8b0a4` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#e2dbd1` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#e2dbd1` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(138, 129, 120, 0.2)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(138, 129, 120, 0.28)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Inter", "Noto Serif SC", serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `15px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#d6cfc3` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #1a1a1a 12%, #d6cfc3)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #1a1a1a 22%, #d6cfc3)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#b8b0a4` | Diagram border |
| diagram | `line` | `--pele-line` | `#b8b0a4` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#1a1a1a` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #1a1a1a 55%, #d6cfc3)` | Diagram muted text |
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
colamd-themes from-design-md cartesian.design.md -n cartesian
```

