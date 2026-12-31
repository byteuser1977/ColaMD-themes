[English](CLI-Reference) | **简体中文**

# CLI 命令参考

安装后会得到两个等效命令：`colamd-themes` 与短别名 `cthemes`。下文统一使用 `cthemes`。

## 命令总览

| 命令 | 用途 |
|---|---|
| `from-url <url>` | 从在线网页提取主题 |
| `from-html <file>` | 从本地 HTML 文件提取主题（可选同目录 `template.json`） |
| `from-docx <file>` | 从 `.docx` 文档提取主题 |
| `from-pdf <file>` | 从 PDF 文档提取主题 |
| `from-design-md <file>` | 从 DESIGN.md 文件提取主题（YAML 令牌 + prose） |
| `export-design-md [theme]` | 将主题导出为 DESIGN.md（27 个活变量 + prose） |
| `extract <source>` | 自动识别本地 HTML / URL / DOCX / PDF / DESIGN.md 并提取 |
| `to-slides <input>` | 把 Markdown 转换为幻灯片 Markdown |
| `ppt <input>` | 一键完成 deck Markdown + 校验 + 16:9 PDF + PDF 检查 |
| `export-slides <deck.md>` | 把已有 deck 导出为 16:9 幻灯片 PDF |
| `export-html <input.md>` | 把 Markdown 导出为独立 HTML |
| `export-pdf <input.md>` | 把 Markdown 导出为 A4 / Letter / A3 PDF |
| `export <inputs...>` | 批量导出文件或目录为 HTML 和/或 PDF |
| `validate <file>` | 校验主题 CSS、幻灯片 deck 或 DESIGN.md 文件 |
| `check-pdf <file.pdf>` | 检查纸型、页数、空白页、deck chrome 与结构标签（PDF-01…07） |
| `check-fonts [theme]` | 检查主题所需字体是否安装；省略主题时检查全部可用主题 |
| `color-systems` | 列出 15 套内置色彩系统 |
| `list` | 列出已生成主题 |
| `set-theme <name>` | 设置默认主题、注册自定义 CSS 主题或移除注册 |

## 提取选项

| 参数 | 说明 |
|---|---|
| `-n, --name` | 主题名称 |
| `-o, --output` | 输出 CSS 文件路径 |
| `-d, --themes-dir` | 主题目录（默认：`themes/`） |
| `-c, --color-system` | 强制指定色彩系统 |
| `-A, --auto-match` | 根据提取色板自动匹配色彩系统 |
| `--force` | 即使未通过 2.8.5 契约（MUST / MUST_NOT）也写出 CSS |
| `--ppt [style]` | 同时生成 `--slide-*` 令牌；可选预设 `serif`（默认）、`sans`、`mono` |

`--ppt` 不带值时，保留提取器自动判定的预设（用于 `from-html` 模板）。

外部样式导入（`from-url` / `from-html` / `from-docx` / `from-pdf` 及其 `extract`）统一经过 DESIGN.md：先写出同目录同名的 `<name>.design.md`，由 `validateDesignMd` 校验合格性，再用其中的 27 个活变量生成最终 CSS。`MUST` / `MUST_NOT` 失败会在写入 CSS 之前中止提取。`from-design-md` 在导入前同样校验输入的 DESIGN.md。

## DESIGN.md 选项

| 参数 | 说明 |
|---|---|
| `theme` / `-t, --theme` | 位置参数主题名或 `-t`：内置、已注册自定义或 `.css` 文件路径；省略时使用配置的默认主题 |
| `-o, --output` | 输出 DESIGN.md 路径（默认：`<theme>.design.md`） |
| `--spec-version` | DESIGN.md 规范版本标注（默认 `2026-04`） |
| `--json` / `--verbose` | 单行 JSON 结果 / 明细行（仅导出） |

## DESIGN.md 校验规则

| 规则 | 级别 | 含义 |
|---|---|---|
| `DESIGN-01` | MUST | YAML frontmatter 可解析，含 `colors` 分区且包含 background 与 text |
| `DESIGN-02` | MUST_NOT | 危险或破坏声明的取值（`!important`、`; { } < >`、`url()`、`javascript:`） |
| `DESIGN-03` | SHOULD | 缺失的活变量在导入时回退 ColaMD 默认值 |
| `DESIGN-04` | MUST_NOT | 禁止 `pt` 单位 —— 使用 `px` / `em` / `rem` |
| `DESIGN-05` | SHOULD | 字体栈应包含中文字族并以通用字族结尾 |

## DESIGN.md 逆向校验

`npm run verify:design`（脚本 `scripts/verify-design-md.js`）将随仓库发布的 `design-md/` 集合逆向回 CSS，并与源主题 CSS 校验一致性：

| 校验项 | 规则 |
|---|---|
| DESIGN.md 合规性 | `validateDesignMd` 报告 0 个 `MUST` / `MUST_NOT` |
| 逆向生成 | `designMdToThemeStyle` + `generateCss`（与 `from-design-md` 同一路径） |
| 活变量一致性 | `resolveLiveTokens(sourceCss)` 与 `resolveLiveTokens(reverseCss)` 的 27 个活变量全部一致 |
| CSS 契约 | `validateThemeCss(reverseCss)` 报告 0 个 `MUST` / `MUST_NOT` |

