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
| `extract <source>` | 自动识别本地 HTML / URL / DOCX / PDF 并提取 |
| `to-slides <input>` | 把 Markdown 转换为幻灯片 Markdown |
| `ppt <input>` | 一键完成 deck Markdown + 校验 + 16:9 PDF + PDF 检查 |
| `export-slides <deck.md>` | 把已有 deck 导出为 16:9 幻灯片 PDF |
| `export-html <input.md>` | 把 Markdown 导出为独立 HTML |
| `export-pdf <input.md>` | 把 Markdown 导出为 A4 / Letter / A3 PDF |
| `export <inputs...>` | 批量导出文件或目录为 HTML 和/或 PDF |
| `validate <file>` | 校验主题 CSS 或幻灯片 deck |
| `check-pdf <file.pdf>` | 检查纸型、页数、空白页与 deck chrome |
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
| `--force` | 即使未通过 2.8.3 契约（MUST / MUST_NOT）也写出 CSS |
| `--ppt [style]` | 同时生成 `--slide-*` 令牌；可选预设 `serif`（默认）、`sans`、`mono` |

`--ppt` 不带值时，保留提取器自动判定的预设（用于 `from-html` 模板）。

## 导出选项

| 参数 | 说明 |
|---|---|
| `-t, --theme` | 内置名称、已注册自定义名称或 `.css` 文件路径 |
| `-o, --output` | 输出文件路径 |
| `-d, --output-dir` | 批量导出的输出目录 |
| `--format` | 批量：`html`、`pdf` 或逗号组合如 `html,pdf`；PDF：`A4`、`Letter`、`A3` |
| `--keep-fonts` | 保留内嵌 base64 数学字体（源文档无公式时默认剥离） |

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
| `--json` / `--verbose` | 单行 JSON 结果 / 明细行 |

## 检查选项

| 参数 | 说明 |
|---|---|
| `-d, --themes-dir` | `list` 使用的目录 |
| `-j, --json` | `color-systems` 的 JSON 输出 |
| `-d, --deck` | `check-pdf` 配对的 deck，用于页数与 chrome 检查 |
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
| `dist/` | 构建后的 CLI、渲染辅助与 DSH 运行时 |
| `mcp-server/dist/index.js` | MCP 服务器入口 |

---

**相关页面：** [快速开始](Getting-Started-zh) · [主题提取](Theme-Extraction-zh) · [导出](Exporting-zh)
