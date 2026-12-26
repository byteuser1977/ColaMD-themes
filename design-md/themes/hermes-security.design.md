---
spec: colamd-design
specVersion: "2026-04"
name: "hermes-security"
title: "Hermes Security"
description: "ColaMD theme Hermes Security"
tone: dark
accentTemperature: warm
colors:
  background: "#1b1b1d"
  text: "#e8e4dc"
  text-secondary: "#b0aca4"
  text-muted: "#787162"
  border: "#3a3a3c"
  link: "#ffe14d"
  code-bg: "#222224"
  code-block-bg: "#282830"
  code-block-text: "#ffffff"
  blockquote-border: "#ffe14d"
  blockquote-bg: "#222224"
  table-header-bg: "#222224"
  selection-bg: "rgba(255, 225, 77, 0.18)"
  highlight-bg: "rgba(255, 225, 77, 0.18)"
typography:
  font-body: "\"LXGW WenKai\", STKaiti, KaiTi, Georgia, serif"
  font-mono: "\"LXGW WenKai Mono\", \"SFMono-Regular\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#282830"
  surface: "color-mix(in srgb, #ffffff 18%, #282830)"
  surface-alt: "color-mix(in srgb, #ffffff 28%, #282830)"
  border: "color-mix(in srgb, #ffffff 45%, #282830)"
  line: "#ffffff"
  fg: "#ffffff"
  muted: "color-mix(in srgb, #ffffff 70%, #282830)"
  accent: "#ffe14d"
  radius: "6px"
---

# Hermes Security

ColaMD theme Hermes Security

## Overview

- **Theme id**: `hermes-security`
- **Tone**: dark · accent temperature: warm · body typography: serif
- **Background / text / link**: `#1b1b1d` / `#e8e4dc` / `#ffe14d`
- **Fonts**: body `"LXGW WenKai", STKaiti, KaiTi, Georgia, serif` · mono `"LXGW WenKai Mono", "SFMono-Regular", "Fira Code", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Warm accent: editorial, print-like and narrative documents.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#1b1b1d` | Page background |
| colors | `text` | `--text-color` | `#e8e4dc` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#b0aca4` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#787162` | Muted text |
| colors | `border` | `--border-color` | `#3a3a3c` | Borders and rules |
| colors | `link` | `--link-color` | `#ffe14d` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#222224` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#282830` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#ffffff` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#ffe14d` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#222224` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#222224` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(255, 225, 77, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(255, 225, 77, 0.18)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"LXGW WenKai", STKaiti, KaiTi, Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"LXGW WenKai Mono", "SFMono-Regular", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#282830` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #ffffff 18%, #282830)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #ffffff 28%, #282830)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #ffffff 45%, #282830)` | Diagram border |
| diagram | `line` | `--pele-line` | `#ffffff` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#ffffff` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #ffffff 70%, #282830)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#ffe14d` | Diagram accent |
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
colamd-themes from-design-md hermes-security.design.md -n hermes-security
```

