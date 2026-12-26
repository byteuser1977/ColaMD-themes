---
spec: colamd-design
specVersion: "2026-04"
name: "gruvbox"
title: "暖木 Gruvbox"
description: "Warm walnut dark, cream text, orange ember accents."
tone: dark
accentTemperature: cool
colors:
  background: "#282828"
  text: "#ebdbb2"
  text-secondary: "#c5b5a5"
  text-muted: "#928374"
  border: "#373432"
  link: "#83a598"
  code-bg: "rgba(235, 219, 178, 0.1)"
  code-block-bg: "#1d2021"
  code-block-text: "#24292f"
  blockquote-border: "#fe8019"
  blockquote-bg: "#eae6e1"
  table-header-bg: "#3c3836"
  selection-bg: "rgba(254, 128, 25, 0.2)"
  highlight-bg: "rgba(250, 189, 47, 0.22)"
typography:
  font-body: "\"LXGW WenKai\", \"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", Georgia, serif"
  font-mono: "\"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "780px"
diagram:
  bg: "#1d2021"
  surface: "color-mix(in srgb, #24292f 18%, #1d2021)"
  surface-alt: "color-mix(in srgb, #24292f 28%, #1d2021)"
  border: "color-mix(in srgb, #24292f 45%, #1d2021)"
  line: "#24292f"
  fg: "#24292f"
  muted: "color-mix(in srgb, #24292f 70%, #1d2021)"
  accent: "#83a598"
  radius: "6px"
---

# 暖木 Gruvbox

Warm walnut dark, cream text, orange ember accents.

## Overview

- **Theme id**: `gruvbox`
- **Tone**: dark · accent temperature: cool · body typography: serif
- **Background / text / link**: `#282828` / `#ebdbb2` / `#83a598`
- **Fonts**: body `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` · mono `"SF Mono", "Fira Code", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `780px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Cool accent: technical documentation, product notes and engineering reports.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#282828` | Page background |
| colors | `text` | `--text-color` | `#ebdbb2` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#c5b5a5` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#928374` | Muted text |
| colors | `border` | `--border-color` | `#373432` | Borders and rules |
| colors | `link` | `--link-color` | `#83a598` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `rgba(235, 219, 178, 0.1)` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#1d2021` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#24292f` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#fe8019` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#eae6e1` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#3c3836` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(254, 128, 25, 0.2)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(250, 189, 47, 0.22)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `780px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#1d2021` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #24292f 18%, #1d2021)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #24292f 28%, #1d2021)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #24292f 45%, #1d2021)` | Diagram border |
| diagram | `line` | `--pele-line` | `#24292f` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#24292f` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #24292f 70%, #1d2021)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#83a598` | Diagram accent |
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
colamd-themes from-design-md gruvbox.design.md -n gruvbox
```

