---
spec: colamd-design
specVersion: "2026-04"
name: "signal"
title: "Signal"
description: "Deep navy canvas with bone paper and a single muted-gold accent; institutional with quiet weight."
tone: dark
accentTemperature: warm
colors:
  background: "#1c2644"
  text: "#e2dcd0"
  text-secondary: "#8a96a8"
  text-muted: "#6d7a8f"
  border: "#3d4a6e"
  link: "#c8a870"
  code-bg: "#232f55"
  code-block-bg: "#293759"
  code-block-text: "#e2dcd0"
  blockquote-border: "#c8a870"
  blockquote-bg: "#232f55"
  table-header-bg: "#232f55"
  selection-bg: "rgba(200, 168, 112, 0.22)"
  highlight-bg: "rgba(200, 168, 112, 0.24)"
typography:
  font-body: "\"DM Sans\", \"Noto Sans SC\", system-ui, sans-serif"
  font-mono: "\"IBM Plex Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#293759"
  surface: "color-mix(in srgb, #e2dcd0 18%, #293759)"
  surface-alt: "color-mix(in srgb, #e2dcd0 28%, #293759)"
  border: "color-mix(in srgb, #e2dcd0 45%, #293759)"
  line: "#e2dcd0"
  fg: "#e2dcd0"
  muted: "color-mix(in srgb, #e2dcd0 70%, #293759)"
  accent: "#c8a870"
  radius: "0px"
---

# Signal

Deep navy canvas with bone paper and a single muted-gold accent; institutional with quiet weight.

## Overview

- **Theme id**: `signal`
- **Tone**: dark · accent temperature: warm · body typography: sans
- **Background / text / link**: `#1c2644` / `#e2dcd0` / `#c8a870`
- **Fonts**: body `"DM Sans", "Noto Sans SC", system-ui, sans-serif` · mono `"IBM Plex Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#1c2644` | Page background |
| colors | `text` | `--text-color` | `#e2dcd0` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#8a96a8` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#6d7a8f` | Muted text |
| colors | `border` | `--border-color` | `#3d4a6e` | Borders and rules |
| colors | `link` | `--link-color` | `#c8a870` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#232f55` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#293759` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#e2dcd0` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#c8a870` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#232f55` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#232f55` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(200, 168, 112, 0.22)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(200, 168, 112, 0.24)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"DM Sans", "Noto Sans SC", system-ui, sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"IBM Plex Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#293759` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #e2dcd0 18%, #293759)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #e2dcd0 28%, #293759)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #e2dcd0 45%, #293759)` | Diagram border |
| diagram | `line` | `--pele-line` | `#e2dcd0` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#e2dcd0` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #e2dcd0 70%, #293759)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#c8a870` | Diagram accent |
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
colamd-themes from-design-md signal.design.md -n signal
```

