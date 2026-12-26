---
spec: colamd-design
specVersion: "2026-04"
name: "pin-and-paper"
title: "Pin & Paper"
description: "colors: paper #EFE56A / paper-2 #F5ECA0 / paper-3 #E8D85A / cream #F8F1D6"
tone: light
accentTemperature: cool
colors:
  background: "#EFE56A"
  text: "#1F3A8A"
  text-secondary: "#2D4FB8"
  text-muted: "#586AA0"
  border: "#9C8348"
  link: "#3457C4"
  code-bg: "rgba(201, 166, 107, 0.22)"
  code-block-bg: "#D0CB6F"
  code-block-text: "#1F3A8A"
  blockquote-border: "#9E2A22"
  blockquote-bg: "#E0D96C"
  table-header-bg: "#E0D96C"
  selection-bg: "rgba(31, 58, 138, 0.18)"
  highlight-bg: "rgba(201, 166, 107, 0.45)"
typography:
  font-body: "\"Space Grotesk\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"DM Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "18px"
spacing:
  column-width: "820px"
diagram:
  bg: "#D0CB6F"
  surface: "color-mix(in srgb, #1F3A8A 18%, #D0CB6F)"
  surface-alt: "color-mix(in srgb, #1F3A8A 28%, #D0CB6F)"
  border: "color-mix(in srgb, #1F3A8A 45%, #D0CB6F)"
  line: "#1F3A8A"
  fg: "#1F3A8A"
  muted: "color-mix(in srgb, #1F3A8A 70%, #D0CB6F)"
  accent: "#9E2A22"
  radius: "6px"
---

# Pin & Paper

colors: paper #EFE56A / paper-2 #F5ECA0 / paper-3 #E8D85A / cream #F8F1D6

## Overview

- **Theme id**: `pin-and-paper`
- **Tone**: light · accent temperature: cool · body typography: sans
- **Background / text / link**: `#EFE56A` / `#1F3A8A` / `#3457C4`
- **Fonts**: body `"Space Grotesk", "Noto Sans SC", sans-serif` · mono `"DM Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `18px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#EFE56A` | Page background |
| colors | `text` | `--text-color` | `#1F3A8A` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#2D4FB8` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#586AA0` | Muted text |
| colors | `border` | `--border-color` | `#9C8348` | Borders and rules |
| colors | `link` | `--link-color` | `#3457C4` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `rgba(201, 166, 107, 0.22)` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#D0CB6F` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#1F3A8A` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#9E2A22` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#E0D96C` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#E0D96C` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(31, 58, 138, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(201, 166, 107, 0.45)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Space Grotesk", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"DM Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `18px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#D0CB6F` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #1F3A8A 18%, #D0CB6F)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #1F3A8A 28%, #D0CB6F)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #1F3A8A 45%, #D0CB6F)` | Diagram border |
| diagram | `line` | `--pele-line` | `#1F3A8A` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#1F3A8A` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #1F3A8A 70%, #D0CB6F)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#9E2A22` | Diagram accent |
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
colamd-themes from-design-md pin-and-paper.design.md -n pin-and-paper
```

