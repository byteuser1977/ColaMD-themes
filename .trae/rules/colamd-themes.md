# ColaMD Themes Skill Instructions

Use for ColaMD theme create/validate/export/manage tasks: 2.8 contract CSS (2.8.3 anchor; variables unchanged since 2.7.7; 15 layouts incl. 2.8.3 chapter/statement/stat/table), extraction from URL/DOCX/PDF/HTML with optional PPT `--slide-*`, Markdown→deck conversion (`ppt` structural fast path; 总到分 plan-first for long docs), standalone HTML/PDF/16:9 slide PDF, batch export, and theme config.

## Documentation Language (MUST)

`CHANGELOG.md` / `RELEASENOTE.md`: entirely English. Only literal proper nouns may remain Chinese: CJK font names (宋体 / Noto Serif SC), quoted README_CN section titles (快速开始), CJK terms with no English counterpart; surrounding prose stays English. Other docs keep their language.

## Quick tasks

| 任务 | 命令 |
|---|---|
| markdown → 16:9 幻灯片 PDF（生成+校验+导出+PDF 检查） | `colamd-themes ppt report.md` |
| 长文档 → 精炼幻灯片（总到分，先 plan 审阅） | 见「总到分精炼生成」 |
| 只要 deck markdown | `colamd-themes ppt report.md --md-only` |
| 已有 deck → 16:9 PDF | `colamd-themes export-slides deck.md` |
| markdown → 文档式 HTML / PDF | `export-html doc.md` / `export-pdf doc.md` |
| URL / DOCX / PDF / HTML → 主题 | `colamd-themes extract <source> -n my-theme` |
| 校验 CSS 或 deck | `colamd-themes validate <file>` |

### Agent invocation rules (MUST)

1. **One command per task**: `ppt` chains to-slides → directive/content contract → 16:9 PDF → PDF-01~06. Do not separately run `to-slides` + `export-slides` + `check-pdf` unless the user wants intermediate artifacts.
   1a. **总到分 decks**: fixed sequence = `validate <deck>.slides.md` once, fix only reported items (≤1 fix pass), then `export-slides` once (PDF checks inside).
2. **No re-validate**: producing commands validate internally; another `validate` adds nothing.
3. **No artifact read-back**: use `--json` one-line result (`ok`, paths, pages, `issues`); open files only on user request.
4. **Output**: `--json` = exactly one JSON line; `--verbose` = detail lines; failures print only failing items (`[RULE] message`).
5. **Stop on failure**: exit 1 → report failing rules + one-line fix hint; no loop/retry with unchanged input.
6. **Theme optional**: omit `-t` for default; otherwise built-in name, registered custom name, or `.css` path.
7. **Never run `ppt`/`to-slides` on an agent-authored deck**: it already has `<!-- deck -->` + per-page `<!-- slide: -->`; re-running re-infers layouts and prepends a conflicting block.

Exit codes: `0` ok · `1` contract/validation fail or input not found · `2` theme resolution · `3` render fail · `4` invalid input · `99` unexpected.

## Prerequisites

Node ≥ 18; first run at project root: `npm install && npm run build`; or `npx tsx src/cli.ts <command>`.

## Commands and options

```bash
colamd-themes from-url <URL> [options]
colamd-themes from-html <file> [options]   # local HTML, v0.6.1+
colamd-themes from-docx <file> [options]
colamd-themes from-pdf <file> [options]
colamd-themes extract <source> [options]   # also auto-detects local .html/.htm

colamd-themes export-html <input.md> [-t <theme>] [-o <output.html>]
colamd-themes export-pdf  <input.md> [-t <theme>] [-o <output.pdf>]
colamd-themes export-slides <deck.md> [-t <theme>] [-o <output.pdf>]
colamd-themes export <inputs...> --format html|pdf [-t <theme>] [-d <dir>]

colamd-themes set-theme <name> [--css <file>] [--default] | --remove
colamd-themes color-systems [-j]
colamd-themes list [-d <dir>]
colamd-themes validate <file.css | file.md>
colamd-themes check-pdf <file.pdf> [-d <deck.md>]
```

