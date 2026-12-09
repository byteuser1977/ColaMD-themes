# DSH 幻灯片「字体缩放作用域」与「表格缩放作用域」整理说明

> 来源：ColaMD-themes 0.8.20 的 DSH slide 组件修复实践（src/dsh-preview.ts）。
> 供 vscode-colaview 项目做同类渲染组件的调整参考。所有规则均以 ColaMD 应用
> （ColaMD-extend）的放映实现为对齐基准：`slideshow.ts layout()` + `base.css`
> 的 presenting 结构 + `slides.css` 的版式阶梯。

---

## 一、三个渲染作用域的模型总览

DSH 的幻灯片舞台（`.ct-stage`）有三种模式，**字号与缩放模型完全不同**，混用是所有
「比例不对」问题的根源：

| 作用域 | 触发 | 页面模型 | 缩放模型 | 主题 CSS |
|---|---|---|---|---|
| `flow`（侧栏预览） | 默认 | 每页固定 **1920×1080 纸面**，纵向排开 | 舞台整体 `zoom: var(--deck-scale)` | 主题**全量**生效（含全部 `--slide-*` 字号令牌） |
| `presenting`（全屏放映） | 放映模式 | **无纸面**：页盒 = 视口（`100vw × 100vh`） | **无 zoom**；基准字号随屏幕分辨率由脚本解出 | **收敛后**生效（见下） |
| `printing`（导出纸面） | 打印/PDF | 每页固定 1920×1080 纸面 + `@page size` | `zoom: 1`，不缩放 | 主题**全量**生效 |

关键认知：**应用的全屏放映从来不是「1920 纸面 + 整页缩放」**——它是全窗口滚动
容器 + 基准字号按屏幕分辨率等比缩放。只有导出/侧栏才是 1920 设计空间。

---

## 二、字体缩放作用域

### 2.1 基准字号的解出公式（与应用 slideshow.ts 同源）

放映脚本在窗口创建和 resize 时重算，把结果写到舞台：

```js
// 与 ColaMD 应用 slideshow.ts layout() 同一公式：
// 设计基准 1440×900，理想字号 24px，clamp 到 [20, 44]px
function layout() {
  var scale = Math.min(window.innerWidth / 1440, window.innerHeight / 900);
  var size = Math.round(Math.min(Math.max(24 * scale, 20), 44));
  stage.style.setProperty('--slide-font-size', String(size) + 'px');
}
window.addEventListener('resize', layout);
```

**两个必踩的坑：**

1. **自定义属性必须带 `px` 单位**。无单位的值（如 `stage.style.setProperty(
   '--slide-font-size', size)`）会让 `font-size: var(--slide-font-size)` 在
   computed-value 阶段非法（invalid at computed-value time），整层字号静默回落到
   body 的 16px——表现为「所有字突然变小」，且 DevTools 里看不出报错。
2. **字号在字体加载完成后要重算一次**。webfont（如 Barlow）换字会改变行高，
   若首屏 fit 用了 fallback 字体的度量，字体就绪后布局会跳变。

### 2.2 版式字号全部走 em 派生（上游阶梯）

应用的 `slides.css` 页面字号不写死 px，而是相对基准的 em 阶梯：

```css
/* slides.css 上游默认（放映面必须落到这套数值） */
--slide-title-size:       4.2em;   /* 页标题 */
--slide-cover-title-size: 6.8em;   /* 封面巨题 */
--slide-section-title-size: 5.2em;
--slide-closing-title-size: 4.2em;
--slide-lead-size:        1.25em;  /* 导语 */
--slide-kicker-size:      clamp(11px, 0.72vw, 15px);
--slide-kpi-number-size:  3.8em;
--slide-quote-size:       2.4em;
--slide-stat-number-size: 3.8em;
```

em 基准 = `--slide-font-size`，所以窗口一变、基准一动，全页字号按同一比例
缩放——**这就是「等比例缩放」的正确实现层：字号层，不是 zoom 层**。

### 2.3 主题 CSS 在放映面必须「收敛」（sanitize）

主题（尤其逐页复刻类）在 `:root` 上声明的字号令牌会把巨题推成固定 px
（例如 `--slide-cover-title-size: 10.8em` × 28px = 302px 固定值，任何窗口都
放不下）。应用侧本来就不会把文档式主题规则带进放映 DOM，所以放映路径的
主题 CSS 要先过一遍收敛：

