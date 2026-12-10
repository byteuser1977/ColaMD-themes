[English](Theme-Contract) | **简体中文**

# 主题契约

ColaMD 主题是一个 CSS 文件，由 2.x 渲染器按 `:root` 自定义属性消费。当前锚点为 **2.8.3**。2.8.0–2.8.3 的变量集完全一致：**27 个活变量**（18 个文档变量 + 9 个 Pele 图表变量），另有一组会被校验器拒绝的死变量。

## 结构规则

| 规则 | 要求 |
|---|---|
| 根块 | 变量只能声明在 `:root`；`body.theme-*` 块会被忽略 |
| 编辑器 DOM | 只写 `#editor .cm-content` 与 `.cm-md-*` 行类；CodeMirror 6 没有 `<h1>`、`<blockquote>` 元素 |
| 引用 / 代码块 | `.cm-md-blockquote`、`.cm-md-codeblock` 禁止纵向 padding；每个渲染行都是独立 div |
| 单位 | 禁止 `pt`；使用 `px`、`em` 或 `rem` |
| 权重 | 禁止 `!important`，仅 `@media print` 内的 `print-color-adjust` 例外 |
| 导出 DOM | 样式写在 `.colamd-document` 语义标签上，而不是 `.cm-md-*` |
| 行数 | 生成的 CSS 应保持在 300 行以内 |
| 字体 | 每个字体栈都包含中文回退，并以 generic family 结尾 |

## 活变量

### 文档变量（18）

```css
--bg-color
--text-color
--text-secondary
--text-muted
--border-color
--link-color
--code-bg
--code-block-bg
--code-block-text
--blockquote-border
--blockquote-bg
--table-header-bg
--selection-bg
--highlight-bg
--font-body
--font-mono
--editor-font-size
--editor-column-width
```

### 图表变量（9）

Pele 用这些变量渲染 Mermaid 与图表 SVG。默认值由 `--code-block-bg`、`--code-block-text` 与 `--link-color` 推导。

```css
--pele-bg
--pele-fg
--pele-muted
--pele-line
--pele-surface
--pele-surface-alt
--pele-border
--pele-accent
--pele-radius
```

## 死变量

以下变量会被校验器拒绝，因为 2.x 渲染器从不读取它们：

```text
--surface-color        --surface-alt          --text-dim
--heading-color        --accent-*             --hr-color
--code-color           --code-block-color     --table-border
--scrollbar-thumb*     --mermaid-*            --radius-*
--content-width        --font-size-root       --font-scale-*
--line-height-*        --font-heading         --font-code
--font-mermaid         --font-size-mermaid
```

Mermaid 的 `themeVariables` / `classDef` 预设也已移除，禁止写进主题。

## 最小契约骨架

```css
:root {
  /* 1. Design tokens */
  --bg-color: #fbfaf7;
  --text-color: #1f2328;
  --text-secondary: #4b5563;
  --text-muted: #6b7280;
  --border-color: #e5e7eb;
  --link-color: #1d4ed8;
  --code-bg: #f3f4f6;
  --code-block-bg: #1f2937;
  --code-block-text: #f9fafb;
  --blockquote-border: #d1d5db;
  --blockquote-bg: #f9fafb;
  --table-header-bg: #f3f4f6;
  --selection-bg: #dbeafe;
  --highlight-bg: #fef3c7;
  --font-body: "Source Sans 3", "Noto Sans SC", "PingFang SC", sans-serif;
  --font-mono: "JetBrains Mono", "Noto Sans Mono CJK SC", monospace;
  --editor-font-size: 16px;
  --editor-column-width: 46rem;

  /* 2. Diagram tokens */
  --pele-bg: var(--code-block-bg);
  --pele-fg: var(--code-block-text);
  --pele-muted: color-mix(in srgb, var(--code-block-text) 70%, var(--code-block-bg));
  --pele-line: color-mix(in srgb, var(--code-block-text) 45%, var(--code-block-bg));
  --pele-surface: color-mix(in srgb, var(--code-block-text) 14%, var(--code-block-bg));
  --pele-surface-alt: color-mix(in srgb, var(--code-block-text) 24%, var(--code-block-bg));
  --pele-border: color-mix(in srgb, var(--code-block-text) 40%, var(--code-block-bg));
  --pele-accent: var(--link-color);
  --pele-radius: 4px;
}
```

