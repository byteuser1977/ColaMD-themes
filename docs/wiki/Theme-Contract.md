[English](Theme-Contract) | [简体中文](Theme-Contract-zh)

# Theme Contract

A ColaMD theme is a CSS file consumed as `:root` custom properties by the 2.x renderer. The current anchor is **2.8.3**. Versions 2.8.0–2.8.3 share the same variable set: **27 live variables** (18 document variables + 9 Pele diagram variables) plus a fixed set of dead variables that the validator rejects.

## Structural rules

| Rule | Requirement |
|---|---|
| Root | Declare variables in `:root` only; `body.theme-*` blocks are ignored |
| Editor DOM | Style `#editor .cm-content` and `.cm-md-*` line classes; CodeMirror 6 has no `<h1>` or `<blockquote>` elements |
| Blockquote / code block | No vertical padding on `.cm-md-blockquote` or `.cm-md-codeblock`; each rendered line is its own div |
| Units | No `pt`; use `px`, `em`, or `rem` |
| Specificity | No `!important`, except `print-color-adjust` inside `@media print` |
| Export DOM | Style `.colamd-document` semantic tags, not `.cm-md-*` |
| Size | Generated CSS should stay at or below 300 lines |
| Fonts | Every font stack includes a CJK fallback and ends with a generic family |

## Live variables

### Document variables (18)

```css
--bg-color
--text-color
--text-secondary
--text-muted
--border-color
--link-color
--code-bg
--code-block-bg
--code-block-text
--blockquote-border
--blockquote-bg
--table-header-bg
--selection-bg
--highlight-bg
--font-body
--font-mono
--editor-font-size
--editor-column-width
```

### Diagram variables (9)

Pele renders Mermaid and diagram SVG with these variables. Defaults derive from `--code-block-bg`, `--code-block-text`, and `--link-color`.

```css
--pele-bg
--pele-fg
--pele-muted
--pele-line
--pele-surface
--pele-surface-alt
--pele-border
--pele-accent
--pele-radius
```

## Dead variables

These are rejected by the validator because the 2.x renderer never reads them:

```text
--surface-color        --surface-alt          --text-dim
--heading-color        --accent-*             --hr-color
--code-color           --code-block-color     --table-border
--scrollbar-thumb*     --mermaid-*            --radius-*
--content-width        --font-size-root       --font-scale-*
--line-height-*        --font-heading         --font-code
--font-mermaid         --font-size-mermaid
```

Mermaid `themeVariables` / `classDef` presets are also gone. Never write them in a theme.

## Minimal contract skeleton

```css
:root {
  /* 1. Design tokens */
  --bg-color: #fbfaf7;
  --text-color: #1f2328;
  --text-secondary: #4b5563;
  --text-muted: #6b7280;
  --border-color: #e5e7eb;
  --link-color: #1d4ed8;
  --code-bg: #f3f4f6;
  --code-block-bg: #1f2937;
  --code-block-text: #f9fafb;
  --blockquote-border: #d1d5db;
  --blockquote-bg: #f9fafb;
  --table-header-bg: #f3f4f6;
  --selection-bg: #dbeafe;
  --highlight-bg: #fef3c7;
  --font-body: "Source Sans 3", "Noto Sans SC", "PingFang SC", sans-serif;
  --font-mono: "JetBrains Mono", "Noto Sans Mono CJK SC", monospace;
  --editor-font-size: 16px;
  --editor-column-width: 46rem;

  /* 2. Diagram tokens */
  --pele-bg: var(--code-block-bg);
  --pele-fg: var(--code-block-text);
  --pele-muted: color-mix(in srgb, var(--code-block-text) 70%, var(--code-block-bg));
  --pele-line: color-mix(in srgb, var(--code-block-text) 45%, var(--code-block-bg));
  --pele-surface: color-mix(in srgb, var(--code-block-text) 14%, var(--code-block-bg));
  --pele-surface-alt: color-mix(in srgb, var(--code-block-text) 24%, var(--code-block-bg));
  --pele-border: color-mix(in srgb, var(--code-block-text) 40%, var(--code-block-bg));
  --pele-accent: var(--link-color);
  --pele-radius: 4px;
}
```

