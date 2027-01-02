[English](DSH-Plugin-and-MCP) | [简体中文](DSH-Plugin-and-MCP-zh)

# DSH Plugin and MCP

The package is both a CLI and a **DSH (DeepSeek Harness) plugin bundle**. Installing it into a DSH profile provides an agent skill, UI integration, and the CLI commands.

## Install as a DSH plugin

```bash
dsh plugin --profile <name> add @bytechain.cn/colamd-themes
```

Or add `@bytechain.cn/colamd-themes` from the dsh-market UI.

After installing or updating:

1. verify the active build (`dist/build-info.json` should match `package.json`);
2. restart DSH so the host loads the new bundle;
3. reopen the profile and confirm the theme capsule appears in the input box.

## What the plugin provides

| Capability | Description |
|---|---|
| Agent skill | Bundles the `colamd-themes` skill for extraction, validation, slides, and export |
| UI integration | Theme capsule, sidebar preview tab, in-place Markdown rendering, export, fullscreen presentation |
| Slash commands | `/theme` and `/export` in the DSH composer (registered when the host exposes `ctx.commands`; older hosts skip silently) |
| Native tools | `list_themes`, `apply_theme`, and `export_document` for the DSH model (registered when the host exposes `ctx.tools`; older hosts skip silently) |
| CLI commands | `colamd-themes` / `cthemes` inside the profile |

## Architecture

| Component | File | Responsibility |
|---|---|---|
| Plugin contract | `cordis.patch.yml` | `package.json` declares `dsh.bundle.patch`, inserting the `colamd-themes` Cordis entry |
| Host entry | `src/dsh-plugin.ts` | Exports `name` / `inject: ["skills", "webServer"]` / `apply`; registers the bundled skill provider, mounts HTTP routes, registers optional `/theme` + `/export` commands when the host exposes `ctx.commands`, and registers optional `list_themes` / `apply_theme` / `export_document` native tools when the host exposes `ctx.tools` |
| Shared agent tools | `src/theme-agent-tools.ts` | Single implementation of catalog listing, selection persistence, and markdown export shared by the DSH native tools, the `/theme` + `/export` slash commands, and the MCP server |
| Client entry | `client/client.js` | Hand-written React client bundle; theme capsule and sidebar panes |
| Theme catalog | `src/dsh-theme-catalog.ts` | Parses `themes/*.css` headers and `:root` seeds into catalog entries; 15-second TTL cache |
| Preview renderer | `src/dsh-preview.ts` | Built-in Markdown renderer, document template, shadow fragment, and slide rendering |
| Export writers | `src/dsh-export.ts` · `src/dsh-office.ts` · `src/dsh-zip.ts` | Puppeteer PDF plus zero-dependency OOXML writers for DOCX and PPTX |

## UI features

- **Theme capsule** — a card grid of all themes, each thumbnail drawn with that theme's own seed colors. Search and filter by all / light / dark / warm / cool / built-in / imported.
- **Import third-party themes** — select local `.css` files; they are copied to `themes/custom/`, appear in the grid, and become the active theme. Invalid files and name collisions are reported individually.
- **Sidebar preview** — the `colamd-themes-preview` tab renders a sample document with the selected theme, with previous/next theme controls and narrow/wide layouts.
- **In-place Markdown rendering** — open a Markdown file in the right sidebar and choose **ColaMD Theme** as the renderer. The host renders a themed fragment into a shadow root, so theme CSS does not leak into the app DOM.
- **Slide mode** — switch between Document and Slides. Pages split on `---`; 15 layouts and deck directives follow the upstream contract.
- **Export** — slide mode offers 16:9 slide PDF and PPTX; document mode offers A4 PDF and DOCX. Images in paragraphs, raw `<img>` blocks, and table cells are embedded (PNG / JPEG / GIF).
- **Fullscreen presentation** — a real separate window with arrow keys, space, Home/End, `F` for fullscreen, and click-left/right navigation.

## Slash commands

When the host exposes `ctx.commands`, the plugin registers two slash commands defensively (not added to hard `inject`; hosts without the service skip registration silently and keep the plugin active):

