# ColaMD Themes 版本执行计划（Roadmap）

> 原则：**每个版本只实现一个任务**，可独立发布、独立验证、独立回滚。
> 基线版本：`0.8.34`（2027-01-02，代码就绪待 tag 发布）· 当前 npm 状态：`0.8.27`–`0.8.30` 已发布，`0.8.31`–`0.8.33` 已推 tag / GitHub Release，npm 发布待完成（`NPM_TOKEN` secret 待配置 / 2FA OTP）。

## 任务总览

| 版本 | 任务 | 优先级 | 类型 | 触发条件 |
|---|---|---|---|---|
| `0.8.28` | DESIGN.md 双向桥接（导出 + 导入） | P0 | 新增命令 / 提取源 | 立即排期 |
| `0.8.29` | DSH 斜杠命令（`/theme`、`/export`） | P0 | DSH 集成 | 立即排期 |
| `0.8.30` | DSH 原生工具（`list_themes` / `apply_theme` / `export_document`） | P0 | DSH 集成 | 依赖 `0.8.29` 的宿主扩展写法 |
| `0.8.31` | DSH 0.3.0-rc.1 宿主窗口下探（已交付） | P0 | 兼容性 | 已交付 |
| `0.8.32` | Tagged PDF / PDF/UA 可访问导出 | P0 | 增强导出 | 立即排期 |
| `0.8.33` | Iconify 图标内嵌体系（代码就绪，待 tag 发布） | P1 | 新增能力 | 已交付 |
| `0.8.34` | 主题在线预览站（已交付） | P2 | 官网体验 | 已交付 |
| 待定 | 品牌一致 AI 生图管道 | P1 | 新增能力 | 等待确认实现路径 |
| 待定 | DSH 0.4.0 线适配 | P2 | 兼容性 | 上游 `0.4.0` stable 发布后 1 个月内 |

---

## 每版本固定交付流程（Definition of Done）

每个版本都必须走完，不得跳过：

1. **版本号**：`package.json`、`mcp-server/package.json` 同步 +1；重生成两份 `package-lock.json`。
2. **构建**：`npm run build`（clean → tsc → stamp-dist → 模板拷贝 → check-dist-assets）。
3. **测试**：`npm test` 全绿（当前 98 例，每个版本新增本任务用例，只增不减）。
4. **校验**：`npm run check:all`（60 主题契约 + 文档/实现一致性）。
5. **发布记录**：`CHANGELOG.md`、`RELEASENOTE.md` 新增英文条目（发布文档必须全英文），当前版本表述同步到 CLI 帮助 / MCP 工具描述 / 中英 README / wiki / skill 镜像。
6. **发布**：提交 → 打 `v0.8.x` tag → 推送 → 等 Release workflow（含 `npm publish`）→ 确认 GitHub Release → 在 Announcements 分类发 Discussion。

---

## 任务详情

### `0.8.28` — DESIGN.md 双向桥接（导出 + 导入）

**目标**：在主题 CSS 与 Google DESIGN.md 规范文件（YAML tokens + prose 说明）之间建立双向通道，让 69 套主题可被 Claude Code / Cursor / Windsurf 等 AI 编码代理直接消费，也可从 DESIGN.md 反向生成 ColaMD 契约主题。

**范围**
- 导出方向：新增 `colamd-themes export-design-md <theme> [-o design.md]` 命令（`src/cli.ts`）。
- 导入方向：`colamd-themes extract <file.md>` 自动识别 `.md` 输入，或显式 `from-design-md`（`src/extractors/` 新增提取器）。
- 共享 tokens 映射模块：27 个活变量 ↔ DESIGN.md 的 colors / typography / spacing 分区；`--pele-*` 归入 diagram 说明。
- prose 段自动生成：主题标题、语气（tone）、使用建议、变量约束（无 `pt`、无 `!important`）。
- 导出支持 `-t <theme>` 内置 / 注册 / `.css` 路径三种主题解析；导入走现有 `validateThemeCss` 契约校验，缺失变量用默认回退、对比度不足给出 warning。
- MCP 新增 `export_design_md` 与 `extract_from_design_md` 工具；README 工具表与 CLI 表同步。

