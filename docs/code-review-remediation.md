# 代码审查修复说明（Code Review Remediation）

> **文档目的**：完整记录本轮全量代码审查后按批次落地的修复内容，供后续独立审计代理核对。
> **基线**：审查基线为 commit `10fccd8`（v0.8.16）之后、`b90598b` 的工作区代码。
> **审查范围**：全项目源代码（src/、client/、mcp-server/、scripts/），约 70 项发现，按严重程度分为 Critical / High / Medium / Low。
> **修复策略**：按批次 A → B → C → D 依次修复，每批修复后用一次性验证脚本回归，全部通过后统一整理。
>
> | 批次 | 主题 | 提交状态 |
> |---|---|---|
> | A | 阻断性缺陷与可诊断性 | **已提交** `fc2b6a7`（develop，已推送） |
> | B | 注入与 SSRF 安全加固 | **已提交** `a99a7ef`（v0.8.20，develop） |
> | C | 导出正确性与资源管理 | **已提交** `a99a7ef`（v0.8.20，develop） |
> | D | 配置 / 客户端 / MCP 卫生 | **已提交** `a99a7ef`（v0.8.20，develop） |
>
> 另有更早一批 Critical 安全修复已随 `a81317a` 提交（命令注入 + XSS 链），不属于本批范围，但与批次 B 同源，文档末尾一并列出供追溯。
>
> 0.8.20 之后的独立复审又发现 2 项高危与若干中低危问题，已按 F1–F13 修复：F1–F12 随 `e56f951` 提交，F13（第五轮审计）在工作区。

---

## 1. 批次 A：阻断性缺陷与可诊断性（已提交 `fc2b6a7`）

提交信息：`fix(cli): stop frontmatter decks from failing validation and make failures visible`

| # | 文件 | 变更点 | 修改原因 | 影响范围 |
|---|---|---|---|---|
| A1 | `src/slides-markdown.ts` | `validateSlidesMarkdown` 的 firstContent 定位循环跳过 frontmatter 区间（`scan.front.from..to`） | 带 YAML frontmatter 的 deck md 会被误判为「页头块出现在页首内容之后」（SLIDES-01 MUST_NOT），校验直接失败，属于阻断性误报 | `validate` / `export-slides` / `ppt` 的 deck 校验路径 |
| A2 | `src/cli.ts` | seed 校验路径用 try/catch 包裹 `validateSeedPalette(seed)`，非法颜色转为 CSS-06 MUST 校验项；不再做整体 hex 预检 | `rgb(17,17,17)` 等 seed 颜色触发未捕获异常导致 validate 崩溃（exit 99）；且 `--seed-accent-light: rgba(...)` 是合法写法，不能一刀切预检 hex | `validate`（seed 模式）、提取后校验 |
| A3 | `src/cli.ts` | 新增局部 `fail(msg)` = `spinner.fail` + `emit({ ok:false, ... }, exitCode 1)`；提取类命令失败统一走该路径 | from-url / from-html 等提取失败时仅 `spinner.fail`（stderr 非 TTY 时 ora 静默），stdout 无输出、exit code 恒为 0，管道 / CI / MCP 调用方完全看不到失败原因 | 全部提取命令；MCP server 依赖 stdout JSON 解析结果 |
| A4 | `src/extractors/url-extractor.ts` | `normalizeColor` 对无法识别的颜色（命名色、`hsl()`、现代 `rgb()` 语法）返回 `""` 而非原样透传 | 透传值后续进入 hex 解析抛 `Invalid hex color` 未捕获异常，提取中途崩溃 | 提取管线（URL / HTML / DOCX / PDF 共用 normalizeColor） |
| A5 | `src/cli.ts` | `to-slides` / `ppt` 的页数统计改用 `countDeckPages(slides)` | 此前按 `---` 分隔符粗略计数，frontmatter 分隔线、deck 块等会被误计为页 | 分页统计、拆页上限判断 |
| A6 | `src/cli.ts` | `check-pdf -d <deck>` 指向不存在的 deck 时返回结构化错误（`deck-not-found`，exitCode 1）；`ppt` 的 spinner task 移出 try 块，catch 中 `task?.stop()` 防止悬挂 | 缺文件时抛原生异常栈而非可诊断错误；task 未 stop 导致 spinner 泄漏 | `check-pdf`、`ppt` |

