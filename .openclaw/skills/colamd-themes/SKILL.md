---
id: colamd-themes
name: ColaMD Themes
description: >
  Generate, validate, export, and manage ColaMD 2.8 contract CSS themes
  (2.8.5 anchor, 15 slide layouts (chapter / statement / stat / table included)). Extract from URLs/DOCX/PDF/DESIGN.md; export/import DESIGN.md themes;
  one-shot ppt command: Markdown → slide deck → validated 16:9 PDF;
  document HTML/PDF export; batch export.
version: "1.0.0"
icon: "\U0001F3A8"
author: bytechain
homepage: https://github.com/byteuser1977/ColaMD-themes
user-invocable: true
metadata:
  openclaw:
    os: [darwin, linux, win32]
  clawdbot:
    emoji: "\U0001F3A8"
    requires:
      bins: [node, npm]
---

Generate, validate, export, and manage ColaMD **2.8 contract** CSS themes (2.8.5 anchor — variable set unchanged since 2.7.7; slide export realigned to the presenting view in 2.8.0; 2.8.3 adds chapter / statement / stat / table, 15 layouts total). Extract formatting from URLs, DOCX, PDF or DESIGN.md sources (optionally with PPT `--slide-*` styling); export themes to DESIGN.md (27 live variables + prose) and import them back losslessly; convert Markdown into slide-deck Markdown — structural fast path (`ppt`) or plan-first 总到分 condensed conversion for long documents; export Markdown to standalone HTML/PDF **or a 16:9 slide PDF** with themes applied; batch export; manage theme configuration.

## Documentation Language Convention (MUST)

