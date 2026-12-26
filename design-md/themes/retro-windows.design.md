---
spec: colamd-design
specVersion: "2026-04"
name: "retro-windows"
title: "Retro Windows"
description: "视觉身份：1920 桌面（#808080）+ 居中 1200px 窗口（面 #D4D0C8 / 2px 白黑斜面 /"
tone: light
accentTemperature: cool
colors:
  background: "#d4d0c8"
  text: "#222222"
  text-secondary: "#4a4a4a"
  text-muted: "#4f4f4f"
  border: "#808080"
  link: "#000080"
  code-bg: "#c0c0c0"
  code-block-bg: "#ffffff"
  code-block-text: "#222222"
  blockquote-border: "#404040"
  blockquote-bg: "#ffffff"
  table-header-bg: "#c0c0c0"
  selection-bg: "rgba(0, 0, 128, 0.25)"
  highlight-bg: "rgba(0, 0, 128, 0.12)"
typography:
  font-body: "\"MS Sans Serif\", \"Segoe UI\", Tahoma, \"Noto Sans SC\", sans-serif"
  font-mono: "\"VT323\", \"Noto Sans Mono CJK SC\", monospace"
  font-size: "16px"
spacing:
  column-width: "860px"
diagram:
  bg: "#ffffff"
  surface: "color-mix(in srgb, #222222 16%, #ffffff)"
  surface-alt: "color-mix(in srgb, #222222 28%, #ffffff)"
  border: "color-mix(in srgb, #222222 50%, #ffffff)"
  line: "#222222"
  fg: "#222222"
  muted: "color-mix(in srgb, #222222 72%, #ffffff)"
  accent: "#000080"
  radius: "0px"
---

# Retro Windows

视觉身份：1920 桌面（#808080）+ 居中 1200px 窗口（面 #D4D0C8 / 2px 白黑斜面 /

## Overview

- **Theme id**: `retro-windows`
- **Tone**: light · accent temperature: cool · body typography: sans
- **Background / text / link**: `#d4d0c8` / `#222222` / `#000080`
- **Fonts**: body `"MS Sans Serif", "Segoe UI", Tahoma, "Noto Sans SC", sans-serif` · mono `"VT323", "Noto Sans Mono CJK SC", monospace`
- **Metrics**: base size `16px` · column width `860px`

## Usage guidance

- Light surface: suited to documents, reports, academic papers and print exports.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#d4d0c8` | Page background |
| colors | `text` | `--text-color` | `#222222` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#4a4a4a` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#4f4f4f` | Muted text |
| colors | `border` | `--border-color` | `#808080` | Borders and rules |
| colors | `link` | `--link-color` | `#000080` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#c0c0c0` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#ffffff` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#222222` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#404040` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#ffffff` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#c0c0c0` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(0, 0, 128, 0.25)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(0, 0, 128, 0.12)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"MS Sans Serif", "Segoe UI", Tahoma, "Noto Sans SC", sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"VT323", "Noto Sans Mono CJK SC", monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `860px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#ffffff` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #222222 16%, #ffffff)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #222222 28%, #ffffff)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #222222 50%, #ffffff)` | Diagram border |
| diagram | `line` | `--pele-line` | `#222222` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#222222` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #222222 72%, #ffffff)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#000080` | Diagram accent |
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
colamd-themes from-design-md retro-windows.design.md -n retro-windows
```

