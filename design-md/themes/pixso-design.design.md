---
spec: colamd-design
specVersion: "2026-04"
name: "pixso-design"
title: "Pixso Design"
description: "纯净白底 + 靛蓝/紫渐变点缀；无衬线、卡片化留白、渐变表头"
tone: light
accentTemperature: cool
colors:
  background: "#f4f4f5"
  text: "#2b3440"
  text-secondary: "#4b5563"
  text-muted: "#656e7a"
  border: "#d6d6d8"
  link: "#4f46e5"
  code-bg: "#efeff1"
  code-block-bg: "#1e2235"
  code-block-text: "#e4e7ed"
  blockquote-border: "#4f46e5"
  blockquote-bg: "#f8f9ff"
  table-header-bg: "#4338ca"
  selection-bg: "rgba(79, 70, 229, 0.18)"
  highlight-bg: "linear-gradient(120deg, rgba(79, 70, 229, 0.14) 0%, rgba(139, 92, 246, 0.14) 100%)"
typography:
  font-body: "\"Inter\", \"SF Pro Display\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Noto Sans SC\", \"PingFang SC\", \"Microsoft YaHei\", sans-serif"
  font-mono: "\"JetBrains Mono\", \"Fira Code\", \"SF Mono\", Menlo, Consolas, monospace"
  font-size: "16px"
spacing:
  column-width: "800px"
diagram:
  bg: "#f4f4f5"
  surface: "#e9eafc"
  surface-alt: "#ddd6fe"
  border: "#4338ca"
  line: "#4f46e5"
  fg: "#1e1b4b"
  muted: "#656e7a"
  accent: "#4f46e5"
  radius: "10px"
---

# Pixso Design

纯净白底 + 靛蓝/紫渐变点缀；无衬线、卡片化留白、渐变表头

## Overview

- **Theme id**: `pixso-design`
- **Tone**: light · accent temperature: cool · body typography: sans
- **Background / text / link**: `#f4f4f5` / `#2b3440` / `#4f46e5`
- **Fonts**: body `"Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif` · mono `"JetBrains Mono", "Fira Code", "SF Mono", Menlo, Consolas, monospace`
- **Metrics**: base size `16px` · column width `800px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#f4f4f5` | Page background |
| colors | `text` | `--text-color` | `#2b3440` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#4b5563` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#656e7a` | Muted text |
| colors | `border` | `--border-color` | `#d6d6d8` | Borders and rules |
| colors | `link` | `--link-color` | `#4f46e5` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#efeff1` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#1e2235` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#e4e7ed` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#4f46e5` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#f8f9ff` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#4338ca` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(79, 70, 229, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `linear-gradient(120deg, rgba(79, 70, 229, 0.14) 0%, rgba(139, 92, 246, 0.14) 100%)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"JetBrains Mono", "Fira Code", "SF Mono", Menlo, Consolas, monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `800px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#f4f4f5` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#e9eafc` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#ddd6fe` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#4338ca` | Diagram border |
| diagram | `line` | `--pele-line` | `#4f46e5` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#1e1b4b` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#656e7a` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#4f46e5` | Diagram accent |
| diagram | `radius` | `--pele-radius` | `10px` | Diagram corner radius |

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
colamd-themes from-design-md pixso-design.design.md -n pixso-design
```

