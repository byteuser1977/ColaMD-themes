/**
 * Puppeteer-based rendering engine for ColaMD HTML/PDF export.
 *
 * Uses the @bytechain.cn/colamd 2.x library build (dist/lib/colamd-renderer.js +
 * colamd.css, requires ≥2.7.8-rc.2) to create a headless editor, apply themes,
 * render mermaid/math, and export standalone HTML or PDF. Theme CSS targets the
 * ColaMD 2.8.5 contract (machine-readable as themes/contract.json in the
 * npm package) and is consumed directly as `:root` declarations.
 *
 * Architecture:
 *   Local HTTP server (serves renderer.js + page HTML)
 *     → Puppeteer page (same-origin, no CORS)
 *       → createColaMDEditor()
 *       → applyTheme() + setMarkdown() + ensureAllPluginsRendered()
 *       → buildExportHTML({ title }) / page.pdf()
 */

import puppeteer, { type Browser, type Page } from "puppeteer";
import { createServer, type Server } from "node:http";
import { readFileSync, existsSync, createReadStream } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { formatColamdCompat, getColamdCompat, MIN_RENDERER_VERSION, REQUIRED_RENDERER_API, REQUIRED_SLIDES_API, SLIDES_EXPORT_MIN_VERSION, SUPPORTED_CONTRACT } from "./compat.js";
import { resolveDocxTheme, pdfLineHeightCss } from "./docx-theme.js";
import type { IconResolveOptions } from "./iconify.js";

/**
 * Compatibility shims for the 2.8.4+ published lib entry. The app renderer
 * centers every slide sheet with a per-page `::before` spacer and zeroes the
 * section page-start safety padding, but the published `dist/lib` bundle still
 * only spaces cover/closing and keeps the generic section padding. Keep the
 * CLI on the 2.8.4+ paper model by installing those missing pieces here.
 */
const SLIDE_PRINT_BASE_STYLE_ID = "colamd-themes-slide-print-base";
const SLIDE_CENTER_SHIM_STYLE_ID = "colamd-themes-slide-center";
const SLIDE_PAGE_HEIGHT_PX = 1080;
const SLIDE_PAGE_SAFETY_PX = 4;

// ── Types ──

/** Input for rendering a markdown document. */
export interface RenderInput {
  /** Markdown content string */
  markdown: string;
  /** Theme name: built-in (light/dark/elegant/newsprint) or "custom:<name>" */
  themeName?: string;
  /** Custom CSS content (used with "custom:<name>" themes) */
  customCSS?: string;
  /** Document title for the HTML <title> */
  title?: string;
  /**
   * Trim exported-artifact bloat to save tokens when an AI agent reads the
   * output back. When `true` (default), any `@font-face` blocks that embed
   * base64 math fonts (KaTeX) are stripped from the exported HTML unless the
   * source markdown actually contains a math expression. Without math, losing
   * the inlined fonts only costs a fallback to the system font while shrinking
   * a typical export from ~1.5 MB to ~57 KB. Pass `optimize: false` to always
   * keep the full inlined-font artifact (e.g. for formula-heavy documents whose
   * math must render remotely after export).
   */
  optimize?: boolean;
  /**
   * Render as a slide deck: keep `--slide-*` theme tokens and, for
   * `exportSlidesPDF()`, lay the editor out on 16:9 sheets. Ignored by the
   * document `render()` / `exportPDF()` paths.
   */
  slides?: boolean;
  /** Iconify (`:icon-<collection>:<name>:`) cache / offline options. */
  iconOptions?: IconResolveOptions;
}

/** Result of a render operation. */
export interface RenderResult {
  /** Complete standalone HTML document */
  html: string;
}

// ── Export-artifact size optimization ──

/**
 * Heuristic: does the source markdown contain inline/block math that relies on
 * the inlined KaTeX fonts? Only unambiguous math markers count so ordinary
 * prose is not penalized: `$$..$$` or a *balanced* pair of `$` for inline math,
 * `\(..\)` / `\[..\]`, and latex `\begin{..}` environments. A lone `$` used for
 * money/units (e.g. `$1.5M`) is deliberately ignored.
 */
