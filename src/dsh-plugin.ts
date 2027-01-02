/**
 * DSH (DeepSeek Harness) 宿主入口 —— 本包以 dsh-market 插件 bundle 的形式加载
 * （cordis.patch.yml → dsh.bundle.patch）。
 *
 * 这里做两件事：
 * 1. 把随包分发的 agent skill（`skills/colamd-themes/SKILL.md`）注册进 Harness
 *    的 `skills` 服务，沿用与 dsh-ppt 相同的 provider 协议；
 * 2. 通过 `webServer` 暴露三条同源只读/单字段写接口，供客户端插件（
 *    `client/client.js`）在输入框旁选择主题、在右侧边栏预览主题：
 *
 *      GET  /api/bytechain/colamd-themes/catalog    主题清单 + 当前选择
 *      GET  /api/bytechain/colamd-themes/preview    单主题的独立预览 HTML
 *      GET  /api/bytechain/colamd-themes/selection  读取当前选择
 *      POST /api/bytechain/colamd-themes/selection  写入当前选择
 *      POST /api/bytechain/colamd-themes/theme-import      导入第三方主题 CSS
 *      POST /api/bytechain/colamd-themes/theme-remove      删除已导入的主题
 *      （嵌套写法 /themes/import、/themes/remove 作为别名保留）
 *
 * 导入的主题落在包内 `themes/custom/*.css`，与自带主题一起进同一份目录，
 * 预览、导出、选择全部走同一条读取路径。
 *
 * 预览 HTML 自带小型 Markdown 渲染器，不依赖 ColaMD 平台渲染器（那个包只是
 * 开发依赖，安装到 DSH 后并不存在），因此「装好即可预览」。
 */

import path from "node:path";
import { fileURLToPath } from "node:url";
import { mkdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";

import { loadThemeCatalog, themeFilePath, themesDirFrom, invalidateThemeCatalog, type ThemeEntry } from "./dsh-theme-catalog.js";
import {
  preRenderMermaidBlocks,
  renderPresentDocument,
  renderSlidesDocument,
  renderSlidesFragment,
  renderThemeFragment,
  renderThemePreviewDocument,
} from "./dsh-preview.js";
import type { ExportFormat, ExportMode } from "./dsh-export.js";
import { inlineLocalImages } from "./dsh-assets.js";
import { parseIconTokens } from "./slides-markdown.js";
import { resolveIconColorFromCss, resolveMarkdownIcons } from "./iconify.js";
import { validateThemeCss } from "./validators.js";
import {
  applyAgentTheme,
  buildExportDocument,
  exportAgentDocument,
  listAgentThemes,
  readThemeCssById,
  readUiState,
  resolveSelection,
  writeUiState,
} from "./theme-agent-tools.js";

// Ambient shape of the host-provided skill service lives in
// src/types/dsh-skill.d.ts — the package is never installed at build time.

/** Cordis plugin identity. */
const name = "colamd-themes";

/** Required host services. */
const inject = ["skills", "webServer"];

const PROVIDER = "colamd-themes-bundled";
const SKILL_NAME = "colamd-themes";
const DESCRIPTION =
  "Generate, validate, export, and manage ColaMD 2.8.5 contract CSS themes. " +
  "Extract themes from URLs/DOCX/PDF; export Markdown to standalone HTML/PDF.";

/** 客户端与宿主约定的接口前缀。 */
const ROUTE_BASE = "/api/bytechain/colamd-themes";

/** 单个导入样式表的上限（与 CLI 的 1 MB 主题上限一致）。 */
const IMPORT_CSS_LIMIT = 1024 * 1024;
/** 导入主题的子目录名：`themes/custom/`，与自带主题一起被目录扫描。 */
const CUSTOM_THEMES_SUBDIR = "custom";
/** 预览 HTML 的进程内缓存时长。 */
const PREVIEW_CACHE_MS = 20_000;
/** 文档渲染接口的请求体上限（Markdown 全文，默认 4 MiB）。 */
const RENDER_BODY_LIMIT = 4 * 1024 * 1024;
/** 全屏演示内容的存活时长与同时保留份数。 */
const PRESENT_TTL_MS = 10 * 60 * 1000;
const PRESENT_MAX_ENTRIES = 24;
/** 全屏演示的进程内暂存：token → 已渲染好的 HTML。 */
const presentStore = new Map<string, { html: string; at: number }>();

interface SkillCandidate {
  name: string;
  description: string;
  invocation: { modelInvocable: boolean; userInvocable: boolean };
  provider: string;
  source: string;
  rank: number;
  locator: string;
}

interface SkillProvider {
  name: string;
  list(): Promise<SkillCandidate[]>;
  get(selected: { name: string }): Promise<(SkillCandidate & { content: string }) | undefined>;
}

interface WebServerService {
  register(options: {
    kind?: "exact" | "prefix";
    path: string;
    handler: (request: IncomingMessage, response: ServerResponse) => void | Promise<void>;
  }): () => void;
}

interface DshCommandResult {
  kind: "success" | "error";
  text: string;
}

interface DshCommandDefinition {
  name: string;
  description: string;
  input?: { hint: string; attachments?: boolean };
  handler: (invocation: { rawInput: string }) => DshCommandResult | Promise<DshCommandResult>;
}

interface DshCommandsService {
  register(definition: DshCommandDefinition): (() => void) | void;
}

interface DshToolsService {
  register(definition: unknown): (() => void) | void;
}

interface DshPluginContext {
  skills: {
    registerProvider(factory: () => SkillProvider): void;
  };
  webServer: WebServerService;
  /** Optional host command registry (DSH 0.3+); absent on older hosts. */
  commands?: DshCommandsService;
  /** Optional host tool registry (DSH 0.3+); absent on older hosts. */
  tools?: DshToolsService;
  /** Cordis inject-free service lookup (reading a non-injected property throws). */
  get?(name: string): unknown;
  logger?: { warn?(message: string): void };
}

/**
 * Resolve an optional host service without triggering Cordis's inject guard.
 * Direct property access (`ctx.commands`) throws when the service is not in
 * `inject`; `ctx.get(name)` reads from the store without that requirement.
 */
function optionalService<T>(ctx: DshPluginContext, name: "commands" | "tools"): T | undefined {
  if (typeof ctx.get === "function") {
    try {
      return (ctx.get(name) ?? undefined) as T | undefined;
    } catch {
      return undefined;
    }
  }
  try {
    return ctx[name] as T | undefined;
  } catch {
    return undefined;
  }
}

interface LatestDocument {
  markdown: string;
  title: string;
  base?: string;
  at: number;
}

/** 最近一次由客户端 `/render` / `/present` / `/export` 提交的文档，供 `/export` 命令复用。 */
let latestDocument: LatestDocument | undefined;

function rememberDocument(input: { markdown: string; title?: string; base?: string }): void {
  if (input.markdown.trim() === "") return;
  const previous = latestDocument;
  const same = previous !== undefined && previous.markdown === input.markdown;
  latestDocument = {
    markdown: input.markdown,
    title: input.title !== undefined && input.title !== "" ? input.title : same ? previous.title : "",
    base: input.base !== undefined && input.base !== "" ? input.base : same ? previous.base : undefined,
    at: Date.now(),
  };
}

/** Resolve the bundled skill rank; fall back when the host module differs. */
async function bundledSkillRank(): Promise<number> {
  try {
    const mod = (await import("@deepseek-ai/dsh-skill")) as { BUNDLED_SKILL_RANK?: number };
    return mod.BUNDLED_SKILL_RANK ?? 100;
  } catch {
    return 100;
  }
}

/**
 * Register the bundled ColaMD Themes skill with the Harness skill service.
 *
 * 运行时读的是本包分发的规范正文 `skills/colamd-themes/SKILL.md`：正文不带
 * frontmatter，`name` / `description` 由 provider candidate 提供。仓库里的
 * `.dsh/skills/colamd-themes/SKILL.md` 只是 `npm run build:skills -- dsh`
 * 从同一正文生成的、带 DSH frontmatter 的工作区副本，不进插件加载路径。
 */
function registerSkill(ctx: DshPluginContext, skillRoot: string, rank: number): void {
  const skillPath = path.join(path.resolve(skillRoot), "SKILL.md");
  const content = async () => (await readFile(skillPath, "utf8")).trimEnd();
  const candidate: SkillCandidate = {
    name: SKILL_NAME,
    description: DESCRIPTION,
    invocation: { modelInvocable: true, userInvocable: true },
    provider: PROVIDER,
    source: "bundled",
    rank,
    locator: skillPath,
  };
  const provider: SkillProvider = {
    name: PROVIDER,
    async list() {
      return content().then(() => [candidate]).catch(() => []);
    },
    async get(selected) {
      if (selected.name !== SKILL_NAME) return undefined;
      try {
        return { ...candidate, content: await content() };
      } catch {
        return undefined;
      }
    },
  };
  ctx.skills.registerProvider(() => provider);
}

/* ─────────────────────────── HTTP 小工具 ─────────────────────────── */

function sendJson(response: ServerResponse, status: number, value: unknown): void {
  const body = JSON.stringify(value);
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(body),
  });
  response.end(body);
}

