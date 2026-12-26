/** CSS theme file generator — v4.0 seed palette pipeline (ColaMD 2.8.5 contract). */

import Handlebars from "handlebars";
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import type { ThemeStyle } from "./models.js";
import { paletteToSeed } from "./models.js";
import { toRgba, normalizeThemeStyle, sanitizeCssString } from "./color-utils.js";
import { matchColorSystem } from "./color-systems.js";
import { contrastRatio } from "./contrast.js";
import { validateSeedPalette, validateThemeCss, summarizeIssues } from "./validators.js";
import type { ValidationIssue } from "./validators.js";
import { buildFullSlideTokens } from "./slides.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const templatePath = join(__dirname, "templates", "theme-template.hbs");

// ── Handlebars helpers ──

Handlebars.registerHelper("rgba", (hex: unknown, alpha: unknown) => {
  return toRgba(String(hex), Number(alpha));
});

// ── Template Cache with Size Limits and Auto-Invalidation ──

/** 模板上下文：ThemeStyle + 生成阶段算出的派生值。 */
type TemplateContext = ThemeStyle & {
  codeBlockText: string;
  slideTokens?: Record<string, string>;
  /** DESIGN.md 导入给定的活变量覆盖值（变量名 → 模板 camelCase 键） */
  live?: Record<string, string>;
};

/** 活变量 → 模板 camelCase 上下文键。 */
const LIVE_TEMPLATE_KEYS: Record<string, string> = {
  "--bg-color": "bgColor",
  "--text-color": "textColor",
  "--text-secondary": "textSecondary",
  "--text-muted": "textMuted",
  "--border-color": "borderColor",
  "--link-color": "linkColor",
  "--code-bg": "codeBg",
  "--code-block-bg": "codeBlockBg",
  "--code-block-text": "codeBlockText",
  "--blockquote-border": "blockquoteBorder",
  "--blockquote-bg": "blockquoteBg",
  "--table-header-bg": "tableHeaderBg",
  "--selection-bg": "selectionBg",
  "--highlight-bg": "highlightBg",
  "--font-body": "fontBody",
  "--font-mono": "fontMono",
  "--editor-font-size": "editorFontSize",
  "--editor-column-width": "editorColumnWidth",
  "--pele-bg": "peleBg",
  "--pele-surface": "peleSurface",
  "--pele-surface-alt": "peleSurfaceAlt",
  "--pele-border": "peleBorder",
  "--pele-line": "peleLine",
  "--pele-fg": "peleFg",
  "--pele-muted": "peleMuted",
  "--pele-accent": "peleAccent",
  "--pele-radius": "peleRadius",
};

