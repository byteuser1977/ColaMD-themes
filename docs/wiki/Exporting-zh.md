[English](Exporting) | **简体中文**

# 导出

工具提供四个导出命令。它们都通过 ColaMD 应用同款的 `@bytechain.cn/colamd` 引擎渲染，因此编辑器里看到的效果就是导出产物。

## 导出命令

| 命令 | 产物 |
|---|---|
| `export-html <input.md>` | 内嵌主题 CSS、Mermaid 与 KaTeX 的独立 HTML |
| `export-pdf <input.md>` | 文档式 PDF（A4 / Letter / A3） |
| `export-slides <deck.md>` | 1440×810pt 的 16:9 幻灯片 PDF |
| `export <inputs...>` | 对文件或目录批量导出 HTML / PDF |

## HTML 导出

```bash
cthemes export-html report.md -t elegant -o report.html
cthemes export-html report.md -t ./themes/vellum.css -o report.html
```

产物是单个自包含 HTML 文件：

- 主题 CSS 已内嵌；
- 只序列化契约活变量；
- Mermaid 已预渲染为 Pele SVG；
- KaTeX 公式已渲染，需要时内嵌字体。

用任意现代浏览器离线打开即可，不需要服务器或编辑器。

## 文档 PDF 导出

```bash
cthemes export-pdf report.md -t elegant -o report.pdf
cthemes export-pdf report.md -t dark --format Letter -o report-letter.pdf
```

- 纸型：`A4`（默认）、`Letter`、`A3`。
- 导出会刻意使用打印媒体；`print-color-adjust: exact` 保证主题配色不丢失。
- PDF 由 Puppeteer 的 `page.pdf()` 从导出 HTML 生成。
- 打印时不要模拟 `screen` 媒体，主题的 `@media print` 规则必须生效。

## Tagged PDF（可访问性）

```bash
cthemes export-pdf report.md --tagged -o report-tagged.pdf
cthemes export-slides report.slides.md --tagged -o report.slides.pdf
cthemes ppt report.md --tagged
```

- `--tagged` **默认关闭**；不传时导出管线与旧版完全一致（不执行 pdf-lib 后处理）。
- Chromium 先打印语义结构树，`src/tagged-pdf.ts` 再用 pdf-lib 保证 `/MarkInfo << /Marked true >>`、`/StructTreeRoot`、`/Lang`（中文内容为 `zh-CN`）与 `/ViewerPreferences /DisplayDocTitle`；宿主 Chromium 不支持 tagged 输出时，按 Markdown 源注入兜底结构树（标题层级、段落、列表、表格、链接）。
- 用 `check-pdf output.pdf --tagged` 校验（PDF-07）。
- 限制：`--tagged` 只负责文档结构与 PDF 元数据；颜色对比度、图片替代文本、复杂幻灯片版式的阅读顺序仍需作者复核。原生打标质量取决于 Chromium 对 DOM 语义的映射；pdf-lib 兜底树是最小安全网（只有语义标签、无逐字形 MCID），仅用于缺少原生 tagged 支持的 Chromium。

## Iconify 内嵌图标

在 Markdown 正文（标题、段落、列表项、表格单元格）中直接书写 `:icon-<collection>:<name>:`：

```markdown
## :icon-material-symbols:insights: 核心指标

- **99.9%** :icon-mdi:server-network: 可用性

:icon-lucide:shield-check:
```

- 图标按需从 `https://api.iconify.design` 拉取，以原始 SVG 缓存在 `~/.colamd-themes/icons/`（用 `--icon-cache <dir>` 或 `COLAMD_ICON_CACHE` 覆盖）。原始 SVG 只缓存一次，每次导出按 `--slide-icon-color`（默认 `var(--link-color)`）重新着色。
- `--offline` 完全不发起网络请求。非法名称、代码块/行内代码/注释/frontmatter 内的 token，以及 HTTP 404 图标都保留字面文本。离线未命中缓存或断网且无缓存时，会在写出任何产物文件前给出可读报错并中止。
- HTML、文档 PDF、16:9 幻灯片 PDF、DSH 预览/全屏放映与 PPTX 共用同一内联路径（PPTX 中独占一行的图标转为 128×128 PNG 内嵌，正文中的行内图标 token 被清理）。MCP `export_html`、`export_pdf`、`export_pptx`、`ppt`、`export_slides` 支持 `offline` 与 `iconCache` 参数。

```bash
cthemes export-slides report.slides.md -t elegant -o report.slides.pdf
```

- 需要带 `<!-- deck ... -->` 或 `<!-- slide: ... -->` 的 deck Markdown。
- 纸面为 **1440×810pt**（16:9），对应 1920×1080 设计空间。
- 页数等于 deck 页数；溢出由平台缩放。
- 自动执行 PDF-01…07 检查（`--tagged` 附加结构标签）。

若希望一条命令同时生成 deck，请使用 `cthemes ppt report.md`。详见 [幻灯片与 PPT](Slides-and-PPT-zh)。