| Command | Input | Behavior |
|---|---|---|
| `/theme <id>` | Theme id from the catalog | Switches the current theme and persists the selection to `~/.colamd-themes/dsh-ui.json`; unknown ids return a readable error |
| `/theme list` | `list` | Lists every catalog theme as `id — title`, marks the current one, and reports the actual catalog count |
| `/theme import <url> [name]` | HTTP(S) theme CSS URL and optional theme name | Downloads the theme CSS (≤1 MB), validates and stores it through the same pipeline as `POST /theme-import` under `themes/custom/<id>.css`, then selects it; invalid URLs, download failures, missing `:root`, unsafe CSS or bundled-name conflicts return readable errors |
| `/export <format>` | `pdf`, `docx`, `pptx`, or `slides` | Exports the most recently previewed/exported document with the current theme into `~/.colamd-themes/exports/` and returns the output path |

- `/export` reuses the same export pipeline as `POST /export`: `pdf` is a document A4 PDF, `docx` is document DOCX, `pptx` is slide PPTX, and `slides` is the 16:9 slide PDF. PDF paths pre-render mermaid blocks exactly like the HTTP route.
- The host caches the latest document from the most recent `/render`, `/present`, or `/export` request. If no document has been loaded yet, the command returns a readable error prompting you to open a Markdown file with the ColaMD Theme renderer first.
- Missing Chromium for PDF, unknown formats, and missing arguments also return readable bilingual errors instead of throwing; command disposal is wired into `apply()` alongside HTTP route disposal.
- The client re-syncs `/selection` on window `focus` / `visibilitychange`, so `/theme` takes effect in an already-open window without a reload; a local selection write in flight is never overwritten by the sync.
- Host requirement: slash commands need a DSH build that exposes `ctx.commands`. `engines.dsh` covers `>=0.3.0-rc.1 <0.4.0-0` (the `dsh-commands` service is byte-identical from `0.3.0-rc.1` through `0.3.0-rc.4`); hosts that lack `ctx.commands` still skip registration silently.
- Result messages use bilingual Chinese / English copy aligned with the client locale terminology, since the server-side command handler has no locale context.

## Native tools

When the host exposes `ctx.tools`, the plugin registers three model-callable tools defensively through `ctx.tools?.register(defineTool(...))` (not added to hard `inject`; hosts without the service skip registration silently and keep the plugin active):

| Tool | Input | Behavior |
|---|---|---|
| `list_themes` | Optional `themesDir` | Returns `{ ok, count, selected, themes: [{ id, title, tone, group }], message }` and renders a readable `id — title [tone/group]` list marking the current selection |
| `apply_theme` | Required `id` | Validates against the catalog, switches the current theme, persists the selection to `~/.colamd-themes/dsh-ui.json`, and returns `{ ok, id, title, tone, group, message }` |
| `export_document` | `format` (`pdf` / `docx` / `pptx`), optional `mode` (`document` / `slides`), `markdown`, optional `title` | Exports with the current theme into `~/.colamd-themes/exports/` and returns `{ ok, format, mode, theme, title, filename, path, message }` |

- `mode` defaults to `document`, except `pptx` which defaults to `slides`; `pptx` requires `slides`, `docx` requires `document`. Unknown ids, empty markdown, invalid modes, and missing Chromium return `ok: false` with readable bilingual hints instead of throwing.
- Tool schemas are fixed (name / description / parameters do not embed the theme list, preserving KV-cache prefixes). The tools call `src/theme-agent-tools.ts`, which is the same module backing the `/theme` + `/export` slash commands.
- The MCP server now exposes the same three tools — `list_themes` (updated to use the shared implementation), `apply_theme`, and `export_document` — for 22 MCP tools in total. Choose **native tools** inside DSH (in-process, no extra process) or **MCP tools** when connecting external MCP clients; both paths share one implementation and produce identical results.
- `@deepseek-ai/dsh-tools` is imported dynamically; when the host package is not resolvable from the plugin install (profile installs), a built-in schema compiler equivalent to `defineTool` is used. Registration failures warn and leave routes/skills/commands intact, and tool disposers are cleaned up by `apply()`.
- Host requirement: native tools need a DSH build that exposes `ctx.tools`. `engines.dsh` covers `>=0.3.0-rc.1 <0.4.0-0` (the `dsh-tools` service is byte-identical from `0.3.0-rc.1` through `0.3.0-rc.4`); hosts that lack `ctx.tools` still skip registration silently.

## HTTP API

Routes are mounted under `/api/bytechain/colamd-themes` on the Harness `webServer` service. Write routes only accept same-origin requests.

