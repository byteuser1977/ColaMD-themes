[English](Troubleshooting) | **简体中文**

# 故障排查

先看结构化结果：在支持 `--json` 的命令（导出、`ppt`、`validate`、`check-pdf`）上读取 `ok`、`issues` 与退出码。提取命令会打印一行失败摘要。

## 退出码

| 退出码 | 含义 | 首先检查 |
|---|---|---|
| `0` | 成功 | — |
| `1` | 契约/校验失败，或输入文件不存在 | 读取 `[RULE]` 行并确认输入路径 |
| `2` | 主题解析失败 | 运行 `cthemes list`，再核对主题名或 `.css` 路径 |
| `3` | 渲染失败 | Chromium、渲染器 API 或异常 Markdown |
| `4` | 输入无效 | 文件扩展名、大小或 CLI 参数 |
| `99` | 未预期错误 | 用 `--verbose` 重跑并提交 issue |

## 诊断命令

```bash
cthemes validate themes/my-theme.css --json
cthemes validate themes/my-theme.design.md --json
cthemes validate report.slides.md --json
cthemes check-pdf output.pdf -d deck.md
cthemes list
node --version
npm ls @bytechain.cn/colamd
```

## 主题校验失败

| 规则族 | 常见原因 | 修复 |
|---|---|---|
| `CSS-*` | 死变量、死选择器、`pt` 单位、`!important`、引用/代码块纵向 padding | 声明移到 `:root`；使用活变量；改为 px/em/rem；移除纵向 padding |
| `CR-*` | 文字/背景对比度低于阈值 | 加深文字色；不要豁免真实对比度问题 |
| `SL-*` / `NT-*` / `HR-*` | 饱和度、明度、中性色或层级偏差 | 调整色板；若是刻意保留的身份特征，记录并声明 `colamd-allow` |
| `SLIDE-*` | 未知幻灯片令牌；幻灯片选择器未限定作用域；标题字体栈缺少中文或 generic family | 使用已知令牌；包裹在 `body.presenting` / `body.slides-printing` 下；修正字体栈 |

## DESIGN.md 校验失败

| 规则 | 修复 |
|---|---|
| DESIGN-01 | 补上 YAML frontmatter（`--- … ---`），并在 `colors` 分区提供 `background` 与 `text` |
| DESIGN-02 | 从令牌取值中移除 `!important`、破坏声明的字符、`url()` 或 `javascript:` |
| DESIGN-03 | 补齐缺失的活变量；缺失时导入仍会用 ColaMD 默认值回退，但无损往返需要完整的 DESIGN.md |
| DESIGN-04 | 将 `pt` 改为 `px` / `em` / `rem` |
| DESIGN-05 | 加入中文字族（例如 `"Noto Sans SC"`），并以 `serif` / `sans-serif` / `monospace` 结尾 |

外部提取（`from-url` / `from-html` / `from-docx` / `from-pdf`）生成的 `<name>.design.md` 若未通过 `DESIGN-01` / `DESIGN-02` / `DESIGN-04`，会在写入 CSS 前中止；可用 `cthemes validate <file.design.md>` 检查同目录的 DESIGN.md。

## Deck 校验失败

| 规则 | 修复 |
|---|---|
| SLIDES-01 | 把 `<!-- slide: ... -->` 块移到第一行内容之前 |
| SLIDES-02 | 版式名需匹配 `[a-z][a-z0-9-]*` |
| SLIDES-03 | 检查版式名拼写；未知名称会降级为文章版式 |
| SLIDES-04 / 05 | 只使用 `kicker` / `label` / `chapter` 与 `logo` / `brand` / `title` / `meta` |
| SLIDES-06 | 从 `slide-css` 中移除 `position: absolute/fixed`、`z-index` 或伪协议 URL |
| SLIDES-07 | 按版式契约调整：项数、`**行标题**`、kpi 数字、timeline 日期 |
| SLIDES-08 | 删减文案或拆页；不要压小字号 |

## PDF 失败

| 规则 | 含义 | 修复 |
|---|---|---|
| PDF-01 | PDF 无法解析 | 重新导出；确认文件未截断 |
| PDF-02 | 页面尺寸不一致，或幻灯片不是 16:9 | deck 使用 `export-slides`；确认渲染器版本 |
| PDF-03 | 幻灯片页数不等于 deck 页数 | 检查 `---` 分页与页头块位置；平台应把溢出内容缩回一张纸 |
| PDF-04 | 空白页 | 移除空分页，或 deck 块后多余的 `---` |
| PDF-05 | deck 标题缺失 | 在 deck 块设置 `title`，或检查字体渲染 |
| PDF-06 | 字面 `<!-- deck` 被打印 | 把源文件另存为无 BOM 的 UTF-8 |

## 常见问题

| 现象 | 原因 | 修复 |
|---|---|---|
| `Unknown theme` | 名称既未注册也不是内置主题，且没有匹配文件 | 用 `cthemes list` 查看；注册名称或传入 `-t ./themes/x.css` |
| 契约漂移警告 | 已安装的 `@bytechain.cn/colamd` 不在受支持的 2.8.0–2.8.5 范围内 | `npm i @bytechain.cn/colamd@^2.8.5` |
| 导出启动即失败 | 渲染器 API 缺失 | 查看兼容报告；升级渲染器 |
| Chromium 下载失败 | 网络或代理问题 | 预装 Chromium，或配置 Puppeteer |
| 中文使用拉丁字体回退 | 字体栈缺少中文字族 | 运行 `cthemes check-fonts <theme>`；加入 `"Noto Sans SC"` / `"PingFang SC"`，并以 generic family 结尾 |
| 幻灯片溢出后整体变小 | 仍保留旧的 1280×720 校准块 | 移除导出专用校准块 |
| DSH 行为仍是旧版本 | 宿主加载了旧 `dist` | 同步 `dist`，核对 `dist/build-info.json`，重启 DSH |
| 导入的 DSH 主题不出现 | CSS 无效、没有 `:root` 或重名 | 查看导入面板提示；重命名主题 |
| PowerShell 吞参数 | 引号或 `--` 处理问题 | 给路径加引号；源码运行优先用 `npx tsx src/cli.ts ...` |
| 导出文件过大 | 内嵌了 KaTeX 字体 | 移除源中的公式，或依赖自动剥离；仅在需要时用 `--keep-fonts` |
| 提取停在 "Generated DESIGN.md failed validation" | 中间 DESIGN.md 未通过 `DESIGN-01` / `DESIGN-02` / `DESIGN-04` | 用 `cthemes validate` 检查同目录的 `<name>.design.md`；修正来源色板/字体栈，仅在确属刻意时使用 `--force` |

## 渲染器 API 漂移

导出前会探测 `applyTheme`、`setMarkdown`、`ensureAllPluginsRendered` 与 `buildExportHTML`。漂移错误会给出已安装版本与修复命令。不要用相同输入重试；先升级或固定渲染器版本。

## 获取帮助

- 搜索已有 issue：<https://github.com/byteuser1977/ColaMD-themes/issues>
- 附上命令、退出码、`--json` 输出、Node 版本、操作系统与已安装的 `@bytechain.cn/colamd` 版本。
- 视觉问题请附导出 HTML 或 PDF 页面截图。

---

**相关页面：** [CLI 命令参考](CLI-Reference-zh) · [主题契约](Theme-Contract-zh) · [维护与版本同步](Maintenance-and-Sync-zh)