```js
const PRESENT_SIZE_FALLBACKS = {
  "--slide-title-size": "4.2em",
  "--slide-cover-title-size": "6.8em",
  "--slide-section-title-size": "5.2em",
  "--slide-closing-title-size": "4.2em",
  "--slide-lead-size": "1.25em",
  "--slide-kicker-size": "clamp(11px, 0.72vw, 15px)",
  "--slide-kpi-number-size": "3.8em",
  "--slide-quote-size": "2.4em",
  "--slide-stat-number-size": "3.8em",
};

function sanitizePresentTheme(css) {
  return css
    // 1. 主题声明的幻灯片字号令牌全部移除（slides.css 的 :root 默认生效）
    .replace(/--slide-[a-z0-9-]+-size\s*:[^;]*;?/g, "")
    // 2. 页边距令牌同样回落上游默认（页顶安全区随窗口高度、左右 3.2vw/6vw）
    .replace(/--slide-page-(?:top-pad|pad-x)\s*:[^;]*;?/g, "")
    // 3. 主题里写死的基准字号改挂脚本变量：
    //    放映面随分辨率，printing 作用域没有该变量则回落 28px
    .replace(/font-size:\s*28px\s*;/g, "font-size: var(--slide-font-size, 28px);")
    // 4. 裸引用已删令牌的地方补上游默认——不补 fallback 会 invalid-at-
    //    computed-value 退化成继承，页题掉到正文字号
    .replace(/var\((--slide-[a-z0-9-]+-size)\)/g, (m, t) =>
      PRESENT_SIZE_FALLBACKS[t] ? `var(${t}, ${PRESENT_SIZE_FALLBACKS[t]})` : m)
    // 5. 主题的文档式规则（表格 widget、分隔线等 #editor 作用域规则）
    //    在放映 DOM 上不可能命中，直接剥离（详见第三节）
    .replace(/([^{}]+)\{[^{}]*\}/g, (rule, sel) =>
      sel.includes(".cm-md-table-widget") || sel.includes(".cm-md-hr") ? "" : rule);
}
```

保留进放映面的主题内容：**字族、配色、分版式的装饰性规则**（封面底色、标题
颜色、换底页背景链）。收敛只针对「尺寸/边距/文档式画法」。

注意第 4 步：凡是代码里有 `var(--slide-xxx-size)` 裸引用的地方，主题里删掉
声明后会变成「值非法 → 继承正文」，比报错更隐蔽，**fallback 必须补**。

### 2.4 容器查询单位与视口的等值关系

上游版式用 `cqh/cqw`（container query 单位）排版。放映面让页盒保持
`container-type: size` + **页高钉 100vh**，此时 `1cqh ≡ 1vh`，版式规则里的
`min-height: 92cqh` 等与应用的 vh 解析完全同值——不需要任何换算。

---

## 三、表格缩放作用域

### 3.1 三种 DOM 场景必须分别命中

表格在三种作用域下的 DOM 形态不同，选择器要各写一份，漏一份就「某处样式失效」：

| 场景 | DOM | 选择器 |
|---|---|---|
| 应用编辑面 | 就地编辑的 `.cm-md-table-widget` 行结构 | `.cm-md-table-*` 类 |
| DSH 预览/放映 | **真实 `<table>`** 元素 | `.ct-stage .cm-page[data-slide-layout="table"] .cm-md-table-widget table` |
| 放映/导出属性形态 | 页面级 `data-slide-layout` 属性 | 同上（按页属性命中） |

### 3.2 全出血链条：表格宽度塌缩的根因

「表格缩在版心一角 ~38% 宽」的根因是 **flex 嵌套塌缩**，不是表格样式问题：

```css
/* 错误结构：页盒 display:flex → .cm-scroller 成为 flex 项 →
   宽度塌缩到 fit-content；上游全出血规则 width:100% !important 虽然
   命中，但 100% 解析的是已塌缩的父级——等于架空 */

/* 正确结构（与应用 base.css + slides.css 的嵌套完全一致）： */
.ct-stage.presenting .cm-page[data-active] {
  display: block;          /* 页盒必须是块级！ */
  width: 100vw;
  height: 100vh;
  margin: 0;
  overflow: hidden;
}
.ct-stage.presenting .cm-page[data-active] .cm-scroller {
  display: flex;           /* scroller 才是 flex 滚动容器 */
  align-items: safe center;/* 垂直居中 */
  width: 100%;
  height: 100%;
  overflow: auto;          /* 超高滚动，不缩字 */
}
.ct-stage.presenting .cm-page[data-active] .cm-content {
  flex: 0 0 auto;
  height: auto;
}
/* .cm-content 由上游 slides.css 的全出血规则撑满：
   width: 100% !important + padding: 0 var(--slide-page-pad-x) */
```

