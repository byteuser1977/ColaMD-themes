[English](Theme-Development) | **简体中文**

# 主题开发

本页介绍如何手写 2.8.3 契约主题，以及如何严格复刻多页 PPT 模板。

## 设计原则

| 原则 | 含义 |
|---|---|
| 变量优先 | 颜色、字体、字号与间距都用自定义属性定义；选择器中避免裸值 |
| 模块化 | 主题 = 变量 + 少量选择器微调；其余由渲染器提供 |
| 语义命名 | 用 `--link-color` 而不是 `--color-blue`；用 `--font-body` 而不是 `--font-sans` |
| 可推导 | 11 个种子令牌与 3 组字体栈即可生成完整主题 |
| 打印保真 | 导出直接打印当前视图；`@media print` 只补 `print-color-adjust` |
| 无死规则 | CodeMirror 6 没有 `#write`、`.ProseMirror`、`<h1>`、`<blockquote>` |

## CSS 文件结构

生成或手写的主题包含四个主区，以及一个可选的幻灯片令牌区：

| 区 | 内容 |
|---|---|
| 1 | 设计令牌：种子色板、14 个语义色、字体与度量、9 个 `--pele-*` 变量 |
| 1.5 | 可选幻灯片令牌（`--slide-*`，2.8.3 共 31 个） |
| 2 | 编辑器 DOM：`#editor .cm-content` 与 `.cm-md-*` 规则 |
| 3 | 导出 DOM：`.colamd-document` 语义标签 |
| 4 | `@media print`：仅打印保真 |

文件应保持在 300 行以内。

## 编写流程

1. 从 `themes/template.css` 或现有主题开始。
2. 在 `:root` 定义 18 个文档变量与 9 个 Pele 变量。
3. 只添加需要的编辑器规则，其余继承。
4. 在 `.colamd-document` 上镜像必要的导出视觉规则。
5. 仅在需要颜色保真时添加 `@media print`。
6. 校验：

```bash
npx tsx src/cli.ts validate themes/my-theme.css
```

7. 修复 MUST / MUST_NOT 问题。对于有意保留的身份偏差，在文件头声明：

```css
/* colamd-allow: SL-01, CR-04 */
```

## 复刻参考模板

用以下流程把多页 PPT 模板（`beautiful-html-templates/templates/<slug>/template.html`）复刻为幻灯片主题。完整方法论见 [`docs/slide-theme-replication.md`](https://github.com/byteuser1977/ColaMD-themes/blob/main/docs/slide-theme-replication.md)。

### 第一步 —— 读模板

- 记录 `:root` 色板与字体。
- 逐页记录背景、标题、副标题、正文与对象盒几何（padding、圆角、阴影）。

### 第二步 —— 页面映射到版式

把每个模板页映射到 15 种版式之一。用户提供的映射永远优先。把映射记录在文件头与 1.5 区。

### 第三步 —— 单位换算

放映基准是 `clamp(17px, 1.35vw, 26px)`。在 1920×1080 下实际落点为 **26px/em**。

- 模板像素除以 26。
- 使用 1920 下的 `clamp()` 落点。
- 对行内子元素，先固定 `li` 基准字号，再按该比例换算。

示例：

```css
/* 76px at 1920 -> 2.92em */
--slide-page-pad-x: 4vw;
```

### 第四步 —— 写主题

按以下顺序编写：

1. 1.5 区 `--slide-*` 令牌，每条注释写明换算公式。
2. 1.6 区按版式的作用域规则。使用复合选择器与 `body.presenting` / `body.slides-printing` 作用域。
3. 第 2、3 区镜像编辑器与导出规则。
4. 第 4 区打印规则。

### 第五步 —— 校验

```bash
npx tsx src/cli.ts validate themes/<slug>.css
```

命令必须报告：

- 契约通过；
- 支持幻灯片版式；
- `SLIDE-*`、`SLIDES-*` 与 `CSS-03` 零问题。

`SL-*`、`CR-*`、`NT-*` 偏差仅允许用于文件头已记录的身份项，并用 `colamd-allow` 声明。真实对比度问题不得豁免，应加深文字色。

## 保真检查清单

逐页对比：

| 区域 | 检查项 |
|---|---|
| 背景 | 换底页需要完整的五层链；普通页面不得绘制页面级背景 |
| 标题 | 字族、字重、字号、行高、字距、颜色、对齐、最大宽度 |
| 副标题 / kicker | 字号、字距、大小写转换、不透明度 |
| 正文 | `li` 基准缩放、`.cm-md-strong` 行标题、`.cm-md-listmark` 序号/日期；重绘卡片边框而非保留胶囊默认样式 |
| 位置 | 垂直居中、页边距、border-box 对象宽度、行间距 |

如果模板中不存在某个装饰或动效层，请在文件头写「未复刻」。不要凭空发明。

## 关键陷阱

1. **根块** —— 声明在 `:root`，绝不写 `body.theme-custom`。
2. **首行缩进** —— `#write p` 匹配不到；使用 `#editor .cm-content .cm-line`，并在标题、引用、代码、列表、分隔线、Mermaid 上重置 `text-indent`。
3. **缩进排除** —— 在重置块中枚举所有 `.cm-md-*` 行类。
4. **列表缩进** —— 样式写在 `.cm-md-li-0` … `.cm-md-li-6`，不要用 `li::before`。
5. **引用 / 代码内边距** —— 只加水平 padding；纵向 padding 会按行重复。
6. **Pele 配色** —— 覆盖 `--pele-*`；绝不写 Mermaid `themeVariables` 或 `classDef`。
7. **复合行角色** —— 使用 `.cm-md-slide-quote.cm-md-blockquote`，不要用后代形式。
8. **垂直居中** —— 单列版式用 flex column + `justify-content: safe center`；卡片网格保持 inline-block 流，用 `flex-wrap: wrap`。
9. **逐项配色** —— 用 `:nth-child(2 of .cm-md-slide-kpi.cm-md-li) .cm-md-strong` 定位第 N 项。
10. **`:nth-child(... of ...)` 内不要逗号** —— 一条规则一个选择器，否则校验器会把第二个选择器判为未限定作用域。
11. **border-box 宽度** —— 保留模板外宽，从内容宽度中减去 padding；绝不相加。
12. **`.cm-md-li` 外边距** —— 加间距前先把 `margin-block` 归零；用 `:has(~ .cm-md-slide-x.cm-md-li)` 判断首末行。
13. **先验证再发明** —— 全文搜索模板中的装饰层；不存在就如实说明。

## 批量精修

- 一个主题一个文件。
- 最多五个并行的子 Agent。
- 每批完成后核对文件大小与 mtime 是否变化。未变化说明该次运行丢失，需要重新派发。
- 最后对所有主题执行一次 `validate`。

## 多 Agent Skill

`skills/colamd-themes/SKILL.md` 是唯一事实来源。重新生成各宿主副本：

```bash
npm run build:skills
```

目标：Claude Code、OpenCode、OpenClaw、Hermes、Trae 规则、Trae skill 与 DSH。

---

**相关页面：** [主题契约](Theme-Contract-zh) · [幻灯片与 PPT](Slides-and-PPT-zh) · [主题与色彩系统](Themes-and-Color-Systems-zh)
