# Reddit

## Where

| Subreddit | Angle | Fit |
|-----------|-------|-----|
| r/node | the tooling/CLI angle | good — Node, Puppeteer, zero-dep OOXML writer |
| r/markdown | the theme + export angle | good — direct topic match, small but on-target |
| r/selfhosted | running it locally, no cloud | fair — only if you emphasise offline |
| r/InternetIsBeautiful | no | wrong fit, will be removed |

Do **not** post to r/SideProject or similar "share your project" subs first —
they convert poorly and burn the one-post-per-community budget.

## r/node

**Title:** I built a Markdown theme toolkit that validates CSS against the
editor's real DOM — 69 themes, PDF and 16:9 slide export

**Body:**

Most Markdown theming assumes you can write `h1 { ... }`. ColaMD's editor
renders each line as a div with a `.cm-md-*` class, so ordinary selectors
quietly match nothing.

I ended up defining a contract instead: a theme must select the editor's actual
hooks, and pass rules on surface lightness, accent contrast and hairline
saturation. Then a validator enforces it — `cthemes validate` — and all 69
themes in the repo pass.

What's in it:

- `cthemes from-url <url>` — extract a theme from a live page's computed styles
  (also `.docx` and `.pdf`)
- `cthemes export-pdf report.md --theme elegant` — prints through Puppeteer
  using the exact HTML the preview renders, so there's no second stylesheet to
  drift
- slide mode: `---` page breaks, fifteen layouts, real 16:9 PDF out
- zero-dependency OOXML writer for `.docx` / `.pptx` (STORE zip, CRC32, fixed
  timestamps → reproducible output)

MIT, ~5.8k npm downloads a month.

Repo: https://github.com/byteuser1977/ColaMD-themes

## r/markdown

**Title:** 69 Markdown themes with a validator, plus HTML / PDF / 16:9 slide
export

**Body:**

Sharing a toolkit I maintain. The interesting bit is the validation step: the
target editor doesn't use element selectors, so a theme is checked against the
editor's real class hooks and a handful of contrast/spacing rules before it
ships. That's what let me ship 69 themes without them quietly breaking.

```bash
npm i -g @bytechain.cn/colamd-themes
cthemes from-url "https://example.com" --name my-theme
cthemes export-pdf report.md --theme elegant -o report.pdf
```

Repo: https://github.com/byteuser1977/ColaMD-themes

## Reply prep — likely questions

- **"Why not just use an existing Markdown CSS?"** — because the editor DOM is
  line-based; element selectors match nothing. The contract is the point.
- **"How is this different from Marp / Slidev?"** — those are slide-first with
  their own syntax. This keeps `---` as a plain Markdown rule and reuses the
  upstream `slides.css` contract; document export is the other half.
- **"Does it phone home?"** — no. Everything is local; export shells out to a
  local Chromium via Puppeteer.
