# ColaMD Themes 版本执行计划（Roadmap）

> 原则：**每个版本只实现一个任务**，可独立发布、独立验证、独立回滚。
> 基线版本：`0.8.27`（2026-12-26）· 当前 npm 状态：`NPM_TOKEN` secret 待配置，`0.8.27` 已推 tag / GitHub Release / Discussion，npm 包尚未发布。

## 任务总览

| 版本 | 任务 | 优先级 | 类型 | 触发条件 |
|---|---|---|---|---|
| `0.8.28` | DESIGN.md 导出（`export-design-md`） | P0 | 新增命令 | 立即排期 |
| `0.8.29` | DESIGN.md 导入（`from-design-md`） | P0 | 新增提取源 | 依赖 `0.8.28` 的 tokens 映射表 |
| `0.8.30` | Tagged PDF / PDF/UA 可访问导出 | P0 | 增强导出 | 立即排期 |
| `0.8.31` | Iconify 图标内嵌体系 | P1 | 新增能力 | 立即排期 |
| `0.8.32` | 品牌一致 AI 生图管道 | P1 | 新增能力 | 需秘塔 SDK 通道 |
| `0.8.33` | 主题在线预览站 | P2 | 官网体验 | 官网仓库可改时 |
| 待定（`0.8.34`） | DSH 0.4.0 线适配 | P2 | 兼容性 | 上游 `0.4.0` stable 发布后 1 个月内 |

---

## 每版本固定交付流程（Definition of Done）

每个版本都必须走完，不得跳过：

1. **版本号**：`package.json`、`mcp-server/package.json` 同步 +1；重生成两份 `package-lock.json`。
2. **构建**：`npm run build`（clean → tsc → stamp-dist → 模板拷贝 → check-dist-assets）。
3. **测试**：`npm test` 全绿（当前 27 例，每个版本新增本任务用例，只增不减）。
4. **校验**：`npm run check:all`（60 主题契约 + 文档/实现一致性）。
5. **发布记录**：`CHANGELOG.md`、`RELEASENOTE.md` 新增英文条目（发布文档必须全英文），当前版本表述同步到 CLI 帮助 / MCP 工具描述 / 中英 README / wiki / skill 镜像。
6. **发布**：提交 → 打 `v0.8.x` tag → 推送 → 等 Release workflow（含 `npm publish`）→ 确认 GitHub Release → 在 Announcements 分类发 Discussion。

---

## 任务详情

### `0.8.28` — DESIGN.md 导出（`export-design-md`）

**目标**：把任一主题 CSS 的 `:root` 契约变量导出为 Google DESIGN.md 规范文件（YAML tokens + prose 说明），让主题可被 Claude Code / Cursor / Windsurf 等 AI 编码代理直接消费。

**范围**
- 新增 `colamd-themes export-design-md <theme> [-o design.md]` 命令（`src/cli.ts`）。
- 新增映射模块：27 个活变量 → DESIGN.md 的 colors / typography / spacing 分区；`--pele-*` 归入 diagram 说明。
- prose 段自动生成：主题标题、语气（tone）、使用建议、变量约束（无 `pt`、无 `!important`）。
- 支持 `-t <theme>` 内置 / 注册 / `.css` 路径三种主题解析。
- MCP 新增 `export_design_md` 工具；README 工具表与 CLI 表同步。

**验收**
- 69 个主题逐一导出均成功，且每个导出文件含全部 27 个活变量。
- 导出文件 YAML 可被 `js-yaml`/`gray-matter` 解析。
- 新增测试：变量全覆盖、非法主题报错、MCP 工具注册。

**风险**：DESIGN.md 规范仍为 draft，字段名按 2026-04 公开版本实现，预留 `--spec-version` 参数便于跟进。

---

### `0.8.29` — DESIGN.md 导入（`from-design-md`）

**目标**：读取 DESIGN.md 的 YAML tokens，反向生成可通过 2.8.5 契约校验的 ColaMD 主题 CSS。

