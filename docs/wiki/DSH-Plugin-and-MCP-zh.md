[English](DSH-Plugin-and-MCP) | **简体中文**

# DSH 插件与 MCP

本包既是 CLI，也是 **DSH（DeepSeek Harness）插件 bundle**。安装到 DSH Profile 后，可同时获得 Agent skill、界面集成与 CLI 命令。

## 安装为 DSH 插件

```bash
dsh plugin --profile <name> add @bytechain.cn/colamd-themes
```

也可以在 dsh-market 界面添加 `@bytechain.cn/colamd-themes`。

安装或更新后：

1. 核对当前构建（`dist/build-info.json` 应与 `package.json` 一致）；
2. 重启 DSH，让宿主加载新 bundle；
3. 重新打开 Profile，确认输入框出现主题胶囊。

## 插件提供的能力

| 能力 | 说明 |
|---|---|
| Agent skill | 捆绑 `colamd-themes` skill，覆盖提取、校验、幻灯片与导出 |
| 界面集成 | 主题胶囊、侧边栏预览页签、Markdown 就地渲染、导出、全屏放映 |
| 斜杠命令 | DSH 输入框中的 `/theme` 与 `/export`（宿主暴露 `ctx.commands` 时注册，旧宿主静默跳过） |
| 原生工具 | 供 DSH 模型调用的 `list_themes`、`apply_theme`、`export_document`（宿主暴露 `ctx.tools` 时注册，旧宿主静默跳过） |
| CLI 命令 | Profile 内可直接调用 `colamd-themes` / `cthemes` |

## 架构

| 组成 | 文件 | 职责 |
|---|---|---|
| 插件契约 | `cordis.patch.yml` | `package.json` 声明 `dsh.bundle.patch`，向 Profile 组合树插入 `colamd-themes` Cordis Entry |
| 宿主入口 | `src/dsh-plugin.ts` | 导出 `name` / `inject: ["skills", "webServer"]` / `apply`；注册捆绑 skill provider、挂载 HTTP 路由，在宿主暴露 `ctx.commands` 时可选注册 `/theme` 与 `/export` 命令，并在宿主暴露 `ctx.tools` 时可选注册 `list_themes` / `apply_theme` / `export_document` 原生工具 |
| 共享工具实现 | `src/theme-agent-tools.ts` | 主题目录列举、选择持久化与 Markdown 导出的唯一实现，供 DSH 原生工具、`/theme` + `/export` 斜杠命令与 MCP 服务器共用 |
| 客户端入口 | `client/client.js` | 手写 React 客户端 bundle；主题胶囊与侧边栏面板 |
| 主题目录 | `src/dsh-theme-catalog.ts` | 解析 `themes/*.css` 头注释与 `:root` 种子色，生成目录条目；15 秒 TTL 缓存 |
| 预览渲染 | `src/dsh-preview.ts` | 自带 Markdown 渲染器、文档模板、shadow 片段与幻灯片渲染 |
| 导出写入 | `src/dsh-export.ts` · `src/dsh-office.ts` · `src/dsh-zip.ts` | Puppeteer PDF 与零依赖 OOXML 写入器，生成 DOCX 与 PPTX |

## 界面功能

- **主题胶囊** —— 全部主题的卡片网格，每张缩略图都用该主题自己的种子色绘制。支持搜索，并按全部 / 浅色 / 深色 / 暖调 / 冷调 / 内置 / 导入分组。
- **导入第三方主题** —— 选择本地 `.css` 文件后复制到 `themes/custom/`，出现在网格中并自动成为当前主题。无效文件与重名会逐条报告。
- **侧边栏预览** —— `colamd-themes-preview` 页签用所选主题渲染示例文档，支持前后切换与窄栏/宽栏。
- **Markdown 就地渲染** —— 在右侧边栏打开 Markdown 文件，渲染器选择 **ColaMD Theme**。宿主把主题片段渲染进 shadow root，主题 CSS 不会泄漏到应用 DOM。
- **幻灯片模式** —— 在「文稿 / 幻灯片」之间切换。页面按 `---` 分页；15 种版式与 deck 指令遵循上游契约。
- **导出** —— 幻灯片模式提供 16:9 幻灯片 PDF 与 PPTX；文稿模式提供 A4 PDF 与 DOCX。段落图片、裸 `<img>` 块与表格单元格图片都会嵌入（PNG / JPEG / GIF）。
- **全屏放映** —— 打开独立窗口，支持方向键、空格、Home/End、`F` 全屏，以及左右半屏点击翻页。

## 斜杠命令

宿主暴露 `ctx.commands` 时，插件以防御式方式注册两个斜杠命令（不加入硬 `inject`；缺少该服务的旧宿主静默跳过命令注册，插件仍正常激活）：

