---
spec: colamd-design
specVersion: "2026-04"
name: "dashi-theme03-replica"
title: "Dashi Theme03 Replica"
description: "ColaMD theme Dashi Theme03 Replica"
tone: dark
accentTemperature: cool
colors:
  background: "#161513"
  text: "#f3f2ee"
  text-secondary: "#b8b6b0"
  text-muted: "#979590"
  border: "#474643"
  link: "#2742ec"
  code-bg: "#373634"
  code-block-bg: "#535250"
  code-block-text: "#ffffff"
  blockquote-border: "#2742ec"
  blockquote-bg: "#373634"
  table-header-bg: "#373634"
  selection-bg: "rgba(39, 66, 236, 0.18)"
  highlight-bg: "rgba(39, 66, 236, 0.18)"
typography:
  font-body: "\"Archivo\",\"Noto Sans SC\",\"PingFang SC\",system-ui,sans-serif"
  font-mono: "\"Space Mono\",\"IBM Plex Mono\",ui-monospace,SFMono-Regular,monospace"
  font-size: "16px"
spacing:
  column-width: "820px"
diagram:
  bg: "#535250"
  surface: "color-mix(in srgb, #ffffff 18%, #535250)"
  surface-alt: "color-mix(in srgb, #ffffff 28%, #535250)"
  border: "color-mix(in srgb, #ffffff 45%, #535250)"
  line: "#ffffff"
  fg: "#ffffff"
  muted: "color-mix(in srgb, #ffffff 70%, #535250)"
  accent: "#2742ec"
  radius: "0px"
---

# Dashi Theme03 Replica

ColaMD theme Dashi Theme03 Replica

## Overview

- **Theme id**: `dashi-theme03-replica`
- **Tone**: dark · accent temperature: cool · body typography: sans
- **Background / text / link**: `#161513` / `#f3f2ee` / `#2742ec`
- **Fonts**: body `"Archivo","Noto Sans SC","PingFang SC",system-ui,sans-serif` · mono `"Space Mono","IBM Plex Mono",ui-monospace,SFMono-Regular,monospace`
- **Metrics**: base size `16px` · column width `820px`

## Usage guidance

- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.
- Cool accent: technical documentation, product notes and engineering reports.
- Sans body stack: business and technical documents, UI-adjacent notes and slides.

## Token reference

All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:

| Section | DESIGN.md key | ColaMD variable | Value | Role |
|---|---|---|---|---|
| colors | `background` | `--bg-color` | `#161513` | Page background |
| colors | `text` | `--text-color` | `#f3f2ee` | Body text |
| colors | `text-secondary` | `--text-secondary` | `#b8b6b0` | Secondary text |
| colors | `text-muted` | `--text-muted` | `#979590` | Muted text |
| colors | `border` | `--border-color` | `#474643` | Borders and rules |
| colors | `link` | `--link-color` | `#2742ec` | Links and emphasis |
| colors | `code-bg` | `--code-bg` | `#373634` | Inline code background |
| colors | `code-block-bg` | `--code-block-bg` | `#535250` | Code block background |
| colors | `code-block-text` | `--code-block-text` | `#ffffff` | Code block text |
| colors | `blockquote-border` | `--blockquote-border` | `#2742ec` | Blockquote rule |
| colors | `blockquote-bg` | `--blockquote-bg` | `#373634` | Blockquote background |
| colors | `table-header-bg` | `--table-header-bg` | `#373634` | Table header background |
| colors | `selection-bg` | `--selection-bg` | `rgba(39, 66, 236, 0.18)` | Text selection |
| colors | `highlight-bg` | `--highlight-bg` | `rgba(39, 66, 236, 0.18)` | Highlight / mark |
| typography | `font-body` | `--font-body` | `"Archivo","Noto Sans SC","PingFang SC",system-ui,sans-serif` | Body font stack |
| typography | `font-mono` | `--font-mono` | `"Space Mono","IBM Plex Mono",ui-monospace,SFMono-Regular,monospace` | Monospace font stack |
| typography | `font-size` | `--editor-font-size` | `16px` | Base font size |
| spacing | `column-width` | `--editor-column-width` | `820px` | Editor column width |
| diagram | `bg` | `--pele-bg` | `#535250` | Diagram background |
| diagram | `surface` | `--pele-surface` | `color-mix(in srgb, #ffffff 18%, #535250)` | Diagram surface |
| diagram | `surface-alt` | `--pele-surface-alt` | `color-mix(in srgb, #ffffff 28%, #535250)` | Diagram alternate surface |
| diagram | `border` | `--pele-border` | `color-mix(in srgb, #ffffff 45%, #535250)` | Diagram border |
| diagram | `line` | `--pele-line` | `#ffffff` | Diagram connector line |
| diagram | `fg` | `--pele-fg` | `#ffffff` | Diagram foreground |
| diagram | `muted` | `--pele-muted` | `color-mix(in srgb, #ffffff 70%, #535250)` | Diagram muted text |
| diagram | `accent` | `--pele-accent` | `#2742ec` | Diagram accent |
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
colamd-themes from-design-md dashi-theme03-replica.design.md -n dashi-theme03-replica
```

