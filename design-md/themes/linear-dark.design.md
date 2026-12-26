---
spec: colamd-design
specVersion: "2026-04"
name: "linear-dark"
title: "Linear Dark"
description: "深色产品文档：近黑底 / 靛蓝强调 / hairline 边框 / 轻微负字距"
tone: dark
accentTemperature: cool
colors:
  background: "#010101"
  text: "#f5f8fd"
  text-secondary: "#d0d6e0"
  text-muted: "#8a8f98"
  border: "#242424"
  link: "#6e79dd"
  code-bg: "#100f0f"
  code-block-bg: "#151414"
  code-block-text: "#f5f8fd"
  blockquote-border: "#6e79dd"
  blockquote-bg: "#100f0f"
  table-header-bg: "#151414"
  selection-bg: "rgba(94, 106, 210, 0.32)"
  highlight-bg: "rgba(94, 106, 210, 0.24)"
typography:
  font-body: "\"Inter\", \"Noto Sans SC\", \"PingFang SC\", \"Microsoft YaHei\", system-ui, -apple-system, \"Segoe UI\", sans-serif"
  font-mono: "\"SFMono-Regular\", Consolas, \"Liberation Mono\", Menlo, \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "800px"
diagram:
  bg: "#151414"
  surface: "#100f0f"
  surface-alt: "#151414"
  border: "#34343a"
  line: "#d0d6e0"
  fg: "#f5f8fd"
  muted: "#8a8f98"
  accent: "#6e79dd"
  radius: "6px"
---

# Linear Dark

深色产品文档：近黑底 / 靛蓝强调 / hairline 边框 / 轻微负字距

## Overview

- **Theme id**: `linear-dark`
- **Tone**: dark · accent temperature: cool · body typography: sans
- **Background / text / link**: `#010101` / `#f5f8fd` / `#6e79dd`
- **Fonts**: body `"Inter", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, "Segoe UI", sans-serif` · mono `"SFMono-Regular", Consolas, "Liberation Mono", Menlo, "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `800px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#010101` | Page background |
| colors | `text` | `--text-color` | `#f5f8fd` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#d0d6e0` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#8a8f98` | Muted text |
| colors | `border` | `--border-color` | `#242424` | Borders and rules |
| colors | `link` | `--link-color` | `#6e79dd` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#100f0f` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#151414` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#f5f8fd` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#6e79dd` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#100f0f` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#151414` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(94, 106, 210, 0.32)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(94, 106, 210, 0.24)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Inter", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, "Segoe UI", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"SFMono-Regular", Consolas, "Liberation Mono", Menlo, "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `800px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#151414` | Diagram background |
| diagram | `surface` | `--pele-surface` | `#100f0f` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `#151414` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `#34343a` | Diagram border |
| diagram | `line` | `--pele-line` | `#d0d6e0` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#f5f8fd` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `#8a8f98` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#6e79dd` | Diagram accent |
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
colamd-themes from-design-md linear-dark.design.md -n linear-dark
```