| 命令 | 输入 | 行为 |
|---|---|---|
| `/theme <id>` | 主题目录中的主题 id | 切换当前主题并把选择持久化到 `~/.colamd-themes/dsh-ui.json`；未知 id 返回可读错误 |
| `/theme list` | `list` | 以 `id — title` 列出全部目录主题、标记当前项，并输出实际目录条目数 |
| `/theme import <url> [name]` | HTTP(S) 主题 CSS 地址与可选主题名 | 下载主题 CSS（≤1 MB），复用 `POST /theme-import` 的校验与落盘逻辑写入 `themes/custom/<id>.css`，并自动选中该主题；非法 URL、下载失败、缺少 `:root`、不安全 CSS 或内置主题重名返回可读错误 |
| `/export <format>` | `pdf`、`docx`、`pptx` 或 `slides` | 用当前主题把最近一次预览/导出的文档导出到 `~/.colamd-themes/exports/` 并返回输出路径 |

- `/export` 复用与 `POST /export` 相同的导出链路：`pdf` 为文稿 A4 PDF、`docx` 为文稿 DOCX、`pptx` 为幻灯片 PPTX、`slides` 为 16:9 幻灯片 PDF；PDF 路径与 HTTP 路由一样先预渲染 mermaid 块。
- 宿主从最近一次 `/render`、`/present` 或 `/export` 请求缓存当前文档。若尚未加载任何文档，命令会返回可读错误，提示先用 ColaMD Theme 渲染器打开 Markdown 文件。
- PDF 缺少 Chromium、格式未知与缺少参数同样返回中英双语可读错误，不抛异常；命令 disposer 与 HTTP 路由 disposer 一并由 `apply()` 清理。
- 客户端会在窗口 `focus` / `visibilitychange` 时重新同步 `/selection`，让 `/theme` 在已打开的窗口中无需刷新即可生效；在途的本地选择写入不会被同步覆盖。
- 宿主版本要求：斜杠命令需要暴露 `ctx.commands` 的 DSH 版本。`engines.dsh` 覆盖 `>=0.3.0-rc.1 <0.4.0-0`（`dsh-commands` 服务在 `0.3.0-rc.1` 到 `0.3.0-rc.4` 之间逐字节一致）；缺少 `ctx.commands` 的宿主仍会静默跳过命令注册。
- 服务端命令 handler 没有 locale 上下文，结果文案统一使用与客户端术语一致的中英双语。

## 原生工具

宿主暴露 `ctx.tools` 时，插件通过 `ctx.tools?.register(defineTool(...))` 以防御式方式注册三个模型可调用工具（不加入硬 `inject`；缺少该服务的旧宿主静默跳过注册，插件仍正常激活）：

| 工具 | 输入 | 行为 |
|---|---|---|
| `list_themes` | 可选 `themesDir` | 返回 `{ ok, count, selected, themes: [{ id, title, tone, group }], message }`，并渲染可读的 `id — title [tone/group]` 列表（标记当前选择） |
| `apply_theme` | 必填 `id` | 按目录校验后切换当前主题，把选择持久化到 `~/.colamd-themes/dsh-ui.json`，返回 `{ ok, id, title, tone, group, message }` |
| `export_document` | `format`（`pdf` / `docx` / `pptx`）、可选 `mode`（`document` / `slides`）、`markdown`、可选 `title` | 用当前主题导出到 `~/.colamd-themes/exports/`，返回 `{ ok, format, mode, theme, title, filename, path, message }` |

- `mode` 默认为 `document`（`pptx` 例外，默认为 `slides`）；`pptx` 仅支持 `slides`，`docx` 仅支持 `document`。未知 id、空 markdown、非法 mode 或缺少 Chromium 时返回 `ok: false` 与可读的双语提示，不抛异常。
- 工具 schema 固定（名称 / 描述 / 参数不内嵌主题列表，保持 KV-cache 前缀稳定）。工具内部调用 `src/theme-agent-tools.ts`，与 `/theme` + `/export` 斜杠命令共用同一实现。
- MCP 服务器现提供同名三个工具——`list_themes`（改用共享实现）、`apply_theme` 与 `export_document`——共 22 个 MCP 工具。在 DSH 内优先选**原生工具**（进程内调用，无需额外进程）；连接外部 MCP 客户端时选 **MCP 工具**。两条路径共用同一实现，结果完全一致。
- `@deepseek-ai/dsh-tools` 采用动态 import；当宿主包在插件安装位置（Profile 安装）不可解析时，回退到与 `defineTool` 等价的内置 schema 编译器。注册失败时告警且不影响路由 / skill / 命令，工具 disposer 由 `apply()` 统一清理。
- 宿主版本要求：原生工具需要暴露 `ctx.tools` 的 DSH 版本。`engines.dsh` 覆盖 `>=0.3.0-rc.1 <0.4.0-0`（`dsh-tools` 服务在 `0.3.0-rc.1` 到 `0.3.0-rc.4` 之间逐字节一致）；缺少 `ctx.tools` 的宿主仍会静默跳过工具注册。

## HTTP API

路由挂载在 Harness `webServer` 服务的 `/api/bytechain/colamd-themes` 前缀下。写接口只接受同源请求。

