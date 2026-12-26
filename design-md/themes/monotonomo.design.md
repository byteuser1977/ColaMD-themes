---
spec: colamd-design
specVersion: "2026-04"
name: "monotonomo"
title: "Monotonomo"
description: "底色浅灰 #f8f8f8 / 面板 #ececec / #e0e0e0（paradigm 要求中性底）"
tone: light
accentTemperature: warm
colors:
  background: "#f8f8f8"
  text: "#4a443e"
  text-secondary: "#6b655f"
  text-muted: "#9a928a"
  border: "#d1d1d1"
  link: "#e40014"
  code-bg: "#ececec"
  code-block-bg: "#e0e0e0"
  code-block-text: "#1a1918"
  blockquote-border: "#e40014"
  blockquote-bg: "transparent"
  table-header-bg: "#1a1918"
  selection-bg: "rgba(228, 0, 20, 0.14)"
  highlight-bg: "rgba(228, 0, 20, 0.14)"
typography:
  font-body: "\"Space Grotesk\", \"Noto Sans SC\", \"PingFang SC\", \"Microsoft YaHei\", system-ui, -apple-system, \"Segoe UI\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"SF Mono\", \"Fira Code\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "760px"
diagram:
  bg: "#e0e0e0"
  surface: "#f8f8f8"
  surface-alt: "#ececec"
  border: "#1a1918"
  line: "#1a1918"
  fg: "#1a1918"
  muted: "#6b655f"
  accent: "#e40014"
  radius: "4px"
---

# Monotonomo

底色浅灰 #f8f8f8 / 面板 #ececec / #e0e0e0（paradigm 要求中性底）

## Overview

- **Theme id**: `monotonomo`
- **Tone**: light · accent temperature: warm · body typography: sans
- **Background / text / link**: `#f8f8f8` / `#4a443e` / `#e40014`
- **Fonts**: body `"Space Grotesk", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, "Segoe UI", sans-serif` · mono `"JetBrains Mono", "SF Mono", "Fira Code", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `760px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f8f8f8` | Page background |
| colors | `text` | `--text-color` | `#4a443e` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#6b655f` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#9a928a` | Muted text |
| colors | `border` | `--border-color` | `#d1d1d1` | Borders and rules |
| colors | `link` | `--link-color` | `#e40014` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#ececec` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#e0e0e0` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#1a1918` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#e40014` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `transparent` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#1a1918` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(228, 0, 20, 0.14)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(228, 0, 20, 0.14)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Space Grotesk", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, "Segoe UI", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "SF Mono", "Fira Code", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `760px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#e0e0e0` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#f8f8f8` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#ececec` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#1a1918` | Diagram border |
| diagram | `line` | `--pele-line` | `#1a1918` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#1a1918` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#6b655f` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#e40014` | Diagram accent |
| diagram | `radius` | `--pele-radius` | `4px` | Diagram corner radius |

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
colamd-themes from-design-md monotonomo.design.md -n monotonomo
```