## 幻灯片令牌（`--slide-*`）

幻灯片令牌是一个平行变量族，只被放映与幻灯片打印作用域消费。2.8.3 共 **31 个令牌**：

```text
--slide-serif                     --slide-mono
--slide-title-font                --slide-title-size
--slide-title-weight              --slide-subhead-weight
--slide-title-tracking            --slide-title-line-height
--slide-cover-title-size          --slide-cover-title-line-height
--slide-cover-title-tracking      --slide-section-title-size
--slide-closing-title-size        --slide-lead-size
--slide-kicker-size               --slide-kicker-tracking
--slide-kicker-transform          --slide-chrome-opacity
--slide-chrome-transform          --slide-kpi-number-size
--slide-quote-size                --slide-page-pad-x
--slide-page-top-pad              --slide-body-size
--slide-chrome-pad-y              --slide-chrome-logo-h
--slide-foot-pad-y                --slide-img-max-h
--slide-figure-max-h              --slide-cover-text-align
--slide-cover-lead-inline
```

视口派生令牌会在 1920×1080 导出纸面上被钉成固定像素：`--slide-page-pad-x`、`--slide-body-size`、`--slide-kicker-size`、`--slide-chrome-pad-y`、`--slide-chrome-logo-h`、`--slide-foot-pad-y`、`--slide-img-max-h`、`--slide-figure-max-h`。主题对这些令牌的覆盖只在放映视图中生效。

### 幻灯片规则编号

| 规则 | 级别 | 要求 |
|---|---|---|
| SLIDE-01 | SHOULD | 只使用已知的 `--slide-*` 令牌 |
| SLIDE-02 | MUST_NOT | `.cm-md-page-*`、`.cm-md-slide-*`、`.slide-chrome`、`.slide-foot`、`.slide-ghost` 规则必须包裹在 `body.presenting` 或 `body.slides-printing` 作用域下 |
| SLIDE-03 | SHOULD | 标题字体栈包含中文字族，并以 generic family 结尾 |

### 标题中文回退约定

编写主题时，以 `serif` 结尾的 `--slide-title-font` 字体栈可以在第一个中文衬线族之前插入 `var(--font-body)`：

```css
--slide-title-font: "DM Serif Display", var(--font-body, sans-serif), "Noto Serif SC", "Songti SC", Georgia, serif;
```

Latin 标题继续使用 display 字体，中文标题跟随文档正文无衬线字体。中文衬线族本来就在栈首的主题保持原样。这只是编写约定：当前 CLI 导出与 DSH 预览都会保留声明的字体栈，不会自动插入 `var(--font-body)`。

## 校验与豁免

```bash
cthemes validate themes/my-theme.css
```

校验器会检查：

- 活变量/死变量集与 CSS 结构（`CSS-*`）；
- WCAG 对比度规则（`CR-*`）；
- 饱和度、明度、中性色与字体范式（`SL-*`、`NT-*`、`HR-*`、`BD-*`、`MP-*`、`FP-*`、`FS-*`、`SH-*`）；
- 幻灯片令牌与选择器规则（`SLIDE-*`）；
- 平台兼容性与幻灯片版式支持状态。

有意保留的设计身份偏差可在文件头声明：

```css
/* colamd-allow: SL-01, CR-04 */
```

只有 `SL-*`、`CR-*`、`NT-*` 身份族可豁免。`CSS-*`、`SLIDE-*`、`SLIDES-*` 规则永不可豁免。被豁免的项仍会出现在 `--json` 的 `waived` 中。真实对比度问题必须通过加深文字色修复，不得豁免。

## 平台兼容性

- 推荐渲染器：`@bytechain.cn/colamd@^2.8.3`。兼容层接受 2.8.0–2.8.3，并以 2.8.3 为契约锚点。
- `validate` 会报告已安装版本、`themes/contract.json` 是否匹配锚点，以及幻灯片版式是否受支持。
- 出现漂移时会列出缺失的活变量。请固定 `@bytechain.cn/colamd@^2.8.3` 或查阅平台变更日志。
- 导出时会探测渲染器 API：`applyTheme`、`setMarkdown`、`ensureAllPluginsRendered`、`buildExportHTML`。

---

**相关页面：** [主题开发](Theme-Development-zh) · [主题与色彩系统](Themes-and-Color-Systems-zh) · [故障排查](Troubleshooting-zh)
