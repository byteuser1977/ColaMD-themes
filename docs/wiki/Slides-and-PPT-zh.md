[English](Slides-and-PPT) | **简体中文**

# 幻灯片与 PPT

ColaMD 2.7.13+ 引入了幻灯片版式系统，2.8.0 让幻灯片导出与放映视图采用同一标度。deck 就是普通 Markdown：用 `---` 分页，每页可以以指令注释开头。

## Deck 格式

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

规则：

- deck 块在文档顶部一次性设置 chrome（`logo`、`brand`、`title`、`meta`）。
- deck 块之后直接写第一页内容。不要紧跟 `---`，否则该块会被切成一张空白首页。
- 页头块**只在页首生效**：必须出现在该页第一个真实内容之前。
- 页头块第一行是版式名，需匹配 `[a-z][a-z0-9-]*`。
- 页字段只允许 `kicker`、`label`、`chapter`。
- 支持单行 `<!-- slide: cover -->` 与旧写法 `<!-- slide-kicker: ... -->`。
- deck 元数据也支持单行指令，例如 `<!-- deck-brand: ... -->`、`<!-- deck-title: ... -->`、`<!-- deck-meta: ... -->` 与 `<!-- deck-logo: ... -->`。

## 页面角色

| 元素 | 角色 |
|---|---|
| 第一个标题（`h1` 或 `h2`，同权） | 页标题 |
| 标题后的第一段 | 导语 |
| 标题前紧邻的段落 | 兜底 kicker |

## 页内样式

```markdown
<!-- slide-css h1 { letter-spacing: -0.02em; } -->

<!-- slide-js document.querySelectorAll('.cm-md-page-title') -->
```

- `slide-css` 会经过白名单清洗，拒绝 `position: absolute/fixed`、`z-index` 与伪协议 URL。
- `slide-js` 在放映沙箱中执行，导出时不执行。

## 15 种版式

| 版式 | 内容约定 |
|---|---|
| `cover` | 首页：`h1` 主标题、`h2` 副标题、首段导语 |
| `section` | 一个短标题加一句说明，大留白 |
| `chapter` | 章节隔页：`#` 标题，放映时整页居中（2.8.3） |
| `statement` | 大字主张：一个 `##` 句子，行宽放宽、行距收紧（2.8.3） |
| `agenda` | 3–6 项有序列表：`**章名** 说明` |
| `kpi` | 2–6 项无序列表：`**数字 + 单位** 说明` |
| `stat` | 单个无序项：`**数值** 说明`；居中、数字用强调色（2.8.3） |
| `timeline` | 3–6 项带日期列表：`**2019** 事件` |
| `steps` | 3–5 项有序列表：`**步骤名** 说明` |
| `matrix` | 3–8 项无序列表：`**名称** 说明` |
| `two-col` | 两个 `h2` 对半排列（左论点 / 右证据） |
| `table` | 整页只有一个 Markdown 表格；表头定标、偶数行淡底（2.8.3） |
| `figure` | 以图片、Mermaid 或表格为主体 |
| `quote` | 以引用块为主体；引用后一行可作署名 |
| `closing` | 末页行动清单，2–8 项 |

未声明版式的页面回退到默认文章版式。未知版式名会无害降级。

## 命令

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

推荐使用 `ppt`。它会在内部完成指令契约与内容契约校验、PDF 导出，以及 PDF-01…06 检查。

## 结构快路径与总到分精炼工作流

`to-slides` 与 `ppt` 是**结构快路径**：自动分页、推断版式、逐块照搬原文，适合短文档。

长文档请使用**总到分精炼工作流**：先总结，再规划、审阅，最后一次性生成。

### 阶段一 —— 总

通读源文档并产出：

- 2–3 句全局结论；
- 叙事弧：Hook / Context / Core / Shift / Takeaway；
- 章节划分与页数预算。

容量估算：每页最多 14 行，每行最多 46 个字符。

### 阶段二 —— 分

在源文件旁写 `<name>.plan.md`：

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

浓缩规则：

- 丢弃背景铺垫、过渡段、hedging，以及没有数字或结论的次要例子。
- 保留结论、数据、证据、直接引语、决策与行动项。
- 超出容量时先删文案或拆页（`label: Title (continued)`），绝不压小字号。

按内容形状选择版式：

| 内容形状 | 版式 |
|---|---|
| 数字 | `kpi` 或单条 `stat` |
| 日期 | `timeline` |
| 有序步骤 | `agenda` 或 `steps` |
| 并列条目 | `matrix` |
| 两个 `h2` 块 | `two-col` |
| 图片或 Mermaid | `figure` |
| 整页表格 | `table` |
| 引言 | `quote` |
| 末页行动 | `closing` |
| 短标题加一句说明 | `section` |
| `#` 隔页标题 | `chapter` |
| 单个 `##` 主张 | `statement` |

