[English](Theme-Extraction) | **简体中文**

# 主题提取

主题提取把已有设计来源转换为 ColaMD **2.8.5 契约** CSS 主题。支持五种来源，另有自动识别的 `extract` 命令。

## 来源类型

| 来源 | 命令 | 读取内容 |
|---|---|---|
| 网页 | `from-url <url>` | CSS 规则、选择器特异性、内联样式、推导色板 |
| 本地 HTML | `from-html <file>` | 同目录 `template.json`（可选）与 `:root` 自定义属性 |
| Word | `from-docx <file>` | 通过 mammoth 读取 H1–H6、表格、代码块 |
| PDF | `from-pdf <file>` | 通过多层启发式提取排版元数据 |
| DESIGN.md | `from-design-md <file>` | YAML frontmatter 令牌（`colors` / `typography` / `spacing` / `diagram`）与 prose |
| 以上任意一种 | `extract <source>` | 按扩展名或 URL 协议自动路由 |

## `from-url`

```bash
cthemes from-url "https://example.com" --name my-theme
```

URL 提取器会：

- 用 Axios 抓取页面；
- 用 `css-tree` 解析 CSS 规则，并结合选择器特异性合并内联样式；
- 从胜出规则推导协调色板；
- 启用 SSRF 防护：协议白名单、私有网络地址拦截，以及逐跳重定向校验（最多三跳）。

如果页面使用的 Web 字体本机未安装，生成的主题会回退到 [主题契约](Theme-Contract-zh) 中描述的中文安全字体栈。

## `from-html` 与 `template.json`

```bash
cthemes from-html templates/vellum/template.html -n vellum --ppt -o themes/vellum.css
```

同目录存在 `template.json` 时，其内容为权威元数据：

```json
{
  "slug": "vellum",
  "tagline": "Warm editorial paper",
  "typography": {
    "display": "\"Fraunces\", \"Noto Serif SC\", serif",
    "body": "\"Source Sans 3\", \"Noto Sans SC\", sans-serif",
    "mono": "\"JetBrains Mono\", monospace",
    "serif_cn": "\"Noto Serif SC\", serif",
    "sans_cn": "\"Noto Sans SC\", sans-serif"
  },
  "scheme": "light",
  "density": "low",
  "formality": "high",
  "mood": ["quiet"]
}
```

| 字段 | 作用 |
|---|---|
| `slug` / `tagline` | 主题名称与描述 |
| `typography.display` / `body` / `mono` | 基础字体栈 |
| `typography.serif_cn` / `sans_cn` | 中文回退字体 |
| `scheme` | 幻灯片明暗基调 |
| `density` | `low` 或 `high`；其他值使用默认幻灯片间距与页边距 |
| `formality` | 预留元数据字段；当前不影响幻灯片令牌 |
| `mood` | 字符串数组，如 `["bold"]`、`["quiet"]` 或 `["tech"]`，调校按版式分配的字号阶梯 |

颜色来自模板的 `:root` 自定义属性。语义令牌名精确匹配优先，明度与饱和度启发式兜底。色板会经过清洗，以满足明度排序（SL-04）与对比度规则（CR-02）。

## `from-docx` 与 `from-pdf`

```bash
cthemes from-docx report.docx --name corporate
cthemes from-pdf paper.pdf --name academic
```

- DOCX 提取使用 mammoth，将标题层级、表格样式与代码块映射为主题变量。`mammoth` 是开发依赖，因此全局安装的 CLI 需要先在当前项目中安装本包依赖（例如在仓库检出目录执行 `npm install`），才能加载它并使用 `from-docx` 或 DOCX 自动识别。
- PDF 提取对文本使用多层启发式；由于 PDF 的语义样式信息少于 DOCX，这一路径刻意保持保守。

## 自动识别

```bash
cthemes extract source.docx --name auto-theme
cthemes extract https://example.com --name auto-theme
cthemes extract templates/vellum/template.html --name auto-theme
```

`extract` 按扩展名（`.html` / `.htm`、`.docx`、`.pdf`、作为 DESIGN.md 处理的 `.md`）或 URL 协议路由。

## DESIGN.md 来源

```bash
cthemes from-design-md design.md --name my-theme
cthemes export-design-md elegant -o elegant.design.md
```

DESIGN.md 文件在 YAML frontmatter 的 `colors` / `typography` / `spacing` / `diagram` 分区中携带 27 个契约活变量（`--pele-*` 归入 `diagram`）。`export-design-md` 可从任意主题（内置、已注册自定义或 `.css` 路径）写出该文件，并追加自动生成的 prose：概览、语气与使用建议、完整令牌对照表以及 ColaMD 2.8 契约约束。导入时文件中出现的令牌全部原样保留，CSS → DESIGN.md → CSS 无损往返；缺失令牌回退 ColaMD 默认值并给出 warning，对比度不足的色板报告 WCAG `CR-*` warning。frontmatter 缺失、YAML 语法错误或缺少 `colors` 分区会给出可读报错。