**验证**：复现「frontmatter deck → SLIDES-01 误报」用例修复后通过；`rgb(...)` seed 转 CSS-06 报告项而非崩溃；管道下提取失败可见且 exitCode 正确。

---

## 2. 批次 B：注入与 SSRF 安全加固（已提交 `a99a7ef`）

### 2.1 新增文件

| 文件 | 内容 |
|---|---|
| `src/net-guard.ts`（新增） | 共享 SSRF 防护模块：`isPrivateAddress(ip)` 处理 IPv4 点分、`::ffff:` 映射地址（点分与十六进制尾段两种形式，如 `::ffff:7f00:1`）、`::1`、`fc00::/7`、`fe80::/10`、组播段；`isPrivateHost(hostname)` 对 localhost / `.localhost` / `0.0.0.0` 快速判定，其余走 `lookup(host,{all:true,verbatim:true})` 逐地址检查，DNS 解析失败按非私有处理 |

**修改原因**：from-url 与 dsh-assets 各自做内网地址校验且实现不一致（映射 IPv6 十六进制形式可绕过），收敛为单一权威实现。

### 2.2 变更明细

| # | 文件 | 变更点 | 修改原因 | 影响范围 |
|---|---|---|---|---|
| B1 | `src/color-utils.ts` | `sanitizeCssString` 追加清洗：`[\r\n\t]`、`[<>{};@\\]`、块注释 `/* */`、`url(` / `expression(` / `javascript:` | 主题名称、字体栈等用户输入直接写入生成 CSS，可夹带换行逃逸出声明上下文造成 CSS 注入 | 全部主题生成路径（提取 / 导入 / 编程式 API） |
| B2 | `src/color-utils.ts` | `normalizeThemeStyle` 对 `style.seedTypography.fontBody / fontCode / fontHeading / fontMermaid` 也做清洗 | 模板消费 `seedTypography.*` 时 `noEscape: true`，此前只清洗 `typography.*` 四个字段，seedTypography 是漏网入口 | Handlebars 模板渲染（noEscape 上下文） |
| B3 | `src/generator.ts` | 新增 `commentSafe()`：剥离换行、转义 `*/`→`* /`、剥离 `<>`，应用于 header 注释中的 name / description / sourceUrl / sourceType | 用户可控文本写入 `/* … */` 头注释，`*/` 可提前闭合注释注入任意 CSS | 生成 CSS 的头部注释块 |
| B4 | `src/generator.ts` | 新增 `export class ThemeContractError extends Error`（携带 `ValidationIssue[]`）；`generateCss(style, { allowContractIssues })` 对 MUST / MUST_NOT 级 cssIssues 抛出；`writeThemeFile` 透传该选项 | 生成器此前对契约违规静默放行，坏主题可直接落盘；CLI 需要一个显式的 `--force` 逃生门 | 编程式 API 调用方（DSH 插件、MCP）；默认行为从「放行」变「拦截」，属破坏性收紧，审计时重点确认 |
| B5 | `src/cli.ts` | `addExtractOptions` 新增 `--force`；`writeThemeFile(style, path, { allowContractIssues: Boolean(options.force) })` | 配合 B4：合法的范式偏离（如对比度边界）允许人工确认后强制写入 | `from-url` / `from-html` / `from-docx` / `from-pdf` / `extract` |
| B6 | `src/extractors/url-extractor.ts` | `assertPublicUrl`（协议白名单 + `await isPrivateHost`）；`extract()` 改为手动重定向循环：`maxRedirects: 0`、`validateStatus: 200-399`、逐跳 `assertPublicUrl(current)`、最多 3 跳跟随 `location` | axios 默认在库内自动跟随重定向，重定向目标不经过本地校验 → `http://公网/302 → http://169.254.169.254/` 形式的 SSRF | `from-url`；不影响本地文件提取 |
| B7 | `src/dsh-assets.ts` | `sniffImageMime(bytes)` 魔数校验（PNG / JPEG / GIF / RIFF+WEBP / BMP / ftyp avif / ICO / SVG 文本头），`dataUrlFor` 仅对真实图片内联 data URL | 此前任意本地文件（如含敏感内容的文本）都会被 base64 内联进预览 HTML，构成任意文件读取链 | DSH 插件预览图片加载 |
| B8 | `src/dsh-assets.ts` | `fetchRemote(url, depth=0)`：协议检查 + `await isPrivateHost` + `redirect:"manual"` 逐跳复检；响应体用流式 reader 累计字节并在超过 `MAX_ASSET_BYTES` 时中止（不再一次性 `arrayBuffer()`） | 远程图片加载的 SSRF（重定向绕过）与内存放大（超大响应整体缓冲） | DSH 远程资源加载 |

