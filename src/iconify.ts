/**
 * Iconify icon inlining (`:icon-<collection>:<name>:`) for slides and documents.
 *
 * Shared by every export/preview surface:
 *   - CLI CM6 exports (HTML / A4 PDF / 16:9 slide PDF) via `renderer.ts`
 *   - DSH preview / slides / present documents via `dsh-preview.ts` + `dsh-plugin.ts`
 *   - DSH PDF / PPTX exports via `dsh-export.ts`
 *
 * Resolution order per icon: disk cache (`~/.colamd-themes/icons/`, override with
 * `--icon-cache` or `COLAMD_ICON_CACHE`) → Iconify API (`api.iconify.design`).
 * Disk cache stores the raw `currentColor` SVG so the same cached file can be
 * re-colored for any theme (`--slide-icon-color` falling back to `--link-color`).
 *
 * Failure semantics (before any output file is written):
 *   - Malformed token syntax or HTTP 404 (unknown icon): keep the literal
 *     `:icon-…:` text in the document (degrade to text, never crash).
 *   - `--offline` cache miss, or network failure with no cached copy: throw
 *     `IconifyError` with an actionable bilingual message so the caller aborts
 *     cleanly instead of producing a half-rendered artifact.
 */

import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { homedir } from "node:os";
import http from "node:http";
import https from "node:https";
import axios from "axios";
import { sanitizeBlockHtml } from "./html-sanitize.js";
import { parseIconTokens, replaceIconTokens, type IconTokenNode } from "./slides-markdown.js";

export const DEFAULT_ICON_CACHE_DIR = join(homedir(), ".colamd-themes", "icons");
export const DEFAULT_ICON_API_BASE = "https://api.iconify.design";
const MAX_ICON_BYTES = 512 * 1024;
const FETCH_CONCURRENCY = 6;

/** Sizing rules shared by CM6 export HTML/slide paper and standalone documents. */
export const ICON_BASE_CSS = `
.colamd-icon { display: inline-block; width: 1em; height: 1em; max-width: 100%; margin: 0 0.12em; padding: 0; border: 0; border-radius: 0; vertical-align: -0.14em; object-fit: contain; }
body.presenting #editor .colamd-icon, body.slides-printing #editor .colamd-icon { max-height: none; width: 1em; height: 1em; vertical-align: -0.14em; border-radius: 0; }
.colamd-document .colamd-icon { display: inline-block; width: 1em; height: 1em; vertical-align: -0.14em; margin: 0 0.12em; border-radius: 0; }
`.trim();

export class IconifyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IconifyError";
  }
}

export type IconFetchImpl = (url: string) => Promise<{ status: number; body: string }>;

export interface IconResolveOptions {
  /** Cache directory; defaults to `~/.colamd-themes/icons` (or `COLAMD_ICON_CACHE`). */
  cacheDir?: string;
  /** Never hit the network; only read local cache (miss throws IconifyError). */
  offline?: boolean;
  /** CSS color baked into the SVG in place of `currentColor` (for `<img>` inlining). */
  color?: string;
  apiBase?: string;
  timeoutMs?: number;
  /** Test seam for intercepting HTTP requests. */
  fetchImpl?: IconFetchImpl;
}

export interface ResolvedIcons {
  /** Original token (`:icon-mdi:home:`) → inline `<img class="colamd-icon" …>` HTML. */
  htmlByToken: Map<string, string>;
  /** Original token → colored inline `<svg …>` markup (used by PPTX rasterization). */
  svgByToken: Map<string, string>;
  /** Tokens that degrade to literal text (invalid name / 404). */
  degraded: string[];
}

export function iconCacheDir(options: Pick<IconResolveOptions, "cacheDir"> = {}): string {
  if (options.cacheDir !== undefined && options.cacheDir.trim() !== "") return resolve(options.cacheDir.trim());
  const envDir = process.env.COLAMD_ICON_CACHE;
  if (envDir !== undefined && envDir.trim() !== "") return resolve(envDir.trim());
  return DEFAULT_ICON_CACHE_DIR;
}