- **`from-html`**: sibling `template.json` supplies authoritative metadata when present — slug/tagline = name/description; `typography.display/body/mono` (+ `serif_cn`/`sans_cn`) = CJK-safe font stacks; `scheme`/`density`/`formality`/`mood` = slide design hints. Colors from template `:root` custom properties (semantic-name match first, luminance/saturation fallback); palette sanitized for SL-04 luminance ordering and CR-02 contrast.
- **Export modes**: `export-slides` requires deck markdown (`<!-- deck ... -->` or `<!-- slide: ... -->`) and emits 16:9 sheets; `export-pdf` renders semantic document DOM to A4/Letter/A3. Both auto-check PDFs; `PDF-03` (pages = deck pages) must pass.
- **Math fonts**: if source has no `$$`, `$...$`, `\(..\)`, or `\begin{..}`, KaTeX fonts are stripped from HTML; math docs keep them. `--keep-fonts` always embeds all fonts.
- **Extract flags**: `-n/--name` theme name; `-o/--output` CSS path; `-d/--themes-dir` (default `themes/`); `-c/--color-system` force system; `-A/--auto-match` auto-match palette; `--force` write despite 2.8.3 contract failure (`ThemeContractError` by default; only legitimate paradigm deviations after human confirmation); `--ppt [style]` emit PPT tokens (off by default; `serif` default / `sans` / `mono`; valueless = extractor auto-detect).
- **Export flags**: `-t/--theme`; `-o/--output`; `-d/--output-dir` batch dir; `--format` batch `html`/`pdf`, PDF `A4`/`Letter`/`A3`; `--keep-fonts`.
- **Theme resolution**: built-in `light`/`dark`/`elegant`/`newsprint` → registered custom (`set-theme --css`) → any `.css` path. Config: `~/.colamd-themes/config.json`.
- **`validate`**: accepts CSS and deck `.md` (directive checks). Prints 平台兼容: installed `@bytechain.cn/colamd` version, contract match (2.8.3 anchor; 2.8.0–2.8.3 share 27-live/18-dead variables), and 幻灯片版式 support. Drift lists missing live variables → check changelog or pin `@bytechain.cn/colamd@^2.8.3`.
- **`check-pdf`**: auto-detects doc/slide; `-d <deck.md>` enables page-count/chrome checks.

## Color systems and Pele

15 systems: 莫兰迪 misty-rose/sage-green/dusky-blue · 马卡龙 strawberry/mint/lavender · 北欧 fjord-blue/pine-green/cloud-grey · 复古 amber/burgundy/forest · 薄荷绿 matcha/spearmint/seafoam.

Mermaid presets are gone (2.7.7+): Pele SVG reads `var(--pele-*)` in-document. Override the 9 variables on `:root` if needed; defaults derive from `--code-block-bg`/`--code-block-text`/`--link-color`. Never write Mermaid `themeVariables`/`classDef` in a theme.

## Architecture and rendering

```text
Source → Extractor → ThemeStyle → Color System + Pele + Validators → CSS (2.8.3 contract)
Markdown → Puppeteer + ColaMD renderer → HTML / PDF
```

Export uses `@bytechain.cn/colamd/renderer` (`@bytechain.cn/colamd@^2.8.3`; `dist/lib/colamd-renderer.js` + `colamd.css`) and the same headless CM6 editor via Puppeteer: local HTTP server serves renderer ESM to a same-origin page (avoids CORS) → `createColaMDEditor({ editable: false })` → probe `applyTheme`/`setMarkdown`/`ensureAllPluginsRendered`/`buildExportHTML` (drift fails fast with version + fix command) → `applyTheme(name, customCSS?)` → `setMarkdown(content)` → `ensureAllPluginsRendered()` (mermaid/KaTeX) → `buildExportHTML({ title })` standalone HTML; PDF loads it in a fresh page + `page.pdf()`. **Do NOT** `emulateMediaType('screen')`: `@media print` / `print-color-adjust: exact` must apply.