**验证**：一次性脚本 32 项断言通过，覆盖：换行 / 注释 / `javascript:` 注入被清洗、`*/` 闭合逃逸、seedTypography 注入不出现在 AST（先剥离注释再用 css-tree 遍历 Declaration 确认 0 处注入）、`::ffff:127.0.0.1` 与 `::ffff:7f00:1` 两种映射形式均判私有、重定向到内网被逐跳拦截、非图片文件不再内联。

**审计注意**：B4 是行为收紧——此前能生成的部分「范式偏离」主题现在默认抛 `ThemeContractError`，需要 `--force` 或编程式 `allowContractIssues: true`。合法偏离仍可用文件头 `/* colamd-allow: … */` 豁免。

---

## 3. 批次 C：导出正确性与资源管理（已提交 `a99a7ef`）

| # | 文件 | 变更点 | 修改原因 | 影响范围 |
|---|---|---|---|---|
| C1 | `src/slides-markdown.ts` | `exportDeckChunks` 的 deck 块定位改为跳过 frontmatter 行后再搜索，不再在第一个 `---` 处 break | 带 frontmatter 的 deck 导出时 deck 块定位错位，导致 chrome（logo/brand/title/meta）丢失或分页错误 | `export-slides` / `ppt` |
| C2 | `src/renderer.ts` | `stripMathFonts` 收紧条件：仅当块同时含 `data:` 且 `font-family: KaTeX_` 才剥离 | 此前按 `KaTeX_` 字符串粗匹配，主题自有字体名恰好含该串时 @font-face 被误删，导致导出字体缺失 | `export-html` / `export-pdf` / `export-slides` 的字体裁剪 |
| C3 | `src/renderer.ts` | `init()` 将 `initOnce()` 包入 try/catch，失败时 `await this.close()` | 初始化中途失败（如浏览器启动失败）时本地 HTTP server 泄漏；且下次调用命中 `initialized` 标志直接早退，返回不可用实例 | 所有导出命令、`render-gallery` 脚本 |
| C4 | `src/renderer.ts` | 导出 HTML 的 `replace` 调用断言匹配（未命中抛错）；`exportPDF` 的 setContent/pdf 包入 try/finally 关闭 pdfPage；slides 重试循环以 `enterSlidesPrintLayout()` 的返回值 `reentered` 为准，为 null 时抛错而非静默继续 | 静默未命中会导致产物内容缺段且无任何诊断；pdfPage 异常路径泄漏；重试失败被吞掉后导出的是错误布局的 PDF | 渲染管线核心路径 |
| C5 | `src/renderer.ts` | `applyTheme` 的 customCSS 先经 `escapeStyleClose(css)` | customCSS 含 `</style>` 时可提前闭合样式标签注入 HTML | DSH 导入主题后导出路径。**归属更正**：该函数及其调用已随更早的 `a81317a`（命令注入 + XSS 链批）提交，本批仅复核确认，未重复改动 |
| C6 | `src/pdf-check.ts` | 子进程 stdout 改 `StringDecoder("utf8")` 拼接；60s `setTimeout` 超时 kill 并 reject「pdf-check 子进程超时」；`settled` 标志保证 finish 单次执行；`child.stdin.on("error")` 静默 | 多字节 UTF-8 被 chunk 边界截断时 JSON 解析失败；pdf.js 卡死时调用方永久挂起；stdin EPIPE 崩溃 | `check-pdf`、所有导出命令的内嵌 PDF 检查 |
| C7 | `src/utils/cli-utils.ts` | `resolveInputPath` 抛 `CLIError(FILE_NOT_FOUND)`；`resolveOutputPath` 在目标 === 输入时抛 `CLIError(INVALID_INPUT)`（提示用 -o 指定输出路径） | 输入文件不存在时抛裸异常；`colamd-themes export-pdf doc.md`（不带 -o）会用输出路径覆盖源 md 文件，销毁用户文档 | 全部接受输入/输出路径的命令 |
| C8 | `src/export-cli.ts` | export-slides 增加 outputPath 覆盖源文件守卫（同 C7）；两处 fallback catch 对非 CLIError 统一 `ErrorCode.UNKNOWN`；export-pdf 当源文件含 deck 指令时不再传 `deckMd` 给 PDF 检查（`checkExportedPdf(pdfBuffer, {})`），摘要追加「含 deck 指令（16:9 幻灯片请用 export-slides）」 | PDF-03 页数比对对文档式导出无意义且产生误导性失败；未知错误退出码混乱 | `export-pdf` / `export-slides` |
| C9 | `src/export-cli.ts` | `name in config.themes` → `Object.prototype.hasOwnProperty.call` | `in` 会命中原型链（`constructor` 等），配合恶意 config 可产生意外行为 | `set-theme` / 主题解析 |
| C10 | `src/theme-store.ts` | 未知主题的 throw 改为 `CLIError(..., ErrorCode.THEME_ERROR)` | 原生 Error 导致 exit code 99（UNKNOWN）而非语义化的 2 | 主题解析失败的可诊断性 |