function sendText(response: ServerResponse, status: number, contentType: string, body: string): void {
  response.writeHead(status, {
    "content-type": contentType,
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(body),
  });
  response.end(body);
}

/** 回写 HTML 文档（全屏演示窗口用）。 */
function sendHtml(response: ServerResponse, status: number, body: string): void {
  response.writeHead(status, {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(body),
    // 演示页可能被窗口内联加载，禁止被外层帧限制挡住。
    "x-frame-options": "SAMEORIGIN",
  });
  response.end(body);
}

/** 回写二进制文件：文件名按 RFC 5987 编码，兼顾中文标题。 */
function sendBytes(response: ServerResponse, status: number, contentType: string, body: Buffer, filename: string): void {
  const asciiFallback = filename.replace(/[^\x20-\x7e]+/g, "_").replace(/["\\]/g, "_");
  response.writeHead(status, {
    "content-type": contentType,
    "cache-control": "no-store",
    "content-length": body.length,
    "content-disposition": `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
  });
  response.end(body);
}

/** 读取 JSON 请求体；超过字节上限或解析失败返回 undefined。 */
async function readJsonBody(request: IncomingMessage, limit = 16 * 1024): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string);
    size += buf.length;
    if (size > limit) return undefined;
    chunks.push(buf);
  }
  if (size === 0) return undefined;
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    return undefined;
  }
}

/** 只接受本机同源请求：跨站页面拿不到 sec-fetch-site 的同源标记。 */
function isSameOrigin(request: IncomingMessage): boolean {
  const site = request.headers["sec-fetch-site"];
  if (typeof site === "string" && site !== "same-origin" && site !== "none") return false;
  const origin = request.headers.origin;
  if (typeof origin !== "string" || origin === "") return true;
  const host = request.headers.host;
  if (typeof host !== "string" || host === "") return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** 由文件名推导稳定的主题 id：只留 URL 安全字符，避免路径穿越与非法键名。 */
function themeIdFrom(raw: string | undefined): string {
  return (raw ?? "")
    .replace(/\.css$/i, "")
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 48);
}

interface ThemeImportOutcome {
  status: number;
  body: Record<string, unknown>;
}

/**
 * 导入第三方主题 CSS 到 `themes/custom/<id>.css`。HTTP 导入路由与
 * `/theme import <url>` 斜杠命令共用这一条校验/落盘路径：
 * 只挡「不像一份主题」的输入（解析失败 / 没有 :root / 与自带主题重名）以及
 * 含 `<style>` / `<script>` 标记的样式表；契约偏差作为 warnings 回传但不阻止导入。
 */
async function importThemeCss(
  themesDir: string,
  rawName: string | undefined,
  rawCss: string
): Promise<ThemeImportOutcome> {
  const customThemesDir = path.join(themesDir, CUSTOM_THEMES_SUBDIR);
  const css = rawCss.replace(/^\uFEFF/, "");
  if (css.trim().length < 10) return { status: 400, body: { ok: false, error: "missing-css" } };
  let issues: ReturnType<typeof validateThemeCss>;
  try {
    issues = validateThemeCss(css);
  } catch {
    return { status: 400, body: { ok: false, error: "bad-css" } };
  }
  if (issues.some((issue) => issue.ruleId === "CSS-05")) {
    return { status: 400, body: { ok: false, error: "missing-root", hint: "主题变量需声明在 :root 上" } };
  }
  const securityIssues = issues.filter(
    (issue) => issue.ruleId === "CSS-07" || issue.ruleId === "CSS-08" || issue.ruleId === "CSS-09"
  );
  if (securityIssues.length > 0) {
    return {
      status: 400,
      body: {
        ok: false,
        error: "unsafe-css",
        hint: "主题 CSS 不得包含 @import、危险 url() 协议或 @font-face 之外的远程资源",
        issues: securityIssues.map((issue) => ({ ruleId: issue.ruleId, level: issue.level, message: issue.message })),
      },
    };
  }
  // 主题 CSS 会被拼进 <style>：含 </style> / <script 标记即可逃逸出样式块执行脚本，直接拒收。
  if (/<\s*\/?\s*(?:style|script)\b/i.test(css)) {
    return {
      status: 400,
      body: {
        ok: false,
        error: "unsafe-css",
        hint: "主题样式表不能包含 <style> / <script> 标记",
      },
    };
  }
  const id = themeIdFrom(rawName) || `imported-${Date.now().toString(36)}`;
  const entries = await loadThemeCatalog(themesDir);
  const existing = entries.find((entry) => entry.id === id);
  if (existing !== undefined && existing.group !== "custom") {
    return {
      status: 409,
      body: { ok: false, error: "theme-exists", theme: id, hint: "换一个文件名再导入，内置主题不能被覆盖" },
    };
  }
  try {
    await mkdir(customThemesDir, { recursive: true });
    await writeFile(path.join(customThemesDir, `${id}.css`), css, "utf8");
  } catch (e) {
    return {
      status: 500,
      body: { ok: false, error: "write-failed", message: e instanceof Error ? e.message : String(e) },
    };
  }
  invalidateThemeCatalog();
  const saved = (await loadThemeCatalog(themesDir)).find((entry) => entry.id === id);
  return {
    status: 200,
    body: {
      ok: true,
      theme: id,
      title: saved?.title ?? id,
      subtitle: saved?.subtitle ?? "",
      warnings: issues.slice(0, 12).map((issue) => ({ ruleId: issue.ruleId, level: issue.level, message: issue.message })),
      warningCount: issues.length,
    },
  };
}

/* ─────────────────────────── 路由实现 ─────────────────────────── */

interface PreviewCacheEntry {
  at: number;
  html: string;
  mtimeMs: number;
}

function createRoutes(ctx: DshPluginContext): (() => void)[] {
  const themesDir = themesDirFrom(import.meta.url);
  const customThemesDir = path.join(themesDir, CUSTOM_THEMES_SUBDIR);
  const previewCache = new Map<string, PreviewCacheEntry>();
  /** 主题目录 = 仓库自带主题 + `core/` 内置 + `custom/` 导入。 */
  const loadEntries = (): Promise<ThemeEntry[]> => loadThemeCatalog(themesDir);

  /** 取主题样式表全文；id 先过目录白名单，避免路径穿越。 */
  const readThemeCss = (entries: ThemeEntry[], id: string): Promise<string | undefined> =>
    readThemeCssById(themesDir, entries, id);

  const catalogHandler = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { allow: "GET, HEAD" });
      response.end();
      return;
    }
    const entries = await loadEntries();
    const stored = await readUiState();
    sendJson(response, 200, {
      ok: true,
      root: themesDir,
      selected: resolveSelection(entries, stored),
      themes: entries.map((entry) => ({
        id: entry.id,
        title: entry.title,
        subtitle: entry.subtitle,
        description: entry.description,
        tone: entry.tone,
        accent: entry.accent,
        tokens: entry.tokens,
        size: entry.size,
        group: entry.group,
      })),
    });
  };

  const previewHandler = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { allow: "GET, HEAD" });
      response.end();
      return;
    }
    let url: URL;
    try {
      url = new URL(request.url ?? "/", "http://localhost");
    } catch {
      sendJson(response, 400, { ok: false, error: "bad-url" });
      return;
    }
    const id = url.searchParams.get("theme") ?? "";
    if (!/^[A-Za-z0-9._-]+$/.test(id)) {
      sendJson(response, 400, { ok: false, error: "bad-theme" });
      return;
    }
    const entries = await loadEntries();
    const entry = entries.find((item) => item.id === id);
    if (entry === undefined) {
      sendJson(response, 404, { ok: false, error: "unknown-theme", theme: id });
      return;
    }

    const cssPath = themeFilePath(entry, themesDir);
    let mtimeMs = 0;
    try {
      mtimeMs = (await stat(cssPath)).mtimeMs;
    } catch {
      mtimeMs = 0;
    }

    const slides = url.searchParams.get("mode") === "slides";
    const widthParam = Number.parseInt(url.searchParams.get("width") ?? "", 10);
    const width = Number.isFinite(widthParam) && widthParam >= 320 && widthParam <= 1600 ? widthParam : undefined;
    // 缓存键要带上模式与宽度：窄栏 / 宽栏是两份不同的 HTML，共用一个键会让
    // 20 秒 TTL 内的切换拿到上一档的宽度。
    const cacheKey = `${slides ? "slides" : "document"}:${width ?? "auto"}:${id}`;
    const cached = previewCache.get(cacheKey);
    if (cached !== undefined && cached.mtimeMs === mtimeMs && Date.now() - cached.at < PREVIEW_CACHE_MS) {
      sendText(response, 200, "text/html; charset=utf-8", cached.html);
      return;
    }

    const css = await readThemeCss(entries, id);
    if (css === undefined) {
      sendJson(response, 404, { ok: false, error: "unreadable-theme", theme: id });
      return;
    }
    const html = slides
      ? renderSlidesDocument(entry, css, undefined, { title: entry.title, width })
      : renderThemePreviewDocument(entry, css, undefined, { width });
    previewCache.set(cacheKey, { at: Date.now(), html, mtimeMs });
    sendText(response, 200, "text/html; charset=utf-8", html);
  };

  const selectionHandler = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const method = request.method ?? "GET";
    if (method === "GET" || method === "HEAD") {
      const entries = await loadEntries();
      const stored = await readUiState();
      sendJson(response, 200, { ok: true, selected: resolveSelection(entries, stored) });
      return;
    }
    if (method !== "POST") {
      response.writeHead(405, { allow: "GET, HEAD, POST" });
      response.end();
      return;
    }
    if (!isSameOrigin(request)) {
      sendJson(response, 403, { ok: false, error: "untrusted-origin" });
      return;
    }
    const body = await readJsonBody(request);
    const theme =
      typeof body === "object" && body !== null && typeof (body as { theme?: unknown }).theme === "string"
        ? (body as { theme: string }).theme
        : undefined;
    if (theme === undefined) {
      sendJson(response, 400, { ok: false, error: "missing-theme" });
      return;
    }
    const entries = await loadEntries();
    if (!entries.some((entry) => entry.id === theme)) {
      sendJson(response, 404, { ok: false, error: "unknown-theme", theme });
      return;
    }
    await writeUiState({ theme });
    sendJson(response, 200, { ok: true, selected: theme });
  };

  /**
   * 导入第三方主题：请求体 { name?, css }，样式表落到包内 themes/custom/<id>.css。
   * 校验与落盘细节见模块级 importThemeCss（与 /theme import <url> 共用）。
   */
  const importHandler = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (request.method !== "POST") {
      response.writeHead(405, { allow: "POST" });
      response.end();
      return;
    }
    if (!isSameOrigin(request)) {
      sendJson(response, 403, { ok: false, error: "untrusted-origin" });
      return;
    }
    const body = await readJsonBody(request, IMPORT_CSS_LIMIT + 64 * 1024);
    const payload =
      typeof body === "object" && body !== null ? (body as { name?: unknown; css?: unknown }) : {};
    const css = typeof payload.css === "string" ? payload.css : "";
    const outcome = await importThemeCss(
      themesDir,
      typeof payload.name === "string" ? payload.name : undefined,
      css
    );
    sendJson(response, outcome.status, outcome.body);
  };

  /** 删除一个导入的主题；选中项被删时回落到默认选择。 */
  const removeHandler = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (request.method !== "POST") {
      response.writeHead(405, { allow: "POST" });
      response.end();
      return;
    }
    if (!isSameOrigin(request)) {
      sendJson(response, 403, { ok: false, error: "untrusted-origin" });
      return;
    }
    const body = await readJsonBody(request);
    const theme =
      typeof body === "object" && body !== null && typeof (body as { theme?: unknown }).theme === "string"
        ? (body as { theme: string }).theme
        : undefined;
    if (theme === undefined) {
      sendJson(response, 400, { ok: false, error: "missing-theme" });
      return;
    }
    const entry = (await loadEntries()).find((item) => item.id === theme);
    if (entry === undefined) {
      sendJson(response, 404, { ok: false, error: "unknown-theme", theme });
      return;
    }
    if (entry.group !== "custom") {
      sendJson(response, 400, { ok: false, error: "not-imported", theme });
      return;
    }
    try {
      await unlink(themeFilePath(entry, themesDir));
    } catch (e) {
      sendJson(response, 500, { ok: false, error: "delete-failed", message: e instanceof Error ? e.message : String(e) });
      return;
    }
    invalidateThemeCatalog();
    const stored = await readUiState();
    if (stored.theme === theme) await writeUiState({});
    const entries = await loadEntries();
    sendJson(response, 200, { ok: true, selected: resolveSelection(entries, await readUiState()) });
  };

  /**
   * 把任意 Markdown 渲染成主题片段，供 DSH 文档预览在 shadow DOM 里就地渲染。
   * 请求体：`{ markdown, theme? }`；省略 theme 或主题无效时回落到当前选择。
   */
  const renderHandler = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (request.method !== "POST") {
      response.writeHead(405, { allow: "POST" });
      response.end();
      return;
    }
    if (!isSameOrigin(request)) {
      sendJson(response, 403, { ok: false, error: "untrusted-origin" });
      return;
    }
    const body = await readJsonBody(request, RENDER_BODY_LIMIT);
    const payload =
      typeof body === "object" && body !== null
        ? (body as { markdown?: unknown; theme?: unknown; mode?: unknown; base?: unknown })
        : {};
    if (typeof payload.markdown !== "string") {
      sendJson(response, 400, { ok: false, error: "missing-markdown" });
      return;
    }
    const renderBase = typeof payload.base === "string" ? payload.base : undefined;
    rememberDocument({ markdown: payload.markdown, base: renderBase });
    const entries = await loadEntries();
    const requested = typeof payload.theme === "string" && /^[A-Za-z0-9._-]+$/.test(payload.theme) ? payload.theme : undefined;
    const id =
      requested !== undefined && entries.some((entry) => entry.id === requested)
        ? requested
        : resolveSelection(entries, await readUiState());
    const entry = entries.find((item) => item.id === id);
    const css = entry === undefined ? undefined : await readThemeCss(entries, id);
    if (entry === undefined || css === undefined) {
      sendJson(response, 500, { ok: false, error: "no-theme", theme: id });
      return;
    }
    // 先把 ```mermaid 预渲染成 SVG（块级 HTML），document / slides 两条路径都能画出图。
    const markdown = await preRenderMermaidBlocks(payload.markdown);
    const icons = parseIconTokens(markdown).length > 0
      ? (await resolveMarkdownIcons(markdown, { color: resolveIconColorFromCss(css, entry.tokens.accent || "#2563eb") })).htmlByToken
      : undefined;
    const base = renderBase;
    const fragment =
      payload.mode === "slides"
        ? renderSlidesFragment(entry, css, markdown, { title: entry.title, icons })
        : renderThemeFragment(entry, css, markdown, { icons });
    // 相对图片路径按文档地址解析（与 ColaMD 应用一致），预览页不会 404。
    const html = await inlineLocalImages(fragment.html, base);
    sendJson(response, 200, {
      ok: true,
      theme: id,
      title: entry.title,
      tone: entry.tone,
      mode: payload.mode === "slides" ? "slides" : "document",
      css: fragment.css,
      html,
    });
  };

  /**
   * 导出文件：`{ format: pdf|docx, mode?: document|slides, markdown, theme?, title? }`。
   * 二进制直接回写，文件名放在 `content-disposition` 里。
   */
  const exportHandler = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (request.method !== "POST") {
      response.writeHead(405, { allow: "POST" });
      response.end();
      return;
    }
    if (!isSameOrigin(request)) {
      sendJson(response, 403, { ok: false, error: "untrusted-origin" });
      return;
    }
    const body = await readJsonBody(request, RENDER_BODY_LIMIT);
    const payload =
      typeof body === "object" && body !== null
        ? (body as { markdown?: unknown; theme?: unknown; format?: unknown; mode?: unknown; title?: unknown; base?: unknown; tagged?: unknown; offline?: unknown; iconCache?: unknown })
        : {};
    if (typeof payload.markdown !== "string") {
      sendJson(response, 400, { ok: false, error: "missing-markdown" });
      return;
    }
    const format = payload.format === "docx" || payload.format === "pdf" || payload.format === "pptx" ? payload.format : undefined;
    if (format === undefined) {
      sendJson(response, 400, { ok: false, error: "bad-format" });
      return;
    }
    const mode = payload.mode === "slides" ? "slides" : "document";
    if (format === "pptx" && mode !== "slides") {
      // PPTX 只从幻灯片版式生成：文稿模式的固定文本框无法还原页面排版。
      sendJson(response, 400, { ok: false, error: "bad-format" });
      return;
    }
    const entries = await loadEntries();
    const requested = typeof payload.theme === "string" && /^[A-Za-z0-9._-]+$/.test(payload.theme) ? payload.theme : undefined;
    const id =
      requested !== undefined && entries.some((entry) => entry.id === requested)
        ? requested
        : resolveSelection(entries, await readUiState());
    const entry = entries.find((item) => item.id === id);
    const css = entry === undefined ? undefined : await readThemeCss(entries, id);
    if (entry === undefined || css === undefined) {
      sendJson(response, 500, { ok: false, error: "no-theme", theme: id });
      return;
    }
    const title =
      typeof payload.title === "string" && payload.title.trim() !== "" ? payload.title.trim() : entry.title;
    const base = typeof payload.base === "string" ? payload.base : undefined;
    const tagged = format === "pdf" && payload.tagged === true;
    rememberDocument({ markdown: payload.markdown, title, base });
    try {
      const iconOptions =
        payload.offline === true || typeof payload.iconCache === "string"
          ? {
              offline: payload.offline === true,
              ...(typeof payload.iconCache === "string" && payload.iconCache.trim() !== "" ? { cacheDir: payload.iconCache.trim() } : {}),
            }
          : undefined;
      const file = await buildExportDocument({ format, mode, markdown: payload.markdown, theme: entry, css, title, base, tagged, iconOptions });
      sendBytes(response, 200, file.contentType, Buffer.from(file.bytes), file.filename);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      sendJson(response, 503, {
        ok: false,
        error: format === "pdf" ? "pdf-unavailable" : "export-failed",
        message: message.slice(0, 400),
        hint: format === "pdf" ? "PDF 导出需要 puppeteer 自带 Chromium，可用 npm rebuild puppeteer 或 colamd-themes export-pdf CLI 代替。" : undefined,
      });
    }
  };

  /**
   * 全屏演示窗口：POST 生成并登记一份 HTML，GET 取回。
   *
   * Electron 外壳只允许 `window.open()` 打开 `http://127.0.0.1|localhost`
   * 的地址，空 URL 会被直接 deny，所以演示内容必须由宿主用真实 URL 提供。
   */
  const presentHandler = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    if (request.method === "GET" || request.method === "HEAD") {
      const token = url.searchParams.get("token");
      if (token !== null && token !== "") {
        const stored = presentStore.get(token);
        if (stored === undefined || Date.now() - stored.at > PRESENT_TTL_MS) {
          presentStore.delete(token);
          sendHtml(response, 404, "<!doctype html><meta charset=\"utf-8\"><title>预览已过期</title><p style=\"font:16px/1.6 system-ui;padding:48px\">预览已过期，请回到 DSH 重新点击「全屏」。</p>");
          return;
        }
        sendHtml(response, 200, stored.html);
        return;
      }
      // 无 token：给主题预览页签用，按当前选择现渲染示例文档。
      const entries = await loadEntries();
      const requested =
        url.searchParams.get("theme") !== null && /^[A-Za-z0-9._-]+$/.test(url.searchParams.get("theme") as string)
          ? (url.searchParams.get("theme") as string)
          : undefined;
      const id =
        requested !== undefined && entries.some((entry) => entry.id === requested)
          ? requested
          : resolveSelection(entries, await readUiState());
      const entry = entries.find((item) => item.id === id);
      const css = entry === undefined ? undefined : await readThemeCss(entries, id);
      if (entry === undefined || css === undefined) {
        sendJson(response, 500, { ok: false, error: "no-theme", theme: id });
        return;
      }
      const mode = url.searchParams.get("mode") === "slides" ? "slides" : "document";
      sendHtml(response, 200, renderPresentDocument(entry, css, undefined, { title: entry.title, mode }));
      return;
    }
    if (request.method !== "POST") {
      response.writeHead(405, { allow: "GET, HEAD, POST" });
      response.end();
      return;
    }
    if (!isSameOrigin(request)) {
      sendJson(response, 403, { ok: false, error: "untrusted-origin" });
      return;
    }
    const body = await readJsonBody(request, RENDER_BODY_LIMIT);
    const payload =
      typeof body === "object" && body !== null
        ? (body as { markdown?: unknown; theme?: unknown; mode?: unknown; title?: unknown; token?: unknown; base?: unknown })
        : {};
    if (typeof payload.markdown !== "string" || payload.markdown.trim() === "") {
      sendJson(response, 400, { ok: false, error: "missing-markdown" });
      return;
    }
    const mode = payload.mode === "slides" ? "slides" : "document";
    const entries = await loadEntries();
    const requested = typeof payload.theme === "string" && /^[A-Za-z0-9._-]+$/.test(payload.theme) ? payload.theme : undefined;
    const id =
      requested !== undefined && entries.some((entry) => entry.id === requested)
        ? requested
        : resolveSelection(entries, await readUiState());
    const entry = entries.find((item) => item.id === id);
    const css = entry === undefined ? undefined : await readThemeCss(entries, id);
    if (entry === undefined || css === undefined) {
      sendJson(response, 500, { ok: false, error: "no-theme", theme: id });
      return;
    }
    const title =
      typeof payload.title === "string" && payload.title.trim() !== "" ? payload.title.trim() : entry.title;
    const presentBase = typeof payload.base === "string" ? payload.base : undefined;
    rememberDocument({ markdown: payload.markdown, title, base: presentBase });
    // 客户端可以复用同一个 token 反复刷新内容：这样「全屏」链接在重渲染后
    // 地址不变，页签已开着的窗口也不会因为过期而 404。
    const reuse =
      typeof payload.token === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(payload.token) ? payload.token : undefined;
    const token = reuse ?? randomUUID();
    const now = Date.now();
    for (const [key, stored] of presentStore) {
      if (now - stored.at > PRESENT_TTL_MS) presentStore.delete(key);
    }
    if (reuse !== undefined) presentStore.delete(reuse);
    while (presentStore.size >= PRESENT_MAX_ENTRIES) {
      const oldest = presentStore.keys().next();
      if (oldest.done === true) break;
      presentStore.delete(oldest.value);
    }
    const presentMarkdown = await preRenderMermaidBlocks(payload.markdown);
    const presentIcons = parseIconTokens(presentMarkdown).length > 0
      ? (await resolveMarkdownIcons(presentMarkdown, { color: resolveIconColorFromCss(css, entry.tokens.accent || "#2563eb") })).htmlByToken
      : undefined;
    presentStore.set(token, {
      html: await inlineLocalImages(
        renderPresentDocument(entry, css, presentMarkdown, { title, mode, icons: presentIcons }),
        presentBase
      ),
      at: now,
    });
    sendJson(response, 200, {
      ok: true,
      token,
      mode,
      theme: id,
      url: `${ROUTE_BASE}/present?token=${encodeURIComponent(token)}`,
    });
  };

  const disposers: (() => void)[] = [];
  const mount = (routePath: string, handler: (request: IncomingMessage, response: ServerResponse) => Promise<void>): void => {
    disposers.push(
      ctx.webServer.register({
        kind: "exact",
        path: routePath,
        handler: async (request, response) => {
          try {
            await handler(request, response);
          } catch (e) {
            if (!response.headersSent) {
              sendJson(response, 500, { ok: false, error: e instanceof Error ? e.message : String(e) });
            } else {
              response.end();
            }
          }
        },
      })
    );
  };

  mount(`${ROUTE_BASE}/catalog`, catalogHandler);
  mount(`${ROUTE_BASE}/preview`, previewHandler);
  mount(`${ROUTE_BASE}/render`, renderHandler);
  mount(`${ROUTE_BASE}/export`, exportHandler);
  mount(`${ROUTE_BASE}/present`, presentHandler);
  mount(`${ROUTE_BASE}/selection`, selectionHandler);
  mount(`${ROUTE_BASE}/theme-import`, importHandler);
  mount(`${ROUTE_BASE}/theme-remove`, removeHandler);
  // 单段路径是主路由（宿主路由表对单段最稳），嵌套写法保留给早期客户端。
  mount(`${ROUTE_BASE}/themes/import`, importHandler);
  mount(`${ROUTE_BASE}/themes/remove`, removeHandler);

  return disposers;
}

/* ─────────────────────────── 斜杠命令 ─────────────────────────── */

const COMMAND_EXPORT_SPECS: Record<string, { format: ExportFormat; mode: ExportMode }> = {
  pdf: { format: "pdf", mode: "document" },
  docx: { format: "docx", mode: "document" },
  pptx: { format: "pptx", mode: "slides" },
  slides: { format: "pdf", mode: "slides" },
};

async function handleThemeCommand(themesDir: string, rawInput: string): Promise<DshCommandResult> {
  const arg = rawInput.trim();
  if (arg === "") {
    const entries = await loadThemeCatalog(themesDir);
    const current = resolveSelection(entries, await readUiState());
    return {
      kind: "error",
      text: `用法 / Usage: /theme <id> | /theme list | /theme import <url> [name]（当前 / current: ${current}）`,
    };
  }
  if (arg.toLowerCase() === "list") {
    const listed = await listAgentThemes({ themesDir });
    return { kind: "success", text: listed.message };
  }
  const importMatch = /^import(?:\s+([\s\S]*))?$/i.exec(arg);
  if (importMatch) {
    const rest = (importMatch[1] ?? "").trim();
    if (rest === "") {
      return { kind: "error", text: "用法 / Usage: /theme import <url> [name]" };
    }
    const [urlToken, nameToken] = rest.split(/\s+/);
    let target: URL;
    try {
      target = new URL(urlToken);
    } catch {
      return { kind: "error", text: `Import failed: invalid URL: ${urlToken}` };
    }
    if (target.protocol !== "http:" && target.protocol !== "https:") {
      return { kind: "error", text: `Import failed: only http(s) URLs are supported: ${target.href}` };
    }
    let css = "";
    try {
      const response = await fetch(target, {
        redirect: "follow",
        signal: AbortSignal.timeout(15000),
        headers: { accept: "text/css, text/plain;q=0.9, */*;q=0.1" },
      });
      if (!response.ok) {
        return { kind: "error", text: `Import failed: HTTP ${response.status} — ${target.href}` };
      }
      const text = await response.text();
      if (Buffer.byteLength(text, "utf8") > IMPORT_CSS_LIMIT) {
        return { kind: "error", text: "Import failed: 主题 CSS 超过 1 MB 上限 / Theme CSS exceeds the 1 MB limit" };
      }
      css = text;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      return { kind: "error", text: `Import failed: cannot download ${target.href}: ${message}` };
    }
    let fallbackName = path.basename(target.pathname).replace(/\.css$/i, "");
    try {
      fallbackName = decodeURIComponent(fallbackName);
    } catch {
      /* keep raw path segment when percent-encoding is malformed */
    }
    const outcome = await importThemeCss(themesDir, nameToken ?? fallbackName, css);
    if (outcome.status !== 200) {
      const body = outcome.body;
      const error = typeof body.error === "string" ? body.error : "import-failed";
      const hint = typeof body.hint === "string" ? body.hint : typeof body.message === "string" ? body.message : "";
      return { kind: "error", text: `Import failed (${error})${hint ? `: ${hint}` : ""}` };
    }
    const id = typeof outcome.body.theme === "string" ? outcome.body.theme : fallbackName;
    await writeUiState({ theme: id });
    const title = typeof outcome.body.title === "string" ? outcome.body.title : id;
    const warningCount = typeof outcome.body.warningCount === "number" ? outcome.body.warningCount : 0;
    const suffix = warningCount > 0 ? ` (${warningCount} warnings)` : "";
    return { kind: "success", text: `Imported and applied theme: ${id} — ${title}${suffix}` };
  }
  const applied = await applyAgentTheme(arg, { themesDir });
  return applied.ok
    ? { kind: "success", text: applied.message }
    : { kind: "error", text: applied.message };
}

async function handleExportCommand(themesDir: string, rawInput: string): Promise<DshCommandResult> {
  const tokens = rawInput.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const arg = tokens[0] ?? "";
  const requestedTagged = tokens.includes("--tagged");
  if (arg === "") {
    return { kind: "error", text: "用法 / Usage: /export <pdf|docx|pptx|slides> [--tagged]" };
  }
  const spec = COMMAND_EXPORT_SPECS[arg];
  if (spec === undefined) {
    return {
      kind: "error",
      text: `未知导出格式 / Unknown export format: ${arg}. 用法 / Usage: /export <pdf|docx|pptx|slides> [--tagged]`,
    };
  }
  const doc = latestDocument;
  if (doc === undefined || doc.markdown.trim() === "") {
    return {
      kind: "error",
      text: "当前没有可导出的文档：请先在右侧边栏用「ColaMD 主题」打开 Markdown 文档，再执行 /export。 / No document loaded yet: open a Markdown file with the ColaMD Theme renderer first.",
    };
  }
  const result = await exportAgentDocument({
    format: spec.format,
    mode: spec.mode,
    markdown: doc.markdown,
    title: doc.title !== "" ? doc.title : undefined,
    base: doc.base,
    tagged: requestedTagged && spec.format === "pdf",
    themesDir,
  });
  return result.ok
    ? { kind: "success", text: result.message }
    : { kind: "error", text: result.message };
}

/** 注册 `/theme` 与 `/export`；宿主没有 commands 服务时静默跳过。 */
function registerCommands(ctx: DshPluginContext): () => void {
  const service = optionalService<DshCommandsService>(ctx, "commands");
  if (service === undefined || typeof service.register !== "function") return () => {};
  const themesDir = themesDirFrom(import.meta.url);
  const definitions: DshCommandDefinition[] = [
    {
      name: "theme",
      description: "切换、列出或导入 ColaMD 主题 / Switch, list, or import ColaMD themes",
      input: { hint: "<id> | list | import <url> [name]" },
      handler: ({ rawInput }) => handleThemeCommand(themesDir, rawInput),
    },
    {
      name: "export",
      description: "导出当前文档 / Export the current document",
      input: { hint: "<pdf|docx|pptx|slides> [--tagged]" },
      handler: ({ rawInput }) => handleExportCommand(themesDir, rawInput),
    },
  ];
  const disposers: (() => void)[] = [];
  for (const definition of definitions) {
    try {
      const dispose = service.register(definition);
      if (typeof dispose === "function") disposers.push(dispose);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      ctx.logger?.warn?.(`[colamd-themes] command /${definition.name} unavailable: ${message}`);
      console.warn(`[colamd-themes] command /${definition.name} unavailable (host commands registry changed?): ${message}`);
    }
  }
  return () => {
    for (const dispose of disposers) {
      try {
        dispose();
      } catch {
        /* 已经卸载或宿主未提供 disposer */
      }
    }
  };
}

/* ─────────────────────────── 原生工具 ─────────────────────────── */

type ToolSchemaSpec = Record<string, unknown> & {
  type?: string;
  properties?: Record<string, ToolSchemaSpec>;
  items?: ToolSchemaSpec;
  required?: boolean | string[];
  enum?: unknown[];
  additionalProperties?: boolean;
};

interface DefineToolOptions {
  name: string;
  description: string;
  parameters: Record<string, ToolSchemaSpec>;
  output: {
    schema: ToolSchemaSpec;
    render(args: unknown, value: unknown): Array<{ type: "text"; text: string }>;
  };
  execute(args: any, exec: { signal?: AbortSignal }): Promise<unknown>;
}

type DefineToolFn = (options: DefineToolOptions) => unknown;

/** Compile author-style parameter specs (`required: true` per property) into JSON Schema. */
function compileParameterSchema(spec: Record<string, ToolSchemaSpec> = {}): ToolSchemaSpec {
  const properties: Record<string, ToolSchemaSpec> = {};
  const required: string[] = [];
  for (const [key, raw] of Object.entries(spec)) {
    const { required: isRequired, ...node } = raw;
    properties[key] = compileValueSchema(node);
    if (isRequired === true) required.push(key);
  }
  return {
    type: "object",
    properties,
    ...(required.length > 0 ? { required } : {}),
  };
}

function compileValueSchema(spec: ToolSchemaSpec): ToolSchemaSpec {
  const node: ToolSchemaSpec = {};
  for (const [key, value] of Object.entries(spec)) {
    if (key === "required" || key === "properties") continue;
    if (key === "items" && typeof value === "object" && value !== null) {
      node.items = compileValueSchema(value as ToolSchemaSpec);
      continue;
    }
    node[key] = value;
  }
  if (spec.type === "object") {
    const compiled = compileParameterSchema((spec.properties ?? {}) as Record<string, ToolSchemaSpec>);
    node.properties = compiled.properties;
    if (Array.isArray(compiled.required)) node.required = compiled.required;
    if (spec.additionalProperties === undefined) node.additionalProperties = false;
  }
  return node;
}

function validateSchemaValue(schema: ToolSchemaSpec, value: unknown, at: string): string[] {
  const errors: string[] = [];
  if (schema.type === "string" && typeof value !== "string") return [`${at} must be a string`];
  if (schema.type === "number" && (typeof value !== "number" || Number.isNaN(value))) {
    return [`${at} must be a number`];
  }
  if (schema.type === "boolean" && typeof value !== "boolean") return [`${at} must be a boolean`];
  if (schema.type === "array") {
    if (!Array.isArray(value)) return [`${at} must be an array`];
    if (schema.items !== undefined) {
      value.forEach((item, index) => {
        errors.push(...validateSchemaValue(schema.items as ToolSchemaSpec, item, `${at}[${index}]`));
      });
    }
  }
  if (schema.type === "object") {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      return [`${at} must be an object`];
    }
    const obj = value as Record<string, unknown>;
    const required = Array.isArray(schema.required) ? (schema.required as string[]) : [];
    for (const key of required) {
      if (obj[key] === undefined) errors.push(`${at}.${key} is required`);
    }
    const props = (schema.properties ?? {}) as Record<string, ToolSchemaSpec>;
    for (const [key, propSchema] of Object.entries(props)) {
      if (obj[key] !== undefined) {
        errors.push(...validateSchemaValue(propSchema, obj[key], `${at}.${key}`));
      }
    }
  }
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
    errors.push(`${at} must be one of ${schema.enum.join(", ")}`);
  }
  return errors;
}

