[English](Getting-Started) | **简体中文**

# 快速开始

本页带你从零完成一次主题化导出和一份幻灯片生成。

## 1. 环境要求

- **Node.js 18+**
- **npm**（随 Node.js 安装）
- 首次导出时需要网络以下载 Puppeteer 的 Chromium
- 可选：已安装 ColaMD，用于在编辑器中载入生成的主题

检查运行时版本：

```bash
node --version
npm --version
```

## 2. 安装

### 全局安装 CLI（日常使用推荐）

```bash
npm i -g @bytechain.cn/colamd-themes
```

安装后会得到两个等效命令：

```bash
colamd-themes --help
cthemes --help
```

`colamd-themes` 是完整命令名，`cthemes` 是短别名，本 Wiki 统一使用 `cthemes`。

### 从源码运行

```bash
git clone git@github.com:byteuser1977/ColaMD-themes.git
cd ColaMD-themes
npm install
npm run build
```

不构建直接运行：

```bash
npx tsx src/cli.ts <command>
```

`npm run build` 会同时校验运行时资源（`dist/dsh-plugin.js`、`dist/dsh-preview.js`、`dist/templates/slides.css`）。拉取更新后请重新构建，不要手工拷贝 `dist`。

### DSH 插件

```bash
dsh plugin --profile <name> add @bytechain.cn/colamd-themes
```

插件同时提供同一套 CLI、Agent skill 和界面预览。详见 [DSH 插件与 MCP](DSH-Plugin-and-MCP-zh)。

## 3. 验证安装

```bash
cthemes list
cthemes color-systems
cthemes check-fonts
```

`list` 列出所选目录（默认 `themes/`）中的主题；`color-systems` 列出 15 套内置色板；`check-fonts` 报告所需字体是否已安装。

## 4. 创建第一个主题

### 从网页提取

```bash
cthemes from-url "https://example.com" --name my-theme
```

主题写入 `themes/my-theme.css`。用 `-o` 指定其他路径，用 `-A` 自动匹配色彩系统。

### 从 Word 或 PDF 提取

```bash
# mammoth is a development dependency; install the package's dependencies first
npm install
cthemes from-docx report.docx --name corporate
cthemes from-pdf paper.pdf --name academic
```

### 从本地 HTML 模板提取

```bash
cthemes from-html templates/vellum/template.html --name vellum --ppt -o themes/vellum.css
```

同目录的 `template.json` 提供权威的名称、tagline、字体和幻灯片设计提示。详见 [主题提取](Theme-Extraction-zh)。

### 从 DESIGN.md 文件提取

```bash
cthemes from-design-md design.md --name my-theme
cthemes extract design.md --name my-theme
```

`from-url` / `from-html` / `from-docx` / `from-pdf` 会先写出同目录同名的 `<name>.design.md`，经 `validateDesignMd`（`DESIGN-01`…`DESIGN-05`）校验合格后，再用其中的 DESIGN.md 令牌生成 CSS。`MUST` / `MUST_NOT` 失败会在写入任何 CSS 之前中止提取。`export-design-md` 可从任意主题（内置、注册自定义或 `.css` 路径）导出 DESIGN.md。

## 5. 校验主题

```bash
cthemes validate themes/my-theme.css
cthemes validate themes/my-theme.design.md
```

该命令检查 2.8.5 CSS 契约、设计范式规则、幻灯片令牌规则，并输出平台兼容信息。`.md` 输入会按内容识别为 DESIGN.md（`DESIGN-01`…`DESIGN-05`）或幻灯片 deck Markdown 进行校验。退出码非零表示至少有一条 MUST/MUST_NOT 规则未通过。详见 [主题契约](Theme-Contract-zh)。

## 6. 导出文档

```bash
# Standalone HTML
cthemes export-html report.md -t my-theme -o report.html

# A4 PDF
cthemes export-pdf report.md -t my-theme -o report.pdf

# Batch export
cthemes export docs/ --format html,pdf -t elegant -d output/
```

主题名的解析顺序：已注册自定义名称 → 内置主题（`light`、`dark`、`elegant`、`newsprint`）→ `.css` 路径。

## 7. 生成幻灯片

```bash
# One command: deck Markdown → validation → 16:9 PDF → PDF checks
cthemes ppt report.md -t elegant -d output/

# Keep the intermediate deck only
cthemes ppt report.md --md-only

# Step by step
cthemes to-slides report.md -o report.slides.md
cthemes export-slides report.slides.md -t elegant -o report.slides.pdf
```

幻灯片 PDF 使用 1920×1080 设计空间（1440×810pt）。超页内容由平台整页缩放缓回一张纸，因此 PDF 页数始终等于 deck 页数。详见 [幻灯片与 PPT](Slides-and-PPT-zh)。

## 8. 文件位置

| 路径 | 内容 |
|---|---|
| `themes/` | 生成的契约主题（默认输出目录） |
| `<name>.design.md` | 每次提取写出并校验的 DESIGN.md（与生成的 CSS 同目录同名） |
| `~/.colamd-themes/config.json` | 默认导出主题与自定义主题注册信息 |
| `./output/` | 任意通过 `-d` 指定的目录 |
| `<input>.slides.md` | `to-slides` / `ppt --md-only` 生成的 deck Markdown |

## 下一步

- [CLI 命令参考](CLI-Reference-zh) —— 全部命令与参数
- [主题与色彩系统](Themes-and-Color-Systems-zh) —— 选择内置主题或色板
- [导出](Exporting-zh) —— 导出模式、PDF 检查与 token 优化
- [故障排查](Troubleshooting-zh) —— 退出码与常见失败

---

**相关页面：** [首页](Home-zh) · [CLI 命令参考](CLI-Reference-zh)
