---
spec: colamd-design
specVersion: "2026-04"
name: "studio"
title: "Studio"
description: "Black canvas with electric-yellow type; high-voltage design studio aesthetic."
tone: dark
accentTemperature: warm
colors:
  background: "#1c1c1c"
  text: "#f5d200"
  text-secondary: "#9a860c"
  text-muted: "#615613"
  border: "#3c3c3a"
  link: "#f5d200"
  code-bg: "#242424"
  code-block-bg: "#2c2c2c"
  code-block-text: "#f5d200"
  blockquote-border: "#3c3c3a"
  blockquote-bg: "#242424"
  table-header-bg: "#242424"
  selection-bg: "rgba(245, 210, 0, 0.25)"
  highlight-bg: "rgba(245, 210, 0, 0.22)"
typography:
  font-body: "\"Barlow\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"IBM Plex Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#2c2c2c"
  surface: "color-mix(in srgb, #f5d200 18%, #2c2c2c)"
  surface-alt: "color-mix(in srgb, #f5d200 28%, #2c2c2c)"
  border: "color-mix(in srgb, #f5d200 45%, #2c2c2c)"
  line: "#f5d200"
  fg: "#f5d200"
  muted: "color-mix(in srgb, #f5d200 70%, #2c2c2c)"
  accent: "#f5d200"
  radius: "0px"
---

# Studio

Black canvas with electric-yellow type; high-voltage design studio aesthetic.

## Overview

- **Theme id**: `studio`
- **Tone**: dark · accent temperature: warm · body typography: sans
- **Background / text / link**: `#1c1c1c` / `#f5d200` / `#f5d200`
- **Fonts**: body `"Barlow", "Noto Sans SC", sans-serif` · mono `"IBM Plex Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#1c1c1c` | Page background |
| colors | `text` | `--text-color` | `#f5d200` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#9a860c` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#615613` | Muted text |
| colors | `border` | `--border-color` | `#3c3c3a` | Borders and rules |
| colors | `link` | `--link-color` | `#f5d200` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#242424` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#2c2c2c` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#f5d200` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#3c3c3a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#242424` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#242424` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(245, 210, 0, 0.25)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(245, 210, 0, 0.22)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Barlow", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"IBM Plex Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#2c2c2c` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #f5d200 18%, #2c2c2c)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #f5d200 28%, #2c2c2c)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #f5d200 45%, #2c2c2c)` | Diagram border |
| diagram | `line` | `--pele-line` | `#f5d200` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#f5d200` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #f5d200 70%, #2c2c2c)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#f5d200` | Diagram accent |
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
colamd-themes from-design-md studio.design.md -n studio
```