| 路由 | 方法 | 用途 |
|---|---|---|
| `/catalog` | GET | 主题目录与当前选择 |
| `/preview` | GET `?theme=&mode=&width=` | 独立预览 HTML（20 秒 mtime 缓存） |
| `/render` | POST `{markdown, theme?, mode?}` ≤4 MiB | 供 shadow DOM 挂载的主题片段 |
| `/selection` | GET / POST `{theme}` | 读取或写入持久化的界面选择 |
| `/theme-import`（别名 `/themes/import`） | POST `{name?, css}` ≤1 MB | 导入第三方主题到 `themes/custom/` |
| `/theme-remove`（别名 `/themes/remove`） | POST `{theme}` | 删除导入主题 |
| `/export` | POST `{format, mode?, markdown, theme?, title?}` | 二进制下载（`pdf` / `docx` / `pptx`） |
| `/present` | GET / POST | 一次性 token 的全屏交付（10 分钟 TTL） |

选择持久化到 `~/.colamd-themes/dsh-ui.json`。

## 兼容性

- **显式 DSH engines** —— `engines.dsh` 覆盖 `>=0.3.0-rc.1 <0.4.0-0`，即支持斜杠命令与原生工具的版本窗口（`dsh-commands`、`dsh-tools`、`dsh-skill`、`dsh-host-webserver` 宿主包在 `0.3.0-rc.1` 到 `0.3.0-rc.4` 之间逐字节一致）；官方 DSH 安装门控优先评估 `engines.dsh`（包含预发布版本，`0.3.0-rc.1` … `0.3.0-rc.5` / 稳定版 `0.3.x` 均可通过）并忽略 peer 要求，独立 `npm install` 不受影响。DSH `0.2.x` 与 `0.3.0-alpha.1` 及更早版本不再被 DSH 安装门控接受。
- **可选 peer 兜底** —— `@deepseek-ai/dsh-skill` 仍声明为 optional peer，覆盖更宽的 0.2.0-rc → 0.4.0 区间（`^0.2.0-rc || … || ^0.3.0-alpha || >=0.2.0 <0.4.0-0`），供只读取 `peerDependencies` 的旧门控与市场使用。
- **0.4.0-alpha.1 刻意排除** —— 2026-12-23 发布的 alpha 预发布引入 Cordis 破坏性变更（关联服务键名分隔符 `.` → `:`、`ctx.on()` / `ctx.once()` 收紧为 `EventOptions` 对象）、Agent 接口重构（`AgentFactory.start`、移除 `agentCarrier` / `parentAgentOptionsForDelegation`、`agent/request-finish` 取代 `agent/request-error`）与工具移除（`workflow`、Ralph、子代理结构化输出协议、`@deepseek-ai/dsh-agent-tool-presentation`）。本插件消费的接口面（`ctx.skills.registerProvider`、`ctx.webServer.register`、`ctx.logger?.warn`，以及 0.8.29 新增的可选 `ctx.commands?.register` 探测、0.8.30 新增的可选 `ctx.tools?.register` 探测）均未受影响，且现有 `try/catch` 容错已能在未来漂移时优雅降级，因此版本暂不纳入，等 0.4.0 线稳定后再放开。
- **只消费稳定常量** —— 运行时使用 `BUNDLED_SKILL_RANK`，对 skill 服务协议漂移以降级警告处理，不阻塞 Profile 加载。
- **渲染器兼容** —— 同一兼容层会探测 `@bytechain.cn/colamd` 版本、`themes/contract.json` 与导出 API 面。

## Bundle 内容

```text
dist/                 CLI, host entry, preview/slide renderer, OOXML writers
client/               Client bundle
themes/               57 contract themes + themes/core/ (12 built-in) + themes/custom/
skills/               Bundled skill
cordis.patch.yml      DSH bundle patch
```

## MCP 服务器

本包还提供 MCP 服务器：

```json
{
  "mcpServers": {
    "colamd-themes": {
      "command": "node",
      "args": ["./mcp-server/dist/index.js"],
      "cwd": "/path/to/ColaMD-themes"
    }
  }
}
```

也可以直接运行：

```bash
npm run mcp
```

MCP 服务器把主题提取、校验与导出能力暴露给 Chatbox、Cursor、Claude Desktop 等兼容客户端，其中包含 DESIGN.md 双向桥接的 `export_design_md` 与 `extract_from_design_md` 工具。服务器共提供 22 个工具；`list_themes`、`apply_theme` 与 `export_document` 与 DSH 原生工具、斜杠命令共用 `src/theme-agent-tools.ts`，因此 MCP 与 DSH 内的行为完全一致。

## 插件故障排查

| 现象 | 检查项 |
|---|---|
| 主题胶囊不出现 | 确认 bundle 已列入 Profile，然后重启 DSH |
| 预览陈旧或行为像旧版本 | 比对 `dist/build-info.json` 与 `package.json`，重新同步 `dist` |
| 导入失败 | 文件必须包含 `:root`、可解析为 CSS，且不与自带主题重名 |
| 导出返回 503 | Chromium 不可用；安装 Chromium 或让 Puppeteer 指向已有浏览器 |
| Mermaid 配色异常 | 主题 CSS 必须定义 `--pele-*`；清洗器会保留 SVG 内的 `style` 属性 |

---

**相关页面：** [导出](Exporting-zh) · [主题与色彩系统](Themes-and-Color-Systems-zh) · [维护与版本同步](Maintenance-and-Sync-zh)