/** Local equivalent used when `@deepseek-ai/dsh-tools` is not resolvable from the plugin install. */
function fallbackDefineTool(options: DefineToolOptions): unknown {
  const parameters = compileParameterSchema(options.parameters);
  const outputSchema = compileValueSchema(options.output.schema);
  return {
    name: options.name,
    description: options.description,
    parameters,
    output: { schema: outputSchema, render: options.output.render },
    execute: async (args: unknown, exec: { signal?: AbortSignal }) => {
      const errors = validateSchemaValue(parameters, args ?? {}, "arguments");
      if (errors.length > 0) throw new Error(`invalid tool arguments: ${errors.join("; ")}`);
      return options.execute(args, exec);
    },
  };
}

async function resolveDefineTool(): Promise<DefineToolFn> {
  try {
    const mod = (await import("@deepseek-ai/dsh-tools")) as { defineTool?: DefineToolFn };
    if (typeof mod.defineTool === "function") return mod.defineTool;
  } catch {
    /* profile installs resolve host packages differently; use the local compiler */
  }
  return fallbackDefineTool;
}

function buildNativeToolDefinitions(defineTool: DefineToolFn, themesDir: string): unknown[] {
  const renderMessage = (_args: unknown, value: unknown): Array<{ type: "text"; text: string }> => [
    { type: "text", text: String((value as { message?: unknown }).message ?? "") },
  ];

  const listTool = defineTool({
    name: "list_themes",
    description: "List ColaMD themes (id, title, tone, group) and the current selection.",
    parameters: {
      themesDir: {
        type: "string",
        description: "Optional themes directory override; defaults to the bundled catalog.",
      },
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          ok: { type: "boolean", required: true },
          count: { type: "number", required: true },
          selected: { type: "string", required: true },
          themes: {
            type: "array",
            required: true,
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                id: { type: "string", required: true },
                title: { type: "string", required: true },
                tone: { type: "string", required: true },
                group: { type: "string", required: true },
              },
            },
          },
          message: { type: "string", required: true },
        },
      },
      render: renderMessage,
    },
    execute: async (args: { themesDir?: string }) => {
      const dir =
        typeof args.themesDir === "string" && args.themesDir.trim() !== ""
          ? path.resolve(args.themesDir.trim())
          : themesDir;
      const listed = await listAgentThemes({ themesDir: dir });
      return {
        ok: true,
        count: listed.count,
        selected: listed.selected,
        themes: listed.themes,
        message: listed.message,
      };
    },
  });

  const applyTool = defineTool({
    name: "apply_theme",
    description: "Switch the current ColaMD theme by id and persist the selection.",
    parameters: {
      id: { type: "string", required: true, description: "Theme id from list_themes." },
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          ok: { type: "boolean", required: true },
          id: { type: "string", required: true },
          title: { type: "string" },
          tone: { type: "string" },
          group: { type: "string" },
          message: { type: "string", required: true },
        },
      },
      render: renderMessage,
    },
    execute: async (args: { id: string }) => {
      const applied = await applyAgentTheme(args.id, { themesDir });
      return {
        ok: applied.ok,
        id: applied.id,
        title: applied.title ?? "",
        tone: applied.tone ?? "",
        group: applied.group ?? "",
        message: applied.message,
      };
    },
  });

  const exportTool = defineTool({
    name: "export_document",
    description:
      "Export Markdown to PDF, DOCX, or PPTX with the current ColaMD theme and return the output file path.",
    parameters: {
      format: {
        type: "string",
        enum: ["pdf", "docx", "pptx"],
        required: true,
        description: "Output format: pdf, docx, or pptx.",
      },
      mode: {
        type: "string",
        enum: ["document", "slides"],
        description: "Layout mode. Defaults to document; pptx defaults to slides.",
      },
      markdown: { type: "string", required: true, description: "Markdown source to export." },
      title: { type: "string", description: "Optional document title." },
      tagged: {
        type: "boolean",
        description: "For PDF output: produce a tagged (accessible) PDF with structure tags.",
      },
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          ok: { type: "boolean", required: true },
          format: { type: "string", required: true },
          mode: { type: "string", required: true },
          theme: { type: "string", required: true },
          title: { type: "string", required: true },
          filename: { type: "string", required: true },
          path: { type: "string", required: true },
          message: { type: "string", required: true },
        },
      },
      render: renderMessage,
    },
    execute: async (args: { format: ExportFormat; mode?: ExportMode; markdown: string; title?: string; tagged?: boolean }) => {
      const exported = await exportAgentDocument({
        format: args.format,
        mode: args.mode,
        markdown: args.markdown,
        title: args.title,
        tagged: args.tagged === true,
        themesDir,
      });
      return {
        ok: exported.ok,
        format: exported.format,
        mode: exported.mode,
        theme: exported.theme,
        title: exported.title,
        filename: exported.filename,
        path: exported.path,
        message: exported.message,
      };
    },
  });

  return [listTool, applyTool, exportTool];
}

