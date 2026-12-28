[English](Home) | **简体中文**

# ColaMD Themes 中文 Wiki

**ColaMD Themes** 是 [ColaMD](https://github.com/cola-md/cola-md) Agent 原生 Markdown 编辑器的主题开发与导出工具。它可以从网页、Word 文档、PDF 和本地 HTML 模板中提取视觉格式，生成经过校验的 CSS 主题，并把 Markdown 导出为独立 HTML、A4 PDF、16:9 幻灯片 PDF、DOCX 和 PPTX。

> **69 套主题** · **15 种幻灯片版式** · Markdown → **HTML · PDF · 幻灯片 · DOCX · PPTX** · 同时提供 CLI 与 DSH 插件

官方网站：<https://colamd-themes.traesite.cn/>

## 可以做什么

| 能力 | 入口 |
|---|---|
| 从 URL、DOCX、PDF、本地 HTML 或 DESIGN.md 提取主题 | `cthemes extract <source>` |
| 在主题与 DESIGN.md 之间双向转换（27 活变量 + prose） | `cthemes export-design-md` / `cthemes from-design-md` |
| 按 2.8.5 契约校验主题 | `cthemes validate theme.css` |
| 把 Markdown 转换为幻灯片 Markdown | `cthemes to-slides report.md` |
| 一条命令生成完整的 16:9 幻灯片 PDF | `cthemes ppt report.md -t elegant` |
| 导出 Markdown 为 HTML 或 A4 PDF | `cthemes export-html` / `cthemes export-pdf` |
| 批量导出目录 | `cthemes export docs/ --format html,pdf` |
| 在 DSH 中使用主题（UI、`/theme`、`/export` 斜杠命令） | 安装 DSH 插件 |

## 文档地图

每个页面都有两套独立语言版本。中文页面名固定为英文页面名加 `-zh`；两版的页面结构、标题顺序、代码示例与表格行列保持一致。

| 主题 | English | 简体中文 |
|---|---|---|
| 项目概览 | [Home](Home) | [首页](Home-zh) |
| 安装与首次导出 | [Getting Started](Getting-Started) | [快速开始](Getting-Started-zh) |
| 全部命令与选项 | [CLI Reference](CLI-Reference) | [CLI 命令参考](CLI-Reference-zh) |
| 从来源提取主题 | [Theme Extraction](Theme-Extraction) | [主题提取](Theme-Extraction-zh) |
| 2.8.5 CSS 契约 | [Theme Contract](Theme-Contract) | [主题契约](Theme-Contract-zh) |
| 内置主题与色板 | [Themes and Color Systems](Themes-and-Color-Systems) | [主题与色彩系统](Themes-and-Color-Systems-zh) |
| deck 语法与 15 种版式 | [Slides and PPT](Slides-and-PPT) | [幻灯片与 PPT](Slides-and-PPT-zh) |
| HTML、PDF 与批量导出 | [Exporting](Exporting) | [导出](Exporting-zh) |
| DSH 插件与 MCP 服务器 | [DSH Plugin and MCP](DSH-Plugin-and-MCP) | [DSH 插件与 MCP](DSH-Plugin-and-MCP-zh) |
| 主题编写与模板复刻 | [Theme Development](Theme-Development) | [主题开发](Theme-Development-zh) |
| 失败原因与诊断 | [Troubleshooting](Troubleshooting) | [故障排查](Troubleshooting-zh) |
| 发布流程与双语同步 | [Maintenance and Sync](Maintenance-and-Sync) | [维护与版本同步](Maintenance-and-Sync-zh) |

## 快速开始

```bash
# Install as a CLI
npm i -g @bytechain.cn/colamd-themes

# Extract a theme from a live page
cthemes from-url "https://example.com" --name my-theme

# Bridge a theme to DESIGN.md and back
cthemes export-design-md elegant -o elegant.design.md
cthemes from-design-md elegant.design.md -n my-brand

# Export a Markdown document
cthemes export-pdf report.md -t elegant -o report.pdf

# Build a 16:9 slide PDF
cthemes ppt report.md -t elegant
```

也可以安装为 DSH 插件，让 Agent 直接生成、校验并导出主题：

```bash
dsh plugin --profile <name> add @bytechain.cn/colamd-themes
```

## 环境要求

- Node.js **18 或更高版本**
- 首次导出时 Puppeteer 会自动下载 Chromium
- 从源码构建需要执行 `npm install && npm run build`

## 相关项目

| 项目 | 用途 |
|---|---|
| [ColaMD-extend](https://github.com/byteuser1977/ColaMD-extend) | 消费这些主题的桌面编辑器与渲染引擎 |
| [vscode-colaview](https://github.com/byteuser1977/vscode-colaview) | 支持主题导入与导出的 VS Code 预览扩展 |
| [dsh.so](https://www.dsh.so/artifact/colamd-themes/?ref=badge) | 独立社区维护的安全扫描与安装徽章 |

## License

MIT，详见 [LICENSE](https://github.com/byteuser1977/ColaMD-themes/blob/main/LICENSE)。