## 批量导出

```bash
# All Markdown files in a directory → HTML
cthemes export docs/ --format html -t light -d output/

# → PDF
cthemes export docs/ --format pdf -t elegant -d output/

# → both formats in one renderer/browser lifecycle
cthemes export docs/ --format html,pdf -t elegant -d output/

# Multiple explicit files
cthemes export a.md b.md c.md --format pdf -t dark -d output/
```

`--format html,pdf` 共享同一个渲染器与 Chromium 启动过程，比分别运行两次更快。

## 选项

| 参数 | 说明 |
|---|---|
| `-t, --theme` | 内置名称、已注册名称或 `.css` 路径 |
| `-o, --output` | 输出文件路径 |
| `-d, --output-dir` | 批量导出的输出目录 |
| `--format` | 批量：`html`、`pdf`、`html,pdf`；PDF：`A4`、`Letter`、`A3` |
| `--keep-fonts` | 始终内嵌 base64 数学字体 |
| `--tagged` | 产出带结构标签的可访问 PDF（`/MarkInfo` + `/StructTreeRoot`） |
| `--icon-cache <dir>` | Iconify SVG 缓存目录（默认 `~/.colamd-themes/icons`） |
| `--offline` | 仅从本地缓存解析 Iconify 图标 |

## 数学字体优化

当 Markdown 源不含公式（`$$`、`$...$`、`\(..\)` 或 `\begin{..}`）时，导出器会剥离 HTML 中内嵌的 base64 KaTeX 字体。典型导出会从约 1.5 MB（约 40 万 tokens）降到约 57 KB（约 1.5 万 tokens）。当 Agent 需要回读导出产物时，这一点尤其重要。

- 含公式的文档会自动保留字体。
- `--keep-fonts` 强制完整内嵌字体。
- `$1.5M` 这类金额写法不会被误判为公式。

## 渲染管线

```text
Markdown
   │
   ▼
Puppeteer (headless Chromium)
   │
   ├─ local HTTP server serves @bytechain.cn/colamd/renderer (same origin, no CORS)
   ├─ createColaMDEditor({ editable: false })
   ├─ probe export API: applyTheme / setMarkdown / ensureAllPluginsRendered / buildExportHTML
   ├─ applyTheme(name, customCSS?)
   ├─ setMarkdown(content)
   ├─ ensureAllPluginsRendered()  ← Mermaid + KaTeX
   ├─ buildExportHTML({ title }) → standalone HTML
   └─ page.pdf()                 → PDF
```

如果已安装渲染器的 API 与预期不一致，导出会快速失败，并给出已安装版本与修复命令，而不是抛出难以理解的渲染错误。

## PDF 内容检查

`export-pdf` 与 `export-slides` 都会自动执行 PDF-01…07：

| 规则 | 级别 | 要求 |
|---|---|---|
| PDF-01 | MUST | 可解析，至少一页 |
| PDF-02 | MUST | 页面尺寸一致；幻灯片必须是 16:9 |
| PDF-03 | MUST | 幻灯片页数等于 deck 页数 |
| PDF-04 | SHOULD | 无空白页 |
| PDF-05 | SHOULD | deck chrome 标题存在 |
| PDF-06 | SHOULD | 文本中没有字面 `<!-- deck` |
| PDF-07 | MUST* / SHOULD | 期望 `--tagged` 时结构标签（`/MarkInfo`、`/StructTreeRoot`）必须存在；标题层级跳级（H1 → H3）为 SHOULD |

单独检查已有 PDF：

```bash
cthemes check-pdf output.pdf
cthemes check-pdf output.pdf -d deck.md
cthemes check-pdf output.pdf --tagged
```

`check-pdf --json` 会在页数与纸型之外输出 `tagged: true/false`。

## 安全与性能

- **SSRF 防护** —— 对远程来源与资源启用协议白名单、私有地址拦截与逐跳重定向校验。
- **输入校验** —— CSS 文件会检查扩展名、大小（最大 1 MB）与基础有效性。
- **异步 I/O** —— 批量导出使用非阻塞文件操作。
- **模板缓存** —— 最多 10 个模板的 LRU 缓存，30 分钟 TTL，并按 mtime 失效。
- **资源清理** —— 无论成功或失败都会显式关闭 Puppeteer 页面与浏览器。
- **图片处理** —— DSH 的 DOCX/PPTX 导出会把受支持的本地与远程图片内嵌为 data URL。

## 退出行为

- 成功时打印摘要（`--json` 时只输出一行 JSON）。
- 契约或渲染失败时退出码非零；只列出失败规则。
- 契约失败后不要用相同输入重复运行同一命令。先修复报告中的规则。

---

**相关页面：** [幻灯片与 PPT](Slides-and-PPT-zh) · [CLI 命令参考](CLI-Reference-zh) · [故障排查](Troubleshooting-zh)