| Route | Method | Purpose |
|---|---|---|
| `/catalog` | GET | Theme catalog plus current selection |
| `/preview` | GET `?theme=&mode=&width=` | Standalone preview HTML (20-second mtime cache) |
| `/render` | POST `{markdown, theme?, mode?}` ≤4 MiB | Themed fragment for shadow DOM mounting |
| `/selection` | GET / POST `{theme}` | Read or write the persisted UI selection |
| `/theme-import` (alias `/themes/import`) | POST `{name?, css}` ≤1 MB | Import a third-party theme into `themes/custom/` |
| `/theme-remove` (alias `/themes/remove`) | POST `{theme}` | Remove an imported theme |
| `/export` | POST `{format, mode?, markdown, theme?, title?}` | Binary download (`pdf` / `docx` / `pptx`) |
| `/present` | GET / POST | Fullscreen delivery with a one-time token (10-minute TTL) |

Selection is persisted to `~/.colamd-themes/dsh-ui.json`.

## Compatibility

- **Explicit DSH engines** — `engines.dsh` covers `>=0.3.0-rc.1 <0.4.0-0`, the window that supports slash commands and native tools (the `dsh-commands`, `dsh-tools`, `dsh-skill` and `dsh-host-webserver` host packages are byte-identical from `0.3.0-rc.1` through `0.3.0-rc.4`); the official DSH install gate evaluates `engines.dsh` first (prereleases included, so `0.3.0-rc.1` … `0.3.0-rc.5` / stable `0.3.x` pass) and ignores peer requirements, while standalone `npm install` is unaffected. DSH `0.2.x` and `0.3.0-alpha.1` and earlier are no longer accepted by the DSH install gate.
- **Optional peer fallback** — `@deepseek-ai/dsh-skill` remains declared as an optional peer covering the wider 0.2.0-rc → 0.4.0 window (`^0.2.0-rc || … || ^0.3.0-alpha || >=0.2.0 <0.4.0-0`) for older gates and markets that only inspect `peerDependencies`.
- **0.4.0-alpha.1 intentionally out of scope** — the 2026-12-23 alpha pre-release carries Cordis breaking changes (association-service separator `.` → `:`, `ctx.on()` / `ctx.once()` tightened to `EventOptions` objects), an Agent interface refactor (`AgentFactory.start`, removal of `agentCarrier` / `parentAgentOptionsForDelegation`, `agent/request-finish` replaces `agent/request-error`) and tool removals (`workflow`, Ralph, subagent structured-output protocol, `@deepseek-ai/dsh-agent-tool-presentation`). None of these touch the surface this plugin consumes (`ctx.skills.registerProvider`, `ctx.webServer.register`, `ctx.logger?.warn`, plus the optional `ctx.commands?.register` probe added in 0.8.29 and the optional `ctx.tools?.register` probe added in 0.8.30), and the existing `try/catch` fault-tolerance degrades cleanly on future drift, so the version stays excluded until the 0.4.0 line stabilises.
- **Stable constants only** — the runtime consumes `BUNDLED_SKILL_RANK` and tolerates skill-service protocol drift with warnings instead of blocking profile load.
- **Renderer compatibility** — the same compat layer probes `@bytechain.cn/colamd` version, `themes/contract.json`, and the export API surface.

## Bundle contents

```text
dist/                 CLI, host entry, preview/slide renderer, OOXML writers
client/               Client bundle
themes/               57 contract themes + themes/core/ (12 built-in) + themes/custom/
skills/               Bundled skill
cordis.patch.yml      DSH bundle patch
```

## MCP server

The package also ships an MCP server:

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

Or run it directly:

```bash
npm run mcp
```

The MCP server exposes theme extraction, validation, and export operations to MCP-compatible clients such as Chatbox, Cursor, and Claude Desktop, including the `export_design_md` and `extract_from_design_md` tools for the DESIGN.md bridge. It provides 22 tools in total; `list_themes`, `apply_theme`, and `export_document` share `src/theme-agent-tools.ts` with the DSH native tools and slash commands, so the MCP and in-DSH paths behave identically.

## Troubleshooting the plugin

| Symptom | Check |
|---|---|
| Theme capsule missing | Confirm the bundle is listed in the profile, then restart DSH |
| Stale preview or old behavior | Compare `dist/build-info.json` with `package.json` and resync `dist` |
| Import fails | The file must contain `:root`, parse as CSS, and not collide with a bundled theme name |
| Export returns 503 | Chromium is not available; install it or point Puppeteer at an existing browser |
| Mermaid colors look wrong | Theme CSS must define `--pele-*`; the sanitizer preserves `style` attributes inside SVG |

---

**Related:** [Exporting](Exporting) · [Themes and Color Systems](Themes-and-Color-Systems) · [Maintenance and Sync](Maintenance-and-Sync)
