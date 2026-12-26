---
spec: colamd-design
specVersion: "2026-04"
name: "stripe-fintech"
title: "Stripe Fintech"
description: "浅色金融科技文档：Stripe 紫 / 深海军蓝标题 / 细边框与单层轻阴影"
tone: light
accentTemperature: cool
colors:
  background: "#ffffff"
  text: "#425466"
  text-secondary: "#425466"
  text-muted: "#6b7c8d"
  border: "#e2e2e2"
  link: "#635bff"
  code-bg: "#f9f8f8"
  code-block-bg: "#f2f1f1"
  code-block-text: "#0a2540"
  blockquote-border: "#635bff"
  blockquote-bg: "#f9f8f8"
  table-header-bg: "#f9f8f8"
  selection-bg: "rgba(99, 91, 255, 0.16)"
  highlight-bg: "rgba(99, 91, 255, 0.18)"
typography:
  font-body: "\"Inter\", \"Noto Sans SC\", \"PingFang SC\", \"Microsoft YaHei\", system-ui, -apple-system, \"Segoe UI\", sans-serif"
  font-mono: "\"SFMono-Regular\", Consolas, \"Liberation Mono\", Menlo, \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "760px"
diagram:
  bg: "#f2f1f1"
  surface: "#ffffff"
  surface-alt: "#f9f8f8"
  border: "#cbd5e1"
  line: "#425466"
  fg: "#0a2540"
  muted: "#6b7c8d"
  accent: "#635bff"
  radius: "6px"
---

# Stripe Fintech

浅色金融科技文档：Stripe 紫 / 深海军蓝标题 / 细边框与单层轻阴影

## Overview

- **Theme id**: `stripe-fintech`
- **Tone**: light · accent temperature: cool · body typography: sans
- **Background / text / link**: `#ffffff` / `#425466` / `#635bff`
- **Fonts**: body `"Inter", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, "Segoe UI", sans-serif` · mono `"SFMono-Regular", Consolas, "Liberation Mono", Menlo, "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `760px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#ffffff` | Page background |
| colors | `text` | `--text-color` | `#425466` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#425466` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#6b7c8d` | Muted text |
| colors | `border` | `--border-color` | `#e2e2e2` | Borders and rules |
| colors | `link` | `--link-color` | `#635bff` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#f9f8f8` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#f2f1f1` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#0a2540` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#635bff` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#f9f8f8` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#f9f8f8` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(99, 91, 255, 0.16)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(99, 91, 255, 0.18)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Inter", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, "Segoe UI", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"SFMono-Regular", Consolas, "Liberation Mono", Menlo, "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `760px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#f2f1f1` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#ffffff` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#f9f8f8` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#cbd5e1` | Diagram border |
| diagram | `line` | `--pele-line` | `#425466` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#0a2540` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#6b7c8d` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#635bff` | Diagram accent |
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
colamd-themes from-design-md stripe-fintech.design.md -n stripe-fintech
```