/** 清洗 DESIGN.md 导入的覆盖值，保证模板以 noEscape 原样写入也不会逃出声明。 */
function buildLiveContext(style: ThemeStyle): Record<string, string> | undefined {
  if (!style.liveTokens) return undefined;
  const out: Record<string, string> = {};
  for (const [variable, camel] of Object.entries(LIVE_TEMPLATE_KEYS)) {
    const raw = style.liveTokens[variable];
    if (raw === undefined) continue;
    const value = sanitizeCssString(String(raw)).replace(/!important/gi, "").trim();
    if (value) out[camel] = value;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

interface CachedTemplate {
  compiled: HandlebarsTemplateDelegate<TemplateContext>;
  mtimeMs: number;
  compiledAt: number;
}

const TEMPLATE_CACHE_MAX_SIZE = 10;
const TEMPLATE_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const templateCache = new Map<string, CachedTemplate>();

/**
 * Get or compile a Handlebars template with caching.
 *
 * Features:
 * - LRU-style cache (max 10 templates)
 * - File modification time detection for auto-invalidation
 * - TTL-based expiration (30 minutes)
 * - Automatic cleanup of expired entries on access
 */
function getTemplate(path?: string): HandlebarsTemplateDelegate<TemplateContext> {
  const key = path || templatePath;

  // Check cache hit
  const cached = templateCache.get(key);
  if (cached) {
    // Check TTL expiration
    if (Date.now() - cached.compiledAt > TEMPLATE_CACHE_TTL_MS) {
      templateCache.delete(key);
    }
    // Check file modification time
    else {
      try {
        const stats = statSync(key);
        if (stats.mtimeMs > cached.mtimeMs) {
          templateCache.delete(key);
        } else {
          return cached.compiled;
        }
      } catch {
        return cached.compiled;
      }
    }
  }

  // Enforce max cache size (evict oldest entry)
  if (templateCache.size >= TEMPLATE_CACHE_MAX_SIZE) {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;

    for (const [k, v] of templateCache.entries()) {
      if (v.compiledAt < oldestTime) {
        oldestTime = v.compiledAt;
        oldestKey = k;
      }
    }

    if (oldestKey) {
      templateCache.delete(oldestKey);
    }
  }

  // Compile new template
  const source = readFileSync(key, "utf-8");
  const compiled = Handlebars.compile(source, { noEscape: true });

  // Get modification time for invalidation
  let mtimeMs = 0;
  try {
    mtimeMs = statSync(key).mtimeMs;
  } catch {
    mtimeMs = Date.now();
  }

  templateCache.set(key, {
    compiled,
    mtimeMs,
    compiledAt: Date.now(),
  });

  return compiled;
}

/**
 * Clear all cached templates to free memory.
 */
export function clearTemplateCache(): void {
  templateCache.clear();
}

/**
 * 代码块文字色：从代码块底色出发，在白、浅灰、种子正文色里挑对比度最高的一档。
 * 深色代码块（如 elegant）因此拿到浅色文字，浅色代码块拿到正文色。
 */
function pickCodeBlockText(bg: string, seed: ThemeStyle["seed"]): string {
  const candidates = Array.from(new Set(["#ffffff", "#f5f5f5", seed.surface, seed.ink]));
  let best = candidates[0];
  let bestRatio = 0;
  for (const candidate of candidates) {
    const ratio = contrastRatio(candidate, bg);
    if (ratio > bestRatio) {
      bestRatio = ratio;
      best = candidate;
    }
  }
  return best;
}

// ── Pipeline ──

/**
 * 自由文本字段（name / description / sourceUrl / sourceType）会被模板写进生成
 * CSS 的头部注释：必须挡住换行与注释结束定界符，否则第三方模板包或 PDF 元数据
 * 里的 `x <注释结束> :root { --seed-ink: red }` 能直接注入规则。
 */
function commentSafe(value: string): string {
  return String(value ?? "")
    .replace(/[\r\n]+/g, " ")
    .replace(/\*\//g, "* /")
    .replace(/[<>]/g, "");
}

/** 生成的 CSS 未通过 2.8.5 契约（仅 MUST / MUST_NOT）。 */
export class ThemeContractError extends Error {
  constructor(readonly issues: ValidationIssue[]) {
    super(`生成的 CSS 未通过 2.8.5 契约：${summarizeIssues(issues)}`);
    this.name = "ThemeContractError";
  }
}

export function generateCss(
  style: ThemeStyle,
  options: { allowContractIssues?: boolean; quiet?: boolean } = {}
): string {
  // 1. Map legacy palette → seed palette if seed is still default
  //    （DESIGN.md 导入携带 liveTokens 时 seed 已显式推导，不能再被 palette 覆盖）
  if (!style.liveTokens && style.seed.accent === "#6366f1") {
    style.seed = paletteToSeed(style.palette);
  }

  // 2. Normalize from legacy extractor path
  normalizeThemeStyle(style);
  style.name = commentSafe(style.name);
  style.description = commentSafe(style.description);
  style.sourceUrl = commentSafe(style.sourceUrl);
  style.sourceType = commentSafe(style.sourceType);

  // 3. Match color system
  if (!style.colorSystemId) {
    const cs = matchColorSystem(style.seed.accent, style.seed.surface);
    style.colorSystemId = cs.id;
  }

  // 4. Validate seed palette against paradigm
  const issues = validateSeedPalette(style.seed);
  if (!options.quiet && issues.filter((i) => i.level === "MUST" || i.level === "MUST_NOT").length > 0) {
    console.warn("Paradigm validation issues:", summarizeIssues(issues));
  }

  // 5. Render
  const template = getTemplate();
  const css = template({
    ...style,
    codeBlockText: pickCodeBlockText(style.seed.panelAlt, style.seed),
    // PPT voice (2.7.13 slide tokens) — only when the extraction asked for it.
    slideTokens: style.slidePreset ? buildFullSlideTokens(style, style.slidePreset) : undefined,
    // DESIGN.md import: verbatim live-variable overrides.
    live: buildLiveContext(style),
  });

  // 6. Self-check the rendered CSS against the 2.8.5 contract
  const cssIssues = validateThemeCss(css).filter(
    (i) => i.level === "MUST" || i.level === "MUST_NOT"
  );
  if (cssIssues.length > 0) {
    // 契约违规（含注入出来的非法 CSS）默认阻断落盘；--force 才放行。
    if (!options.allowContractIssues) throw new ThemeContractError(cssIssues);
    if (!options.quiet) console.warn("CSS contract issues:", summarizeIssues(cssIssues));
  }

  return css;
}

export function writeThemeFile(
  style: ThemeStyle,
  target: string = "themes",
  options: { allowContractIssues?: boolean } = {}
): string {
  const css = generateCss(style, options);
  const safeName = style.name.replace(/[^a-zA-Z0-9_-]/g, "-").replace(/-+/g, "-");

  let filePath: string;
  if (target.endsWith(".css")) {
    filePath = isAbsolute(target) ? target : join(process.cwd(), target);
  } else {
    const dirPath = isAbsolute(target) ? target : join(process.cwd(), target);
    if (!existsSync(dirPath)) mkdirSync(dirPath, { recursive: true });
    filePath = join(dirPath, `${safeName}.css`);
  }

  const parent = dirname(filePath);
  if (!existsSync(parent)) mkdirSync(parent, { recursive: true });

  writeFileSync(filePath, css, "utf-8");
  return filePath;
}
