---
spec: colamd-design
specVersion: "2026-04"
name: "broadside"
title: "Broadside"
description: "Near-black newspaper canvas, warm cream text, single fire-orange accent;"
tone: dark
accentTemperature: warm
colors:
  background: "#111110"
  text: "#f0ece5"
  text-secondary: "#98938b"
  text-muted: "#6b6862"
  border: "#7a7770"
  link: "#e85d26"
  code-bg: "#1a1a18"
  code-block-bg: "#1a1a18"
  code-block-text: "#f0ece5"
  blockquote-border: "#e85d26"
  blockquote-bg: "rgba(255, 255, 255, 0.04)"
  table-header-bg: "#1a1a18"
  selection-bg: "rgba(232, 93, 38, 0.25)"
  highlight-bg: "rgba(232, 93, 38, 0.30)"
typography:
  font-body: "\"Barlow\", \"Broadside Latin\", \"Broadside Serif CJK\", \"Noto Serif SC\", \"Source Han Serif SC\", \"Songti SC\", \"STSong\", \"SimSun\", serif"
  font-mono: "\"IBM Plex Mono\", \"Broadside Mono\", \"Broadside Serif CJK\", \"Sarasa Mono SC\", \"Noto Sans Mono CJK SC\", \"Noto Serif SC\", \"Songti SC\", \"SimSun\", monospace"
  font-size: "17px"
spacing:
  column-width: "820px"
diagram:
  bg: "#1a1a18"
  surface: "color-mix(in srgb, #f0ece5 14%, #1a1a18)"
  surface-alt: "color-mix(in srgb, #f0ece5 24%, #1a1a18)"
  border: "color-mix(in srgb, #f0ece5 40%, #1a1a18)"
  line: "color-mix(in srgb, #f0ece5 45%, #1a1a18)"
  fg: "#f0ece5"
  muted: "color-mix(in srgb, #f0ece5 70%, #1a1a18)"
  accent: "#e85d26"
  radius: "0px"
---

# Broadside

Near-black newspaper canvas, warm cream text, single fire-orange accent;

## Overview

- **Theme id**: `broadside`
- **Tone**: dark · accent temperature: warm · body typography: serif
- **Background / text / link**: `#111110` / `#f0ece5` / `#e85d26`
- **Fonts**: body `"Barlow", "Broadside Latin", "Broadside Serif CJK", "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", serif` · mono `"IBM Plex Mono", "Broadside Mono", "Broadside Serif CJK", "Sarasa Mono SC", "Noto Sans Mono CJK SC", "Noto Serif SC", "Songti SC", "SimSun", monospace`
- **Metrics**: base size `17px` · column width `820px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Warm accent: editorial, print-like and narrative documents.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#111110` | Page background |
| colors | `text` | `--text-color` | `#f0ece5` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#98938b` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#6b6862` | Muted text |
| colors | `border` | `--border-color` | `#7a7770` | Borders and rules |
| colors | `link` | `--link-color` | `#e85d26` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#1a1a18` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#1a1a18` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#f0ece5` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#e85d26` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `rgba(255, 255, 255, 0.04)` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#1a1a18` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(232, 93, 38, 0.25)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(232, 93, 38, 0.30)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Barlow", "Broadside Latin", "Broadside Serif CJK", "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"IBM Plex Mono", "Broadside Mono", "Broadside Serif CJK", "Sarasa Mono SC", "Noto Sans Mono CJK SC", "Noto Serif SC", "Songti SC", "SimSun", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `17px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#1a1a18` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #f0ece5 14%, #1a1a18)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #f0ece5 24%, #1a1a18)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #f0ece5 40%, #1a1a18)` | Diagram border |
| diagram | `line` | `--pele-line` | `color-mix(in srgb, #f0ece5 45%, #1a1a18)` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#f0ece5` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #f0ece5 70%, #1a1a18)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#e85d26` | Diagram accent |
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
colamd-themes from-design-md broadside.design.md -n broadside
```

