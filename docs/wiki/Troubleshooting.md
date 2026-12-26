[English](Troubleshooting) | [简体中文](Troubleshooting-zh)

# Troubleshooting

Start with the structured result: use `--json` on commands that support it (export, `ppt`, `validate`, `check-pdf`) and read `ok`, `issues`, and the exit code. Extraction commands print a one-line failure summary instead.

## Exit codes

| Code | Meaning | First check |
|---|---|---|
| `0` | Success | — |
| `1` | Contract / validation failure or input not found | Read the `[RULE]` lines and confirm the input path |
| `2` | Theme resolution failure | `cthemes list`, then check the theme name or `.css` path |
| `3` | Render failure | Chromium, renderer API, or malformed Markdown |
| `4` | Invalid input | File extension, size, or CLI arguments |
| `99` | Unexpected error | Re-run with `--verbose` and file an issue |

## Diagnostics

```bash
cthemes validate themes/my-theme.css --json
cthemes validate themes/my-theme.design.md --json
cthemes validate report.slides.md --json
cthemes check-pdf output.pdf -d deck.md
cthemes list
node --version
npm ls @bytechain.cn/colamd
```

## Theme validation failures

| Rule family | Typical cause | Fix |
|---|---|---|
| `CSS-*` | Dead variable, dead selector, `pt` unit, `!important`, vertical padding on quote/code block | Move declarations to `:root`; use live variables; convert to px/em/rem; remove vertical padding |
| `CR-*` | Text/background contrast below threshold | Darken text; do not waive real contrast issues |
| `SL-*` / `NT-*` / `HR-*` | Saturation, luminance, neutrality, or hierarchy deviation | Adjust the palette; if it is an intentional identity choice, document and declare `colamd-allow` |
| `SLIDE-*` | Unknown slide token; unscoped slide selector; title stack missing CJK or generic family | Use known tokens; scope under `body.presenting` / `body.slides-printing`; fix the font stack |

## DESIGN.md validation failures

| Rule | Fix |
|---|---|
| DESIGN-01 | Add YAML frontmatter (`--- … ---`) with a `colors` section containing `background` and `text` |
| DESIGN-02 | Remove `!important`, declaration-breaking characters, `url()` or `javascript:` from token values |
| DESIGN-03 | Fill in the missing live variables; the import still works with ColaMD defaults, but a complete DESIGN.md is required for lossless round-trips |
| DESIGN-04 | Replace `pt` with `px` / `em` / `rem` |
| DESIGN-05 | Add a CJK family (for example `"Noto Sans SC"`) and end the stack with `serif` / `sans-serif` / `monospace` |

External extraction (`from-url` / `from-html` / `from-docx` / `from-pdf`) aborts before writing CSS when its generated `<name>.design.md` fails `DESIGN-01` / `DESIGN-02` / `DESIGN-04`; inspect the sibling DESIGN.md with `cthemes validate <file.design.md>`.

## Deck validation failures

| Rule | Fix |
|---|---|
| SLIDES-01 | Move the `<!-- slide: ... -->` block above the first content line |
| SLIDES-02 | Use a layout name matching `[a-z][a-z0-9-]*` |
| SLIDES-03 | Check the layout spelling; unknown names degrade to article layout |
| SLIDES-04 / 05 | Use only `kicker` / `label` / `chapter` and `logo` / `brand` / `title` / `meta` |
| SLIDES-06 | Remove `position: absolute/fixed`, `z-index`, or pseudo-protocol URLs from `slide-css` |
| SLIDES-07 | Match the layout contract: item counts, `**row titles**`, numbers for kpi, dates for timeline |
| SLIDES-08 | Cut copy or split the page; do not shrink the font |

## PDF failures

| Rule | Meaning | Fix |
|---|---|---|
| PDF-01 | PDF cannot be parsed | Re-export; confirm the file is not truncated |
| PDF-02 | Page sizes differ or slides are not 16:9 | Use `export-slides` for decks; confirm the renderer version |
| PDF-03 | Slide pages do not equal deck pages | Check `---` pagination and page-header placement; the platform should zoom overflow back to one sheet |
| PDF-04 | Blank page | Remove empty page separators or a leading `---` after the deck block |
| PDF-05 | Deck title missing | Set `title` in the deck block or check font rendering |
| PDF-06 | Literal `<!-- deck` printed | Re-save the source as UTF-8 without BOM |

## Common issues

| Symptom | Cause | Fix |
|---|---|---|
| `Unknown theme` | Name is neither registered nor built-in, and no matching file exists | Use `cthemes list`; register the name or pass `-t ./themes/x.css` |
| Contract drift warning | Installed `@bytechain.cn/colamd` is outside the supported 2.8.0–2.8.5 range | `npm i @bytechain.cn/colamd@^2.8.5` |
| Export fails at startup | Renderer API missing | Check the compat report; upgrade the renderer |
| Chromium download fails | Network or proxy | Pre-install Chromium or configure Puppeteer |
| Chinese text uses a Latin fallback | Font stack lacks a CJK family | Run `cthemes check-fonts <theme>`; add `"Noto Sans SC"` / `"PingFang SC"` and end with a generic family |
| Slide overflow shrinks everything | Old 1280×720 calibration block still present | Remove the export-only calibration block |
| DSH still shows old behavior | Host loaded an old `dist` | Sync `dist`, verify `dist/build-info.json`, restart DSH |
| Imported DSH theme missing | Invalid CSS, no `:root`, or name collision | Check the import panel message; rename the theme |
| PowerShell eats arguments | Quoting or `--` handling | Quote paths; prefer `npx tsx src/cli.ts ...` for source runs |
| Export is huge | KaTeX fonts embedded | Remove math from the source or rely on automatic stripping; `--keep-fonts` only when needed |
| Extraction stops at "Generated DESIGN.md failed validation" | The intermediate DESIGN.md violated `DESIGN-01` / `DESIGN-02` / `DESIGN-04` | Inspect the sibling `<name>.design.md` with `cthemes validate`; fix the source palette/font stack or rerun with `--force` only when intentional |

## Renderer API drift

Export probes `applyTheme`, `setMarkdown`, `ensureAllPluginsRendered`, and `buildExportHTML` before rendering. A drift error names the installed version and the fix command. Do not retry unchanged; upgrade or pin the renderer first.

## Getting help

- Search existing issues: <https://github.com/byteuser1977/ColaMD-themes/issues>
- Include the command, exit code, `--json` output, Node version, OS, and installed `@bytechain.cn/colamd` version.
- For visual issues, attach the exported HTML or a PDF page screenshot.

---

**Related:** [CLI Reference](CLI-Reference) · [Theme Contract](Theme-Contract) · [Maintenance and Sync](Maintenance-and-Sync)