**验证**：一次性脚本 14 项断言通过；`doc.md` 不带 -o 导出不再覆盖源文件；KaTeX 误删用例修复；无数学文档导出仍裁剪字体（体积 ~57KB 量级保持）。

---

## 4. 批次 D：配置 / 客户端 / MCP 卫生（已提交 `a99a7ef`）

### 4.1 src/

| # | 文件 | 变更点 | 修改原因 | 影响范围 |
|---|---|---|---|---|
| D1 | `src/theme-store.ts` | 新增 `normalizeConfig(raw)`：themes 必须是普通对象、拒绝 `__proto__` / `constructor` / `prototype` 键、defaultTheme 必须非空字符串；`setDefaultTheme` / `registerTheme` / `unregisterTheme` 包入 `withConfigLock(fn)`（`open(lockPath,"wx")` + 2s 超时后继续）；`resolveTheme` 用 `hasOwnProperty.call` | 配置 JSON 可被写入 `__proto__` 键造成原型污染；并发写 config.json 无锁易互相覆盖（DSH 插件与 CLI 同时操作） | 配置读写全路径 |
| D2 | `src/validators.ts` | `parseIssueWaivers` 仅扫描文件头注释区（正则锚定开头连续注释），并用 `matchAll` 收集全部声明 | 此前全文扫描 `colamd-allow:`，正文中的示例字符串会被误当豁免声明生效 | 主题 CSS 校验的豁免机制 |
| D3 | `src/compat.ts` | `findColamdRoot` 追加 `createRequire(import.meta.url).resolve("@bytechain.cn/colamd/package.json")` 回退；`compareColamdVersions` 对不可解析版本返回 `NaN` 而非 0 | 从非标准安装位置（pnpm / 嵌套 node_modules）运行时找不到平台根；`2.8.3+local` 这类带后缀版本被当成满足最低要求（应视为不满足，探针兜底） | 平台兼容探测 |
| D4 | `scripts/render-social-preview.mjs` | 新增 `countThemes()`（themes/*.css 去掉 template.css + themes/core/*.css），banner 显示真实主题数 | 硬编码文案与实际主题数（71）脱节 | 社交预览图 |
| D5 | `scripts/render-gallery.mjs` | `stat` 加入顶层 fs/promises 导入，循环内直接 `await stat(...)`；陈旧的 57/58 硬编码注释改为通用描述 | 原代码在循环里动态 `import("node:fs/promises")` 且与顶层导入不一致 | README gallery 生成 |

### 4.2 client/client.js（DSH 客户端）

| # | 变更点 | 修改原因 |
|---|---|---|
| D6 | `catalogGeneration` 请求序号：loadCatalog 在 then/catch 中校验 `generation !== catalogGeneration` 丢弃过期响应；`.finally` 仅在 `catalogPromise === promise` 时清空；`refreshCatalog` 递增序号 | 快速连续刷新 / 导入删除后旧响应晚到覆盖新状态，目录显示回退 |
| D7 | `pickCssFiles` 增加 window-focus 300ms 回退 + `input.click()` try/catch | 不支持 `cancel` 事件的内核里取消对话框后 promise 与临时 input 悬空 |
| D8 | 导入按钮 onClick 增加 `.catch` 复位 `importing: false` | 导入失败后按钮永久停留在「正在导入…」 |
| D9 | `presentNow(fallbackUrl, force)`：预览 tab 强制走 `presentNow(presentPreviewUrl(), true)` | 预览场景被「已打开」短路跳过 |
| D10 | 卡片删除按钮 `onKeyDown` 里 `event.stopPropagation()` | 键盘操作时事件冒泡触发外层卡片选中，删除与选中行为冲突 |
| D11 | 新增 `disconnectDeckObserver()` 助手 + unmount 清理 effect；插件 `apply` 清理逻辑补齐：关闭 present 覆盖层、清 presentTimer、断开 observer、复位 catalogPromise/generation/latestDoc/presentToken、patch `{open:false, presentUrl:''}` | 插件卸载/重装后 MutationObserver、定时器、旧状态泄漏，二次进入时出现幽灵状态 |

### 4.3 mcp-server/src/index.ts

| # | 变更点 | 修改原因 |
|---|---|---|
| D12 | 移除 `spawnSync` / `isAbsolute` 死导入；`runCThemesCommand` 改 `spawn(process.execPath, …)`：输出 1MB 截断加 `[truncated]` 标注、10 分钟超时 kill（exitCode 124，stderr 注 `[timeout]`）；删除死函数 `parseJsonOutput` | 子进程输出无限缓冲可耗尽内存；卡死无超时；死代码 |
| D13 | `const hasNonAscii = /[^\u0000-\u007F]/.test(name)` | 原正则字符类中嵌入了字面 NUL 字节（源文件中出现真实 `\0`），换为 Unicode 转义写法 |
| D14 | `PACKAGE_VERSION` 经 `requirePkg("../package.json").version` 读取并传入 `new Server({ name, version })`；工具描述更新（2.8.3 契约、1440×810pt、15 版式、注明「globs 不展开，需传显式路径」） | Server 元信息硬编码过期版本；描述与实际能力不符误导调用方 |

**验证**：一次性脚本 20 项断言通过（client 六项行为、mcp 编码/截断/超时、theme-store 原型污染拒绝、compat NaN 语义、脚本计数）。

---

## 5. 汇总：变更文件清单（B/C/D，已随 `a99a7ef` 提交）

```
新增：src/net-guard.ts
修改：client/client.js
      mcp-server/src/index.ts
      scripts/render-gallery.mjs
      scripts/render-social-preview.mjs
      src/cli.ts
      src/color-utils.ts
      src/compat.ts
      src/dsh-assets.ts
      src/export-cli.ts
      src/extractors/url-extractor.ts
      src/generator.ts
      src/pdf-check.ts
      src/renderer.ts
      src/slides-markdown.ts
      src/theme-store.ts
      src/utils/cli-utils.ts
      src/validators.ts
```

## 6. 验证记录

| 验证项 | 结果 |
|---|---|
| `npm run build`（clean + tsc + stamp-dist + check-dist-assets） | 通过 |
| `npm run build:mcp` | 通过 |
| `node --check client/client.js` | 通过 |
| 批次 A 验证脚本（6 项） | 全部通过 |
| 批次 B 验证脚本（32 项，含 css-tree AST 级注入检查） | 全部通过 |
| 批次 C 验证脚本（14 项） | 全部通过 |
| 批次 D 验证脚本（20 项） | 全部通过 |
| 全量主题校验（71 个主题 CSS：themes/*.css 去掉 template.css 共 59 个 + themes/core/*.css 共 12 个） | 0 MUST 级问题 |
| 临时验证脚本 | 已全部删除，未留测试残留 |

## 7. 明确判定为误报 / 降级处理的审查发现（供审计参考）

- **npm `files` 白名单缺 mcp-server**：误报 —— `npm pack --dry-run` 证实 tarball 含 `mcp-server/dist/index.js`。
- **zip-slip / XXE（extractors）**：误报 —— 不按条目名写盘，无解压路径。
- **`-A` 与 `-c` 同用丢弃显式色系**：误报 —— seed 本就被显式色系覆盖，仅 printSummary 文案误导。
- **`lineAt` O(n²)**：降级为 Low —— 实测 400 页 68ms / 3200 页 1.5s。
- **PDF-04 短标题误报空白页**：SHOULD 级，暂不处理。
- **pickCssFiles 悬挂**：路径极窄，已用 focus 回退兜底（D7）。

## 8. 已知但未修复项（遗留清单）

1. from-pdf / from-docx 的承诺与实现差距（能力不完整）。
2. dsh-assets 的 FIFO 缓存与字节上限 LRU 化。
3. dsh-office：图片去重、maxWidth、表格列宽。
4. `--auto-match` 无操作语义（需文档化或实现）。
5. `program.parse` → `parseAsync`（异步钩子支持）。
6. `ppt` 退出码映射粒度。
7. mcp 端 glob 展开。
8. `lineAt` 性能优化（见降级项）。
9. PDF-04 对 chapter / statement 版式的豁免。
10. README.md 第 13 / 50 / 69 / 305 行的主题计数陈旧。

## 9. 审计操作建议

```bash
# 批次 A（已提交）
git show fc2b6a7
git show a81317a   # 更早的 Critical 安全批（命令注入 + XSS 链）

# 批次 B/C/D（已随 a99a7ef 提交，查看该提交）
git show a99a7ef -- src/net-guard.ts src/color-utils.ts src/generator.ts src/extractors/url-extractor.ts src/dsh-assets.ts   # 批次 B 核心
git show a99a7ef -- src/slides-markdown.ts src/renderer.ts src/pdf-check.ts src/export-cli.ts src/utils/cli-utils.ts        # 批次 C 核心
git show a99a7ef -- src/theme-store.ts src/validators.ts src/compat.ts client/client.js mcp-server/src/index.ts             # 批次 D 核心

# 复核构建与契约
npm run build
npx tsx src/cli.ts validate <任意主题.css> --json
```

审计重点提示：
1. **B4（generateCss 契约闸门）是行为收紧**——确认没有依赖旧「静默放行」行为的调用方被破坏。
2. **B6/B8 的逐跳 SSRF 校验**——关注 DNS rebinding 窗口（lookup 与实际连接之间）仍存在，属已知剩余风险，建议后续用连接级 pinning 收敛。
3. **C7 的输出覆盖守卫**——确认没有合法的「原地重导出」用例被误伤（当前错误信息已给出 -o 指引）。

---

## 10. 复审追加修复（F1–F12 已提交 `e56f951`，F13 工作区）

0.8.20 提交后经过多轮独立复审，除本文档已列条目外又发现 2 项高危可复现缺陷与若干中低危问题，按 F1–F13 修复。

| # | 严重度 | 文件 | 变更点 | 修改原因 | 验证 |
|---|---|---|---|---|---|
| F1 | 高 | `src/slides-markdown.ts`、`src/export-cli.ts` | 新增 `stripFrontmatter(md)`；`export-slides` 的渲染与 PDF 页数比对均使用剥离后的内容 | 校验/页数已豁免 frontmatter，但渲染器仍把收尾 `---` 当分页符，frontmatter 被渲染成额外一页 → PDF-03 MUST 失败 | 实测：修复前 2 页 / PDF-03 / exit 1 → 修复后 1 页 / exit 0；无 frontmatter 对照行为不变 |
| F2 | 高 | `src/theme-store.ts` | `withConfigLock` 增加 `acquired` 标志，仅本次抢到锁时才 `unlink` | 抢锁超时后 `finally` 无条件删除锁文件，删掉的是另一个持锁进程的锁，互斥被级联破坏 | 实测：预置外部 `.lock` 后调用 `setDefaultTheme`，外部锁被保留（修复前被删除）；正常路径锁创建/清理正常 |
| F3 | 中 | `src/utils/cli-utils.ts`、`src/export-cli.ts` | 新增 `isSameFilePath(a,b)`（win32 下 `resolve` + 小写比较），覆盖守卫改用该函数 | Windows 文件系统大小写不敏感，`-o DOC.MD` 与源 `doc.md` 是同一文件但逐字符比较不等，C7/C8 守卫可被绕过 | 实测：`-o docs\CODE-REVIEW-REMEDIATION.MD` 覆盖源文件被拒绝（exit 4）；正常路径导出不受影响 |
| F4 | 中 | `mcp-server/src/index.ts`、`.trae/rules/colamd-themes.md` | 4 个 extract 工具 schema 与参数拼接增加 `force`；技能规则 extract 选项表补 `--force` | B4 默认改为抛 `ThemeContractError` 后，MCP 与 Agent 两条主路径没有逃生门 | `build:mcp` 通过，dist 中 4 处 `--force` 注入可见 |
| F5 | 中 | `src/extractors/url-extractor.ts` | 重定向错误细分：缺 `location` / `location` 非法 / 超跳数三种情形分别抛错 | 原实现把三种故障合并成一条「重定向过多或未返回内容」，可诊断性差 | build 通过，三分支走查可达 |
| F6 | 低 | `src/pdf-check.ts` | `timer` 改为 `let` 声明 + 后置赋值，`finish` 内判空后 `clearTimeout` | 原 `finish` 闭包引用后置 `const timer`，依赖「事件均为异步」才不触发 TDZ | build 通过，超时行为不变 |
| F7 | 低 | `mcp-server/src/index.ts` | `runCThemesCommand` 的 `resolve` 形参改名 `done` | 遮蔽顶层 `path.resolve` 导入，可读性隐患 | `build:mcp` 通过 |
| F8 | 低 | `client/client.js` | `pickCssFiles` 的 focus 回退在收尾前检查 `input.files?.length` | 慢速磁盘上选了文件但 `change` 迟到时，300ms 回退会把真实选择误判为取消 | `node --check` 通过 |
| F9 | 文档 | `docs/code-review-remediation.md`、`CHANGELOG.md` | 批次表改为「已提交 `a99a7ef`」、C5 归属更正、主题数 72→71、审计命令改 `git show`；CHANGELOG 补 0.8.17–0.8.19 说明行 | 文档把已提交批次标为「未提交」，C5 实际随 `a81317a` 提交，主题计数与版本记录不符 | 文本核对 |
| F10 | 中 | `src/slides-markdown.ts` | `stripFrontmatter` 入口统一剥离 `\uFEFF`；无 frontmatter 时返回去 BOM 后的原文 | Windows 工具保存的 deck 常带 BOM，平台认不出首行 deck 块，会把它当正文打印到幻灯片（chrome 丢失、页面出现 `<!-- deck … -->`） | 实测：带 BOM deck 页面文本由 `|<!--|DECK|封面标题|…` 恢复为 `|封面标题|导语一句` |
| F11 | 低 | `src/pdf-check.ts`、`.trae/rules/colamd-themes.md` | 新增 **PDF-06**（SHOULD）：页面文本出现字面 `<!-- deck` 即提示；规则文档同步 | PDF-05 标题匹配对「指令块被当正文」会假阴性（字面注释里含标题），需要独立判据；定为 SHOULD 是因为演示指令语法的页面会合法出现字面量 | 与 F10 同批复测；规则文档更新为 PDF-01…06 |
| F12 | 低 | `src/dsh-preview.ts`、`src/slides-markdown.ts` | 删除 dsh-preview 的本地 `stripFrontmatter`（不剥 BOM、不认 `...` 收尾），改用 slides-markdown 的导出版；后者无 frontmatter 时也统一返回归一化文本（剥 BOM + LF） | 双实现并存会漂移：DSH 预览的 deck 解析此前对 BOM 文件仍会把指令块当正文 | 实测：BOM deck 经 `splitDeck` 解析后首页不再含字面 `<!-- deck`，页数正确 |
| F13 | 中 | `src/cli.ts` | `check-pdf -d <deck>` 的 deck 读取改为经 `stripFrontmatter(...)`；成功文案 `PDF-01~05` 更正为 `PDF-01~06` | 带 BOM 的 deck 令 `extractDeckChrome` 取不到标题，PDF-05 假阴性；文案未反映 PDF-06 | 实测：BOM deck 走 check-pdf 后 PDF-05 不再因 BOM 假阴性，文案与规则集一致 |

### 10.1 复审验证记录

| 验证项 | 结果 |
|---|---|
| `npm run build`（tsc + stamp-dist + check-dist-assets） | 通过（`dist/build-info.json → 0.8.20`） |
| `npm run build:mcp` | 通过 |
| `node --check client/client.js` | 通过 |
| `export-slides`：frontmatter deck（无 BOM） | 1 页 `1440×810pt`，PDF-03 消除，exit 0 |
| `export-slides`：无 frontmatter deck（有 BOM / 无 BOM） | 均 1 页；BOM 场景修复后不再出现字面指令块 |
| `export-pdf` 文档式导出 | 23 页 A4 `596×842pt`，0 issues |
| 全量主题校验（71 个 CSS） | `FAILED=0`，0 MUST |
| 配置锁行为 | 外部锁保留；正常路径锁创建并清理 |