**范围**
- `colamd-themes extract <file.md>` 自动识别 `.md` 输入，或显式 `from-design-md`（`src/extractors/` 新增提取器）。
- 复用 `0.8.28` 的 tokens 映射表（导出方向的反向），并做校验：缺失变量用 `0.8.28` 的默认回退、对比度不足给出 warning。
- 输出落盘到 `themes/<name>.css` 或 `-o` 指定路径，走现有 `validateThemeCss` 契约校验。
- MCP 新增 `extract_from_design_md` 工具。

**验收**
- 至少 3 份不同风格 DESIGN.md（含中文字体栈）导入后通过 `validate`（0 MUST/MUST_NOT）。
- 新增测试：双向往返（导出 → 导入 → 校验）幂等性、缺失字段降级。

**依赖**：`0.8.28`。

---

### `0.8.30` — Tagged PDF / PDF/UA 可访问导出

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

### `0.8.31` — Iconify 图标内嵌体系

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

### `0.8.32` — 品牌一致 AI 生图管道

**目标**：`ppt` 支持 `--auto-images`，从主题提取品牌色生成 Continuity Card，经本地秘塔 SDK 通道为 `figure` 版式页生成 hero 图。

**范围**
- `src/slides-markdown.ts`：`figure` 版式无图时生成占位与提示。
- 新增生图客户端：读环境变量 `METASO_API_KEY` / `MK_KEY`，调用本地 `08_接口封装` 秘塔 SDK 通道；不引入网页端 / AE 插件路径。
- 缓存到 `.colamd-themes/images/`（按提示词 + 品牌色哈希去重），重复运行不重复消耗额度。
- 生成失败时降级为原占位（不阻塞导出）；支持 `--no-images` 关闭。
- 文档说明密钥配置与合规注意（生成图版权提示）。

**验收**
- 示例 deck 至少 1 页 figure 自动配图并导出 16:9 PDF。
- 无密钥时给出明确提示且导出不失败。
- 新增测试：缓存键稳定性、失败降级路径（mock 客户端）。

---

### `0.8.33` — 主题在线预览站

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

### 待定 — DSH 0.4.0 线适配

**触发条件**：上游发布 `0.4.0` stable（当前仅 `0.4.0-alpha.1`，2026-12-23），或官方升级指南明确 0.4 迁移窗口。

**已知变更（0.4.0-alpha.1 公告）**
- Cordis 关联服务键名分隔符 `.` → `:`（旧写法兼容）
- `ctx.on()` / `ctx.once()` 仅接受 `EventOptions` 对象
- Agent 接口重构（`AgentFactory.start`、移除 `agentCarrier` / `parentAgentOptionsForDelegation`、`agent/request-finish` 取代 `agent/request-error`）
- 移除 `workflow` / Ralph 工具、子代理结构化输出协议、`@deepseek-ai/dsh-agent-tool-presentation`

**影响评估**：本插件只消费 `ctx.skills.registerProvider`、`ctx.webServer.register`、`ctx.logger?.warn`，上述变更**未命中**；现有 `try/catch` 容错已能在漂移时降级告警。届时只需：放宽 `engines.dsh` / peer 窗口至 `<0.5.0-0`、补充 `0.4.0` 版本矩阵用例、更新兼容性文档。

**验收**：`engines.dsh` 覆盖 `0.4.0`、测试矩阵新增 0.4.0 通过项、`npm test` 与 `check:all` 全绿。

---

## 排期建议

- **Sprint 1**：`0.8.28` → `0.8.29`（DESIGN.md 桥接，打通 AI 编码生态）
- **Sprint 2**：`0.8.30` → `0.8.31`（可访问 PDF + 图标体系，补齐交付质量）
- **Sprint 3**：`0.8.32` → `0.8.33`（AI 生图 + 官网预览，提升演示观感与转化）
- **持续**：跟进 DSH 0.4.0 stable 发布，按需插入兼容性版本