Theme CSS is consumed as `:root` declarations; `buildExportHTML` serializes only live contract variables. Contract is machine-readable as `themes/contract.json` in the npm package. `src/compat.ts` reports drift non-fatally at export and via `validate`, probes renderer API at init, and gives actionable diagnostics.

## Slide decks (2.7.13+ 幻灯片版式)

Deck = plain Markdown; pages split on `---`; each page may open with a header comment. Since 2.8.0 export shares presenting scale: 1920×1080 design space (20×11.25in @96dpi → 1440×810pt PDF), body 25.92px; overflow pages are scaled back to one sheet by platform whole-page `zoom`, not CLI font tuning. Theme presenting styles (§1.6) apply unchanged. Old export-only calibration blocks (1280×720@24px ÷36) cause double shrink — must remove.

### Directives

```markdown
<!-- deck
logo: ./assets/logo.png
brand: 你的品牌
title: 报告标题
meta: 2026.11 · 汇报版
-->

<!-- slide: kpi
kicker: Executive Summary
label: 核心数据速览
chapter: Act I · 数据
-->

## 页标题

标题后的第一段自动成为导语。

- **数字** 说明
```

- `<!-- slide: 名字 … -->`: **page-start only**, before first real content; line 1 layout name `[a-z][a-z0-9-]*`; following fields `kicker/label/chapter`. Single-line `<!-- slide: cover -->` and legacy `<!-- slide-kicker: … -->` supported.
- Page roles: first heading (h1/h2 equal) = title; first paragraph after it = 导语; paragraph immediately before heading = kicker fallback.
- `<!-- slide-css h1 { … } -->`: per-page CSS, whitelist-cleaned; rejects `position: absolute/fixed`, `z-index`, pseudo-protocol URLs. `<!-- slide-js … -->`: presenting-sandbox script, not executed in export.
- Deck block once at document top sets chrome `logo/brand/title/meta`. **Put first page content directly after it — no `---`**, or the block becomes a blank first sheet.

### 15 layouts and content contracts

| 版式 | 内容约定 |
|---|---|
| `cover` | 首页 h1 主标题 + h2 副标题 + 首段导语 |
| `section` | 短标题 + 一句说明，大留白 |
| `chapter` | 章节隔页：`#` 标题，放映整页居中（2.8.3） |
| `statement` | 大字主张：`##` 一句话，行长放宽、行距收紧（2.8.3） |
| `agenda` | 有序列表 3-6 项 `**章名** 说明` |
| `kpi` | 无序列表 2-6 项 `**数字+单位** 说明` |
| `stat` | 单个无序项 `**数值** 说明`；单条居中、数字强调色（2.8.3） |
| `timeline` | 3-6 项，带年份/日期 `**2019 年** 事件` |
| `steps` | 有序列表 3-5 项 `**步骤名** 说明` |
| `matrix` | 无序列表 3-8 项 `**名称** 说明` |
| `two-col` | 两个 h2 对半（左论点/右证据） |
| `table` | 整页仅一个 Markdown 表格；表头定标、偶数行淡底（2.8.3） |
| `figure` | 图片 / Mermaid / 表格为主体 |
| `quote` | 引用块为主体；引用后一行可作署名 |
| `closing` | 末页行动清单，2-8 项 |

Undeclared layout = default article; unknown names degrade harmlessly.

### `ppt` / `to-slides`

```bash
colamd-themes ppt report.md [-t elegant] [-d out/] [--deck-brand "品牌"] [--deck-title "年度报告"] [--deck-meta "2026.11"]
colamd-themes to-slides report.md -o report.slides.md   # intermediate deck only
```

Structural fast path: auto-paginates, infers layouts, emits deck/page headers (kicker/chapter follow chapters), and copies source blocks verbatim. Adaptation (default on; `--no-adapt` off): fills missing `**行标题**`; kpi without numbers / timeline without dates → matrix; over-count lists and long paragraphs split at continuation pages (`label: 标题（续）`) / sentence ends. Split only when exceeding the table contracts above.

