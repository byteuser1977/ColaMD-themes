[English](Slides-and-PPT) | [简体中文](Slides-and-PPT-zh)

# Slides and PPT

ColaMD 2.7.13+ introduced a slide-deck layout system, and 2.8.0 realigned slide export with the presenting view. A deck is plain Markdown: pages split on `---`, and each page may open with a directive comment.

## Deck format

```markdown
<!-- deck
logo: ./assets/logo.png
brand: Your Brand
title: Quarterly Report
meta: 2026.11 · Review
-->

<!-- slide: cover
kicker: Executive Summary
-->

# Quarterly Report

A one-line lead paragraph becomes the page intro.

<!-- slide: kpi
label: Core Metrics
chapter: Act I · Data
-->

## Key Metrics

- **42%** growth in active users
- **3.2x** faster export pipeline
- **99.9%** render success rate
```

Rules:

- The deck block sets chrome (`logo`, `brand`, `title`, `meta`) once at the top.
- Put the first page content directly after the deck block. Do not add `---`, or the block becomes a blank first sheet.
- A page header block is **page-start only**: it must appear before the first real content on that page.
- The first line of a page block is the layout name, matching `[a-z][a-z0-9-]*`.
- Page fields are limited to `kicker`, `label`, and `chapter`.
- A single-line `<!-- slide: cover -->` and the legacy `<!-- slide-kicker: ... -->` form are supported.
- Deck metadata also supports single-line directives such as `<!-- deck-brand: ... -->`, `<!-- deck-title: ... -->`, `<!-- deck-meta: ... -->`, and `<!-- deck-logo: ... -->`.

## Page roles

| Element | Role |
|---|---|
| First heading (`h1` or `h2`, equal weight) | Page title |
| First paragraph after the heading | Lead paragraph |
| Paragraph immediately before the heading | Fallback kicker |

## Inline page styling

```markdown
<!-- slide-css h1 { letter-spacing: -0.02em; } -->

<!-- slide-js document.querySelectorAll('.cm-md-page-title') -->
```

- `slide-css` is whitelist-cleaned. It rejects `position: absolute/fixed`, `z-index`, and pseudo-protocol URLs.
- `slide-js` runs in the presenting sandbox; it is not executed during export.

## The 15 layouts

| Layout | Content contract |
|---|---|
| `cover` | First page: `h1` title, `h2` subtitle, first paragraph lead |
| `section` | One short title plus one sentence, large whitespace |
| `chapter` | Chapter divider: `#` title, centered on a full page (2.8.3) |
| `statement` | Large-type claim: one `##` sentence, wider measure, tighter leading (2.8.3) |
| `agenda` | Ordered list of 3–6 items: `**chapter name** description` |
| `kpi` | Unordered list of 2–6 items: `**number + unit** description` |
| `stat` | Single unordered item: `**value** description`; centered, accent-colored number (2.8.3) |
| `timeline` | List of 3–6 dated items: `**2019** event` |
| `steps` | Ordered list of 3–5 items: `**step name** description` |
| `matrix` | Unordered list of 3–8 items: `**name** description` |
| `two-col` | Two `h2` blocks side by side (left argument / right evidence) |
| `table` | One full-page Markdown table; styled header and zebra rows (2.8.3) |
| `figure` | Image, Mermaid, or table as the main body |
| `quote` | Blockquote as the main body; the next line can be an attribution |
| `closing` | Final action list of 2–8 items |

An undeclared layout falls back to the default article layout. Unknown layout names degrade harmlessly.

## Commands

```bash
# One-shot: deck Markdown + validation + 16:9 PDF + PDF checks
cthemes ppt report.md
cthemes ppt report.md -t elegant -d out/ --deck-brand "Brand" --deck-title "Annual Report" --deck-meta "2026.11"

# Deck Markdown only
cthemes ppt report.md --md-only

# Step by step
cthemes to-slides report.md -o report.slides.md
cthemes export-slides report.slides.md -t elegant -o report.slides.pdf
cthemes check-pdf report.slides.pdf -d report.slides.md
```

`ppt` is the recommended path. It validates the directive and content contracts, exports the PDF, and runs PDF-01…06 internally.

## Structural fast path vs. condensed workflow

`to-slides` and `ppt` are a **structural fast path**: they paginate, infer layouts, and copy source blocks verbatim. They are suitable for short documents.

For long documents, use the **top-down condensed workflow** (总到分): summarize first, plan, review, then generate once.

### Phase 1 — Summarize

Read the source and produce:

- a 2–3 sentence global conclusion;
- a narrative arc: Hook / Context / Core / Shift / Takeaway;
- a chapter split and page budget.

Capacity estimate: at most 14 lines per page and 46 characters per line.

### Phase 2 — Plan

Write `<name>.plan.md` next to the source:

```markdown
# Deck Plan — <title>
- source: report.md · pages: 14 · theme: elegant · date: 2026-11-22
- Summary: <2-3 sentences: conclusion + narrative arc>
- Chapters: A Opening (1-2) B ... (3-7) C ... (8-12) D Closing (13-14)

| Page | Layout | Chapter / kicker | Purpose | Effective content | Why this layout |
|---|---|---|---|---|---|
| 1 | cover | — | Set the tone | h1 title / h2 subtitle / one-line lead | Cover contract |
| 2 | agenda | A · Opening | Roadmap | 4 chapters as `**name** one line` | Ordered 4 items ∈ 3-6 |
| ... | ... | ... | ... | ... | ... |

Capacity check: estimated lines ≤ 14, line width ≤ 46 characters; item counts match the layout contract.
Cut list: drop <background / transitions / repeated details>; keep <conclusions / data / evidence / quotes / actions>.
```

