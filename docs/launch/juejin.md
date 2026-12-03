# 掘金

**分类**：后端 / 前端「工程化」
**建议时间**：工作日 12:00–13:00 或 20:00–22:00

## 标题

```
我给 Markdown 编辑器做了 69 套主题，结果发现最难的不是配色
```

备选：

```
Markdown 主题为什么经常「装了不生效」：行级 DOM 与主题契约
```

## 正文

做主题的过程中最反直觉的一件事：**主题不生效的时候，控制台不会有任何报错。**

### 问题出在哪

常规 Markdown 主题是这么写的：

```css
h1 { font-size: 2em; }
blockquote { border-left: 3px solid; }
```

但 ColaMD 编辑器里没有 `<h1>`，也没有 `<blockquote>`。每一行是一个带 `.cm-md-*` 类名的 div，加粗是一个 `<span>`。选择器全部匹配不到，CSS 静默失效——不报错，就是没样式。

这也解释了一个常见现象：网上下载的主题放进编辑器，怎么调都不对，而且没有任何线索。

### 所以我改成了「先契约，后配色」

这个仓库把主题的验收标准定成两层：

1. **选择器契约** —— 必须命中编辑器真实的 `.cm-md-*` 钩子
2. **paradigm 校验** —— 三层表面的明度关系、强调色对比度、发丝线饱和度、圆角纪律

两层都过了，`cthemes validate` 才放行。目前 `themes/` 57 套本地主题 + `themes/core/` 12 套内置，**69 套全部通过**。

顺带一提，这个校验最初只是个 lint，后来越长越大，现在已经是这个项目里我最纠结的部分——不知道有没有人踩过同一个坑。

### 导出：所见即所得是真的

```bash
npm i -g @bytechain.cn/colamd-themes
cthemes export-pdf report.md --theme elegant -o report.pdf
```

支持独立 HTML / A4 PDF / 16:9 幻灯片 PDF / DOCX / PPTX。

这里的关键实现是：**PDF 打印走 Puppeteer，用的就是预览渲染的那份 HTML**，而不是重新实现一套打印样式。很多工具在这一步会分叉，结果预览和导出对不上。

幻灯片模式同理——`---` 分页，十一种版式沿用上游 `slides.css` 契约，导出是真 16:9 PDF。

### 顺手做的另外两件事

- **主题提取**：`cthemes from-url "https://example.com"` 读取页面计算样式，产出符合契约的主题；`.docx` 和 `.pdf` 也支持
- **DSH 插件**：装上之后 agent 可以在 harness 内直接生成、校验、导出主题

### 最后

GitHub：https://github.com/byteuser1977/ColaMD-themes
npm 每月 4000+ 下载，但 GitHub 上基本没人知道，欢迎来 star 也欢迎来拍砖。

## 配图建议

1. 首图：README 里 4 张风格差异最大的主题对比（elegant / swiss-design / retro-zine / pink-script-dark）
2. 正文图：`assets/gallery/` 里挑 8 张拼成 2×4 网格，直观展示 69 套的跨度
3. 流程图：URL → 提取 → 校验 → 主题 CSS → 导出