### 总到分精炼生成（长文档 → 精炼幻灯片）

Use this instead of the structural fast path for long docs: summarize/refine, plan for review, choose layouts by effective content, generate once. Methodology: guizang-ppt-skill — show only conclusions, structure, and evidence the audience must see now.

1. **总**: read source → global summary (core conclusions 2-3 sentences) + narrative arc (Hook/Context/Core/Shift/Takeaway) + chapter split and page budget.
2. **分**: write `<name>.plan.md` beside source. Header: `source/pages/theme/date`, 全局总结, 章节划分. Then table columns exactly `| 页 | 版式 | 章节/kicker | 页面目的 | 有效内容（浓缩后） | 选版理由 |`. Add per-page capacity check (≤14 lines, ≤46 chars/line, item count within contract) and 删减清单 (丢弃/保留). Drop background, transitions, hedging, and examples without numbers/conclusions; keep conclusions, data, evidence, direct quotes, decisions/actions. Over capacity → cut copy or split pages; **never shrink font**.
   - Layout by content shape: numbers → kpi/single stat; dates → timeline; ordered → agenda/steps; parallel bullets → matrix; two h2 → two-col; image/Mermaid → figure; full-page table → table; quote → quote; final actions → closing; short title + one sentence → section; `#` divider → chapter; `##` single statement → statement.
   - `chapter` = stable cross-page column label; `kicker` = page-unique hook; never translate one into the other.
   - Rhythm: no 3 consecutive same layouts; section breathing page every 3-4 pages; cover opens, closing ends.
3. **审阅门**: user confirms plan before generation; user edits directly improve generation input.
4. **生成**: write `<name>.slides.md` once from the confirmed plan, then:

```bash
npx tsx src/cli.ts validate <name>.slides.md --json                 # first + ≤1 fix pass; still failing → stop/report
npx tsx src/cli.ts export-slides <name>.slides.md -t <theme> --json # once; PDF-01…06 inside
```

Patch only reported lines; never regenerate the whole deck; export once.

### Deck validation (`validate deck.md`)

- **SLIDES-01** (MUST_NOT): page header after page content (degrades to comment).
- **SLIDES-02** (MUST_NOT): layout name ≠ `[a-z][a-z0-9-]*`.
- **SLIDES-03** (SHOULD): unknown layout name (harmless).
- **SLIDES-04/05** (MUST_NOT): page keys ∉ kicker/label/chapter; deck keys ∉ logo/brand/title/meta.
- **SLIDES-06** (MUST_NOT): slide-css contains `position: absolute/fixed`, `z-index`, pseudo-protocol URL.
- **SLIDES-07** (SHOULD): layout/content mismatch — item count outside contract, missing `**行标题**`, kpi without number, timeline without date, or figure/quote/two-col missing body.
- **SLIDES-08** (SHOULD): estimated over-capacity page may spill to two sheets.

### PDF checks (PDF-01…06)

Run automatically after `export-pdf`/`export-slides`; standalone `check-pdf out.pdf [-d deck.md]`.

- **PDF-01** (MUST): PDF parses via pdf-parse subprocess text extraction; ≥1 page.
- **PDF-02** (MUST): uniform page size; slides must be 16:9 (1440×810pt, 2.8.0+); doc exports A4/Letter and only need consistency.
- **PDF-03** (MUST): slide pages = deck pages with `-d` or deck directives. Platform zoom normally guarantees this; mismatch usually means pagination lines lack page-number class (deck syntax issue).
- **PDF-04** (SHOULD): no blank page (extracted text <5 chars).
- **PDF-05** (SHOULD): deck title/chrome present after whitespace stripping.
- **PDF-06** (SHOULD): no literal `<!-- deck` in page text (usually BOM/non-UTF-8 source). `export-slides` strips BOM; in-app export must check encoding; pages intentionally demonstrating directives may ignore.