function cacheFileFor(dir: string, collection: string, name: string): string {
  // collection/name are validated `[a-z0-9-]` segments — no path separators.
  return join(dir, `${collection}--${name}.svg`);
}

/** Whitelist CSS colors before embedding them into SVG markup. */
function safeCssColor(color: string | undefined): string | null {
  if (color === undefined) return null;
  const c = color.trim();
  if (/^#[0-9a-f]{3,8}$/i.test(c)) return c;
  if (/^rgba?\(\s*[\d.]+%?\s*[, ]\s*[\d.]+%?\s*[, ]\s*[\d.]+%?(?:\s*[,/]\s*[\d.]+%?)?\s*\)$/i.test(c)) return c;
  if (/^[a-z]{3,20}$/i.test(c) && c.toLowerCase() !== "currentcolor") return c;
  return null;
}

/** Replace `currentColor` with a validated concrete theme color. */
export function colorizeIconSvg(svg: string, color: string | undefined): string {
  const safe = safeCssColor(color);
  return safe === null ? svg : svg.replace(/currentColor/gi, safe);
}

/**
 * Extract `--slide-icon-color` (falling back to `--link-color`, then `fallback`)
 * from a theme stylesheet for surfaces that cannot query browser computed style
 * (DSH preview / PPTX). `var(--…)` references are resolved against the same CSS.
 */
export function resolveIconColorFromCss(css: string, fallback = "#2563eb"): string {
  const customProps = new Map<string, string>();
  for (const m of css.matchAll(/(--(?:slide-icon-color|link-color))\s*:\s*([^;}]+)/g)) {
    customProps.set(m[1]!, m[2]!.trim());
  }
  const resolveValue = (raw: string | undefined, depth = 0): string | undefined => {
    if (raw === undefined || depth > 5) return undefined;
    const varMatch = /^var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)$/.exec(raw.trim());
    if (varMatch) return resolveValue(customProps.get(varMatch[1]!) ?? varMatch[2], depth + 1);
    return safeCssColor(raw) ?? undefined;
  };
  return resolveValue(customProps.get("--slide-icon-color")) ?? resolveValue(customProps.get("--link-color")) ?? fallback;
}

/**
 * Validate + sanitize an Iconify SVG payload. Strips XML declarations/comments,
 * rejects script/foreignObject payloads and passes through the shared HTML/SVG
 * whitelist sanitizer (`sanitizeBlockHtml`).
 */
export function sanitizeIconSvg(raw: string): string | null {
  let text = raw.replace(/^\uFEFF/, "").trim();
  if (text.length === 0 || Buffer.byteLength(text, "utf8") > MAX_ICON_BYTES) return null;
  text = text.replace(/^<\?xml[^>]*\?>\s*/i, "").replace(/^(?:<!--[\s\S]*?-->\s*)+/, "");
  if (!/^<svg[\s>]/i.test(text)) return null;
  if (/<script\b|javascript:|<foreignobject\b/i.test(text)) return null;
  const clean = sanitizeBlockHtml(text).trim();
  if (!/^<svg[\s>]/i.test(clean) || !/<\/svg>\s*$/i.test(clean)) return null;
  if (!/<(?:path|g|circle|rect|line|polyline|polygon|ellipse)\b/i.test(clean)) return null;
  return clean;
}

