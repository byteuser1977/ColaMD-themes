[English](Maintenance-and-Sync) | **简体中文**

# 维护与版本同步

本页说明项目如何构建、发布，以及中英文 Wiki 如何保持同步。

## 事实来源

| 文档 | 语言 | 作用 |
|---|---|---|
| `README.md` | 英文 | 主要功能与用法参考 |
| `README_CN.md` | 中文 | README 的中文版本 |
| `skills/colamd-themes/SKILL.md` | 英文 | 命令、版式与 Agent 工作流的权威参考 |
| `CHANGELOG.md` | 仅英文 | 面向发布的变更历史 |
| `RELEASENOTE.md` | 仅英文 | 发布说明 |
| `docs/slide-theme-replication.md` | 英文 | 完整复刻方法论 |
| Wiki 页面 | 双语 | 基于上述来源整理的用户知识库 |

`CHANGELOG.md` 与 `RELEASENOTE.md` 必须全英文。仅允许字面专有名词（中文字体名、引用的中文小节标题）保留中文。

## 构建

```bash
npm install
npm run build
```

构建会：

1. 清空根目录 `dist/`；
2. 编译 TypeScript；
3. 写入 `dist/build-info.json`（名称、版本、构建时间）；
4. 把 `src/templates/` 复制到 `dist/templates/`；
5. 校验必需的运行时资源。

MCP 服务器可单独或一起构建：

```bash
npm run build:mcp
npm run build:all
```

`prepack` 会执行 `build:all`，因此 `npm pack` 与 `npm publish` 始终携带最新的 `dist`。

### 陈旧产物检查

`dist/` 不入库，陈旧 `dist` 是最常见的发布事故。

```bash
node -e "const p=require('./package.json'),b=require('./dist/build-info.json');console.log(p.version===b.version?'fresh':'STALE')"
```

源码变更后必须重新构建，禁止只发布源码。

## 版本与发布

- 遵循 SemVer。
- 把未发布的内部版本增量合并为一条正式记录。
- 更新 `package.json`、`CHANGELOG.md` 与 `RELEASENOTE.md`。
- 构建并发布：

```bash
npm run build:all
npm publish
```

- 创建版本 tag 与 GitHub Release，tag 名为 `vX.Y.Z`。
- Release 标题与正文使用英文。

## Wiki 语言模型

每个 Wiki 页面恰好对应两个文件：

- `<Page>.md` —— 英文
- `<Page>-zh.md` —— 简体中文

页面 slug 永不翻译。两版共享相同的标题、表格行、代码块与链接顺序。

### 页面矩阵

| English | 简体中文 |
|---|---|
| `Home` | `Home-zh` |
| `Getting-Started` | `Getting-Started-zh` |
| `CLI-Reference` | `CLI-Reference-zh` |
| `Theme-Extraction` | `Theme-Extraction-zh` |
| `Theme-Contract` | `Theme-Contract-zh` |
| `Themes-and-Color-Systems` | `Themes-and-Color-Systems-zh` |
| `Slides-and-PPT` | `Slides-and-PPT-zh` |
| `Exporting` | `Exporting-zh` |
| `DSH-Plugin-and-MCP` | `DSH-Plugin-and-MCP-zh` |
| `Theme-Development` | `Theme-Development-zh` |
| `Troubleshooting` | `Troubleshooting-zh` |
| `Maintenance-and-Sync` | `Maintenance-and-Sync-zh` |

### 语言切换

每个页面顶部都有语言栏：

```markdown
[English](Page) | **简体中文**
```

英文页面使用：

```markdown
**English** | [简体中文](Page-zh)
```

链接指向对应页面，因此切换后仍停留在同一主题。页面名是唯一翻译的元素；小节锚点不跨语言共享。

## 同步协议

当事实来源发生变化时：

1. 先更新英文页面。
2. 在同一个提交或 Pull Request 中更新中文页面。
3. 所有代码围栏、命令行、JSON 与 CSS 保持逐字节一致。
4. 只翻译叙述文字；不要翻译标识符、参数、路径、规则编号或令牌名。
5. 确认标题数量与顺序一致。
6. 确认两种语言中的内部链接都存在。
7. 运行一致性检查脚本。

### 一致性检查

Wiki 仓库包含 `_tools/check-wiki-sync.mjs`：

```bash
node _tools/check-wiki-sync.mjs .
```

它会检查：

- 每个根目录 `.md` 页面都有 `-zh` 对应页，反之亦然；
- 标题数量一致；
- 代码围栏数量与内容完全一致；
- 两版都包含语言切换链接；
- 内部 Wiki 链接指向存在的页面。

退出码 `0` 表示一致；`1` 表示至少一处不一致，并打印文件名与原因。

### 更新触发条件

| 变更 | 需要更新的页面 |
|---|---|
| 新增 CLI 命令或参数 | `CLI-Reference`；面向用户时同时更新 `Getting-Started` |
| 新增契约变量或规则 | `Theme-Contract`；涉及诊断时更新 `Troubleshooting` |
| 新增版式或 deck 指令 | `Slides-and-PPT` |
| 新增主题或色彩系统 | `Themes-and-Color-Systems` 与 `Home` 中的数量 |
| 新增 DSH 路由或界面功能 | `DSH-Plugin-and-MCP` |
| DESIGN.md 令牌或校验规则变化 | `Theme-Extraction` 与 `CLI-Reference`；涉及诊断时更新 `Troubleshooting` |
| 导出行为或 PDF 规则变化 | `Exporting` 与 `Slides-and-PPT` |
| 发布流程变化 | `Maintenance-and-Sync` |

### 审阅清单

- [ ] 中英文标题一一对应。
- [ ] 代码块完全一致。
- [ ] 命令、参数、规则编号与令牌名完全一致。
- [ ] 表格行列数一致。
- [ ] 语言切换链接双向可用。
- [ ] 内部链接可解析。
- [ ] 数量（主题、版式、令牌）为最新值。
- [ ] 版本引用指向当前锚点。

## Wiki 发布

GitHub Wiki 是独立的 Git 仓库：

```bash
git clone git@github.com:byteuser1977/ColaMD-themes.wiki.git
```

如果 Wiki 从未初始化，请先在 GitHub 网页端创建第一个页面，再克隆并推送其余页面。

两种语言版本一起提交：

```bash
git add .
git commit -m "docs(wiki): update slides and export pages in EN and ZH"
git push
```

---

**相关页面：** [首页](Home-zh) · [故障排查](Troubleshooting-zh) · [CLI 命令参考](CLI-Reference-zh)