Implementation: pdf-parse must run in a clean `node -e` subprocess — pdf.js v1.10 worker deterministically reports `bad XRef entry` under tsx/esbuild. Buffer via stdin, JSON via stdout; CLI resolves pdf-parse path with `createRequire` and passes it through env. MUST violations → exit 1.

### `--slide-*` tokens

Upstream `slides.css` defines ~26 tokens on `:root`; themes may override. `--ppt [style]`: `serif` = upstream magazine default, `sans` = Notion-like, `mono` = Writer-like. Brand layer derives only `--slide-title-font`/`--slide-mono`/`--slide-title-weight`; layout size ladder stays upstream.

- **v0.6.1 full layout tokens**: from-html design hints (`--sz-*` ladder + mood/density/formality/scheme) generate **24 page-type tokens**: cover/chapter/closing ladders from display/body ratio; title/KPI/quote/kicker/chrome/margins tuned by bold/quiet/tech mood and density. Valueless `--ppt` uses display-font auto-detected preset; no hints → brand-layer only.
- Theme CSS loads after slides.css; same-weight `:root`, later wins; never use `body.theme-custom`. **2.8.3 list = 31 tokens** (same as 2.8.0; added `--slide-body-size --slide-chrome-pad-y --slide-chrome-logo-h --slide-foot-pad-y --slide-img-max-h --slide-figure-max-h`, removed `--slide-page-top-pad-print`). The 8 viewport-derived tokens are pinned to fixed px at export on the 1920×1080 paper; overrides apply only in presenting view.
- Hand-written slide CSS: **SLIDE-01** (SHOULD) known tokens only; **SLIDE-02** (MUST_NOT) `.cm-md-page-*`/`.cm-md-slide-*`/`.slide-chrome|foot|ghost` scoped under `body.presenting` or `body.slides-printing`; **SLIDE-03** (SHOULD) title stack has CJK family and ends with generic family.
- **标题中文回退**: if `--slide-title-font` ends with `serif`, insert `var(--font-body)` before the first CJK serif family, e.g. `"DM Serif Display", var(--font-body, sans-serif), "Noto Serif SC", "Songti SC", Georgia, serif`. CJK titles then follow body sans-serif while Latin keeps display font; themes with CJK serif at stack head stay unchanged. DSH applies the same insertion; explicit CSS keeps presenting and CLI export consistent.
- Tokens need ≥2.7.13 (compat 幻灯片版式), inert on older. `export-html`/`export-pdf` stay article layout; true 16:9 slide PDF needs `export-slides`/`ppt` and ≥2.8.0 with `enterSlidesPrintLayout`/`exitSlidesPrintLayout` (compat PPT 导出; older platforms receive upgrade command).

## 2.8 CSS contract

- `:root` only; `body.theme-*` ignored.
- Live variables: `--bg-color --text-color --text-secondary --text-muted --border-color --link-color --code-bg --code-block-bg --code-block-text --blockquote-border --blockquote-bg --table-header-bg --selection-bg --highlight-bg --font-body --font-mono --editor-font-size --editor-column-width` + `--pele-*`.
- Rejected dead variables: `--surface-color --surface-alt --text-dim --heading-color --accent-* --hr-color --code-color --code-block-color --table-border --scrollbar-thumb* --mermaid-* --radius-* --content-width --font-size-root --font-scale-* --line-height-* --font-heading --font-code --font-mermaid`.
- Editor selectors: `#editor .cm-content` + `.cm-md-*` only (CM6 has no `<h1>`/`<blockquote>`).
- No vertical padding on `.cm-md-blockquote` / `.cm-md-codeblock` (one div per line).
- CSS units: no `pt`; use `px`/`em`/`rem`. No `!important` except `print-color-adjust` in `@media print`.
- Export DOM styles use `.colamd-document` semantic tags, not `.cm-md-*`.
- Generated CSS ≤300 lines; font stacks include CJK fallback and end with a generic family.

## Reference-template replication

