---
spec: colamd-design
specVersion: "2026-04"
name: "pink-script-dark"
title: "Pink Script Dark"
description: "colors: ink-deep #060507 / ink-violet #0F0D11 / paper-blush #F5EDF1"
tone: dark
accentTemperature: warm
colors:
  background: "#060606"
  text: "#F5EDF1"
  text-secondary: "#b9aab2"
  text-muted: "#8c8287"
  border: "#272528"
  link: "#ED3D8C"
  code-bg: "#120a11"
  code-block-bg: "#111111"
  code-block-text: "#F5EDF1"
  blockquote-border: "#ED3D8C"
  blockquote-bg: "#14090f"
  table-header-bg: "#160b10"
  selection-bg: "rgba(237, 61, 140, 0.35)"
  highlight-bg: "#4b172f"
typography:
  font-body: "\"Inter\", \"PinkScript Latin\", \"Noto Sans SC\", source-han-sans-sc,\"Songti SC\", \"STSong\", \"PingFang SC\", \"Microsoft YaHei\", system-ui, sans-serif"
  font-mono: "\"JetBrains Mono\", \"PinkScript Mono\", ui-monospace, \"Noto Sans SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "840px"
diagram:
  bg: "#111111"
  surface: "#0e0e0e"
  surface-alt: "#111111"
  border: "rgba(237, 61, 140, 0.42)"
  line: "#b9aab2"
  fg: "#F5EDF1"
  muted: "#8c8287"
  accent: "#ED3D8C"
  radius: "0px"
---

# Pink Script Dark

colors: ink-deep #060507 / ink-violet #0F0D11 / paper-blush #F5EDF1

## Overview

- **Theme id**: `pink-script-dark`
- **Tone**: dark · accent temperature: warm · body typography: sans
- **Background / text / link**: `#060606` / `#F5EDF1` / `#ED3D8C`
- **Fonts**: body `"Inter", "PinkScript Latin", "Noto Sans SC", source-han-sans-sc,"Songti SC", "STSong", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif` · mono `"JetBrains Mono", "PinkScript Mono", ui-monospace, "Noto Sans SC", monospace`
- **Metrics**: base size `16px` · column width `840px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#060606` | Page background |
| colors | `text` | `--text-color` | `#F5EDF1` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#b9aab2` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#8c8287` | Muted text |
| colors | `border` | `--border-color` | `#272528` | Borders and rules |
| colors | `link` | `--link-color` | `#ED3D8C` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#120a11` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#111111` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#F5EDF1` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#ED3D8C` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#14090f` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#160b10` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(237, 61, 140, 0.35)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#4b172f` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Inter", "PinkScript Latin", "Noto Sans SC", source-han-sans-sc,"Songti SC", "STSong", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "PinkScript Mono", ui-monospace, "Noto Sans SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `840px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#111111` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#0e0e0e` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#111111` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `rgba(237, 61, 140, 0.42)` | Diagram border |
| diagram | `line` | `--pele-line` | `#b9aab2` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#F5EDF1` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#8c8287` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#ED3D8C` | Diagram accent |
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
colamd-themes from-design-md pink-script-dark.design.md -n pink-script-dark
```

