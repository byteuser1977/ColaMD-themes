[English](Themes-and-Color-Systems) | **简体中文**

# 主题与色彩系统

仓库提供 **57 套画廊主题**、**12 套 ColaMD 内置主题**与 **15 套色彩系统色板**。画廊全部来自真实导出，而非效果图：<https://github.com/byteuser1977/ColaMD-themes#主题画廊>。

## 随包契约主题

`themes/` 目录包含 57 套画廊主题：

```text
8-bit-orbit           academic-paper        academic-paper-pt     academic-style
biennale-yellow       block-frame           blue-professional     bold-poster
broadside             capsule               cartesian             cobalt-grid
colly                 coral                 creative-mode         daisy-days
editorial-forest      editorial-tri-tone    elegant               emerald-editorial
forest-ink            grove                 guizang               hermes-security
indigo-deck           indigo-porcelain-light linear-dark          long-table
mat                   meeting-minutes       monochrome            monotonomo
neo-grid-bold         peoples-platform      pin-and-paper         pink-script
pink-script-dark      pixso-design          playful               raw-grid
retro-windows         retro-zine            sakura-chroma         salvator-blog
scatterbrain          shimo-theme           signal                soft-editorial
stencil-tablet        stripe-fintech        studio                swiss-design
swiss-lemon-dark      swiss-lemon-light     trae-blue             vellum
word-contract
```

目录中还包含 `template.css`（编写脚手架）与 `dashi-theme01-replica.css` / `dashi-theme03-replica.css`（未列入画廊的本地复刻研究）。

57 套画廊主题均通过 2.8.3 契约的 `cthemes validate`。上述脚手架与本地复刻研究不在画廊范围内，也不包含在这一结论中。

## ColaMD 内置主题

`themes/core/` 对应 ColaMD 自带的 12 套主题：

```text
bear      dark      dracula   elegant
gruvbox   light     midnight  nord
notion    sepia     solarized-dark  writer
```

这些主题可在 ColaMD 应用与 DSH 主题选择器中使用。CLI 自身的内置主题名为 `light`、`dark`、`elegant`、`newsprint`。

## 色彩系统

共 15 套种子色板。每套定义一组协调的种子色，生成器会将其扩展为 18 个文档变量与 9 个 Pele 变量。

| 色系 | 方案 |
|---|---|
| 莫兰迪 | `morandi-pink`、`morandi-green`、`morandi-blue` |
| 马卡龙 | `macaron-strawberry`、`macaron-mint`、`macaron-blueberry` |
| 北欧 | `nordic-wood`、`nordic-minimal`、`nordic-gray` |
| 复古 | `vintage-brown`、`vintage-newspaper`、`vintage-wine` |
| 薄荷绿 | `mint-fresh`、`mint-deep`、`mint-dew` |

从 CLI 查看：

```bash
cthemes color-systems
cthemes color-systems --json
```

提取时强制指定：

```bash
cthemes from-url "https://example.com" --name my-theme --color-system morandi-green
```

根据提取色板自动匹配最接近的方案：

```bash
cthemes from-url "https://example.com" --name my-theme --auto-match
```

## 主题解析

`-t, --theme` 接受以下取值，并按此顺序解析：

1. **已注册的自定义名称**：通过 `set-theme --css` 创建
2. **CLI 内置名称**：`light`、`dark`、`elegant`、`newsprint`
3. **文件路径**：磁盘上的任意 `.css` 文件

```bash
# Built-in
cthemes export-pdf report.md -t elegant

# Registered custom theme
cthemes set-theme my-brand --css themes/swiss-design.css
cthemes export-pdf report.md -t my-brand

# Direct path
cthemes export-pdf report.md -t ./themes/vellum.css
```

注册表与默认主题保存在 `~/.colamd-themes/config.json`。

## 列出主题

```bash
cthemes list
cthemes list -d ./themes
```

`list` 会输出所选目录（默认 `themes/`）、其中每个 `.css` 主题名，以及主题总数。

## 在 ColaMD 与 VS Code 中使用主题

### ColaMD 桌面端

1. 生成或校验主题。
2. 打开 **主题 → 导入主题**。
3. 选择 `.css` 文件。

也可以把文件放入 `~/.colamd/themes/`。ColaMD 已自带 `elegant` 主题，因此导入同名主题前建议改名（例如 `elegant-brick.css`）以避免冲突。

### VS Code

使用 [vscode-colaview](https://github.com/byteuser1977/vscode-colaview) 扩展的 **ColaView MD: Import Custom Theme...** 命令，或把主题放入工作区 `.themes/` 目录。

### DSH

安装插件后，在输入框主题胶囊或侧边栏预览中选择主题。导入的主题保存在包内 `themes/custom/`。详见 [DSH 插件与 MCP](DSH-Plugin-and-MCP-zh)。

---

**相关页面：** [主题提取](Theme-Extraction-zh) · [主题契约](Theme-Contract-zh) · [快速开始](Getting-Started-zh)