**验收**
- 69 个主题逐一导出均成功，且每个导出文件含全部 27 个活变量；YAML 可被 `js-yaml`/`gray-matter` 解析。
- 至少 3 份不同风格 DESIGN.md（含中文字体栈）导入后通过 `validate`（0 MUST/MUST_NOT）。
- 新增测试：变量全覆盖、双向往返（导出 → 导入 → 校验）幂等性、缺失字段降级、非法主题报错、MCP 工具注册。

**风险**：DESIGN.md 规范仍为 draft，字段名按 2026-04 公开版本实现，预留 `--spec-version` 参数便于跟进。

---

### `0.8.29` — DSH 斜杠命令（`/theme`、`/export`）

**目标**：在 DSH 宿主插件中注册斜杠命令，让用户不点 UI 即可切换主题、查看主题列表与导出当前文档。

**范围**
- `src/dsh-plugin.ts` 新增 `registerCommands(ctx)`：通过 `ctx.commands?.register({ name, description, input, handler })` 防御式注册（**不加入硬 `inject`**，旧宿主缺 `commands` 服务时静默跳过，插件仍正常激活）。
- 命令集：
  - `/theme <id>` 切换当前主题并写入 selection；`/theme list` 列出主题；非法 id 返回可读错误。
  - `/export <pdf|docx|pptx|slides>` 复用现有导出链路（`/export` 路由同一实现），返回可读的结果/下载提示。
- 命令名符合 DSH 约束 `/^[a-z][a-z0-9_-]*$/`；文案走现有中英双语表（`client.js` 同源 key）。
- 文档：wiki `DSH-Plugin-and-MCP` 中英补命令表；README 插件章节补充。
- 宿主版本收敛：斜杠命令依赖 DSH 暴露 `ctx.commands`（`0.3.0-rc.4` / `0.3.0-rc.5` 已验证）；DSH `0.2.x` 旧宿主仍可安装并静默跳过命令，文档明确标注该版本要求。
- 复用现有 `dsh-theme-catalog` / `dsh-export`，不新增重复逻辑。

**验收**
- DSH `0.3.0-rc.5` 下 `/theme elegant` 生效并持久化到 `~/.colamd-themes/dsh-ui.json`；`/theme list` 输出全部目录主题（当前 71 条：59 契约 + 12 内置）。
- `/export pdf` 走通导出链路（有 Chromium 时产出文件，无 Chromium 时给出可读提示）。
- 未知主题 / 缺参数返回可读错误而非抛异常。
- 新增测试：mock `ctx.commands.register` 断言命令注册与 name 合规；mock 缺 `commands` 服务时 `apply()` 不抛错。

---

### `0.8.30` — DSH 原生工具（`list_themes` / `apply_theme` / `export_document`）

**目标**：把 MCP server 已有能力中的 3 个核心工具注册为 DSH 原生工具，让模型在 DSH 内直接调用主题切换与导出，免去用户额外配置 MCP server。

**范围**
- `src/dsh-plugin.ts` 新增 `registerTools(ctx)`：通过 `ctx.tools?.register(defineTool({ ... }))` 防御式注册（同样不加入硬 `inject`）。
- 工具集：
  - `list_themes`：返回主题目录（id / title / tone / group）。
  - `apply_theme`：按 id 切换当前主题并持久化选择。
  - `export_document`：按 `format`（`pdf|docx|pptx`）、`mode`（`document|slides`）、`markdown`、`title` 导出，返回文件路径或可读结果。
- 与 MCP server 共享同一实现模块（抽到 `src/` 公共函数，`mcp-server` 与 `dsh-plugin` 都调用），避免双份逻辑漂移。
- dsh 所支持的版本收敛为 `>=0.3.0-rc.1 <0.4.0-0`（rc.1 起已加载 `dsh-commands` / `dsh-tools`，相关宿主包与 rc.4 逐字节一致），确保新增功能 dsh 版本能够满足。
- 模型可见 schema 保持稳定（name / description / parameters 固定，不随主题列表动态变化，避免 KV cache 前缀失效）。
- 文档：wiki 中英补「原生工具」一节，说明与 MCP 工具的对应关系及二选一建议。

**验收**
- DSH `0.3.0-rc.5` 中模型可调用 `list_themes`（返回全部目录主题，当前 71 项：59 契约 + 12 内置）、`apply_theme`（切换生效）、`export_document`（产出 PDF/DOCX/PPTX）。
- 无 `tools` 服务时 `apply()` 不抛错；工具注册失败降级为 warning。
- 新增测试：mock `ctx.tools.register` 断言 3 个工具注册与参数 schema；与 MCP 共享实现的回归用例。