排查口诀：**遇到「宽度塌缩/没撑满」，先沿 页盒 → scroller → content → 表格
逐层量 offsetWidth**，哪一层先小于视口，塌缩就从哪一层开始。表格、标题、
导语会一起塌，永远不要在表格上单独打补丁。

### 3.3 table 版式页的画法对齐

DSH 渲染真实 `<table>`，而应用 DOM 里根本没有 `<table>` 元素——浏览器 UA
默认样式与上游兜底规则会冒出来，必须显式压掉：

```css
.ct-stage .cm-page[data-slide-layout="table"] .cm-md-table-widget { width: 100%; font-size: 0.95em; }
.ct-stage .cm-page[data-slide-layout="table"] .cm-md-table-widget table { width: 100%; }
.ct-stage .cm-page[data-slide-layout="table"] .cm-md-table-widget th {
  background: var(--table-header-bg);
  font-weight: 700;
  font-family: inherit;      /* 压掉主题标题字体栈 */
  letter-spacing: normal;
  text-transform: none;      /* 压掉主题的 mono 大写表头 */
  text-align: left;          /* 压掉浏览器 UA 的 th 居中 */
  padding: 0.6em 0.9em;
  border: none;              /* 压掉上游兜底的 2px --pele-accent 下划线 */
}
.ct-stage .cm-page[data-slide-layout="table"] .cm-md-table-widget td {
  padding: 0.6em 0.9em;
  border: none;
}
.ct-stage .cm-page[data-slide-layout="table"] .cm-md-table-widget tbody tr:nth-child(even) td {
  background: color-mix(in srgb, var(--text-color) 4%, transparent); /* 斑马纹 */
}
```

同时（见 2.3 第 5 步）把主题的文档式表格规则（mono 大写表头、彩色细线等
`.cm-md-table-widget` / `.cm-md-hr` 作用域规则）从放映面剥离，表格观感完全
由上面这份版式规则给出。

---

## 四、作用域隔离的防泄漏规则

1. **放映专属规则一律带 `:not([data-flow])` 限定**（如
   `.ct-stage.presenting:not([data-flow]) …`），flow 模式下所有页共存于舞台，
   任何「当前页」语义的规则都会泄漏成整册样式。
2. **换底页（cover/matrix/quote/steps/closing）的舞台级背景**必须绑定活动页
   属性：`:has(.cm-page[data-slide-layout=quote][data-active])`，否则 flow 模式
   下只要存在一页换底版式，背景就刷给整个舞台。
3. **flow 舞台整体 zoom 只改视觉尺寸**：纸面固定 1920×1080、容器查询单位按
   纸面解析，缩放不改字号层级——所以 flow / printing / 导出 PDF 三者天然
   同一套数值；presenting 则完全脱离纸面模型。两套模型不要互相渗透。

---

## 五、移植到 vscode-colaview 的检查清单

- [ ] 放映模式是否还是「固定纸面 + zoom」？→ 换成 2.1 公式 + 2.2 em 阶梯
- [ ] 基准字号变量是否带 px？resize 后是否重算？
- [ ] 主题/用户 CSS 的字号令牌是否在放映面被收敛为上游默认（2.3 五步）？
- [ ] 裸 `var(--slide-*-size)` 引用是否都补了 fallback？
- [ ] 页盒是否为块级、scroller 是否为 flex 滚动容器（3.2 结构链）？
- [ ] 真实 `<table>` 的 UA th 居中 / 兜底边框 / 标题字体栈是否压掉（3.3）？
- [ ] 三种 DOM 场景（编辑面 widget / 真实 table / 页属性）选择器是否齐全（3.1）？
- [ ] 放映规则是否全部带 `:not([data-flow])`（四-1）？换底页背景是否绑
      `[data-active]`（四-2）？