function markdownHasMath(markdown: string): boolean {
  // Latex environments and explicit macros.
  if (/\\begin\{[A-Za-z]+\}/.test(markdown)) return true;
  // Display math `$$...$$` (unescaped).
  if (/(^|[^\\])\$\$/.test(markdown)) return true;
  // Escaped inline math `\(...\)` or `\[...\]`.
  if (/\\[\(\[]/.test(markdown)) return true;
  // Balanced inline `$...$`: an even count of unescaped `$` is a strong signal
  // (open+close). Price mentions like `$12`/`$1.5M` stay odd and are excluded.
  const matches = markdown.match(/(^|[^\\])\$/g) ?? [];
  return matches.length >= 2 && matches.length % 2 === 0;
}

/**
 * Strip the inlined base64 KaTeX math fonts from an exported HTML document.
 *
 * Only blocks that are both `data:`-inlined **and** declare a KaTeX family are
 * removed: the export artifact also serializes the theme's own `@font-face`
 * rules (the platform collects `document.styleSheets`), and deleting those
 * silently drops the theme's fonts from every HTML/PDF export.
 */
function stripMathFonts(html: string): string {
  return html.replace(/@font-face\s*\{[^}]*\}\s*/g, (block) => {
    if (!/data:/i.test(block)) return block;
    if (!/font-family\s*:\s*["']?KaTeX_/i.test(block)) return block;
    return "";
  });
}

/**
 * Strip `--slide-*` declarations from custom theme CSS before handing it to
 * the export pipeline. The export artifact is a semantic `.colamd-document`
 * (no cm-md-page/slide classes), so slide tokens are inert there — but the
 * platform's style collector (≤2.7.12) serializes the injected `:root` rule
 * verbatim and would leak them into every export. Line-based removal matches
 * the generator's one-token-per-line emission.
 */
/**
 * Escape `</style` in theme CSS handed to the platform. The export artifact
 * serializes the document stylesheets into a `<style>` block, so a theme
 * carrying `</style><script>` would otherwise break out of that block.
 */
function escapeStyleClose(css: string): string {
  return css.replace(/<\/style/gi, "<\\/style");
}

function stripSlideTokenDeclarations(css: string): string {
  if (!css.includes("--slide-")) return css;
  return css
    .split("\n")
    .filter((line) => !/^\s*--slide-[\w-]+\s*:/.test(line))
    .join("\n");
}

/**
 * Build the final export artifact: apply the token-saving optimization when
 * requested (default on) and the source has no math that needs remote fonts.
 */
function optimizeExportHtml(html: string, markdown: string, optimize: boolean): string {
  if (optimize && !markdownHasMath(markdown)) {
    return stripMathFonts(html);
  }
  return html;
}

/**
 * Slide paper — the platform (≥2.8.0) exports on a 20×11.25in sheet whose
 * design space is 1920×1080 CSS px (96dpi → 1440×810pt in the PDF). The same
 * `enterSlidesPrintLayout()` call pins the slide tokens to that design space,
 * lays the editor out flat, breaks pages, and — for pages that would overflow
 * the sheet — scales the whole page back to one sheet via `zoom`. The CLI no
 * longer applies any font-size fitting of its own: em-based theme tokens and
 * heading rules would fight it, and the platform's zoom pass is measured on
 * the real paper.
 */

/**
 * Fallback chunk size for decks whose tail CM6 trims in a single print-layout
 * pass. A pass renders at most as many pages as the reading-layout height map
 * lets it; pages past that never reach the DOM and lose their sheet breaks
 * (PDF-03). Six pages per pass stays inside the reliably-rendered range on
 * every theme measured (8 pages already overflowed back to 7 sheets).
 */
const SLIDES_FALLBACK_CHUNK_PAGES = 6;

/** PDF export options. */
export interface PDFExportOptions {
  /** Page format */
  format?: "A4" | "Letter" | "A3";
  /** Print background colors/images */
  printBackground?: boolean;
  /** Page margins */
  margin?: { top?: string; right?: string; bottom?: string; left?: string };
  /**
   * Produce a tagged (accessible / PDF/UA-oriented) PDF: Chromium prints its
   * semantic structure tree, then pdf-lib normalizes /MarkInfo, /Lang,
   * /ViewerPreferences and injects a fallback tree when tagging is absent.
   * Off by default — untagged exports stay byte-for-byte on the legacy path.
   */
  tagged?: boolean;
}

// ── File resolution ──

/** Locate the ColaMD renderer ESM bundle in node_modules. */
function findRendererPath(): string {
  const moduleDir = fileURLToPath(new URL("../node_modules/@bytechain.cn/colamd/dist/lib", import.meta.url));
  const candidates = [
    resolve(moduleDir, "colamd-renderer.js"),
    resolve(process.cwd(), "node_modules/@bytechain.cn/colamd/dist/lib/colamd-renderer.js"),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  // Detect a 2.x distribution without the library entry (e.g. the 2.7.7 app
  // package, or a desktop-only build): give an actionable error.
  for (const base of candidates.map((p) => resolve(p, "../../.."))) {
    const pkgJson = join(base, "package.json");
    if (existsSync(pkgJson)) {
      try {
        const version = JSON.parse(readFileSync(pkgJson, "utf-8")).version as string;
        if (version.startsWith("2.")) {
          throw new Error(
            `@bytechain.cn/colamd ${version} 不含 colamd-renderer.js 库入口（2.7.8 起恢复提供）。` +
            `请升级: npm install @bytechain.cn/colamd@^${MIN_RENDERER_VERSION}`
          );
        }
      } catch (e) {
        if (e instanceof Error && e.message.includes("库入口")) throw e;
      }
    }
  }
  throw new Error(
    "Cannot find @bytechain.cn/colamd renderer. " +
    `Install it: npm install @bytechain.cn/colamd@^${MIN_RENDERER_VERSION}`
  );
}

// ── Local HTTP server ──

const SHELL_HTML = `<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<link rel="stylesheet" href="/colamd.css">
<style>html,body{margin:0;padding:0}
#editor-region{width:100%;height:100vh}
#editor{width:100%;min-height:100vh}</style>
<script>
// Slide-export full-render support. Chrome-headless-shell fires no print
// media events, so CodeMirror keeps only its current viewport in the DOM and
// the platform's whole-document render switch lives on a private EditorView
// field. Reach the view through the content DOM: CM6 stamps its Tile tree
// onto the editor DOM (el.cmTile), and the tile's root.view is the
// EditorView — which is all we need to pin that switch.
window.__getView = function () {
  try {
    var el = document.querySelector('#editor .cm-content');
    var tile = el && el.cmTile;
    var view = tile && tile.root && tile.root.view;
    return view && view.viewState && typeof view.viewState.printing === 'boolean' ? view : null;
  } catch (e) { return null; }
};
</script>
</head><body><div id="editor-region"><div id="editor"></div></div></body></html>`;

interface LocalServer {
  port: number;
  close(): Promise<void>;
}

function startLocalServer(rendererPath: string): Promise<LocalServer> {
  const cssPath = join(dirname(rendererPath), "colamd.css");
  return new Promise((resolveStart, reject) => {
    const server: Server = createServer((req, res) => {
      if (req.url === "/" || req.url === "/index.html") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(SHELL_HTML);
      } else if (req.url === "/colamd-renderer.js") {
        res.writeHead(200, { "Content-Type": "application/javascript; charset=utf-8" });
        createReadStream(rendererPath).pipe(res);
      } else if (req.url === "/colamd.css") {
        res.writeHead(200, { "Content-Type": "text/css; charset=utf-8" });
        createReadStream(cssPath).pipe(res);
      } else {
        res.writeHead(404);
        res.end();
      }
    });

    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      resolveStart({
        port,
        close: () =>
          new Promise((resolveClose) => server.close(() => resolveClose())),
      });
    });

    server.on("error", reject);
  });
}

// ── Renderer ──

export class ColamdRenderer {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private server: LocalServer | null = null;
  private ready = false;

  /** Launch Puppeteer and prepare the editor page. */
  async init(): Promise<void> {
    if (this.browser) return;
    try {
      await this.initOnce();
    } catch (error) {
      // 失败必须整体收尾：server / browser 残留会让下一次 init 因 `if (this.browser)`
      // 早退（留下 page 为 null 的空转），或重新起 server 把前一个泄漏掉。
      await this.close().catch(() => {});
      throw error;
    }
  }

  private async initOnce(): Promise<void> {
    // Start local HTTP server for the renderer bundle
    const rendererPath = findRendererPath();
    this.server = await startLocalServer(rendererPath);
    const origin = `http://127.0.0.1:${this.server.port}`;

    // Launch Puppeteer (use "shell" mode — chrome-headless-shell binary is more
    // stable on this Windows environment than the full Chrome --headless=new mode)
    this.browser = await puppeteer.launch({
      headless: "shell",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
    this.page = await this.browser.newPage();
    // Match the slide design space (1920×1080 CSS px = 20×11.25in @96dpi) so
    // the slide print layout measures the same viewport its tokens assume:
    // the paper is a 1920×1080 design space and any theme token left in vw/vh
    // resolves identically on screen and on the sheet.
    await this.page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });

    // Navigate to shell page (same origin as renderer script)
    await this.page.goto(`${origin}/`, { waitUntil: "domcontentloaded" });

    // Load the ColaMD renderer as ESM (same-origin, no CORS)
    await this.page.addScriptTag({
      type: "module",
      content: `
        import { createColaMDEditor } from '${origin}/colamd-renderer.js';
        window.__colamdReady = createColaMDEditor({
          rootId: 'editor',
          editable: false
        }).then(handle => {
          window.__colamdHandle = handle;
          return true;
        }).catch(err => {
          window.__colamdError = err.message;
          return false;
        });
      `,
    });

    // Wait for the editor to initialize
    await this.page.waitForFunction(
      () => (window as any).__colamdHandle || (window as any).__colamdError,
      { timeout: 30000 }
    );

    const error = await this.page.evaluate(() => (window as any).__colamdError);
    if (error) throw new Error(`Editor init failed: ${error}`);

    // Capability probe: verify the editor handle exposes the API surface the
    // export pipeline calls, so future platform API drift produces an
    // actionable error (with the installed version) instead of an
    // "undefined is not a function" mid-render.
    const missingApi = await this.page.evaluate(
      (methods: string[]) => {
        const handle = (window as any).__colamdHandle;
        if (!handle || typeof handle !== "object") return methods;
        return methods.filter((m) => typeof handle[m] !== "function");
      },
      [...REQUIRED_RENDERER_API]
    );
    if (missingApi.length > 0) {
      const { version } = getColamdCompat();
      throw new Error(
        `Renderer API 不兼容：@bytechain.cn/colamd ${version ?? "(未知版本)"} 缺少导出管线所需的方法 ` +
        `[${missingApi.join(", ")}]。平台可能已升级 API，` +
        `请安装经核验的版本: npm install @bytechain.cn/colamd@^${SUPPORTED_CONTRACT}`
      );
    }

    // Contract drift warning — non-fatal: the platform still renders, but our
    // :root variables may no longer be fully consumed.
    const compat = getColamdCompat();
    if (compat.status === "drift") {
      console.warn(`[colamd-themes] 平台契约漂移: ${formatColamdCompat(compat)}`);
      console.warn(`[colamd-themes] 导出仍将继续；如配色异常请核对平台 changelog 或安装 @bytechain.cn/colamd@^${SUPPORTED_CONTRACT}`);
    }

    this.ready = true;
  }

  /**
   * Apply theme, load markdown and wait for async plugins.
   * Shared by the document and slide export paths.
   */
  private async prepare(input: RenderInput, options: { keepSlideTokens?: boolean } = {}): Promise<Page> {
    if (!this.ready || !this.page) await this.init();
    const page = this.page!;

    // Iconify icons: resolve all tokens up front (throws before any PDF/HTML is
    // produced on offline cache miss or network failure). Color is resolved
    // from the theme's computed `--slide-icon-color` (fallback `--link-color`)
    // and baked into each SVG so inline `<img>` renders with theme colors.
    let markdownToLoad = input.markdown;
    let iconCss = "";
    const { parseIconTokens } = await import("./slides-markdown.js");
    if (parseIconTokens(input.markdown).length > 0) {
      const iconColor = (await page.evaluate(() => {
        const rootStyle = getComputedStyle(document.documentElement);
        const bodyStyle = getComputedStyle(document.body);
        const read = (name: string) => (rootStyle.getPropertyValue(name) || bodyStyle.getPropertyValue(name)).trim();
        return read("--slide-icon-color") || read("--link-color") || bodyStyle.color;
      })) as string;
      const { inlineIconTokensInMarkdown, ICON_BASE_CSS } = await import("./iconify.js");
      const inlined = await inlineIconTokensInMarkdown(input.markdown, {
        ...input.iconOptions,
        color: iconColor,
      });
      markdownToLoad = inlined.markdown;
      iconCss = `\n${ICON_BASE_CSS}\n`;
    }

    // Apply theme — the 2.x renderer consumes :root contract CSS directly.
    // Document export strips slide tokens: the semantic export DOM can't
    // consume them and the platform collector would leak them. Slide export
    // keeps them so --slide-* styling actually applies to the deck.
    if (input.themeName) {
      const baseCss = options.keepSlideTokens
        ? input.customCSS || ""
        : stripSlideTokenDeclarations(input.customCSS || "");
      const css = escapeStyleClose(baseCss + iconCss);
      await page.evaluate(
        (name: string, customCSS: string | undefined) => {
          (window as any).__colamdHandle.applyTheme(name, customCSS || undefined);
        },
        input.themeName,
        css
      );
    }

    // Set markdown content
    await page.evaluate((md: string) => {
      (window as any).__colamdHandle.setMarkdown(md);
    }, markdownToLoad);

    // Wait for all plugins (mermaid, math) to finish rendering
    await page.evaluate(async () => {
      await (window as any).__colamdHandle.ensureAllPluginsRendered();
    });

    // Additional settle time for complex diagrams
    await new Promise((r) => setTimeout(r, 500));
    return page;
  }

  /**
   * Mirror the 2.8.4+ app stylesheet's print-only section rule. The published
   * lib CSS still leaves the generic page-start safety padding on section
   * pages, which would be measured as content before the centering spacer is
   * added. Install this before `enterSlidesPrintLayout()` so the platform's
   * own zoom measurement matches 2.8.4+.
   */
  private async installSlidePrintBaseCSS(): Promise<void> {
    if (!this.page) return;
    await this.page.evaluate((styleId: string) => {
      document.getElementById(styleId)?.remove();
      const style = document.createElement("style");
      style.id = styleId;
      style.textContent =
        "body.slides-printing #editor .cm-md-slide-section.cm-md-page-start { padding-top: 0 !important; }";
      document.head.appendChild(style);
    }, SLIDE_PRINT_BASE_STYLE_ID);
  }

  /**
   * Mirror the 2.8.4+ app bundle's per-page centering spacer. Measure after
   * `enterSlidesPrintLayout()` with the platform's formula — target paper
   * height minus its safety margin, half of the remaining space — and leave
   * pages the platform already spaced (cover / closing) untouched.
   */
  private async applySlidePageCentering(): Promise<void> {
    if (!this.page) return;
    await this.page.evaluate(
      (styleId: string, pageHeight: number, safety: number) => {
        document.getElementById(styleId)?.remove();
        const root = document.querySelector("#editor .cm-content");
        if (!root) return;

        const pagePattern = /(?:^|\s)cm-md-page-(\d+)(?:\s|$)/;
        const pageNumbers = new Set<number>();
        for (const el of Array.from(root.children)) {
          const match = pagePattern.exec(el.className);
          if (match) pageNumbers.add(Number(match[1]));
        }

        const target = pageHeight - safety;
        const rules: string[] = [];

        for (const pageNumber of pageNumbers) {
          const first = root.querySelector(`.cm-md-page-${pageNumber}.cm-md-page-start`);
          if (!first) continue;
          const lines = Array.from(root.children).filter(
            (el) =>
              el.classList.contains(`cm-md-page-${pageNumber}`) &&
              !el.classList.contains("cm-md-hr")
          );
          const last = lines[lines.length - 1];
          if (!last) continue;

          // Pages the platform already spaced would count that spacer as
          // content if measured again; keep the platform's value.
          const before = getComputedStyle(first, "::before");
          if (
            before.content !== "none" &&
            before.content !== "normal" &&
            before.display !== "none"
          ) {
            continue;
          }

          const marginTop = parseFloat(getComputedStyle(first).marginTop);
          const used =
            last.getBoundingClientRect().bottom -
            first.getBoundingClientRect().top +
            (Number.isFinite(marginTop) ? marginTop : 0);
          const spacer = Math.max(0, Math.floor((target - used) / 2));
          if (spacer <= 0) continue;
          const zoom = parseFloat((getComputedStyle(first) as any).zoom);
          const cssHeight = zoom > 0 && zoom < 1 ? spacer / zoom : spacer;
          rules.push(
            `body.slides-printing #editor .cm-content > .cm-md-page-${pageNumber}.cm-md-page-start::before { content: ''; display: block; height: ${cssHeight}px; }`
          );
        }

        if (rules.length === 0) return;
        const style = document.createElement("style");
        style.id = styleId;
        style.textContent = rules.join("\n");
        document.head.appendChild(style);
      },
      SLIDE_CENTER_SHIM_STYLE_ID,
      SLIDE_PAGE_HEIGHT_PX,
      SLIDE_PAGE_SAFETY_PX
    );
  }

  /** Remove the slide-print compatibility styles before leaving/retrying layout. */
  private async clearSlidePrintOverrides(): Promise<void> {
    if (!this.page) return;
    await this.page
      .evaluate((styleIds: string[]) => {
        for (const styleId of styleIds) document.getElementById(styleId)?.remove();
      }, [SLIDE_CENTER_SHIM_STYLE_ID, SLIDE_PRINT_BASE_STYLE_ID])
      .catch(() => {});
  }

  /**
   * Render markdown to a standalone HTML document.
   */
  async render(input: RenderInput): Promise<RenderResult> {
    const page = await this.prepare(input);

    // Build export HTML (2.x API: title goes through the options object)
    const html = await page.evaluate((title: string | undefined) => {
      return (window as any).__colamdHandle.buildExportHTML({ title });
    }, input.title);

    // The platform's print stylesheet hides `body > :not(#editor-region)` (it
    // targets the live app shell). Our standalone export puts the document in
    // `<article class="colamd-document">` directly under <body>, so give it an
    // id and override with matching specificity — without it the exported HTML
    // and PDF print blank. Both replacements are asserted: a platform markup
    // change must fail loudly instead of silently producing a blank artifact.
    const withExportId = html.replace(
      /<article\s+class="([^"]*colamd-document[^"]*)"/,
      '<article id="colamd-export-document" class="$1"'
    );
    if (withExportId === html) {
      throw new Error(
        '导出 HTML 结构与预期不符：未找到 <article class="…colamd-document…">，拒绝产出空白导出（平台可能已升级）'
      );
    }
    const printableHtml = withExportId.replace(
      "</head>",
      '<style>@media print { body > #colamd-export-document { display: block !important; } }</style></head>'
    );
    if (printableHtml === withExportId) {
      throw new Error("导出 HTML 结构与预期不符：未找到 </head>，拒绝产出空白导出（平台可能已升级）");
    }

    // Token-saving optimization: for documents without math, drop the inlined
    // base64 KaTeX fonts so agent-side reads of the artifact no longer drag
    // ~1.5 MB (~400k tokens) of unused font data into the model context.
    // Opt out with `optimize: false` when the full-font artifact is required.
    const optimizedHtml = optimizeExportHtml(printableHtml, input.markdown, input.optimize ?? true);

    return { html: optimizedHtml };
  }

  /**
   * Render markdown and export as PDF.
   */
  async exportPDF(input: RenderInput, options: PDFExportOptions = {}): Promise<Buffer> {
    if (!this.ready || !this.page) await this.init();

    // First render to HTML
    const { html } = await this.render(input);

    // 行距与 Word 导出同一计算逻辑：按 resolveDocxTheme 的段落行高缇值写死磅值，
    // 覆盖上游 colamd.css 的固定 1.75/1.35/1.6 以及未走 .colamd-document 的编辑器行高规则。
    const leadingCss = escapeStyleClose(pdfLineHeightCss(resolveDocxTheme(input.customCSS ?? "")));
    const htmlWithLeading = html.replace(
      "</head>",
      `<style data-colamd-word-leading>\n${leadingCss}\n</style>\n</head>`
    );

    // Load the HTML in a fresh page for PDF generation
    const pdfPage = await this.browser!.newPage();
    try {
      await pdfPage.setContent(htmlWithLeading, { waitUntil: "load", timeout: 30000 });

      // NOTE: Do NOT use emulateMediaType("screen") here.
      // The CSS template includes comprehensive @media print rules (SECTION 6)
      // with !important declarations and print-color-adjust: exact for proper styling.
      // Using screen mode would prevent these print-specific styles from applying.

      const pdfBuffer = await pdfPage.pdf({
        format: options.format ?? "A4",
        printBackground: options.printBackground ?? true,
        // 文档 PDF 左右总留白对齐 A4 页边距 20mm：平台 colamd.css 的
        // .colamd-document 自带左右 24px（6.35mm）内边距，因此纸面再留 13.65mm。
        margin: options.margin ?? { top: "15mm", right: "13.65mm", bottom: "15mm", left: "13.65mm" },
        ...(options.tagged ? { tagged: true } : {}),
      });

      let result: Buffer = Buffer.from(pdfBuffer);
      if (options.tagged) {
        const { finalizeTaggedPdf } = await import("./tagged-pdf.js");
        result = (await finalizeTaggedPdf(result, { markdown: input.markdown, title: input.title })).buffer;
      }
      return result;
    } finally {
      // 批量导出复用同一个浏览器：页面不关会一直累积渲染进程与内存。
      await pdfPage.close().catch(() => {});
    }
  }

  /**
   * Render a slide deck markdown and export it as a 16:9 PDF.
   *
   * Unlike `exportPDF()` this does NOT go through the semantic export HTML —
   * it prints the live editor surface laid out as sheets by the platform's
   * slides print layout, so per-page chrome, hero centering and page breaks
   * come from the same code the app uses for File → Export Slides PDF.
   *
   * Requires a platform whose lib entry exposes the slides export API
   * (`enterSlidesPrintLayout` / `exitSlidesPrintLayout`).
   *
   * Decks normally export in one print-layout pass. Some themes make the
   * paper layout so tall that CM6's height map never covers the tail, and the
   * pages past the rendered range lose their sheet breaks (PDF-03); such a
   * deck is re-exported in `SLIDES_FALLBACK_CHUNK_PAGES`-sized chunks that are
   * merged afterwards. Print mode hides the page counter
   * (`body.slides-printing .slide-foot-num`), so chunked sheets keep correct
   * chrome; the `<!-- deck -->` block is re-attached to every chunk.
   */
  async exportSlidesPDF(input: RenderInput, options: { tagged?: boolean } = {}): Promise<Buffer> {
    const { countDeckPages, exportDeckChunks } = await import("./slides-markdown.js");
    const deckPageCount = countDeckPages(input.markdown);
    const single = await this.exportSlidesPDFOnce(input, options);
    if (single.domPages >= deckPageCount || deckPageCount <= SLIDES_FALLBACK_CHUNK_PAGES) {
      return single.buffer;
    }
    const chunks = exportDeckChunks(input.markdown, SLIDES_FALLBACK_CHUNK_PAGES);
    const buffers: Buffer[] = [];
    for (const chunk of chunks) {
      buffers.push((await this.exportSlidesPDFOnce({ ...input, markdown: chunk }, options)).buffer);
    }
    const { PDFDocument } = await import("pdf-lib");
    const merged = await PDFDocument.create();
    for (const buffer of buffers) {
      const doc = await PDFDocument.load(buffer);
      const pages = await merged.copyPages(doc, doc.getPageIndices());
      for (const page of pages) merged.addPage(page);
    }
    // useObjectStreams: false — keep object headers uncompressed so the raw
    // /MediaBox scan in check-pdf can verify the merged paper size (PDF-02).
    let result: Buffer = Buffer.from(await merged.save({ useObjectStreams: false }));
    if (options.tagged) {
      // 合并后的新 PDFDocument 不带原 chunk 的 /StructTreeRoot，重灌一次兜底结构树。
      const { finalizeTaggedPdf } = await import("./tagged-pdf.js");
      result = (await finalizeTaggedPdf(result, { markdown: input.markdown, title: input.title })).buffer;
    }
    return result;
  }

  /** Render one deck (or deck chunk) on a single print-layout pass. */
  private async exportSlidesPDFOnce(
    input: RenderInput,
    options: { tagged?: boolean } = {}
  ): Promise<{ buffer: Buffer; domPages: number }> {
    const page = await this.prepare(input, { keepSlideTokens: true });

    const missingApi = await page.evaluate(
      (methods: string[]) => {
        const handle = (window as any).__colamdHandle;
        if (!handle || typeof handle !== "object") return methods;
        return methods.filter((m) => typeof handle[m] !== "function");
      },
      [...REQUIRED_SLIDES_API]
    );
    if (missingApi.length > 0) {
      const { version } = getColamdCompat();
      throw new Error(
        `幻灯片导出 API 不兼容：@bytechain.cn/colamd ${version ?? "(未知版本)"} 缺少 ` +
        `[${missingApi.join(", ")}]。请安装 @bytechain.cn/colamd@^${SLIDES_EXPORT_MIN_VERSION}`
      );
    }

    // Full-render guarantee, part 1 — viewport: headless shells fire no print
    // media events, so CM6's whole-document render window can't be relied on;
    // once the print layout reflows, deferred rebuilds may never run and the
    // tail pages vanish from the DOM (PDF-03 page loss). Size the window to
    // the document instead: with a viewport as tall as the content, CM6's
    // visible range covers every page in normal mode, so the tail survives
    // any reflow.
    const docHeight = (await page.evaluate(() => {
      const editor = document.querySelector("#editor .cm-editor");
      return editor ? Math.ceil(editor.scrollHeight) : 0;
    })) as number;
    if (docHeight > 0) {
      await this.page!.setViewport({
        width: 1920,
        height: Math.min(docHeight + 2000, 65536),
        deviceScaleFactor: 1,
      });
      await new Promise((r) => setTimeout(r, 500));
    }

    // Full-render guarantee: headless shells fire no print media events, so
    // CM6 keeps only its current viewport in the DOM and the platform's
    // per-page measure pass would miss the tail (PDF-03 page loss). Reach the
    // EditorView through the shell's tile hook and pin its private printing
    // flag to true — the exact switch the platform's own renderWholeDocument
    // flips — so the whole document stays rendered until exit.
    await page.evaluate(() => {
      const view = (window as any).__getView?.();
      if (view) {
        view.viewState.printing = true;
        view.requestMeasure();
      }
    });
    await new Promise((r) => setTimeout(r, 300));

    // Must be in place before the platform measures the paper: 2.8.4+ zeroes
    // the section page-start padding, the published lib CSS does not.
    await this.installSlidePrintBaseCSS();

    try {
      const sheet = await page.evaluate(() => (window as any).__colamdHandle.enterSlidesPrintLayout());
      if (!sheet) {
        throw new Error(
          "这份文档没有幻灯片分页（`---`），无法按 deck 导出。先用 to-slides 生成 deck，或检查分页是否符合契约"
        );
      }

      // The paper layout re-scales every line, so CM6's first measure inside
      // enterSlidesPrintLayout runs against a stale height map and can keep only
      // a prefix of the flattened document — pages past that prefix never reach
      // the DOM and lose their sheet breaks (PDF-03 page loss). The flattened
      // document is ~1080px per sheet (a 12-page deck is ~13000px), so re-pin the
      // viewport to it before the measure retries below.
      const paperHeight = (await page.evaluate(() => {
        const root = document.querySelector("#editor .cm-content");
        return root ? Math.ceil(root.scrollHeight) : 0;
      })) as number;
      if (paperHeight > 1200) {
        await this.page!.setViewport({
          width: 1920,
          height: Math.min(paperHeight + 1200, 65536),
          deviceScaleFactor: 1,
        });
        await new Promise((r) => setTimeout(r, 600));
      }

      const { countDeckPages } = await import("./slides-markdown.js");
      const expectedPages = countDeckPages(input.markdown);
      const countDomPages = () => page.evaluate(() => {
        const root = document.querySelector("#editor .cm-content");
        if (!root) return 0;
        const pages = new Set();
        for (const el of Array.from(root.children)) {
          const m = /(?:^|\s)cm-md-page-(\d+)(?:\s|$)/.exec(el.className);
          if (m) pages.add(m[1]);
        }
        return pages.size;
      }) as Promise<number>;
      for (let attempt = 0; attempt < 3; attempt++) {
        if ((await countDomPages()) >= expectedPages) break;
        await page.evaluate(() => {
          const view = (window as any).__getView();
          if (view) {
            view.viewState.printing = true;
            view.measure();
          }
        });
        await new Promise((r) => setTimeout(r, 300));
        if ((await countDomPages()) >= expectedPages) break;
        await page.evaluate(() => (window as any).__colamdHandle.exitSlidesPrintLayout());
        const reentered = await page.evaluate(() => (window as any).__colamdHandle.enterSlidesPrintLayout());
        if (!reentered) {
          // 布局丢了还继续 page.pdf() 只会产出错误纸型/页数，PDF-03 报出误导性错误。
          throw new Error("重试期间无法重新进入幻灯片打印布局，已放弃导出");
        }
        await new Promise((r) => setTimeout(r, 300));
      }

      // The published 2.8.4+ lib still centers only cover/closing; supplement
      // the missing per-page spacers now that the final layout is settled.
      await this.applySlidePageCentering();

      const domPages = await countDomPages();
      // No CLI-side fitting: the platform's export layout already zooms each
      // overflowing page back onto one sheet (whole-page zoom, measured on
      // the paper), which is what keeps PDF-03 page parity true.
      const pdfBuffer = await page.pdf({
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: "0", right: "0", bottom: "0", left: "0" },
        ...(options.tagged ? { tagged: true } : {}),
      });
      let result: Buffer = Buffer.from(pdfBuffer);
      if (options.tagged) {
        const { finalizeTaggedPdf } = await import("./tagged-pdf.js");
        result = (await finalizeTaggedPdf(result, { markdown: input.markdown, title: input.title })).buffer;
      }
      return { buffer: result, domPages };
    } finally {
      await this.clearSlidePrintOverrides();
      await page
        .evaluate(() => {
          const view = (window as any).__getView?.();
          if (view) view.viewState.printing = false;
          return (window as any).__colamdHandle.exitSlidesPrintLayout();
        })
        .catch(() => {});
    }
  }

  /** Shut down the browser and local server with proper resource cleanup. */
  async close(): Promise<void> {
    try {
      // Explicitly close page first to prevent zombie processes
      if (this.page) {
        await this.page.close().catch(() => {});
        this.page = null;
      }

      if (this.browser) {
        await this.browser.close();
        this.browser = null;
      }
    } finally {
      this.ready = false;

      if (this.server) {
        await this.server.close();
        this.server = null;
      }
    }
  }
}

/**
 * One-shot render: init → render → close.
 * Convenience for single-file export.
 */
export async function renderMarkdown(input: RenderInput): Promise<RenderResult> {
  const renderer = new ColamdRenderer();
  try {
    return await renderer.render(input);
  } finally {
    await renderer.close();
  }
}

/**
 * One-shot PDF export: init → render PDF → close.
 */
export async function renderPDF(
  input: RenderInput,
  options?: PDFExportOptions
): Promise<Buffer> {
  const renderer = new ColamdRenderer();
  try {
    return await renderer.exportPDF(input, options);
  } finally {
    await renderer.close();
  }
}

/**
 * One-shot slide-deck PDF export: init → 16:9 sheets → PDF → close.
 */
export async function renderSlidesPDF(
  input: RenderInput,
  options: { tagged?: boolean } = {}
): Promise<Buffer> {
  const renderer = new ColamdRenderer();
  try {
    return await renderer.exportSlidesPDF({ ...input, slides: true }, options);
  } finally {
    await renderer.close();
  }
}