`chapter` 是跨页稳定的栏目标签；`kicker` 是本页独有的钩子短句。两者不要互相翻译。

节奏：避免连续三页使用同一版式；每 3–4 页插入一个 `section` 呼吸页；以 `cover` 开场、`closing` 收尾。

### 审阅门

生成前由用户确认 plan。用户对 plan 的修改直接成为生成输入。

### 阶段三 —— 一次性生成

依据已确认的 plan 写出 `<name>.slides.md`，然后执行固定序列：

```bash
npx tsx src/cli.ts validate <name>.slides.md --json
npx tsx src/cli.ts export-slides <name>.slides.md -t <theme> --json
```

只修补报告指出的行，绝不整篇重生成。不要对手写 deck 运行 `ppt` 或 `to-slides`：它已经带有 deck 块与逐页指令，重复运行会追加冲突指令块。

## Deck 校验（`SLIDES-*`）

| 规则 | 级别 | 要求 |
|---|---|---|
| SLIDES-01 | MUST_NOT | 页头块出现在页面内容之后 |
| SLIDES-02 | MUST_NOT | 版式名不匹配 `[a-z][a-z0-9-]*` |
| SLIDES-03 | SHOULD | 未知版式名（无害） |
| SLIDES-04 | MUST_NOT | 页字段超出 `kicker` / `label` / `chapter` |
| SLIDES-05 | MUST_NOT | deck 字段超出 `logo` / `brand` / `title` / `meta` |
| SLIDES-06 | MUST_NOT | `slide-css` 使用 `position: absolute/fixed`、`z-index` 或伪协议 URL |
| SLIDES-07 | SHOULD | 版式与内容不匹配：项数超出契约、缺少 `**行标题**`、kpi 无数字、timeline 无日期，或 figure/quote/two-col 缺少主体 |
| SLIDES-08 | SHOULD | 估算超容量的页面可能被挤到第二张纸 |

```bash
cthemes validate report.slides.md
```

## PDF 检查（`PDF-01…06`）

`export-pdf` 与 `export-slides` 之后会自动执行，也可手动运行：

```bash
cthemes check-pdf out.pdf
cthemes check-pdf out.pdf -d deck.md
```

| 规则 | 级别 | 要求 |
|---|---|---|
| PDF-01 | MUST | PDF 可通过 pdf-parse 解析，至少一页 |
| PDF-02 | MUST | 页面尺寸一致；幻灯片必须是 1440×810pt 的 16:9 |
| PDF-03 | MUST | 提供 deck 时，幻灯片页数等于 deck 页数 |
| PDF-04 | SHOULD | 无空白页（抽取文本少于 5 个字符） |
| PDF-05 | SHOULD | deck chrome 标题出现在抽取文本中 |
| PDF-06 | SHOULD | 页面文本中没有字面 `<!-- deck`（通常是 BOM 或非 UTF-8 源文件） |

MUST 违规会使命令以退出码 1 结束。

## 设计标度与溢出

- 幻灯片导出使用 **1920×1080 设计空间**（96 dpi 下 20×11.25in）。
- PDF 纸面为 **1440×810pt**。
- 正文固定为 **25.92px**。
- 页面高于纸面时，由平台**整页 `zoom`** 等比压回一张纸，而不是在 CLI 里调字号。
- 因此 PDF 页数始终等于 deck 页数。

不要添加旧的导出纸面校准块（1280×720、24px、除以 36）；在 2.8.0 下它会造成二次缩小。

## 幻灯片样式

- `--slide-*` 是平行变量族；2.8.5 共 31 个令牌。详见 [主题契约](Theme-Contract-zh)。
- 针对幻灯片 DOM 的主题规则必须包裹在 `body.presenting` 或 `body.slides-printing` 作用域下。
- 作为编写约定，以 `serif` 结尾的 `--slide-title-font` 字体栈可以在第一个中文衬线族之前插入 `var(--font-body)`。当前 CLI 导出与 DSH 预览都会保留声明的字体栈，不会自动插入。

## 行内图标（`:icon-<collection>:<name>:`）

- 在幻灯片文字中写 `:icon-mdi:rocket-launch:`、`:icon-material-symbols:home:` 或 `:icon-lucide:zap:`，即可渲染来自 Iconify 的内联 SVG 图标。
- 图标颜色取 `--slide-icon-color`（ColaMD-themes 扩展令牌，默认 `var(--link-color)`，位于 31 个上游 `--slide-*` 令牌之外），尺寸为 `1em`。
- SVG 缓存在 `~/.colamd-themes/icons/` 下；可用 `--icon-cache <dir>` 更改目录，用 `--offline` 禁止联网。未知图标（`404`）与非法名称保留字面文本；离线未命中缓存会干净地中止导出，不产生残缺 PDF。

---

**相关页面：** [导出](Exporting-zh) · [主题契约](Theme-Contract-zh) · [CLI 命令参考](CLI-Reference-zh)