`CHANGELOG.md` and `RELEASENOTE.md` are release-facing documents and **must be written entirely in English**. When adding or editing entries in these two files, do not introduce Chinese prose. Exceptions: literal proper nouns where the Chinese term is the subject itself (CJK font names such as 宋体 / Noto Serif SC, section titles quoted from README_CN such as 快速开始, CJK-specific terminology that has no distinct English counterpart) may stay Chinese, but all surrounding prose must be English. Other docs (README_CN, docs/*.md, rules) keep their existing language.

## Quick tasks — one command, no back-and-forth

| 任务 | 命令 |
|---|---|
| markdown → 16:9 幻灯片 PDF（含生成、校验、导出、PDF 检查） | `colamd-themes ppt report.md` |
| 长文档 → 精炼幻灯片（总到分，先出 plan 审阅） | 见「总到分精炼生成」工作流 |
| 只要幻灯片 markdown（不要 PDF） | `colamd-themes ppt report.md --md-only` |
| 已有 deck markdown → 16:9 PDF | `colamd-themes export-slides deck.md` |
| markdown → 文档式 HTML / PDF | `colamd-themes export-html doc.md` / `export-pdf doc.md` |
| 从 URL / DOCX / PDF / HTML / DESIGN.md 提取主题 | `colamd-themes extract <source> -n my-theme` |
| 主题 → DESIGN.md（27 活变量 + prose，供 AI 编码代理） | `colamd-themes export-design-md <theme> [-o design.md]` |
| DESIGN.md → 主题 CSS | `colamd-themes from-design-md <file.md> -n my-theme` |
| 校验主题 CSS、deck markdown 或 DESIGN.md | `colamd-themes validate <file>` |

### Invocation rules (important for agents)

1. **One command per task.** `ppt` already chains to-slides → directive/content contract → 16:9 PDF → PDF-01~07. Do not call `to-slides` + `export-slides` + `check-pdf` yourself unless the user explicitly wants the intermediate deck.
   1a. **Condensed (总到分) decks have a fixed sequence:** `validate <deck>.slides.md` once → fix only reported items (at most one fix pass) → `export-slides <deck>.slides.md` once (PDF checks run inside). Never run `ppt`/`to-slides` on an agent-authored deck.
2. **Do not re-validate.** Every producing command validates internally and only reports failures; a second `validate` call costs tokens and time without adding information.
3. **Do not read the artifacts back.** Use `--json` and read the one-line result (`ok`, paths, pages, `issues`). Only open the PDF/markdown when the user asks to inspect the content.
4. **Default output is one line.** `--json` → exactly one line of JSON; `--verbose` → detail lines; failures print only the failing items (`[RULE] message`).
5. **Stop on failure.** If exit code is 1, report the failing rules plus the one-line fix hint — do not loop, retry, or re-run the same command with the same input.
6. **Themes are optional.** Omit `-t` to use the configured default theme; pass a built-in name, a registered custom name, or a `.css` path.
7. **Agent-authored decks bypass `to-slides`/`ppt`.** A deck written from an approved plan already carries `<!-- deck -->` + per-page `<!-- slide: -->` directives; running `to-slides`/`ppt` on it would re-infer layouts and prepend a second, conflicting directive block.

Exit codes: `0` success · `1` contract/validation failure or input file not found · `2` theme resolution · `3` render failure · `4` invalid input · `99` unexpected.

## Prerequisites

- Node.js ≥ 18
- Project root: run `npm install && npm run build` before first use
- Or run directly: `npx tsx src/cli.ts <command>`

## Commands

### Theme extraction

```bash
colamd-themes from-url <URL> [options]
colamd-themes from-html <file> [options]
colamd-themes from-docx <file> [options]
colamd-themes from-pdf <file> [options]
colamd-themes from-design-md <file.md> [options]
colamd-themes extract <source> [options]
```

`extract` auto-detects `.md` inputs as DESIGN.md and routes them to `from-design-md`.

`from-html` extracts from a **local HTML file** (v0.6.1+). A sibling
`template.json` — when present — supplies authoritative metadata: slug/tagline
as theme name/description, `typography.display/body/mono` (+ `serif_cn` /
`sans_cn`) as CJK-safe font stacks, `scheme`/`density`/`formality`/`mood` as
slide design hints. Colors come from the template's `:root` custom properties
(semantic-name matching first, luminance/saturation heuristics as fallback);
the palette is sanitized to satisfy the paradigm's luminance ordering (SL-04)
and contrast rules (CR-02). `extract` auto-detects local `.html/.htm` too.

### DESIGN.md bridge (v0.8.28+)

```bash
colamd-themes export-design-md [theme] [-t <theme>] [-o design.md] [--spec-version 2026-04]
colamd-themes from-design-md <file.md> [-n my-theme] [-o theme.css]
```

- **export**: `-t` / positional theme resolves a built-in name, a registered custom name, or a `.css` path (omit for the configured default). Writes a DESIGN.md: YAML frontmatter with all **27 live variables** in `colors` / `typography` / `spacing` / `diagram` (`--pele-*` under `diagram`) plus generated prose (overview, tone, usage guidance, token table, 2.8 contract constraints). `--spec-version` labels the document (default `2026-04`).
- **import**: every token present in the frontmatter is carried over verbatim through the generator (CSS → DESIGN.md → CSS is lossless); missing tokens fall back to ColaMD defaults with warnings; low-contrast palettes report WCAG `CR-*` warnings; missing frontmatter / malformed YAML / missing `colors` section fails with exit code 1.
- **extraction pipeline**: `from-url` / `from-html` / `from-docx` / `from-pdf` (and `extract` for those sources) route through DESIGN.md — write a sibling `<name>.design.md`, validate it with `validateDesignMd` (`DESIGN-01`…`05`: YAML/shape, unsafe values, missing tokens, `pt` units, font stacks), then generate the final CSS from those DESIGN.md tokens. `MUST` / `MUST_NOT` failures abort before CSS is written. `validate <file.design.md>` validates a DESIGN.md standalone.
- **shipped collection**: the repo pre-exports every bundled theme to `design-md/themes/<name>.design.md` (60 contract) and `design-md/builtin/<name>.design.md` (12 built-in); regenerate with `npm run design:md`, validate with `npm run check:design`, and reverse-verify CSS consistency with `npm run verify:design` (all in `check:all`; reverse CSS matches 27/27 live variables and passes the 2.8.5 contract, `--out <dir>` writes the reverse CSS files).

### Export to HTML / PDF

```bash
colamd-themes export-html <input.md> -t <theme> -o <output.html>
colamd-themes export-pdf  <input.md> -t <theme> -o <output.pdf>
colamd-themes export-slides <deck.md> -t <theme> -o <output.pdf>
colamd-themes export <inputs...> --format html|pdf -t <theme> -d <dir>
```

> **`export-slides` vs `export-pdf`**: `export-slides` prints the live editor laid out as
> 16:9 sheets (deck chrome, hero centering, page breaks) and requires a deck markdown
> (with `<!-- deck ... -->` or `<!-- slide: ... -->`). `export-pdf` renders the semantic
> document DOM and produces A4/Letter/A3.
>
> Both check the produced PDF automatically. A deck export that would spill a page onto
> a second sheet is rewritten at a slightly smaller sheet type size so every declared page
> stays on exactly one sheet; `PDF-03` (pages = deck pages) must pass.

> **Token-saving by default**: exports are optimized automatically. When the source
> markdown contains no math (`$$`, `$...$`, `\(..\)`, `\begin{..}`), the inlined
> base64 KaTeX fonts are stripped from the HTML artifact, shrinking a typical
> export from ~1.5 MB (~400k tokens) to ~57 KB (~15k tokens). Math documents keep
> their fonts automatically. Pass `--keep-fonts` on any export command to always
> embed the full fonts (e.g. formula-heavy docs that must render offline).

### Theme management

```bash
colamd-themes set-theme <name> --default
colamd-themes set-theme <name> --css <file>
colamd-themes set-theme <name> --css <file> --default
colamd-themes set-theme <name> --remove
```

### Inspection

```bash
colamd-themes color-systems [-j]
colamd-themes list [-d <dir>]
colamd-themes validate <file.css | file.md>
colamd-themes check-pdf <file.pdf> [-d <deck.md>] [--tagged]
```

`validate` accepts theme CSS **and** slides markdown (`.md` → directive contract checks). It prints a **platform compat line** ("平台兼容") — it reports the installed `@bytechain.cn/colamd` version, whether its `themes/contract.json` matches the theme contract (2.8.5 is the accepted anchor; 2.8.0–2.8.5 share the identical 27-live / 18-dead variable set), and whether the **slide layout system** is available (幻灯片版式: 支持/不支持). On drift it lists missing live variables; treat that as a signal to check the platform changelog or pin `@bytechain.cn/colamd@^2.8.5`.

## Options

### Extract options

| Flag | Description |
|------|-------------|
| `-n, --name` | Theme name |
| `-o, --output` | Output CSS file path |
| `-d, --themes-dir` | Themes directory (default: `themes/`) |
| `-c, --color-system` | Force a color system |
| `-A, --auto-match` | Auto-match a color system from the extracted palette |
| `--force` | Write the theme even when the generated CSS fails the 2.8.5 contract (MUST/MUST_NOT). The generator throws `ThemeContractError` by default; legitimate paradigm deviations (e.g. contrast boundary) can be force-written after human confirmation |
| `--ppt [style]` | Also emit PPT `--slide-*` tokens (2.7.13+ slides); optional preset `serif` (default) / `sans` / `mono`. Off by default. A valueless `--ppt` keeps the preset auto-detected by the extractor (from-html templates) |

### Export options

| Flag | Description |
|------|-------------|
| `-t, --theme` | Theme: built-in name, custom name, or `.css` file path |
| `-o, --output` | Output file path |
| `-d, --output-dir` | Output directory for batch export |
| `--format` | Batch: `html` or `pdf`; PDF: `A4`, `Letter`, `A3` |
| `--keep-fonts` | Keep inlined base64 math fonts (default strips them when source has no math) |
| `--tagged` | Produce a tagged (accessible) PDF with `/MarkInfo` + `/StructTreeRoot` (off by default) |
| `--icon-cache <dir>` | Iconify SVG cache directory (default: `~/.colamd-themes/icons`) |
| `--offline` | Resolve Iconify icons from local cache only; fail readably on cache miss |

## Theme Resolution

`-t, --theme` accepts:
1. **Built-in**: `light`, `dark`, `elegant`, `newsprint`
2. **Custom registered**: name set via `set-theme --css`
3. **File path**: any `.css` file on disk

Config: `~/.colamd-themes/config.json`

## Color Systems (15 schemes)

| Family | Schemes |
|--------|---------|
| 莫兰迪 (Morandi) | misty-rose, sage-green, dusky-blue |
| 马卡龙 (Macaron) | strawberry, mint, lavender |
| 北欧 (Nordic) | fjord-blue, pine-green, cloud-grey |
| 复古 (Vintage) | amber, burgundy, forest |
| 薄荷绿 (Mint) | matcha, spearmint, seafoam |

## Diagram Colors (Pele)

Mermaid 20-variable presets are gone. ColaMD 2.7.7 draws diagrams with Pele, whose SVG embeds `var(--pele-*)` and resolves them in the document. Override the 9 `--pele-*` variables on `:root` if needed; defaults derive from `--code-block-bg` / `--code-block-text` / `--link-color`.

## Workflow Examples

### Create theme from source

```bash
colamd-themes extract <source> --name "my-theme" --auto-match
```

### Export with theme

```bash
colamd-themes export-html doc.md -t elegant -o output.html
colamd-themes export-pdf doc.md -t my-brand -o output.pdf
```

### Batch export

```bash
colamd-themes export docs/ --format pdf -t dark -d output/
```

### Validate theme

```bash
colamd-themes validate themes/my-theme.css
```

## Rendering Pipeline

Export uses Puppeteer (headless Chromium) with `@bytechain.cn/colamd/renderer`:

1. Local HTTP server serves renderer ESM bundle (avoids CORS)
2. Puppeteer navigates to server page (same-origin)
3. `createColaMDEditor({ editable: false })` initializes the CM6 editor
4. Capability probe verifies the export API surface (`applyTheme` / `setMarkdown` / `ensureAllPluginsRendered` / `buildExportHTML`); drift fails fast with the installed version and a fix command
5. `applyTheme(name, customCSS?)` sets theme
6. `setMarkdown(content)` loads document
7. `ensureAllPluginsRendered()` waits for mermaid/KaTeX
8. `buildExportHTML()` → standalone HTML with embedded CSS
9. For PDF: load the export HTML in a fresh page + `page.pdf()` — do NOT `emulateMediaType('screen')`, the theme's `@media print` rules (with `print-color-adjust: exact`) must apply

## Slide Layouts (ColaMD 2.7.13+ 幻灯片版式)

Upstream 2.7.13 added a slide deck system. A deck is plain markdown: pages split on `---`, each page may open with a header comment block. 2.8.0 realigned the slide **export** with the presenting view: the paper is a 1920×1080 design space (20×11.25in @96dpi → 1440×810pt in the PDF), body size pinned at 25.92px — the same scale as presenting — and any page taller than the sheet is scaled back to one sheet by whole-page `zoom`. Theme presenting styles (§1.6) now apply to paper essentially unchanged; the old export-only paper calibration blocks (old 1280×720@24px paper) are obsolete and must not be re-added.

### Directive syntax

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

- `<!-- slide: 名字 … -->` 页头块：**仅页首生效**（该页第一个真实内容之前）；第一行是版式名 `[a-z][a-z0-9-]*`，后续行是字段 `kicker / label / chapter`。单行 `<!-- slide: cover -->` 与 `<!-- slide-kicker: … -->` 旧写法兼容。
- 页角色由 Markdown 结构决定：一页第一个标题（h1/h2 同权）是页标题，标题后第一段是导语，标题前紧邻段落兜底当 kicker。
- `<!-- slide-css h1 { … } -->` 页内 CSS 微调（白名单清洗，拒 `position: absolute/fixed`、`z-index`、伪协议）；`<!-- slide-js … -->` 页内脚本（放映沙箱执行，导出不执行）。
- deck 块配置每页 chrome：logo / brand / title / meta，文档顶部写一次；deck 块之后**直接写第一页内容，不要紧跟 `---`**（否则 deck 块被单独切成一页，导出多一张空白首页）。

### 15 built-in layouts

| 版式 | 内容约定 |
|---|---|
| `cover` | 首页 h1 主标题 + h2 副标题 + 首段导语 |
| `section` | 一个短标题 + 一句说明，大留白 |
| `chapter` | 章节隔页：`#` 标题，放映整页居中（2.8.3） |
| `statement` | 大字主张：`##` 一句话，行长放宽、行距收紧（2.8.3） |
| `agenda` | 有序列表 3-6 项 `**章名** 说明` |
| `kpi` | 无序列表 2-6 项 `**数字+单位** 说明` |
| `stat` | 英雄数字：单个无序项 `**数值** 说明`，单条居中、数字走强调色（2.8.3） |
| `timeline` | 列表项带年份/日期 `**2019 年** 事件`，3-6 项 |
| `steps` | 有序列表 3-5 项 `**步骤名** 说明` |
| `matrix` | 无序列表 3-8 项 `**名称** 说明` |
| `two-col` | 两个 h2 对半（左论点/右证据） |
| `table` | 整页表格：整页只有一个 Markdown 表格，表头定标、偶数行淡底（2.8.3） |
| `figure` | 图片 / Mermaid / 表格为主体的页 |
| `quote` | 引用块为主体的页，引用后一行可作署名 |
| `closing` | 末页行动清单，2-8 项 |

未声明版式的页自动走默认文章版式；未知版式名无害降级。

### Inline icons (Iconify, v0.8.33+)

Write `:icon-<collection>:<name>:` in slide Markdown (e.g. `:icon-material-symbols:home:`, `:icon-mdi:rocket-launch:`, `:icon-lucide:zap:`) to render inline SVG icons. Exported / previewed via one shared path across HTML, document PDF, 16:9 slide PDF, PPTX (standalone icon lines become embedded PNG images), and DSH preview.

- Color follows `--slide-icon-color` (defaults to `var(--link-color)`); size is `1em` (rules in `src/templates/slides.css` and export CSS).
- Cache: `~/.colamd-themes/icons/` (override with `--icon-cache <dir>` or `COLAMD_ICON_CACHE`). `--icon-cache` and `--offline` are available on `export-slides` / `export-html` / `export-pdf` / `export-pptx` / `export` / `ppt`; MCP export tools accept `offline` and `iconCache`.
- Malformed tokens, tokens inside code/comments/frontmatter, and 404 icons stay literal text. With `--offline` (or network failure with no cache), a cache miss aborts with a readable error before writing any output file.

### Markdown → PPT Markdown → 16:9 PDF

```bash
# 一键：生成 deck + 校验 + 导出 16:9 PDF + PDF 内容检查
colamd-themes ppt report.md
colamd-themes ppt report.md -t elegant -d out/ --deck-brand "品牌" --deck-title "年度报告" --deck-meta "2026.11"

# 分步（需要中间产物时）
colamd-themes to-slides report.md -o report.slides.md
colamd-themes export-slides report.slides.md -t elegant
colamd-themes check-pdf report.slides.pdf -d report.slides.md
```

按内容结构自动分页并推断上述 15 种版式，生成 deck 块与页头块（kicker/chapter 随章节推进）。

**内容适配（默认开启，`--no-adapt` 关闭）**：生成时按版式契约补齐 `**行标题**`、kpi 无数字 / timeline 无日期时降级为 matrix、列表超量拆续页（`label: 标题（续）`）、超长段落按句末拆页。项数沿用上游约定（agenda 3-6、kpi 2-6、timeline 3-6、steps 3-5、matrix 3-8、closing 2-8），超出才拆页。

导出（平台 ≥ 2.8.0）与放映同标度：纸面是 1920×1080 设计空间（20×11.25in，PDF 1440×810pt），正文 25.92px。任一页装不下纸面时由平台**整页 `zoom` 等比缩放压回一页**，CLI 不再做字号微调——`PDF-03`（页数 = deck 页数）由该机制保证。主题里旧的「导出纸面校准」（按 1280×720@24px 纸面 ÷36 换算的压缩块）在 2.8.0 下会造成二次缩小，必须移除。

### 总到分精炼生成（长文档 → 精炼幻灯片）

`ppt`/`to-slides` 是**结构快路径**：只切页打标签，原文逐块照搬，适合短文档。长文档直接走它会产出冗长、未提炼的 deck。此时改用本工作流——**总到分**总结提炼内容、落盘 plan 审阅、按有效内容选版式、一次性生成，不反复拉锯。方法论参考 guizang-ppt-skill：幻灯片只放「观众此刻必须看见的结论、结构和证据」。

**阶段① 总**：通读源文档，产出全局总结（核心结论 2-3 句）+ 叙事弧（Hook 钩子 / Context 定调 / Core 主体 / Shift 转折 / Takeaway 收束）+ 章节划分与页数预算（按 15 版式契约项数与单页容量：≤14 行、每行 ≤46 字估算）。

**阶段② 分**：写 `<name>.plan.md`（与源 md 同目录），逐页规划：

```markdown
# Deck Plan — <title>
- source: report.md · pages: 14 · theme: elegant · date: 2026-11-22
- 全局总结: <2-3 句：核心结论 + 叙事弧>
- 章节: A开篇(1-2) B…(3-7) C…(8-12) D收束(13-14)

| 页 | 版式 | 章节/kicker | 页面目的 | 有效内容（浓缩后） | 选版理由 |
|---|---|---|---|---|---|
| 1 | cover | — | 定调 | h1 主标 / h2 副标 / 导语一句 | 首页契约 |
| 2 | agenda | A·开篇 | 路线图 | 4 章 `**章名** 一句话` | 有序 4 项 ∈3-6 |
| … | … | … | … | … | … |

每页容量核对: 估算行数 ≤14、行宽 ≤46 字；项数符合版式契约。
删减清单: 丢弃 <背景铺垫/过渡段/重复细节>；保留 <结论/数据/证据/引言/行动项>。
```

- **浓缩规则**：丢弃背景铺垫、过渡段、hedging、不带数字/结论的次要例子；保留结论、数据、证据、直接引语、决策/行动项。超容量先删文案或拆页（`label: 标题（续）`），**不压字号**。
- **版式选择（按有效内容形状）**：有数字→kpi 或单条 stat、有日期→timeline、有序→agenda/steps、无序并列→matrix、双 h2→two-col、图/Mermaid→figure、整页表格→table、金句→quote、末页行动→closing、单标题+一句→section、`#` 单标题隔页→chapter、`##` 单句主张→statement。
- **kicker/chapter 去重**：chapter = 跨页稳定的栏目标签；kicker = 本页独一份钩子短句；两者不互相翻译。
- **节奏**：避免连续 3 页同版式；每 3-4 页插一个 section 呼吸页；cover 开场、closing 收尾。

**审阅门**：plan 文件交用户确认后才进入阶段③；用户对 plan 的修改直接改进生成输入，避免生成后反复翻修。

**阶段③ 生成**：依已确认 plan **一次性**写出 `<name>.slides.md`（deck 块 + 每页 `<!-- slide: -->` 指令，语法见 Directive syntax），然后固定序列：

```bash
npx tsx src/cli.ts validate <name>.slides.md --json                 # 第 1 次 — 只修报告项（至多一轮）
npx tsx src/cli.ts export-slides <name>.slides.md -t <theme> --json # PDF-01…07 内嵌
```

- **不反复拉锯**：从已确认 plan 单次生成；validate 至多两次（首轮 + 一轮修复），第二次仍失败即停并报告（Stop on failure），只补丁报告行、绝不整篇重生成；export 仅一次。**禁止**对手写 deck 调用 `ppt`/`to-slides`（会重复生成指令块）。

### Slide rule validation

```bash
colamd-themes validate deck.md
```

- **SLIDES-01** (MUST_NOT)：slide 页头块出现在页首内容之后（上游会降级为普通注释）
- **SLIDES-02** (MUST_NOT)：版式名不符合 `[a-z][a-z0-9-]*`
- **SLIDES-03** (SHOULD)：未知版式名（无害降级）
- **SLIDES-04/05** (MUST_NOT)：页头块字段键 ∉ kicker/label/chapter、deck 键 ∉ logo/brand/title/meta
- **SLIDES-06** (MUST_NOT)：slide-css 含 `position: absolute/fixed`、`z-index`、伪协议 URL
- **SLIDES-07** (SHOULD)：版式内容不匹配——项数超出契约、缺少 `**行标题**`、kpi 无数字、timeline 无日期、figure/quote/two-col 缺少对应主体
- **SLIDES-08** (SHOULD)：估算单页内容超容量，导出时可能把一页挤出两张纸

### Export PDF content checks (PDF-01…07)

导出产物的内容契约（CSS 契约管「进渲染器的」，PDF 契约管「出渲染器的」）。
`export-pdf` 每次导出后**自动执行**并打印报告；也可对任何已有 PDF 单独检查：

```bash
colamd-themes check-pdf out.pdf                    # 自动判定文档/幻灯片
colamd-themes check-pdf out.pdf -d deck.md         # 提供配对 deck → 页数/chrome 检查
```

- **PDF-01** (MUST)：PDF 可解析（pdf-parse 子进程页文本提取，≥1 页）
- **PDF-02** (MUST)：页面尺寸一致；幻灯片导出必须是 16:9 纸型
  （1920×1080 @96dpi = 20×11.25in = **1440×810pt**，2.8.0 起；文档式导出为 A4/Letter，仅查一致性）
- **PDF-03** (MUST)：slide 页数 = deck 页数（提供 `-d deck.md` 或 deck 指令时）——
  平台已把溢出页整页 zoom 压回一页；若仍不一致，多为分页线未被打上页码类（deck 分页语法问题）
- **PDF-04** (SHOULD)：无空白页（某页文本抽取 < 5 字符）
- **PDF-05** (SHOULD)：deck 标题（chrome）出现在 PDF 文本中（去空白比对，
  规避 Chromium 字形切分插空格）
- **PDF-06** (SHOULD)：页面文本不得出现字面 `<!-- deck`（deck 指令块被当正文
  打印，常见于源文件带 BOM 或非 UTF-8 编码）。`export-slides` 会自动剥离 BOM，
  应用内导出需自行检查编码；有意演示指令语法的页面可忽略该提示
- **PDF-07**（MUST 当 `--tagged` 期望时 / SHOULD 对标题跳级）：结构标签
  （`/MarkInfo << /Marked true >>` + `/StructTreeRoot`）存在；标题层级连续
  （H1 直接跳 H3 报 SHOULD）。`--tagged` 在 export-pdf / export-slides / ppt /
  export / check-pdf 上可用，默认关闭；产物由 `src/tagged-pdf.ts` 经 pdf-lib
  规范化（/Lang、/ViewerPreferences），原生 tagging 缺失时按 Markdown 注入兜底
  结构树（标题 / 段落 / 列表 / 表格 / 链接）；`check-pdf --json` 输出 `tagged: true/false`

实现要点：pdf-parse 必须跑在**干净的 `node -e` 子进程**里——pdf.js v1.10 的
worker 在 tsx/esbuild 转换环境下会确定性误报 `bad XRef entry`（对真实
Chromium 导出文件同样成立）；buffer 走 stdin，结果走 stdout JSON，
pdf-parse 的解析路径由 CLI 侧 `createRequire` 解析后经环境变量传入。
MUST 违规使命令以退出码 1 结束。

### PPT style tokens (--slide-*)

Upstream `slides.css` defines ~26 `--slide-*` tokens on `:root` (title font/size/weight/tracking, kicker, chrome, page padding, KPI/quote sizes). Themes can override them — **`--ppt [style]`** emits a token section into the generated theme:

```bash
colamd-themes from-url <URL> -n my-brand --ppt sans   # presets: serif | sans | mono
```

- serif = 上游杂志衬线默认；sans = Notion 气质（无衬线、居中封面）；mono = Writer 气质（等宽标题）。品牌层只派生 `--slide-title-font` / `--slide-mono` / `--slide-title-weight`，版式字号阶梯保持上游默认。
- **v0.6.1 全量版式令牌**：`from-html` 模板来源提供设计提示（`--sz-*` 字号阶梯 + template.json 的 mood/density/formality/scheme）时，生成 **24 个按页类型定制的令牌**——封面/章节/收页字号阶梯取自模板 display/body 比例，页标题 / KPI / 引言 / kicker / chrome / 页边距按气质（bold/quiet/tech）与密度调校；`--ppt` 不带值时信任按 display 字体自动判定的预设。无设计提示的主题保持仅品牌层输出（向后兼容）。
- 自定义主题 CSS 在 slides.css 之后加载，`:root` 同权重后到先赢；不要写 `body.theme-custom`（文档契约死选择器）。**2.8.5 令牌清单 31 个**（与 2.8.0 相同；新增 `--slide-body-size` `--slide-chrome-pad-y` `--slide-chrome-logo-h` `--slide-foot-pad-y` `--slide-img-max-h` `--slide-figure-max-h`，移除 `--slide-page-top-pad-print`）；其中视口派生的 8 个令牌在导出时被平台按纸面（1920×1080 设计空间）钉成固定 px，主题对这些令牌的覆盖只在放映视图生效，纸面恒为上游值。
- 手写主题里的幻灯片规则须遵守：**SLIDE-01** (SHOULD) 只用已知令牌；**SLIDE-02** (MUST_NOT) `.cm-md-page-*` / `.cm-md-slide-*` / `.slide-chrome|foot|ghost` 必须包裹在 `body.presenting` 或 `body.slides-printing` 作用域下（裸写污染编辑视图）；**SLIDE-03** (SHOULD) 标题字体栈含中文字族并以 generic family 结尾。
- **标题中文回退**：`--slide-title-font` 以 `serif` 结尾时，把 `var(--font-body)` 插到第一个中文衬线族之前（例：`"DM Serif Display", var(--font-body, sans-serif), "Noto Serif SC", "Songti SC", Georgia, serif`）。中文标题跟随文档正文无衬线字体，不再命中 Noto Serif SC / Songti SC / 宋体；Latin 仍用主题 display 字体；中文衬线排在栈首的主题保持原样。DSH 渲染层会自动做同样的插入，手写主题显式写入可让应用放映与 CLI 导出保持一致。
- 平台需 ≥ 2.7.13 才消费这些令牌（compat 行「幻灯片版式」）；旧平台下令牌惰性。文档式 `export-html` / `export-pdf` 仍是文章排版；需要真正的 16:9 幻灯片 PDF 用 `export-slides` / `ppt`（compat 行「PPT 导出」，要求 lib 暴露 `enterSlidesPrintLayout` / `exitSlidesPrintLayout` 且 ≥ 2.8.0 —— 2.8.0 起导出与放映同标度并整页 zoom 压页，旧平台会给出可操作的升级命令）。

## 2.8 Contract Constraints

- Variables live in `:root`; anything in `body.theme-*` is ignored
- Live variables only: `--bg-color --text-color --text-secondary --text-muted --border-color --link-color --code-bg --code-block-bg --code-block-text --blockquote-border --blockquote-bg --table-header-bg --selection-bg --highlight-bg --font-body --font-mono --editor-font-size --editor-column-width` + `--pele-*`
- Dead variables are rejected: `--surface-color` `--surface-alt` `--text-dim` `--heading-color` `--accent-*` `--hr-color` `--code-color` `--code-block-color` `--table-border` `--scrollbar-thumb*` `--mermaid-*` `--radius-*` `--content-width` `--font-size-root` `--font-scale-*` `--line-height-*` `--font-heading` `--font-code` `--font-mermaid`
- Editor selectors only: `#editor .cm-content` + `.cm-md-*` (CodeMirror 6 has no `<h1>` / `<blockquote>` elements)
- No vertical padding on `.cm-md-blockquote` / `.cm-md-codeblock` (one div per line)
- No `pt` units; use `px` / `em` / `rem`
- No `!important` (except `print-color-adjust` in `@media print`)
- Export DOM styling goes on `.colamd-document` (semantic tags), not `.cm-md-*`
- Generated CSS ≤ 300 lines
- Font stacks must include CJK fallback and end with generic family

## Reference-Template Refinement (page-by-page replication)

Use when the task is to reproduce a multi-page PPT template
(`beautiful-html-templates/templates/<slug>/template.html`) as a ColaMD 2.7.13+
slide theme (`themes/<slug>.css`) with strict fidelity. Full methodology:
`docs/slide-theme-replication.md`. Reference themes: `themes/biennale-yellow.css`
(header / token / section-1.6 structure) and `themes/pin-and-paper.css`
(page-background layer chain).

### Workflow

1. **Read the template**: `:root` palette + fonts, then every page section's
   background / title / subtitle / body / object box (padding, radius, shadow).
2. **Map pages to layouts**: cover / section / chapter / statement / agenda / kpi /
   stat / timeline / steps / matrix / two-col / table / figure / quote / closing.
   A mapping supplied by the user
   always wins over your own inference; record it in the file header and §1.5.
3. **Convert**: 26px per em (presenting base `clamp(17px,1.35vw,26px)` @1920×1080);
   template px ÷ 26, taking clamp() landing points at 1920. For inline children,
   fix the li base size first, then divide by that scale.
4. **Write**: §1.5 `--slide-*` tokens (formula in every comment) → §1.6 scoped
   per-layout rules (composite selectors, SLIDE-02 scopes) → §2/§3 mirrored
   editor/export rules → §4 print.
5. **Validate**: `npx tsx src/cli.ts validate themes/<slug>.css` must report
   contract pass + slide-layout support + zero SLIDE- / SLIDES- / CSS-03
   findings. Paradigm deviations (SL- / CR- / NT- rules) are allowed only for
   identity items documented in the file header, and must be declared
   machine-readably so `validate` stays green in batch/CI:

   ```css
   /* colamd-allow: SL-01, CR-04 */
   ```

   Only identity-rule families are waivable; contract/mechanical rules
   (`CSS-*`, `SLIDE-*`, `SLIDES-*`) cannot be waived, and waived items are
   still reported under `waived` in `--json`. Never waive a real contrast
   problem — darken the text color instead (e.g. accent stays decorative,
   links get a ≥4.5:1 shade).

### Fidelity checklist (walk every page)

- **Background**: swapped-background pages need the full 5-layer chain; ordinary
  pages must not paint a page-level background.
- **Title**: family / weight / size / line-height / tracking / color / alignment /
  max-width.
- **Subtitle & kicker**: size, tracking, transform, opacity.
- **Body**: li base scale + `.cm-md-strong` row title + `.cm-md-listmark`
  number/date; redraw card borders instead of keeping capsule defaults.
- **Position**: page-level vertical centering, page padding, object-box width
  (border-box, padding included), inter-row gaps.

### Batch runs

One theme = one file, so templates can be dispatched in parallel (max 5
concurrent sub-agents). After each batch verify the file's size/mtime actually
changed — an unchanged file means a lost run, so re-dispatch it. Run `validate`
once over every theme at the end.

## CSS Pitfall Quick Reference

> When adjusting themes, follow these rules strictly. Reference `themes/template.css` and the upstream examples in `ColaMD-extend/resources/templates/themes/`.

### 1. Root Block

**Pitfall:** Declaring variables on `body.theme-custom`. **Correct:** `:root { ... }` — the editor inherits from the document root only.

### 2. Body Text First-Line Indent

**Pitfall:** `#write p` matches nothing. **Correct:** `#editor .cm-content .cm-line { text-indent: 2em; }`, then reset `text-indent: 0` on heading / quote / code / list / rule / mermaid lines.

### 3. Indent Exclusion

**Pitfall:** Indent leaks into quotes, code and lists because every markdown line is a `.cm-line`. **Correct:** enumerate all `.cm-md-*` line classes in the reset block (template §2.5).

### 4. List Indentation

**Pitfall:** Assuming `ul/ol/li` elements exist. **Correct:** CodeMirror marks list depth with `.cm-md-li-0` … `.cm-md-li-6` on the line; style those classes, never `li::before`.

### 5. Quote / Code Block Padding

**Pitfall:** Adding `padding: 12px 16px` to `.cm-md-blockquote`. **Correct:** only `padding-left` / `padding-right` — vertical padding is applied once per line.

### 6. Pele Diagram Colors

**Pitfall:** Writing `themeVariables` or Mermaid `classDef` in the theme. **Correct:** override `--pele-*` on `:root`; the SVG reads them at render time.

### 7. Layout class and line-role class share one div

**Pitfall:** `.cm-md-slide-quote .cm-md-blockquote` (descendant form). **Correct:** `.cm-md-slide-quote.cm-md-blockquote` — the layout class is a line decoration stamped on the same div, so upstream descendant selectors miss in the editor DOM.

### 8. Page-level vertical centering

**Pitfall:** The template centers every page (`.slide` = flex column + `justify-content:center`), while upstream only centers cover / section / chapter / statement / closing / two-col. **Correct:** single-column layouts get `display:flex; flex-direction:column; justify-content:safe center; min-height:92vh`. Card grids (kpi / matrix / steps / timeline / stat) must keep inline-block flow, so use `flex-wrap:wrap` + `align-content:safe center`, cards `flex:0 0 auto`, every other line `flex:0 0 100%`; also `display:none` the page directive and zero the first line's top padding.

### 9. Per-item color rotation

**Pitfall:** Painting every card with the first card's color. **Correct:** target index N with `:nth-child(2 of .cm-md-slide-kpi.cm-md-li) .cm-md-strong` (Chrome 111+); older engines fall back to the base color.

### 10. No commas inside `:nth-child(... of ...)`

**Pitfall:** `:nth-child(1 of A, B)` — the validator splits the selector at the comma and flags the second half as unscoped (SLIDE-02). **Correct:** one selector per rule, e.g. `:nth-child(1 of .cm-md-slide-section.cm-md-li)`.

### 11. Object-box width is border-box

**Pitfall:** A template `max-width:750px` already includes its 56px padding; drawing the rows at `max-width:866px` makes the box 116px too wide. **Correct:** keep the template's outer width and subtract padding from the content width — never add.

### 12. Upstream `.cm-md-li` margins

**Pitfall:** Adding `padding-block` for list gaps while upstream keeps `margin:0.45em 0` turns an 18px gap into 29px. **Correct:** zero `margin-block` first; detect first/last rows with `:has(~ .cm-md-slide-x.cm-md-li)` (not `+`) so blank lines do not break detection.

### 13. Verify before inventing

**Pitfall:** Assuming a decorative or motion layer exists on a page. **Correct:** full-text search the template first; when it is absent, say so in the header's "not replicated" note instead of inventing a layout.

## Architecture

```
Source → Extractor → ThemeStyle → Color System + Pele + Validators → CSS (2.8.5 contract)

Markdown → Puppeteer + ColaMD renderer → HTML / PDF
```

> Export runs the ColaMD 2.x library renderer (`@bytechain.cn/colamd@^2.8.5` ships `dist/lib/colamd-renderer.js` + `colamd.css`); the same CM6 editor as the app runs headless via Puppeteer. The `dist/lib` entry still carries the 2.8.3 print-spacer behavior (only cover / closing pages get a spacer, and section page-start print padding is not reset), so `src/renderer.ts` installs a temporary print-time compatibility layer that resets the section padding and adds the 2.8.4+ per-page spacer, then clears it after export. Theme CSS is consumed directly as `:root` declarations and `buildExportHTML({ title })` serializes only contract live variables. Generated CSS targets the 2.8.5 contract (variable set unchanged since 2.7.7, machine-readable as `themes/contract.json` in the npm package), so it carries over unchanged. Platform upgrades are handled by a compat layer (`src/compat.ts`): contract drift is reported by `validate` and non-fatally at export, and the renderer API surface is probed at init — upgrades produce actionable diagnostics, not crashes.
