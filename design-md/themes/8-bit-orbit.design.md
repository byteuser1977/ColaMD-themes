---
spec: colamd-design
specVersion: "2026-04"
name: "8-bit-orbit"
title: "8-Bit Orbit — 像素轨道"
description: "底层 deep-navy 虚空 + 40px cyan 网格壁纸 + Tektur 方形显示体 × Chakra Petch 正文"
tone: dark
accentTemperature: cool
colors:
  background: "#0a0e27"
  text: "#f2f5ff"
  text-secondary: "#b8c0dc"
  text-muted: "#8c95b0"
  border: "#234a62"
  link: "#5edcf4"
  code-bg: "rgba(94, 220, 244, 0.08)"
  code-block-bg: "#182750"
  code-block-text: "#f2f5ff"
  blockquote-border: "#5edcf4"
  blockquote-bg: "#0f1b3d"
  table-header-bg: "#0f1b3d"
  selection-bg: "rgba(94, 220, 244, 0.25)"
  highlight-bg: "rgba(244, 208, 63, 0.28)"
typography:
  font-body: "'Chakra Petch', 'Noto Sans SC', sans-serif"
  font-mono: "'Space Mono', 'Noto Sans Mono CJK SC', monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#182750"
  surface: "color-mix(in srgb, #f2f5ff 18%, #182750)"
  surface-alt: "color-mix(in srgb, #f2f5ff 28%, #182750)"
  border: "color-mix(in srgb, #f2f5ff 45%, #182750)"
  line: "#234a62"
  fg: "#f2f5ff"
  muted: "#8c95b0"
  accent: "#5edcf4"
  radius: "0px"
---

# 8-Bit Orbit — 像素轨道

底层 deep-navy 虚空 + 40px cyan 网格壁纸 + Tektur 方形显示体 × Chakra Petch 正文

## Overview

- **Theme id**: `8-bit-orbit`
- **Tone**: dark · accent temperature: cool · body typography: sans
- **Background / text / link**: `#0a0e27` / `#f2f5ff` / `#5edcf4`
- **Fonts**: body `'Chakra Petch', 'Noto Sans SC', sans-serif` · mono `'Space Mono', 'Noto Sans Mono CJK SC', monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#0a0e27` | Page background |
| colors | `text` | `--text-color` | `#f2f5ff` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#b8c0dc` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#8c95b0` | Muted text |
| colors | `border` | `--border-color` | `#234a62` | Borders and rules |
| colors | `link` | `--link-color` | `#5edcf4` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `rgba(94, 220, 244, 0.08)` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#182750` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#f2f5ff` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#5edcf4` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#0f1b3d` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#0f1b3d` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(94, 220, 244, 0.25)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(244, 208, 63, 0.28)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `'Chakra Petch', 'Noto Sans SC', sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `'Space Mono', 'Noto Sans Mono CJK SC', monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#182750` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #f2f5ff 18%, #182750)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #f2f5ff 28%, #182750)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #f2f5ff 45%, #182750)` | Diagram border |
| diagram | `line` | `--pele-line` | `#234a62` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#f2f5ff` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#8c95b0` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#5edcf4` | Diagram accent |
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
colamd-themes from-design-md 8-bit-orbit.design.md -n 8-bit-orbit
```

