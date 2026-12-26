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
| CLI commands | `colamd-themes` / `cthemes` inside the profile |

## Architecture

| Component | File | Responsibility |
|---|---|---|
| Plugin contract | `cordis.patch.yml` | `package.json` declares `dsh.bundle.patch`, inserting the `colamd-themes` Cordis entry |
| Host entry | `src/dsh-plugin.ts` | Exports `name` / `inject: ["skills", "webServer"]` / `apply`; registers the bundled skill provider and mounts HTTP routes |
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

- **Explicit DSH engines** — `engines.dsh` declares `>=0.2.0-rc <0.4.0-0`; the official DSH install gate evaluates `engines.dsh` first (prereleases included, so 0.3.0 alpha/rc/stable all pass) and ignores peer requirements, while standalone `npm install` is unaffected. The window covers the latest published builds as of 2026-12-26: `0.3.0-rc.4` (npm `latest`, Bash tool parameter compatibility) and `0.3.0-rc.5` (npm `next`, pwsh tool parameter compatibility + foreground-to-background status display).
- **Optional peer fallback** — `@deepseek-ai/dsh-skill` remains declared as an optional peer covering the 0.2.0-rc → 0.4.0 window (`^0.2.0-rc || … || ^0.3.0-alpha || >=0.2.0 <0.4.0-0`) for older gates and markets that only inspect `peerDependencies`.
- **0.4.0-alpha.1 intentionally out of scope** — the 2026-12-23 alpha pre-release carries Cordis breaking changes (association-service separator `.` → `:`, `ctx.on()` / `ctx.once()` tightened to `EventOptions` objects), an Agent interface refactor (`AgentFactory.start`, removal of `agentCarrier` / `parentAgentOptionsForDelegation`, `agent/request-finish` replaces `agent/request-error`) and tool removals (`workflow`, Ralph, subagent structured-output protocol, `@deepseek-ai/dsh-agent-tool-presentation`). None of these touch the surface this plugin consumes (`ctx.skills.registerProvider`, `ctx.webServer.register`, `ctx.logger?.warn`), and the existing `try/catch` fault-tolerance degrades cleanly on future drift, so the version stays excluded until the 0.4.0 line stabilises.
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

The MCP server exposes theme extraction, validation, and export operations to MCP-compatible clients such as Chatbox, Cursor, and Claude Desktop, including the `export_design_md` and `extract_from_design_md` tools for the DESIGN.md bridge.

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