/** 注册 `list_themes` / `apply_theme` / `export_document`；宿主没有 tools 服务时静默跳过。 */
async function registerTools(ctx: DshPluginContext): Promise<() => void> {
  const service = optionalService<DshToolsService>(ctx, "tools");
  if (service === undefined || typeof service.register !== "function") return () => {};
  const themesDir = themesDirFrom(import.meta.url);
  const disposers: (() => void)[] = [];
  let definitions: unknown[];
  try {
    const defineTool = await resolveDefineTool();
    definitions = buildNativeToolDefinitions(defineTool, themesDir);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    ctx.logger?.warn?.(`[colamd-themes] native tools unavailable: ${message}`);
    console.warn(`[colamd-themes] native tools unavailable (host tools registry changed?): ${message}`);
    return () => {};
  }
  for (const definition of definitions) {
    const label =
      typeof definition === "object" && definition !== null && typeof (definition as { name?: unknown }).name === "string"
        ? (definition as { name: string }).name
        : "unknown";
    try {
      const dispose = service.register(definition);
      if (typeof dispose === "function") disposers.push(dispose);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      ctx.logger?.warn?.(`[colamd-themes] tool ${label} unavailable: ${message}`);
      console.warn(`[colamd-themes] tool ${label} unavailable (host tools registry changed?): ${message}`);
    }
  }
  return () => {
    for (const dispose of disposers) {
      try {
        dispose();
      } catch {
        /* 已经卸载或宿主未提供 disposer */
      }
    }
  };
}