**风险**：`defineTool` 来自 `@deepseek-ai/dsh-tools`，构建期不可安装，需在 `src/types/` 补 ambient 声明（与 `dsh-skill.d.ts` 同法）；0.4.0-alpha.1 起工具注册 API 仍为原生/PTC 注册表，待 stable 后复核。

---

### `0.8.31` — DSH 0.3.0-rc.1 宿主窗口下探（已交付）

**目标**：把 DSH 宿主版本下限从 `>=0.3.0-rc.4` 放宽到 `>=0.3.0-rc.1`，让 0.8.29 的斜杠命令与 0.8.30 的原生工具在 `0.3.0-rc.1` / `0.3.0-rc.2` 宿主上同样可用。

**范围（已实现）**
- `engines.dsh` 调整为 `>=0.3.0-rc.1 <0.4.0-0`。
- 兼容性测试矩阵断言 `0.3.0-rc.1` … `0.3.0-rc.5` / 稳定 `0.3.x` 通过，`0.2.x`、`0.3.0-alpha.1`、`0.4.0+` 拒绝。
- 依据：`dsh-commands` / `dsh-tools` / `dsh-skill` / `dsh-host-webserver` 在 `0.3.0-rc.1`–`0.3.0-rc.4` 逐字节一致，`dsh-base` 自 `0.3.0-rc.1` 起加载 `dsh-commands` / `dsh-tools`。

**验收**：`npm test`（47/47）、`npm run check:all` 通过；README / wiki / CHANGELOG / RELEASENOTE 已同步。

---

### `0.8.32` — Tagged PDF / PDF/UA 可访问导出

**目标**：`export-pdf` / `export-slides` 支持 `--tagged`，产出带结构标签的 PDF；`check-pdf` 增加可访问性检查。

**范围**
- `src/renderer.ts`：PDF 输出后由 `pdf-lib` 注入结构标签树（标题层级 / 列表 / 表格 / 链接）与 `/MarkInfo` 字典。
- `src/pdf-check.ts`：新增 `PDF-07`（结构标签存在性、标题层级连续性），`--json` 输出新增 `tagged: true/false`。
- CLI / MCP / DSH 导出接口透传 `tagged` 选项；默认关闭，不改变现有 PDF 产物。
- 文档：README、wiki `Exporting` 中英双语说明 `--tagged` 的适用场景与限制。

**验收**
- `export-pdf doc.md --tagged` 产出 PDF 含 `/MarkInfo`、`/StructTreeRoot`，`check-pdf` 通过 PDF-01~07。
- 未加 `--tagged` 时产物与当前行为一致（回归用例锁定）。
- 新增测试：tagged 标志生效、PDF-07 规则单测。

---

### `0.8.33` — Iconify 图标内嵌体系 ✅ 代码已交付（待提交与 tag 发布）

> **交付记录（2026-12-31）**：`src/slides-markdown.ts` 图标 token 解析（跳过代码块/行内代码/注释/frontmatter）、新增 `src/iconify.ts`（Iconify API 拉取 → `~/.colamd-themes/icons/` 磁盘缓存，支持 `--icon-cache` / `COLAMD_ICON_CACHE` 与 `--offline`、非法名/404 降级文本、离线未命中在任何产物写盘前报可读错误）、`--slide-icon-color` 令牌与 `1em` 尺寸规则（`src/templates/slides.css`）、HTML / 文档 PDF / 16:9 PDF / PPTX（独占图标转 PNG 内嵌媒体）与 DSH 预览/放映共用 `resolveMarkdownIcons` 内联路径均已实现。三类图标（material-symbols / mdi / lucide）真实导出 16:9 PDF（1440×810pt、页数一致）与离线换色复导均已实测通过；新增 13 个测试用例（共 98 例全绿），`npm run check:all` 通过。

**目标**：幻灯片 Markdown 支持 `:icon-<collection>:<name>:` 语法，导出时按需拉取 SVG 内联，离线可用。

**范围**
- `src/slides-markdown.ts`：解析图标 token，生成占位节点。
- 新增图标解析模块：Iconify API 拉取 → 本地缓存（`.colamd-themes/icons/`）→ 内联 SVG；支持 `--icon-cache` / `--offline`。
- 主题令牌：`--slide-icon-color`（默认跟随 `--link-color`）；`src/templates/slides.css` 增加图标尺寸规则。
- 导出（HTML / 16:9 PDF / PPTX）与 DSH 预览共用同一条内联路径。