## Slide tokens (`--slide-*`)

Slide tokens are a parallel family consumed only by the presenting and print-slide scopes. The 2.8.3 inventory is **31 tokens**:

```text
--slide-serif                     --slide-mono
--slide-title-font                --slide-title-size
--slide-title-weight              --slide-subhead-weight
--slide-title-tracking            --slide-title-line-height
--slide-cover-title-size          --slide-cover-title-line-height
--slide-cover-title-tracking      --slide-section-title-size
--slide-closing-title-size        --slide-lead-size
--slide-kicker-size               --slide-kicker-tracking
--slide-kicker-transform          --slide-chrome-opacity
--slide-chrome-transform          --slide-kpi-number-size
--slide-quote-size                --slide-page-pad-x
--slide-page-top-pad              --slide-body-size
--slide-chrome-pad-y              --slide-chrome-logo-h
--slide-foot-pad-y                --slide-img-max-h
--slide-figure-max-h              --slide-cover-text-align
--slide-cover-lead-inline
```

The viewport-derived tokens are pinned to fixed pixels on the 1920×1080 export paper: `--slide-page-pad-x`, `--slide-body-size`, `--slide-kicker-size`, `--slide-chrome-pad-y`, `--slide-chrome-logo-h`, `--slide-foot-pad-y`, `--slide-img-max-h`, `--slide-figure-max-h`. Theme overrides of these tokens apply in the presenting view only.

### Slide rule IDs

| Rule | Level | Requirement |
|---|---|---|
| SLIDE-01 | SHOULD | Use known `--slide-*` tokens only |
| SLIDE-02 | MUST_NOT | `.cm-md-page-*`, `.cm-md-slide-*`, `.slide-chrome`, `.slide-foot`, `.slide-ghost` rules must be scoped under `body.presenting` or `body.slides-printing` |
| SLIDE-03 | SHOULD | Title font stack contains a CJK family and ends with a generic family |

### CJK title fallback convention

When authoring a theme, a `--slide-title-font` stack ending in `serif` may insert `var(--font-body)` before the first CJK serif family:

```css
--slide-title-font: "DM Serif Display", var(--font-body, sans-serif), "Noto Serif SC", "Songti SC", Georgia, serif;
```

Latin titles keep the display font; Chinese titles follow the document body font. Themes whose CJK serif family is already first in the stack stay unchanged. This is an authoring convention only: current CLI export and DSH preview preserve the declared stack without inserting `var(--font-body)`.

## Validation and waivers

```bash
cthemes validate themes/my-theme.css
```

The validator checks:

- the live / dead variable sets and CSS structure (`CSS-*`);
- WCAG contrast rules (`CR-*`);
- paradigm rules for saturation, luminance, neutrality, and typography (`SL-*`, `NT-*`, `HR-*`, `BD-*`, `MP-*`, `FP-*`, `FS-*`, `SH-*`);
- slide token and selector rules (`SLIDE-*`);
- platform compatibility and slide-layout support.

Deliberate design-identity deviations can be declared in the file header:

```css
/* colamd-allow: SL-01, CR-04 */
```

Only `SL-*`, `CR-*`, and `NT-*` identity families are waivable. `CSS-*`, `SLIDE-*`, and `SLIDES-*` rules can never be waived. Waived items still appear under `waived` in `--json` output. Never waive a real contrast problem; darken the text instead.

## Platform compatibility

- Recommended renderer: `@bytechain.cn/colamd@^2.8.3`. The compatibility layer accepts renderer versions 2.8.0–2.8.3 and treats 2.8.3 as the contract anchor.
- `validate` reports the installed version, whether `themes/contract.json` matches the anchor, and whether slide layouts are supported.
- On drift, the report lists missing live variables. Pin `@bytechain.cn/colamd@^2.8.3` or check the platform changelog.
- The renderer API is probed at export: `applyTheme`, `setMarkdown`, `ensureAllPluginsRendered`, `buildExportHTML`.

---

**Related:** [Theme Development](Theme-Development) · [Themes and Color Systems](Themes-and-Color-Systems) · [Troubleshooting](Troubleshooting)
