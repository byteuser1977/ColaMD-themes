---
spec: colamd-design
specVersion: "2026-04"
name: "mat"
title: "Mat"
description: "深森林绿画布 + 骨白无衬线正文 + 焦橙点缀；中古现代主义，底部右侧木棕光晕。"
tone: dark
accentTemperature: warm
colors:
  background: "#232e26"
  text: "#f0e8d2"
  text-secondary: "#beb498"
  text-muted: "#a89f86"
  border: "#6c6f6a"
  link: "#d4853f"
  code-bg: "#323d35"
  code-block-bg: "#3f4a42"
  code-block-text: "#f0e8d2"
  blockquote-border: "#6c6f6a"
  blockquote-bg: "#323d35"
  table-header-bg: "#323d35"
  selection-bg: "rgba(212, 133, 63, 0.28)"
  highlight-bg: "rgba(212, 133, 63, 0.28)"
typography:
  font-body: "\"DM Sans\", \"Noto Sans SC\", sans-serif"
  font-mono: "\"DM Mono\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#3f4a42"
  surface: "color-mix(in srgb, #f0e8d2 14%, #3f4a42)"
  surface-alt: "color-mix(in srgb, #f0e8d2 24%, #3f4a42)"
  border: "color-mix(in srgb, #f0e8d2 40%, #3f4a42)"
  line: "#f0e8d2"
  fg: "#f0e8d2"
  muted: "color-mix(in srgb, #f0e8d2 70%, #3f4a42)"
  accent: "#d4853f"
  radius: "0px"
---

# Mat

深森林绿画布 + 骨白无衬线正文 + 焦橙点缀；中古现代主义，底部右侧木棕光晕。

## Overview

- **Theme id**: `mat`
- **Tone**: dark · accent temperature: warm · body typography: sans
- **Background / text / link**: `#232e26` / `#f0e8d2` / `#d4853f`
- **Fonts**: body `"DM Sans", "Noto Sans SC", sans-serif` · mono `"DM Mono", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#232e26` | Page background |
| colors | `text` | `--text-color` | `#f0e8d2` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#beb498` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#a89f86` | Muted text |
| colors | `border` | `--border-color` | `#6c6f6a` | Borders and rules |
| colors | `link` | `--link-color` | `#d4853f` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#323d35` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#3f4a42` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#f0e8d2` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#6c6f6a` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#323d35` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#323d35` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(212, 133, 63, 0.28)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(212, 133, 63, 0.28)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"DM Sans", "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"DM Mono", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#3f4a42` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #f0e8d2 14%, #3f4a42)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #f0e8d2 24%, #3f4a42)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #f0e8d2 40%, #3f4a42)` | Diagram border |
| diagram | `line` | `--pele-line` | `#f0e8d2` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#f0e8d2` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #f0e8d2 70%, #3f4a42)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#d4853f` | Diagram accent |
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
colamd-themes from-design-md mat.design.md -n mat
```

