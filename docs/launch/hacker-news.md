# Hacker News — Show HN

## Submission

- **Title:** `Show HN: ColaMD Themes – 69 Markdown themes with HTML/PDF/16:9 slide export`
- **URL:** <https://github.com/byteuser1977/ColaMD-themes>
- **Post at:** 09:30–11:00 PT on a weekday (00:30–02:00 Beijing time).
  Avoid Friday and Saturday.

## First comment — post immediately after submitting

I built this because every Markdown tool either ships four themes, or asks you
to write CSS against a DOM that does not exist in the editor.

ColaMD renders Markdown as line-divs with `.cm-md-*` hooks — there is no `<h1>`
and no `<blockquote>` to select. A normal theme stylesheet silently does
nothing. So this repo defines a contract: a theme is validated against the
editor's real selectors, and against a set of paradigm rules (surface lightness,
accent contrast, hairline saturation, radius discipline) before it ships. All 69
themes pass.

Three parts:

- **Extraction** — `cthemes from-url "https://example.com"` reads a page's
  computed styles and emits a contract-valid theme. `.docx` and `.pdf` work too.
- **Export** — `cthemes export-pdf report.md --theme elegant`. Printing runs
  through Puppeteer on the *same HTML the preview renders*, so what you see is
  what prints — there is no second CSS implementation to drift.
- **Slides** — `---` separates pages; eleven layouts follow the upstream
  `slides.css` contract; output is a real 16:9 PDF (or a best-effort `.pptx`).

It also ships as a DSH plugin, so an agent can generate, validate and export a
theme without leaving the harness.

It does ~4.8k npm downloads a month and has about a dozen GitHub stars, which I
take as evidence that the npm audience and the GitHub audience are not the same
people.

The part I would redo differently is the paradigm-rule set — it started as a
lint and grew into a spec. Curious whether anyone else has hit that.