**验收**
- 含 3 种图标（material-symbols / mdi / lucide）的 deck 可导出 16:9 PDF，且图标颜色随主题变化。
- 断网时命中缓存或给出可读报错，不产生半渲染产物。
- 新增测试：语法解析、缓存命中、非法图标名降级为文本。

---

### `0.8.34` — 主题在线预览站 ✅ 已交付

**目标**：官网（colamd-themes.traesite.cn）新增 `/themes` 页，在线试穿 69 套主题并一键导入 DSH。

**范围**
- 官网侧：主题卡片网格 + iframe 实时预览（复用现有 `/api/preview?theme=` 端点与 DSH 预览路由）。
- 每卡提供「复制 CSS」「在 DSH 中导入」命令片段。
- 不新增服务端存储；静态站点 + 现有 API 即可运行。

**验收**
- 69 主题卡片可加载预览，切换主题无控制台报错。
- 移动端窄屏可正常浏览（复用现有 `width` 参数）。

**依赖**：官网仓库可访问。

---

### 待定 — 品牌一致 AI 生图管道（等待确认实现路径）

**目标**：`ppt` 支持 `--auto-images`，从主题提取品牌色生成 Continuity Card，经本地秘塔 SDK 通道为 `figure` 版式页生成 hero 图。

**范围（待确认）**
- `src/slides-markdown.ts`：`figure` 版式无图时生成占位与提示。
- 新增生图客户端：读环境变量 `METASO_API_KEY` / `MK_KEY`，调用本地 `08_接口封装` 秘塔 SDK 通道；不引入网页端 / AE 插件路径。
- 缓存到 `.colamd-themes/images/`（按提示词 + 品牌色哈希去重），重复运行不重复消耗额度。
- 生成失败时降级为原占位（不阻塞导出）；支持 `--no-images` 关闭。
- 文档说明密钥配置与合规注意（生成图版权提示）。

**验收（待确认实现路径后锁定）**
- 示例 deck 至少 1 页 figure 自动配图并导出 16:9 PDF。
- 无密钥时给出明确提示且导出不失败。
- 新增测试：缓存键稳定性、失败降级路径（mock 客户端）。

---

### 待定 — DSH 0.4.0 线适配

**触发条件**：上游发布 `0.4.0` stable（当前仅 `0.4.0-alpha.1`，2026-12-23），或官方升级指南明确 0.4 迁移窗口。

**已知变更（0.4.0-alpha.1 公告）**
- Cordis 关联服务键名分隔符 `.` → `:`（旧写法兼容）
- `ctx.on()` / `ctx.once()` 仅接受 `EventOptions` 对象
- Agent 接口重构（`AgentFactory.start`、移除 `agentCarrier` / `parentAgentOptionsForDelegation`、`agent/request-finish` 取代 `agent/request-error`）
- 移除 `workflow` / Ralph 工具、子代理结构化输出协议、`@deepseek-ai/dsh-agent-tool-presentation`

**影响评估**：本插件只消费 `ctx.skills.registerProvider`、`ctx.webServer.register`、`ctx.logger?.warn`（`0.8.29` / `0.8.30` 新增的 `commands` / `tools` 采用可选探测），上述变更**未命中**；现有 `try/catch` 容错已能在漂移时降级告警。届时只需：放宽 `engines.dsh` / peer 窗口至 `<0.5.0-0`、补充 `0.4.0` 版本矩阵用例、复核 `commands` / `tools` / `EventOptions` 行为、更新兼容性文档。

**验收**：`engines.dsh` 覆盖 `0.4.0`、测试矩阵新增 0.4.0 通过项、`npm test` 与 `check:all` 全绿。

---

## 排期建议

- **Sprint 1**：`0.8.28` → `0.8.29` → `0.8.30` → `0.8.31`（DESIGN.md 双向桥接 + DSH 斜杠命令 / 原生工具 + 宿主窗口下探，打通 AI 编码生态与 DSH 内原生调用）
- **Sprint 2**：`0.8.32` → `0.8.33`（可访问 PDF + 图标体系，补齐交付质量）
- **Sprint 3**：`0.8.34`（官网预览，提升转化）
- **待定**：品牌一致 AI 生图管道（等待确认实现路径）；DSH 0.4.0 线适配（跟随上游 stable）
