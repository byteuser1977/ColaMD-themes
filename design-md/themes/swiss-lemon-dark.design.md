---
spec: colamd-design
specVersion: "2026-04"
name: "swiss-lemon-dark"
title: "Swiss Lemon Dark"
description: "瑞士国际主义 · 柠檬黄 · 深色"
tone: dark
accentTemperature: warm
colors:
  background: "#0a0a0a"
  text: "#fafaf8"
  text-secondary: "#c6c6bf"
  text-muted: "#8c8c86"
  border: "#2b2b29"
  link: "#FFD500"
  code-bg: "#171716"
  code-block-bg: "#161615"
  code-block-text: "#f0f0ee"
  blockquote-border: "#FFD500"
  blockquote-bg: "#171716"
  table-header-bg: "transparent"
  selection-bg: "rgba(255, 213, 0, 0.30)"
  highlight-bg: "rgba(255, 213, 0, 0.28)"
typography:
  font-body: "\"Inter\", \"Helvetica Neue\", \"Helvetica\", \"Arial\", \"Segoe UI Variable\", \"Segoe UI\", system-ui, -apple-system, \"PingFang SC\", \"Hiragino Sans GB\", \"Source Han Sans SC\", \"Noto Sans SC\", \"Microsoft YaHei UI\", \"Microsoft YaHei\", \"微软雅黑\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"IBM Plex Mono\", \"SF Mono\", \"Cascadia Code\", \"Consolas\", \"Courier New\", ui-monospace, monospace"
  font-size: "16px"
spacing:
  column-width: "780px"
diagram:
  bg: "#161615"
  surface: "#0a0a0a"
  surface-alt: "#1c1c1a"
  border: "#FFD500"
  line: "#FFD500"
  fg: "#fafaf8"
  muted: "#8c8c86"
  accent: "#FFD500"
  radius: "0px"
---

# Swiss Lemon Dark

瑞士国际主义 · 柠檬黄 · 深色

## Overview

- **Theme id**: `swiss-lemon-dark`
- **Tone**: dark · accent temperature: warm · body typography: sans
- **Background / text / link**: `#0a0a0a` / `#fafaf8` / `#FFD500`
- **Fonts**: body `"Inter", "Helvetica Neue", "Helvetica", "Arial", "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Source Han Sans SC", "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", "微软雅黑", sans-serif` · mono `"JetBrains Mono", "IBM Plex Mono", "SF Mono", "Cascadia Code", "Consolas", "Courier New", ui-monospace, monospace`
- **Metrics**: base size `16px` · column width `780px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Warm accent: editorial, print-like and narrative documents.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#0a0a0a` | Page background |
| colors | `text` | `--text-color` | `#fafaf8` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#c6c6bf` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#8c8c86` | Muted text |
| colors | `border` | `--border-color` | `#2b2b29` | Borders and rules |
| colors | `link` | `--link-color` | `#FFD500` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#171716` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#161615` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#f0f0ee` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#FFD500` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#171716` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `transparent` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(255, 213, 0, 0.30)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(255, 213, 0, 0.28)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Inter", "Helvetica Neue", "Helvetica", "Arial", "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Source Han Sans SC", "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", "微软雅黑", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "IBM Plex Mono", "SF Mono", "Cascadia Code", "Consolas", "Courier New", ui-monospace, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `780px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#161615` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#0a0a0a` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#1c1c1a` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#FFD500` | Diagram border |
| diagram | `line` | `--pele-line` | `#FFD500` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#fafaf8` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#8c8c86` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#FFD500` | Diagram accent |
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
colamd-themes from-design-md swiss-lemon-dark.design.md -n swiss-lemon-dark
```