Reproduce a multi-page PPT template (`beautiful-html-templates/templates/<slug>/template.html`) as `themes/<slug>.css` with strict fidelity. Full methodology: `docs/slide-theme-replication.md`; references: `themes/biennale-yellow.css` (header/tokens/§1.6), `themes/pin-and-paper.css` (page-background chain), `themes/template.css`, upstream `ColaMD-extend/resources/templates/themes/`.

1. **Read**: `:root` palette/fonts and every page's background/title/subtitle/body/object box (padding/radius/shadow).
2. **Map** pages to the 15 layouts; user mapping wins; record it in file header and §1.5.
3. **Convert**: 26px per em (`clamp(17px,1.35vw,26px)` @1920×1080); template px ÷26 using clamp landing at 1920. For inline children, fix li base size first, then divide by it.
4. **Write**: §1.5 `--slide-*` tokens with formula comments → §1.6 scoped layout rules (composite selectors, SLIDE-02 scopes) → §2/§3 mirrored editor/export rules → §4 print.
5. **Validate**: `npx tsx src/cli.ts validate themes/<slug>.css` must pass contract + slide support and have zero SLIDE-/SLIDES-/CSS-03 findings. SL-/CR-/NT- deviations only for identity items documented in the header and declared as `/* colamd-allow: SL-01, CR-04 */`. Only identity families waivable; `CSS-*`/`SLIDE-*`/`SLIDES-*` never; waived items still appear under `waived` in `--json`. Never waive real contrast problems — darken text instead (accent may stay decorative; links need ≥4.5:1).

**Fidelity checklist per page**: background (swapped pages need full 5-layer chain; ordinary pages must not paint page background) · title (family/weight/size/line-height/tracking/color/alignment/max-width) · subtitle/kicker (size/tracking/transform/opacity) · body (li base scale, `.cm-md-strong` row title, `.cm-md-listmark` number/date; redraw card borders instead of capsule defaults) · position (vertical centering, page padding, border-box object width, inter-row gaps). Search the full template for decorative/motion layers; if absent, note "not replicated" in the header — never invent.

**Batch**: one theme per file; max 5 parallel sub-agents. After each batch verify size/mtime changed (unchanged = lost run → re-dispatch); run `validate` once over all themes at end.

## Editor CSS pitfalls

1. **First-line indent**: `#write p` matches nothing. Use `#editor .cm-content .cm-line { text-indent: 2em; }` and reset `text-indent:0` on heading/quote/code/list/rule/mermaid lines; enumerate all `.cm-md-*` line classes in that reset (template §2.5) or indent leaks.
2. **Lists**: no `ul/ol/li` elements; style `.cm-md-li-0`…`.cm-md-li-6` depth classes, never `li::before`.
3. **Compound line roles**: layout and line-role share one div — use `.cm-md-slide-quote.cm-md-blockquote`, never descendant `.cm-md-slide-quote .cm-md-blockquote` (misses in editor DOM).
4. **Vertical centering**: upstream centers only cover/section/chapter/statement/closing/two-col. Single column: `display:flex; flex-direction:column; justify-content:safe center; min-height:92vh`. Card grids (kpi/matrix/steps/timeline/stat) keep inline-block flow: `flex-wrap:wrap` + `align-content:safe center`, cards `flex:0 0 auto`, other lines `flex:0 0 100%`; `display:none` page directive and zero first line's top padding.
5. **Per-item colors**: target N with `:nth-child(2 of .cm-md-slide-kpi.cm-md-li) .cm-md-strong` (Chrome 111+); older engines use base color.
6. **`:nth-child(... of ...)` commas**: validator splits at commas and flags the second selector unscoped (SLIDE-02); one selector per rule, e.g. `:nth-child(1 of .cm-md-slide-section.cm-md-li)`.
7. **Border-box widths**: template `max-width` includes padding; keep outer width and subtract padding from content width, never add (750px with 56px padding must not become 866px).
8. **`.cm-md-li` margins**: do not add `padding-block` for list gaps; upstream keeps `margin:0.45em 0`. Zero `margin-block` before adding gaps. Detect first/last rows with `:has(~ .cm-md-slide-x.cm-md-li)`, not `+`, so blank lines do not break matching.
