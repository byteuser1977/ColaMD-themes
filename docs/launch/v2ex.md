# V2EX · 分享创造

**发帖节点**：`分享创造`（Create）
**建议时间**：工作日 20:00–22:30（V2EX 晚间流量高峰）

## 标题

```
[分享创造] ColaMD Themes：69 套 Markdown 主题，导出 HTML / PDF / 16:9 幻灯片
```

备选（更技术向）：

```
[分享创造] 写了个 Markdown 主题工具：先按编辑器真实 DOM 校验 CSS，再导出 PDF
```

## 正文

一直在用 [ColaMD](https://github.com/cola-md/cola-md) 这个 Markdown 编辑器，缺主题，就写了这套工具，现在整理成开源项目了。

**它解决的问题**

大部分 Markdown 主题是按 `h1 { ... }` 这种元素选择器写的。但 ColaMD 编辑器里根本没有 `<h1>` 和 `<blockquote>`——每一行是一个带 `.cm-md-*` 类名的 div。照常规写法，主题会**静默失效**：不报错，就是不生效。

所以这个仓库的做法是先定契约：主题必须命中编辑器真实的选择器，再过一遍配色/对比度/发丝线的校验规则，全过了才收。目前 `themes/` 下 57 套本地主题 + `themes/core/` 12 套内置，**69 套全部通过 `cthemes validate`**。

**能干什么**

```bash
npm i -g @bytechain.cn/colamd-themes

# 从网页提取主题（也支持 .docx 和 .pdf）
cthemes from-url "https://example.com" --name my-theme

# 导出
cthemes export-pdf report.md --theme elegant -o report.pdf
```

导出格式：独立 HTML / A4 PDF / **16:9 幻灯片 PDF** / DOCX / PPTX。

导出这块我特意做了一件事：PDF 打印走 Puppeteer，用的就是预览渲染的那份 HTML，不是重新实现一遍样式。所以「所见即所得」是真的成立，不会出现预览和导出两套 CSS 各自漂移。

**另外**

它同时是个 DSH 插件，装上之后 agent 可以直接在 harness 里生成、校验、导出主题。

GitHub：https://github.com/byteuser1977/ColaMD-themes
npm：https://www.npmjs.com/package/@bytechain.cn/colamd-themes

## 回复预案

| 可能的质疑 | 怎么回 |
|---|---|
| 「和 Marp / Slidev 有什么区别？」 | 那两个是 slide-first，有各自语法。这边 `---` 就是普通 Markdown 分隔，版式沿用上游 `slides.css` 契约，文档导出是另一半功能。 |
| 「为什么不直接用现成的 Markdown CSS？」 | 因为目标编辑器是行级 DOM，元素选择器匹配不到东西。契约就是这个项目的核心。 |
| 「主题能自己加吗？」 | 能，`themes/template.css` 是复制即改的模板，改完 `Theme → Import Theme` 导入。 |
| 「 star 怎么这么少？」 | 老实说：npm 每月 4800+ 下载，GitHub 上确实没人知道。这次来发帖就是想解决这个。 |
