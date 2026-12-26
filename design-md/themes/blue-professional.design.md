---
spec: colamd-design
specVersion: "2026-04"
name: "blue-professional"
title: "Blue Professional"
description: "Space Grotesk/Inter 双字体 + 4% 钴染色软卡片，咨询汇报级克制体系）"
tone: light
accentTemperature: cool
colors:
  background: "#fdfae7"
  text: "#111111"
  text-secondary: "#6b6b6b"
  text-muted: "#9a9a9a"
  border: "#b7bbd9"
  link: "#1e2bfa"
  code-bg: "#f4f1e0"
  code-block-bg: "#e9e6d6"
  code-block-text: "#111111"
  blockquote-border: "#1e2bfa"
  blockquote-bg: "#f4f1e0"
  table-header-bg: "#e9e6d6"
  selection-bg: "rgba(30, 43, 250, 0.18)"
  highlight-bg: "rgba(30, 43, 250, 0.08)"
typography:
  font-body: "\"Inter\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"Space Grotesk\", \"Noto Sans SC\", sans-serif"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#e9e6d6"
  surface: "color-mix(in srgb, #111111 18%, #e9e6d6)"
  surface-alt: "color-mix(in srgb, #111111 28%, #e9e6d6)"
  border: "color-mix(in srgb, #111111 45%, #e9e6d6)"
  line: "#111111"
  fg: "#111111"
  muted: "color-mix(in srgb, #111111 70%, #e9e6d6)"
  accent: "#1e2bfa"
  radius: "6px"
---

# Blue Professional

Space Grotesk/Inter 双字体 + 4% 钴染色软卡片，咨询汇报级克制体系）

## Overview

- **Theme id**: `blue-professional`
- **Tone**: light · accent temperature: cool · body typography: sans
- **Background / text / link**: `#fdfae7` / `#111111` / `#1e2bfa`
- **Fonts**: body `"Inter", "Noto Sans SC", sans-serif` · mono `"Space Grotesk", "Noto Sans SC", sans-serif`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#fdfae7` | Page background |
| colors | `text` | `--text-color` | `#111111` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#6b6b6b` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#9a9a9a` | Muted text |
| colors | `border` | `--border-color` | `#b7bbd9` | Borders and rules |
| colors | `link` | `--link-color` | `#1e2bfa` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f4f1e0` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#e9e6d6` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#111111` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#1e2bfa` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#f4f1e0` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#e9e6d6` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(30, 43, 250, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(30, 43, 250, 0.08)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Inter", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"Space Grotesk", "Noto Sans SC", sans-serif` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#e9e6d6` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #111111 18%, #e9e6d6)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #111111 28%, #e9e6d6)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #111111 45%, #e9e6d6)` | Diagram border |
| diagram | `line` | `--pele-line` | `#111111` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#111111` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #111111 70%, #e9e6d6)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#1e2bfa` | Diagram accent |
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
colamd-themes from-design-md blue-professional.design.md -n blue-professional
```