function iconDataUrl(svg: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

/** Inline `<img>` HTML used in CM6 and exported HTML (`class` survives `buildExportHTML`). */
export function iconImgTag(tokenRaw: string, svg: string): string {
  return `<img class="colamd-icon" src="${iconDataUrl(svg)}" alt="${tokenRaw}" title="${tokenRaw}">`;
}

async function fetchSvgFromApi(
  url: string,
  options: IconResolveOptions
): Promise<{ status: number; body: string }> {
  if (options.fetchImpl) return options.fetchImpl(url);
  const timeout = options.timeoutMs ?? 15000;
  try {
    const response = await axios.get(url, {
      timeout,
      // Prefer IPv4: broken IPv6 routes otherwise stall Happy Eyeballs for 10s+.
      httpAgent: new http.Agent({ family: 4, keepAlive: true }),
      httpsAgent: new https.Agent({ family: 4, keepAlive: true }),
      maxRedirects: 3,
      maxContentLength: MAX_ICON_BYTES,
      responseType: "text",
      transformResponse: [(data: unknown) => data],
      validateStatus: () => true,
      headers: { Accept: "image/svg+xml,text/plain;q=0.9,*/*;q=0.1" },
    });
    return { status: response.status, body: typeof response.data === "string" ? response.data : "" };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new IconifyError(`Iconify 网络请求失败 / network request failed (${url}): ${message}`);
  }
}

async function writeCacheAtomic(file: string, svg: string): Promise<void> {
  try {
    await mkdir(dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(tmp, svg, "utf8");
    await rename(tmp, file);
  } catch {
    // Cache persistence is best-effort — never fail a successful fetch over it.
  }
}

/**
 * Resolve all valid `:icon-<collection>:<name>:` tokens in `markdown`.
 * Resolves every unique icon before returning, so an offline/network failure
 * throws up front before any caller renders or writes its output artifact.
 */
export async function resolveMarkdownIcons(
  markdown: string,
  options: IconResolveOptions = {}
): Promise<ResolvedIcons> {
  const nodes = parseIconTokens(markdown);
  const result: ResolvedIcons = { htmlByToken: new Map(), svgByToken: new Map(), degraded: [] };
  if (nodes.length === 0) return result;

  const dir = iconCacheDir(options);
  const apiBase = (options.apiBase ?? DEFAULT_ICON_API_BASE).replace(/\/+$/, "");
  const offline = options.offline === true;
  const byId = new Map<string, { collection: string; name: string; raws: Set<string> }>();
  for (const node of nodes) {
    const id = `${node.collection}:${node.name}`;
    const entry = byId.get(id) ?? { collection: node.collection, name: node.name, raws: new Set<string>() };
    entry.raws.add(node.raw);
    byId.set(id, entry);
  }

  const svgById = new Map<string, string | null>(); // null → not found (404) → degrade to text
  const refs = [...byId.entries()];
  let cursor = 0;

  const loadOne = async (id: string, ref: { collection: string; name: string }): Promise<void> => {
    const file = cacheFileFor(dir, ref.collection, ref.name);
    let cachedSvg: string | null = null;
    try {
      const rawCached = await readFile(file, "utf8");
      cachedSvg = sanitizeIconSvg(rawCached);
    } catch {
      cachedSvg = null;
    }
    if (cachedSvg !== null) {
      svgById.set(id, cachedSvg);
      return;
    }
    if (offline) {
      throw new IconifyError(
        `离线模式下图标未缓存 / Icon not cached in offline mode: ${id}。` +
          `缓存目录 / cache dir: ${dir}（请先联网导出一次生成缓存，或用 --icon-cache 指定已有缓存目录）`
      );
    }
    const url = `${apiBase}/${ref.collection}/${ref.name}.svg?color=currentColor`;
    let fetched: { status: number; body: string } | undefined;
    let fetchError: Error | undefined;
    try {
      fetched = await fetchSvgFromApi(url, options);
    } catch (err) {
      fetchError = err as Error;
    }

    if (fetched?.status === 404) {
      svgById.set(id, null);
      return;
    }
    const clean = fetched && fetched.status >= 200 && fetched.status < 300 ? sanitizeIconSvg(fetched.body) : null;
    if (clean !== null) {
      svgById.set(id, clean);
      await writeCacheAtomic(file, clean);
      return;
    }

    // Non-404 failure (timeout, 5xx, malformed body): readable error, abort export.
    const detail = fetchError
      ? fetchError.message
      : fetched
        ? `HTTP ${fetched.status} / invalid SVG`
        : "request failed";
    throw new IconifyError(
      `Iconify 图标拉取失败且本地无缓存 / Failed to fetch icon without cached copy: ${id} (${detail})。` +
        `请检查网络，或在联网环境预热缓存后使用 --offline 离线导出。`
    );
  };

  const workers = Array.from({ length: Math.min(FETCH_CONCURRENCY, refs.length) }, async () => {
    while (cursor < refs.length) {
      const [id, ref] = refs[cursor++]!;
      await loadOne(id, ref);
    }
  });
  await Promise.all(workers);

  for (const [id, ref] of byId) {
    const svg = svgById.get(id);
    for (const raw of ref.raws) {
      if (svg === null || svg === undefined) result.degraded.push(raw);
      else {
        const colored = colorizeIconSvg(svg, options.color);
        result.svgByToken.set(raw, colored);
        result.htmlByToken.set(raw, iconImgTag(raw, colored));
      }
    }
  }
  return result;
}

/**
 * Replace icon tokens with inline `<img class="colamd-icon" src="data:image/svg+xml;base64,…">`
 * tags for the ColaMD CM6 editor / export HTML pipeline. Unknown icons stay literal text.
 */
export async function inlineIconTokensInMarkdown(
  markdown: string,
  options: IconResolveOptions = {}
): Promise<{ markdown: string; icons: ResolvedIcons }> {
  const icons = await resolveMarkdownIcons(markdown, options);
  const next = replaceIconTokens(markdown, (node: IconTokenNode) => icons.htmlByToken.get(node.raw));
  return { markdown: next, icons };
}

/**
 * Rasterize colored SVG strings to PNG (128×128 by default) via a single
 * headless Chromium page so PPTX can embed icons as native bitmaps. Returns
 * `null` when Chromium is unavailable so callers can fall back to text labels.
 */
export async function rasterizeIconSvgsToPng(
  svgs: readonly string[],
  size = 128
): Promise<Array<{ data: Uint8Array; width: number; height: number }> | null> {
  if (svgs.length === 0) return [];
  try {
    const puppeteerModule = (await import("puppeteer")) as unknown as {
      default?: { launch: (options?: Record<string, unknown>) => Promise<PngBrowser> };
      launch?: (options?: Record<string, unknown>) => Promise<PngBrowser>;
    };
    const launcher = puppeteerModule.default ?? puppeteerModule;
    if (typeof launcher.launch !== "function") return null;
    const browser = await launcher.launch({
      headless: "shell",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
    try {
      const page = await browser.newPage();
      const dataUrls = await page.evaluate(
        async (items: string[], px: number) => {
          const out: string[] = [];
          for (const svgText of items) {
            const b64 = btoa(unescape(encodeURIComponent(svgText)));
            const img = new Image();
            await new Promise<void>((resolveImg, rejectImg) => {
              img.onload = () => resolveImg();
              img.onerror = () => rejectImg(new Error("svg decode failed"));
              img.src = `data:image/svg+xml;base64,${b64}`;
            });
            const canvas = document.createElement("canvas");
            canvas.width = px;
            canvas.height = px;
            const ctx = canvas.getContext("2d");
            if (!ctx) throw new Error("canvas 2d unavailable");
            ctx.drawImage(img, 0, 0, px, px);
            out.push(canvas.toDataURL("image/png").replace(/^data:image\/png;base64,/, ""));
          }
          return out;
        },
        svgs.map((svg) =>
          svg.replace(/^<svg\b([^>]*)>/, (_all: string, attrs: string) => {
            const stripped = attrs.replace(/\s+(?:width|height)="[^"]*"/gi, "");
            return `<svg${stripped} width="${size}" height="${size}">`;
          })
        ),
        size
      );
      return dataUrls.map((d: string) => ({
        data: new Uint8Array(Buffer.from(d, "base64")),
        width: size,
        height: size,
      }));
    } finally {
      await browser.close().catch(() => undefined);
    }
  } catch {
    return null;
  }
}

interface PngBrowser {
  newPage: () => Promise<{
    evaluate: (fn: (items: string[], px: number) => Promise<string[]>, items: string[], px: number) => Promise<string[]>;
  }>;
  close: () => Promise<void>;
}
