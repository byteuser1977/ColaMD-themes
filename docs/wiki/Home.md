[English](Home) | [简体中文](Home-zh)

# ColaMD Themes Wiki

**ColaMD Themes** is the theme development and export toolkit for [ColaMD](https://github.com/cola-md/cola-md), the Agent-native Markdown editor. It extracts visual formatting from web pages, Word documents, PDFs, and local HTML templates into validated CSS themes, and exports Markdown as standalone HTML, A4 PDF, 16:9 slide PDF, DOCX, and PPTX.

> **69 themes** · **15 slide layouts** · Markdown → **HTML · PDF · Slides · DOCX · PPTX** · CLI and DSH plugin

Official website: <https://colamd-themes.traesite.cn/>

## What you can do

| Capability | Entry point |
|---|---|
| Extract a theme from a URL, DOCX, PDF, or local HTML | `cthemes extract <source>` |
| Validate a theme against the 2.8.3 contract | `cthemes validate theme.css` |
| Convert Markdown into a slide deck | `cthemes to-slides report.md` |
| Produce a complete 16:9 slide PDF in one command | `cthemes ppt report.md -t elegant` |
| Export Markdown as HTML or A4 PDF | `cthemes export-html` / `cthemes export-pdf` |
| Batch export a directory | `cthemes export docs/ --format html,pdf` |
| Use themes inside DSH | Install the DSH plugin |

## Documentation map

Every page exists in two independent language versions. The Chinese slug always appends `-zh` to the English slug; the page structure, heading order, code samples, and tables are kept identical.

| Topic | English | 简体中文 |
|---|---|---|
| Overview | [Home](Home) | [首页](Home-zh) |
| Install and first export | [Getting Started](Getting-Started) | [快速开始](Getting-Started-zh) |
| All commands and options | [CLI Reference](CLI-Reference) | [CLI 命令参考](CLI-Reference-zh) |
| Extract themes from sources | [Theme Extraction](Theme-Extraction) | [主题提取](Theme-Extraction-zh) |
| 2.8.3 CSS contract | [Theme Contract](Theme-Contract) | [主题契约](Theme-Contract-zh) |
| Bundled themes and palettes | [Themes and Color Systems](Themes-and-Color-Systems) | [主题与色彩系统](Themes-and-Color-Systems-zh) |
| Deck syntax and 15 layouts | [Slides and PPT](Slides-and-PPT) | [幻灯片与 PPT](Slides-and-PPT-zh) |
| HTML, PDF, and batch export | [Exporting](Exporting) | [导出](Exporting-zh) |
| DSH plugin and MCP server | [DSH Plugin and MCP](DSH-Plugin-and-MCP) | [DSH 插件与 MCP](DSH-Plugin-and-MCP-zh) |
| Authoring and template replication | [Theme Development](Theme-Development) | [主题开发](Theme-Development-zh) |
| Failures and diagnostics | [Troubleshooting](Troubleshooting) | [故障排查](Troubleshooting-zh) |
| Release process and language sync | [Maintenance and Sync](Maintenance-and-Sync) | [维护与版本同步](Maintenance-and-Sync-zh) |

## Quick start

```bash
# Install as a CLI
npm i -g @bytechain.cn/colamd-themes

# Extract a theme from a live page
cthemes from-url "https://example.com" --name my-theme

# Export a Markdown document
cthemes export-pdf report.md -t elegant -o report.pdf

# Build a 16:9 slide PDF
cthemes ppt report.md -t elegant
```

Or install the DSH plugin so an agent can generate, validate, and export themes in place:

```bash
dsh plugin --profile <name> add @bytechain.cn/colamd-themes
```

## Requirements

- Node.js **18 or newer**
- Chromium is downloaded automatically by Puppeteer on first export
- Builds from source need `npm install && npm run build`

## Related projects

| Project | Purpose |
|---|---|
| [ColaMD-extend](https://github.com/byteuser1977/ColaMD-extend) | Desktop editor and rendering engine that consumes these themes |
| [vscode-colaview](https://github.com/byteuser1977/vscode-colaview) | VS Code preview extension with theme import and export |
| [dsh.so](https://www.dsh.so/artifact/colamd-themes/?ref=badge) | Independent community safety-scan and install badge |

## License

MIT. See [LICENSE](https://github.com/byteuser1977/ColaMD-themes/blob/main/LICENSE).