/** 挂载 HTTP 接口；失败只告警，不影响 skill 注册。 */
function registerRoutes(ctx: DshPluginContext): () => void {
  try {
    const disposers = createRoutes(ctx);
    return () => {
      for (const dispose of disposers) {
        try {
          dispose();
        } catch {
          /* 已经卸载或宿主未提供 disposer */
        }
      }
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    ctx.logger?.warn?.(`[colamd-themes] UI routes unavailable: ${message}`);
    console.warn(`[colamd-themes] UI routes unavailable (host webServer changed?): ${message}`);
    return () => {};
  }
}

/** Compose the plugin: bundled skill provider + theme picker/preview routes. */
async function apply(ctx: DshPluginContext): Promise<() => void> {
  // Fault tolerance across DSH runtime upgrades: if the host's skills service
  // shape ever drifts (renamed registerProvider, changed inject contract),
  // degrade to a warning instead of crashing profile composition — the CLI
  // bins keep working regardless, and a later runtime can re-register.
  try {
    const skillRoot = fileURLToPath(new URL("../skills/colamd-themes", import.meta.url));
    registerSkill(ctx, skillRoot, await bundledSkillRank());
  } catch (e) {
    console.warn(
      `[colamd-themes] bundled skill registration failed (runtime may have changed its skills service): ` +
      `${e instanceof Error ? e.message : String(e)}`
    );
  }

  const disposeRoutes = registerRoutes(ctx);
  let disposeCommands: () => void = () => {};
  try {
    disposeCommands = registerCommands(ctx);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    ctx.logger?.warn?.(`[colamd-themes] slash commands unavailable: ${message}`);
    console.warn(`[colamd-themes] slash commands unavailable (host commands registry changed?): ${message}`);
  }
  let disposeTools: () => void = () => {};
  try {
    disposeTools = await registerTools(ctx);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    ctx.logger?.warn?.(`[colamd-themes] native tools unavailable: ${message}`);
    console.warn(`[colamd-themes] native tools unavailable (host tools registry changed?): ${message}`);
  }
  return () => {
    disposeRoutes();
    disposeCommands();
    disposeTools();
  };
}

export { apply, inject, name };