Condensing rules:

- Drop background setup, transitions, hedging, and examples without numbers or conclusions.
- Keep conclusions, data, evidence, direct quotes, decisions, and action items.
- When over capacity, cut copy or split the page (`label: Title (continued)`). Never shrink the font.

Layout choice by content shape:

| Content shape | Layout |
|---|---|
| Numbers | `kpi` or single `stat` |
| Dates | `timeline` |
| Ordered sequence | `agenda` or `steps` |
| Parallel bullets | `matrix` |
| Two `h2` blocks | `two-col` |
| Image or Mermaid | `figure` |
| Full-page table | `table` |
| Quote | `quote` |
| Final actions | `closing` |
| Short title plus one sentence | `section` |
| `#` divider | `chapter` |
| Single `##` statement | `statement` |

`chapter` is a stable cross-page column label; `kicker` is a page-unique hook. Do not translate one into the other.

Rhythm: avoid three consecutive pages with the same layout; insert a `section` breathing page every 3–4 pages; open with `cover` and close with `closing`.

### Review gate

The user confirms the plan before generation. Edits to the plan become the generation input.

### Phase 3 — Generate once

Write `<name>.slides.md` from the approved plan, then run the fixed sequence:

```bash
npx tsx src/cli.ts validate <name>.slides.md --json
npx tsx src/cli.ts export-slides <name>.slides.md -t <theme> --json
```

Patch only the reported lines. Never regenerate the whole deck. Do not run `ppt` or `to-slides` on a hand-written deck: it already has a deck block and per-page directives, and re-running would add a conflicting block.

## Deck validation (`SLIDES-*`)

| Rule | Level | Requirement |
|---|---|---|
| SLIDES-01 | MUST_NOT | Page header appears after page content |
| SLIDES-02 | MUST_NOT | Layout name does not match `[a-z][a-z0-9-]*` |
| SLIDES-03 | SHOULD | Unknown layout name (harmless) |
| SLIDES-04 | MUST_NOT | Page key outside `kicker` / `label` / `chapter` |
| SLIDES-05 | MUST_NOT | Deck key outside `logo` / `brand` / `title` / `meta` |
| SLIDES-06 | MUST_NOT | `slide-css` uses `position: absolute/fixed`, `z-index`, or a pseudo-protocol URL |
| SLIDES-07 | SHOULD | Layout/content mismatch: item count outside contract, missing `**row title**`, kpi without a number, timeline without a date, or figure/quote/two-col missing its body |
| SLIDES-08 | SHOULD | Estimated over-capacity page may spill onto a second sheet |

```bash
cthemes validate report.slides.md
```

## PDF checks (`PDF-01…06`)

Run automatically after `export-pdf` and `export-slides`, or manually:

```bash
cthemes check-pdf out.pdf
cthemes check-pdf out.pdf -d deck.md
```

| Rule | Level | Requirement |
|---|---|---|
| PDF-01 | MUST | PDF parses through pdf-parse; at least one page |
| PDF-02 | MUST | Uniform page size; slides must be 16:9 at 1440×810pt |
| PDF-03 | MUST | Slide pages equal deck pages when a deck is supplied |
| PDF-04 | SHOULD | No blank page (extracted text under 5 characters) |
| PDF-05 | SHOULD | Deck chrome title appears in the extracted text |
| PDF-06 | SHOULD | No literal `<!-- deck` in page text (usually a BOM or non-UTF-8 source) |

MUST violations make the command exit with code 1.

## Design scale and overflow

- Slide export uses a **1920×1080 design space** (20×11.25in at 96 dpi).
- The PDF paper is **1440×810pt**.
- Body text is pinned at **25.92px**.
- A page taller than the sheet is scaled back by a whole-page `zoom` in the platform, not by CLI font tuning.
- PDF page count therefore equals deck page count.

Do not add the old export-only calibration block (1280×720 at 24px divided by 36); under 2.8.0 it causes double shrinking.

## Slide styling

- `--slide-*` tokens are a parallel family; the 2.8.5 inventory is 31 tokens. See [Theme Contract](Theme-Contract).
- Theme rules for slide DOM must be scoped under `body.presenting` or `body.slides-printing`.
- As an authoring convention, a `--slide-title-font` stack ending in `serif` may insert `var(--font-body)` before the first CJK serif family. Current CLI export and DSH preview preserve the declared stack without inserting it.

## Inline icons (`:icon-<collection>:<name>:`)

- Write `:icon-mdi:rocket-launch:`, `:icon-material-symbols:home:`, or `:icon-lucide:zap:` in slide text to render inline SVG icons from Iconify.
- Icons are colored by `--slide-icon-color` (a ColaMD-themes extension token defaulting to `var(--link-color)`, on top of the 31 upstream `--slide-*` tokens) and sized to `1em`.
- SVGs are cached under `~/.colamd-themes/icons/`; use `--icon-cache <dir>` to change the location and `--offline` to forbid network fetches. Unknown icons (`404`) and malformed names stay literal text; an offline cache miss aborts cleanly without writing a partial PDF.

---

**Related:** [Exporting](Exporting) · [Theme Contract](Theme-Contract) · [CLI Reference](CLI-Reference)