外部样式导入（`from-url` / `from-html` / `from-docx` / `from-pdf` 及其 `extract`）统一经过该桥接：提取结果先写成同目录同名的 `<name>.design.md`，由 `validateDesignMd` 校验合格性（`DESIGN-01`…`DESIGN-05`：YAML/结构、危险取值、缺失令牌、`pt` 单位、字体栈），通过后再以 DESIGN.md 中的令牌渲染最终 CSS。`MUST` / `MUST_NOT` 失败会在写入任何 CSS 之前中止提取。`cthemes validate <file.design.md>` 可单独校验 DESIGN.md。

仓库在 `design-md/` 下预置了完整的 DESIGN.md 集合：60 个契约主题位于 `design-md/themes/`，12 个内置主题位于 `design-md/builtin/`，全部通过 `validateDesignMd`（0 MUST / MUST_NOT）。用 `npm run design:md` 重新生成，`npm run check:design` 校验，`npm run verify:design` 逆向校验一致性。

### 逆向校验机制

```bash
npm run design:md          # regenerate design-md/ from every shipped theme CSS
npm run check:design       # validate every DESIGN.md against DESIGN-01…DESIGN-05
npm run verify:design      # reverse each DESIGN.md to CSS and check consistency
node scripts/verify-design-md.js --out .tmp/reversed --verbose
```

`scripts/verify-design-md.js` 遍历每个 `design-md/themes/<id>.design.md` 与 `design-md/builtin/<id>.design.md`，与对应源 CSS（`themes/<id>.css` 或 `themes/core/colamd-<id>.css`）配对，并校验：

1. **DESIGN.md 合规性** —— `validateDesignMd` 报告 0 个 `MUST` / `MUST_NOT`（任一违规即标记文件无效并中止校验）。
2. **逆向生成** —— 用 `designMdToThemeStyle` 导入 DESIGN.md，再以 `generateCss` 渲染，路径与 `from-design-md` 完全相同。
3. **活变量一致性** —— `resolveLiveTokens(sourceCss)` 与 `resolveLiveTokens(reverseCss)` 的 27 个活变量必须全部一致（0 个令牌不匹配）。
4. **CSS 契约** —— `validateThemeCss(reverseCss)` 必须报告 0 个 `MUST` / `MUST_NOT` 失败。

可选用 `--out <dir>` 将逆向生成的 CSS 写入 `<dir>/themes/<id>.css` 与 `<dir>/builtin/<id>.css`，用 `--verbose` 打印逐文件结果行（`27/27 live variables matched · contract passed`）。任一 DESIGN.md 无效、令牌不匹配或契约失败都会以退出码 `1` 结束，并已纳入 `npm run check:all`。

范围说明：本校验针对令牌与契约一致性。DESIGN.md 有意只建模 27 个活变量，因此逆向 CSS 使用标准生成器模板 —— 主题特有的版式选择器、`colamd-allow` 身份豁免与 `--slide-*` 令牌不会编码进 DESIGN.md。种子色板的对比度偏差会以导入 warning（`CR-*`）呈现，而非契约失败。

## 幻灯片令牌生成

加上 `--ppt` 会在文档主题之外同时生成 `--slide-*` 令牌区：

```bash
cthemes from-url "https://example.com" --name my-brand --ppt sans
```

| 取值 | 预设 |
|---|---|
| `--ppt` | 由提取器自动判定 |
| `--ppt serif` | 杂志衬线默认 |
| `--ppt sans` | 类 Notion 的无衬线标题与居中封面 |
| `--ppt mono` | 类 Writer 的等宽标题 |

当来源提供设计提示（`--sz-*` 字号阶梯与 `template.json` 的 mood / density / formality / scheme）时，提取器会生成完整的按页类型令牌：封面、章节、收页阶梯取自模板自身字号体系，页标题、KPI、引言、kicker、chrome 与页边距按气质调校。没有设计提示的主题仅保留品牌层输出（标题字体、等宽字体、标题字重）。

## 校验与 `--force`

提取在写出前会校验生成的 CSS。MUST/MUST_NOT 违规会抛出 `ThemeContractError`，不会写出文件。

```bash
# Deliberate paradigm deviation, after human review
cthemes from-url "https://example.com" --name my-theme --force
```

仅在合法的设计身份偏差上使用 `--force`（例如纸底颜色有意突破饱和度规范）。契约类与机械类规则（`CSS-*`、`SLIDE-*`、`SLIDES-*`）不可豁免。真实对比度问题必须通过加深文字色解决，而不是强制写出。

## 批量提取

```bash
for dir in templates/*/; do
  name=$(basename "$dir")
  cthemes from-html "$dir/template.html" -n "$name" --ppt -o "themes/$name.css"
done
```

最后对所有生成文件执行一次 `cthemes validate`。由于每个输出都是独立文件，并行提取是安全的；并发数控制在五个以内。

## 提取选项

| 参数 | 说明 |
|---|---|
| `-n, --name` | 主题名称 |
| `-o, --output` | 输出 CSS 路径 |
| `-d, --themes-dir` | 主题目录（默认：`themes/`） |
| `-c, --color-system` | 强制指定色彩系统 |
| `-A, --auto-match` | 自动匹配色彩系统 |
| `--force` | 契约失败时仍写出 |
| `--ppt [style]` | 生成幻灯片令牌（`serif` / `sans` / `mono`） |

---

**相关页面：** [主题契约](Theme-Contract-zh) · [主题与色彩系统](Themes-and-Color-Systems-zh) · [CLI 命令参考](CLI-Reference-zh)
