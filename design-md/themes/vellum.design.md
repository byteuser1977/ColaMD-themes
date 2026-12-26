---
spec: colamd-design
specVersion: "2026-04"
name: "vellum"
title: "Vellum"
description: "colors: navy #2A3870（每页场域）/ navy-alt #343F80 / navy-deep #1F2858 /"
tone: dark
accentTemperature: cool
colors:
  background: "#2a3870"
  text: "#e8d85c"
  text-secondary: "#c3b978"
  text-muted: "#9a9474"
  border: "#5c648c"
  link: "#8fc2c2"
  code-bg: "#3d486e"
  code-block-bg: "#4a5480"
  code-block-text: "#e8d85c"
  blockquote-border: "#e8d85c"
  blockquote-bg: "#3d486e"
  table-header-bg: "#3d486e"
  selection-bg: "rgba(232, 216, 92, 0.20)"
  highlight-bg: "rgba(232, 216, 92, 0.30)"
typography:
  font-body: "\"DM Sans\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"Courier Prime\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#4a5480"
  surface: "color-mix(in srgb, #e8d85c 18%, #4a5480)"
  surface-alt: "color-mix(in srgb, #e8d85c 28%, #4a5480)"
  border: "color-mix(in srgb, #e8d85c 45%, #4a5480)"
  line: "#e8d85c"
  fg: "#e8d85c"
  muted: "color-mix(in srgb, #e8d85c 70%, #4a5480)"
  accent: "#8fc2c2"
  radius: "0px"
---

# Vellum

colors: navy #2A3870（每页场域）/ navy-alt #343F80 / navy-deep #1F2858 /

## Overview

- **Theme id**: `vellum`
- **Tone**: dark · accent temperature: cool · body typography: sans
- **Background / text / link**: `#2a3870` / `#e8d85c` / `#8fc2c2`
- **Fonts**: body `"DM Sans", "Noto Sans SC", sans-serif` · mono `"Courier Prime", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#2a3870` | Page background |
| colors | `text` | `--text-color` | `#e8d85c` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#c3b978` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#9a9474` | Muted text |
| colors | `border` | `--border-color` | `#5c648c` | Borders and rules |
| colors | `link` | `--link-color` | `#8fc2c2` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#3d486e` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#4a5480` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#e8d85c` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#e8d85c` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#3d486e` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#3d486e` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(232, 216, 92, 0.20)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(232, 216, 92, 0.30)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"DM Sans", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"Courier Prime", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#4a5480` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #e8d85c 18%, #4a5480)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #e8d85c 28%, #4a5480)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #e8d85c 45%, #4a5480)` | Diagram border |
| diagram | `line` | `--pele-line` | `#e8d85c` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#e8d85c` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #e8d85c 70%, #4a5480)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#8fc2c2` | Diagram accent |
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
colamd-themes from-design-md vellum.design.md -n vellum
```

