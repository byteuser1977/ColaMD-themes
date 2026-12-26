---
spec: colamd-design
specVersion: "2026-04"
name: "indigo-deck"
title: "Indigo Deck"
description: "标题 Noto Serif SC / 正文 Noto Sans SC / 元数据 IBM Plex Mono"
tone: dark
accentTemperature: cool
colors:
  background: "#242526"
  text: "#f1f4f8"
  text-secondary: "#d1d6dc"
  text-muted: "#949eab"
  border: "#525458"
  link: "#8ab4e8"
  code-bg: "#303133"
  code-block-bg: "#2e3237"
  code-block-text: "#e4e8ec"
  blockquote-border: "#f1f4f8"
  blockquote-bg: "#303133"
  table-header-bg: "#2b2f34"
  selection-bg: "rgba(138, 180, 232, 0.30)"
  highlight-bg: "#435060"
typography:
  font-body: "\"Source Serif 4\", \"Noto Serif SC\", source-han-serif-sc, \"Songti SC\", Georgia, serif"
  font-mono: "\"IBM Plex Mono\", ui-monospace, \"SFMono-Regular\", Consolas, \"Noto Sans SC\", monospace"
  font-size: "17px"
spacing:
  column-width: "860px"
diagram:
  bg: "#2e3237"
  surface: "#2b2f34"
  surface-alt: "#2e3237"
  border: "#6c6f74"
  line: "#d1d6dc"
  fg: "#f1f4f8"
  muted: "#949eab"
  accent: "#8ab4e8"
  radius: "6px"
---

# Indigo Deck

标题 Noto Serif SC / 正文 Noto Sans SC / 元数据 IBM Plex Mono

## Overview

- **Theme id**: `indigo-deck`
- **Tone**: dark · accent temperature: cool · body typography: serif
- **Background / text / link**: `#242526` / `#f1f4f8` / `#8ab4e8`
- **Fonts**: body `"Source Serif 4", "Noto Serif SC", source-han-serif-sc, "Songti SC", Georgia, serif` · mono `"IBM Plex Mono", ui-monospace, "SFMono-Regular", Consolas, "Noto Sans SC", monospace`
- **Metrics**: base size `17px` · column width `860px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Cool accent: technical documentation, product notes and engineering reports.
- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#242526` | Page background |
| colors | `text` | `--text-color` | `#f1f4f8` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#d1d6dc` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#949eab` | Muted text |
| colors | `border` | `--border-color` | `#525458` | Borders and rules |
| colors | `link` | `--link-color` | `#8ab4e8` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#303133` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#2e3237` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#e4e8ec` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#f1f4f8` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#303133` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#2b2f34` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(138, 180, 232, 0.30)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `#435060` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Source Serif 4", "Noto Serif SC", source-han-serif-sc, "Songti SC", Georgia, serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"IBM Plex Mono", ui-monospace, "SFMono-Regular", Consolas, "Noto Sans SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `17px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `860px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#2e3237` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#2b2f34` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#2e3237` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#6c6f74` | Diagram border |
| diagram | `line` | `--pele-line` | `#d1d6dc` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#f1f4f8` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#949eab` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#8ab4e8` | Diagram accent |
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
colamd-themes from-design-md indigo-deck.design.md -n indigo-deck
```