选项：`--out <dir>` 将逆向 CSS 写入 `themes/<id>.css`、`builtin/<id>.css`；`--verbose` 打印逐文件结果。任一 DESIGN.md 无效、令牌不匹配或契约失败都会以退出码 `1` 结束；该检查也已纳入 `npm run check:all`。

## 导出选项

| 参数 | 说明 |
|---|---|
| `-t, --theme` | 内置名称、已注册自定义名称或 `.css` 文件路径 |
| `-o, --output` | 输出文件路径 |
| `-d, --output-dir` | 批量导出的输出目录 |
| `--format` | 批量：`html`、`pdf` 或逗号组合如 `html,pdf`；PDF：`A4`、`Letter`、`A3` |
| `--keep-fonts` | 保留内嵌 base64 数学字体（源文档无公式时默认剥离） |
| `--tagged` | 产出带结构标签的可访问 PDF（`/MarkInfo` + `/StructTreeRoot`，默认关闭） |
| `--icon-cache <dir>` | Iconify SVG 缓存目录（默认 `~/.colamd-themes/icons`） |
| `--offline` | 仅从本地缓存解析 Iconify 图标；未命中缓存时报可读错误退出 |

## `to-slides` 选项

| 参数 | 说明 |
|---|---|
| `-o, --output` | 输出 `.md` 路径（默认：`<input>.slides.md`） |
| `--deck-brand` | deck 页脚品牌文字 |
| `--deck-title` | deck 页脚标题（覆盖 frontmatter / 首个 h1） |
| `--deck-meta` | deck 页脚元信息（例如日期） |
| `--deck-logo` | deck 页脚 logo 路径，相对输出文件 |
| `--no-adapt` | 保持原文不变，不按版式契约适配 |

## `ppt` 选项

| 参数 | 说明 |
|---|---|
| `-t, --theme` | 主题名或 CSS 路径 |
| `-d, --output-dir` | 输出目录（默认：与输入同目录） |
| `--deck-brand` / `--deck-title` / `--deck-meta` / `--deck-logo` | deck 页脚字段 |
| `--no-adapt` | 保持原文不变 |
| `--md-only` | 只产出 deck Markdown，跳过 PDF |
| `--tagged` | 产出带结构标签的可访问 PDF |
| `--icon-cache <dir>` | Iconify SVG 缓存目录 |
| `--offline` | 仅从本地缓存解析 Iconify 图标 |
| `--json` / `--verbose` | 单行 JSON 结果 / 明细行 |

## 检查选项

| 参数 | 说明 |
|---|---|
| `-d, --themes-dir` | `list` 使用的目录 |
| `-j, --json` | `color-systems` 的 JSON 输出 |
| `-d, --deck` | `check-pdf` 配对的 deck，用于页数与 chrome 检查 |
| `--tagged` | `check-pdf` 要求 tagged PDF；缺少结构标签时 PDF-07 失败 |
| `--json` / `--verbose` | `validate` 等产出命令的单行 JSON 结果 / 明细行 |

## 主题管理

```bash
# Set a built-in theme as the default
cthemes set-theme elegant --default

# Register a custom theme
cthemes set-theme my-brand --css themes/swiss-design.css

# Register and make it the default
cthemes set-theme my-brand --css themes/swiss-design.css --default

# Remove a custom registration
cthemes set-theme my-brand --remove
```

## 字体检查

```bash
cthemes check-fonts
cthemes check-fonts elegant
cthemes check-fonts my-brand
cthemes check-fonts ./themes/vellum.css
```

该命令会报告缺失的字体族。安装字体并非强制要求；缺失时会沿主题的字体栈逐级回退。

## 主题解析

`-t, --theme` 按以下顺序解析：

1. 已注册的自定义名称（通过 `set-theme --css`）
2. 内置主题：`light`、`dark`、`elegant`、`newsprint`
3. 磁盘上的任意 `.css` 文件路径

配置保存在 `~/.colamd-themes/config.json`。

## 退出码

| 退出码 | 含义 |
|---|---|
| `0` | 成功 |
| `1` | 契约/校验失败，或输入文件不存在 |
| `2` | 主题解析失败 |
| `3` | 渲染失败 |
| `4` | 输入无效 |
| `99` | 未预期错误 |

## 输出模式

- `--json` 只输出一行 JSON：`ok`、输出路径、页数与 `issues`。
- `--verbose` 输出明细行。
- 失败时只打印失败项，格式为 `[RULE] message`。
- 产出型命令会在内部校验；不要对同一产物再次执行 `validate`。

## 配置与路径

| 路径 | 内容 |
|---|---|
| `~/.colamd-themes/config.json` | 默认主题与自定义主题注册表 |
| `themes/` | 提取主题的默认输出目录 |
| `<name>.design.md` | 每次提取时与主题 CSS 一同写出并校验的 DESIGN.md |
| `design-md/` | 随仓库发布的内置 DESIGN.md 集合：`themes/`（60 个契约主题）+ `builtin/`（12 个内置主题）；`npm run design:md` / `npm run check:design` / `npm run verify:design` |
| `dist/` | 构建后的 CLI、渲染辅助与 DSH 运行时 |
| `mcp-server/dist/index.js` | MCP 服务器入口 |

---

**相关页面：** [快速开始](Getting-Started-zh) · [主题提取](Theme-Extraction-zh) · [导出](Exporting-zh)
