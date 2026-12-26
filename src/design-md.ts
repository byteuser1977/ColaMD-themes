/**
 * DESIGN.md bidirectional bridge.
 *
 * Export: a ColaMD contract CSS theme → DESIGN.md (YAML frontmatter tokens +
 * prose) so AI coding agents (Claude Code / Cursor / Windsurf …) can consume
 * the 27 live variables in the colors / typography / spacing / diagram sections.
 *
 * Import: DESIGN.md → ThemeStyle → the regular generator pipeline. Every token
 * present in the file is carried over verbatim through `liveTokens`; missing
 * tokens fall back to the ColaMD light defaults and low-contrast seed palettes
 * surface as warnings instead of hard failures.
 */

import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { load as loadYaml } from "js-yaml";
import type { Extractor } from "./extractors/base.js";
import type { ThemeStyle, SeedPalette, SeedTypography } from "./models.js";
import { defaultSeedPalette, defaultSeedTypography, makeThemeStyle, defaultPalette, defaultTypography, defaultSpacing, defaultSyntax } from "./models.js";
import { hexToRgb, rgbToHex, rgbToHsl, sanitizeCssString } from "./color-utils.js";
import { isLightMode, hslLightness, hslHue, sameHueAxis, contrastRatio } from "./contrast.js";
import { parseThemeCss, classifyTone, classifyAccent, humanizeId } from "./dsh-theme-catalog.js";
import { validateSeedPalette } from "./validators.js";
import { resolveTheme } from "./theme-store.js";

// ═══════════════════════════════════════════════════════════
// Token model — 27 live variables from the 2.8.5 contract
// ═══════════════════════════════════════════════════════════

export const DESIGN_SPEC_ID = "colamd-design";
export const DESIGN_SPEC_VERSION = "2026-04";

/** The 27 live variables (18 semantic/typography + 9 Pele diagram), contract order. */
export const LIVE_VARIABLES = [
  "--bg-color",
  "--text-color",
  "--text-secondary",
  "--text-muted",
  "--border-color",
  "--link-color",
  "--code-bg",
  "--code-block-bg",
  "--code-block-text",
  "--blockquote-border",
  "--blockquote-bg",
  "--table-header-bg",
  "--selection-bg",
  "--highlight-bg",
  "--font-body",
  "--font-mono",
  "--editor-font-size",
  "--editor-column-width",
  "--pele-bg",
  "--pele-surface",
  "--pele-surface-alt",
  "--pele-border",
  "--pele-line",
  "--pele-fg",
  "--pele-muted",
  "--pele-accent",
  "--pele-radius",
] as const;

export type LiveVariable = (typeof LIVE_VARIABLES)[number];
export type DesignSection = "colors" | "typography" | "spacing" | "diagram";

export interface DesignTokenDef {
  section: DesignSection;
  key: string;
  variable: LiveVariable;
  aliases: string[];
  label: string;
}

/** 27 live variables ↔ DESIGN.md sections. */
export const DESIGN_TOKEN_DEFS: DesignTokenDef[] = [
  { section: "colors", key: "background", variable: "--bg-color", aliases: ["bg", "background-color", "surface", "canvas", "page"], label: "Page background" },
  { section: "colors", key: "text", variable: "--text-color", aliases: ["fg", "foreground", "ink", "body-text"], label: "Body text" },
  { section: "colors", key: "text-secondary", variable: "--text-secondary", aliases: ["secondary", "muted-text"], label: "Secondary text" },
  { section: "colors", key: "text-muted", variable: "--text-muted", aliases: ["muted", "dim"], label: "Muted text" },
  { section: "colors", key: "border", variable: "--border-color", aliases: ["border-color", "line", "divider"], label: "Borders and rules" },
  { section: "colors", key: "link", variable: "--link-color", aliases: ["link-color", "accent", "primary", "brand"], label: "Links and emphasis" },
  { section: "colors", key: "code-bg", variable: "--code-bg", aliases: ["code-background", "inline-code-bg"], label: "Inline code background" },
  { section: "colors", key: "code-block-bg", variable: "--code-block-bg", aliases: ["code-block-background", "pre-bg"], label: "Code block background" },
  { section: "colors", key: "code-block-text", variable: "--code-block-text", aliases: ["code-block-foreground", "pre-fg"], label: "Code block text" },
  { section: "colors", key: "blockquote-border", variable: "--blockquote-border", aliases: ["quote-border"], label: "Blockquote rule" },
  { section: "colors", key: "blockquote-bg", variable: "--blockquote-bg", aliases: ["blockquote-background", "quote-bg"], label: "Blockquote background" },
  { section: "colors", key: "table-header-bg", variable: "--table-header-bg", aliases: ["table-header-background"], label: "Table header background" },
  { section: "colors", key: "selection-bg", variable: "--selection-bg", aliases: ["selection", "selection-background"], label: "Text selection" },
  { section: "colors", key: "highlight-bg", variable: "--highlight-bg", aliases: ["highlight", "mark", "mark-background"], label: "Highlight / mark" },
  { section: "typography", key: "font-body", variable: "--font-body", aliases: ["body", "body-font", "fontBody"], label: "Body font stack" },
  { section: "typography", key: "font-mono", variable: "--font-mono", aliases: ["mono", "mono-font", "code-font", "font-code"], label: "Monospace font stack" },
  { section: "typography", key: "font-size", variable: "--editor-font-size", aliases: ["fontSize", "size", "base-size", "editor-font-size"], label: "Base font size" },
  { section: "spacing", key: "column-width", variable: "--editor-column-width", aliases: ["columnWidth", "width", "content-width", "max-width"], label: "Editor column width" },
  { section: "diagram", key: "bg", variable: "--pele-bg", aliases: ["background"], label: "Diagram background" },
  { section: "diagram", key: "surface", variable: "--pele-surface", aliases: ["surface-low"], label: "Diagram surface" },
  { section: "diagram", key: "surface-alt", variable: "--pele-surface-alt", aliases: ["surfaceAlt", "surface-high"], label: "Diagram alternate surface" },
  { section: "diagram", key: "border", variable: "--pele-border", aliases: [], label: "Diagram border" },
  { section: "diagram", key: "line", variable: "--pele-line", aliases: [], label: "Diagram connector line" },
  { section: "diagram", key: "fg", variable: "--pele-fg", aliases: ["foreground", "text"], label: "Diagram foreground" },
  { section: "diagram", key: "muted", variable: "--pele-muted", aliases: [], label: "Diagram muted text" },
  { section: "diagram", key: "accent", variable: "--pele-accent", aliases: [], label: "Diagram accent" },
  { section: "diagram", key: "radius", variable: "--pele-radius", aliases: [], label: "Diagram corner radius" },
];

/** ColaMD light defaults used when a DESIGN.md omits a token or a theme omits a live variable. */
export const DEFAULT_LIVE_TOKENS: Record<LiveVariable, string> = {
  "--bg-color": "#ffffff",
  "--text-color": "#24292f",
  "--text-secondary": "#656d76",
  "--text-muted": "#656d76",
  "--border-color": "#dce1e6",
  "--link-color": "#0969da",
  "--code-bg": "rgba(175, 184, 193, 0.2)",
  "--code-block-bg": "#f6f8fa",
  "--code-block-text": "#24292f",
  "--blockquote-border": "#d0d7de",
  "--blockquote-bg": "#eae6e1",
  "--table-header-bg": "#f6f8fa",
  "--selection-bg": "rgba(9, 105, 218, 0.15)",
  "--highlight-bg": "#fff3bf",
  "--font-body": '"LXGW WenKai", "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif',
  "--font-mono": '"SF Mono", "Fira Code", Menlo, Consolas, monospace',
  "--editor-font-size": "16px",
  "--editor-column-width": "780px",
  "--pele-bg": "var(--code-block-bg)",
  "--pele-surface": "color-mix(in srgb, var(--code-block-text) 18%, var(--code-block-bg))",
  "--pele-surface-alt": "color-mix(in srgb, var(--code-block-text) 28%, var(--code-block-bg))",
  "--pele-border": "color-mix(in srgb, var(--code-block-text) 45%, var(--code-block-bg))",
  "--pele-line": "var(--code-block-text)",
  "--pele-fg": "var(--code-block-text)",
  "--pele-muted": "color-mix(in srgb, var(--code-block-text) 70%, var(--code-block-bg))",
  "--pele-accent": "var(--link-color)",
  "--pele-radius": "6px",
};

const KEY_LOOKUP: Record<DesignSection, Map<string, LiveVariable>> = {
  colors: new Map(),
  typography: new Map(),
  spacing: new Map(),
  diagram: new Map(),
};

function normalizeKey(key: string): string {
  return key.trim().replace(/^--/, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

for (const def of DESIGN_TOKEN_DEFS) {
  for (const name of [def.key, ...def.aliases]) {
    KEY_LOOKUP[def.section].set(normalizeKey(name), def.variable);
  }
}

// ═══════════════════════════════════════════════════════════
// CSS → tokens
// ═══════════════════════════════════════════════════════════

/** Collect custom properties declared on `:root` blocks, last declaration wins (CSS cascade). */
export function collectRootTokens(css: string): Record<string, string> {
  const out: Record<string, string> = {};
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const blockRe = /:root[^{}]*\{([^{}]*)\}/g;
  let block: RegExpExecArray | null;
  while ((block = blockRe.exec(noComments)) !== null) {
    const body = block[1] ?? "";
    const declRe = /(--[a-zA-Z0-9-]+)\s*:\s*([^;]+)/g;
    let decl: RegExpExecArray | null;
    while ((decl = declRe.exec(body)) !== null) {
      const name = (decl[1] ?? "").trim();
      const value = cleanValue(decl[2] ?? "");
      if (name && value) out[name] = value;
    }
  }
  return out;
}

function cleanValue(value: string): string {
  return value
    .replace(/!important/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Resolve `var(--x)` / `var(--x, fallback)` references against a declaration map. */
function resolveVars(input: string, decls: Record<string, string>, depth = 0, stack = new Set<string>()): string {
  if (depth > 12 || !input.includes("var(")) return input;
  let out = "";
  let i = 0;
  while (i < input.length) {
    const idx = input.indexOf("var(", i);
    if (idx < 0) {
      out += input.slice(i);
      break;
    }
    out += input.slice(i, idx);
    let j = idx + 4;
    let paren = 1;
    while (j < input.length && paren > 0) {
      if (input[j] === "(") paren += 1;
      else if (input[j] === ")") paren -= 1;
      j += 1;
    }
    if (paren !== 0) {
      out += input.slice(idx);
      break;
    }
    const inner = input.slice(idx + 4, j - 1);
    let comma = -1;
    let pd = 0;
    for (let k = 0; k < inner.length; k += 1) {
      const ch = inner[k];
      if (ch === "(") pd += 1;
      else if (ch === ")") pd -= 1;
      else if (ch === "," && pd === 0) {
        comma = k;
        break;
      }
    }
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    const fallback = comma < 0 ? undefined : inner.slice(comma + 1).trim();
    if (name.startsWith("--") && !stack.has(name) && decls[name] !== undefined) {
      const next = new Set(stack);
      next.add(name);
      out += resolveVars(decls[name]!, decls, depth + 1, next);
    } else if (fallback !== undefined) {
      out += resolveVars(fallback, decls, depth + 1, stack);
    } else {
      out += `var(${inner})`;
    }
    i = j;
  }
  return out;
}

/** Resolve all 27 live variables from a theme CSS (missing ones fall back to ColaMD defaults). */
export function resolveLiveTokens(css: string): Record<LiveVariable, string> {
  const decls = collectRootTokens(css);
  const merged: Record<string, string> = { ...DEFAULT_LIVE_TOKENS, ...decls };
  const result = {} as Record<LiveVariable, string>;
  for (const variable of LIVE_VARIABLES) {
    const raw = decls[variable] ?? DEFAULT_LIVE_TOKENS[variable];
    result[variable] = cleanValue(resolveVars(raw, merged, 0, new Set([variable])));
  }
  return result;
}

// ═══════════════════════════════════════════════════════════
// Export: theme CSS → DESIGN.md
// ═══════════════════════════════════════════════════════════

export interface DesignMdOptions {
  id: string;
  css: string;
  specVersion?: string;
}

function quoteYaml(value: string): string {
  return JSON.stringify(value);
}

function bodyTypographyKind(fontBody: string): "serif" | "sans" | "mono" {
  const lower = fontBody.toLowerCase();
  if (/monospace\s*$/.test(lower)) return "mono";
  if (/sans-serif\s*$/.test(lower)) return "sans";
  return "serif";
}

function describeUsage(tone: string, accentTemp: string, bodyKind: string): string[] {
  const lines: string[] = [];
  if (tone === "dark") {
    lines.push("- Dark surface: suited to presentations, slide decks and low-light long-form writing; avoid printing on paper without inverting the palette.");
  } else {
    lines.push("- Light surface: suited to documents, reports, academic papers and print exports.");
  }
  if (accentTemp === "warm") lines.push("- Warm accent: editorial, print-like and narrative documents.");
  else if (accentTemp === "cool") lines.push("- Cool accent: technical documentation, product notes and engineering reports.");
  else lines.push("- Neutral accent: formal, minimal documents where color stays out of the way.");
  if (bodyKind === "serif") lines.push("- Serif body stack: long-form reading and academic typesetting; keep line length at or below the column width.");
  else if (bodyKind === "sans") lines.push("- Sans body stack: business and technical documents, UI-adjacent notes and slides.");
  else lines.push("- Monospace body stack: code-centric documents and terminal-flavoured layouts.");
  return lines;
}

function buildProse(
  id: string,
  title: string,
  description: string,
  tokens: Record<LiveVariable, string>,
  meta: { tone: string; accentTemp: string; bodyKind: string }
): string {
  const rows = DESIGN_TOKEN_DEFS.map(
    (def) => `| ${def.section} | \`${def.key}\` | \`${def.variable}\` | \`${tokens[def.variable].replace(/\|/g, "\\|")}\` | ${def.label} |`
  );
  return [
    `# ${title}`,
    "",
    description,
    "",
    "## Overview",
    "",
    `- **Theme id**: \`${id}\``,
    `- **Tone**: ${meta.tone} · accent temperature: ${meta.accentTemp} · body typography: ${meta.bodyKind}`,
    `- **Background / text / link**: \`${tokens["--bg-color"]}\` / \`${tokens["--text-color"]}\` / \`${tokens["--link-color"]}\``,
    `- **Fonts**: body \`${tokens["--font-body"]}\` · mono \`${tokens["--font-mono"]}\``,
    `- **Metrics**: base size \`${tokens["--editor-font-size"]}\` · column width \`${tokens["--editor-column-width"]}\``,
    "",
    "## Usage guidance",
    "",
    ...describeUsage(meta.tone, meta.accentTemp, meta.bodyKind),
    "",
    "## Token reference",
    "",
    "All 27 live variables from the ColaMD 2.8.5 theme contract, mapped to their DESIGN.md sections:",
    "",
    "| Section | DESIGN.md key | ColaMD variable | Value | Role |",
    "|---|---|---|---|---|",
    ...rows,
    "",
    "## Diagram colors (Pele)",
    "",
    "Diagrams (Mermaid / Pele SVG) read the nine `--pele-*` variables from `:root` at render time — never write `themeVariables` or Mermaid `classDef` blocks into a theme. The `diagram` section above carries them explicitly; when omitted, ColaMD derives them from `--code-block-bg`, `--code-block-text` and `--link-color`.",
    "",
    "## ColaMD 2.8 contract constraints",
    "",
    "- Variables live in `:root`; keep every token in the frontmatter `colors` / `typography` / `spacing` / `diagram` sections.",
    "- No `pt` units — use `px`, `em`, or `rem`.",
    "- No `!important` (the only exception is `print-color-adjust` inside `@media print`).",
    "- Font stacks must include CJK fallbacks and end with a generic family (`serif` / `sans-serif` / `monospace`).",
    "- Editor selectors are `#editor .cm-content` and `.cm-md-*`; CodeMirror 6 has no `<h1>` or `<blockquote>` elements.",
    "- Blockquotes and code blocks are one `div` per line — never add vertical padding.",
    "",
    "## Import back into ColaMD",
    "",
    "```bash",
    `colamd-themes from-design-md ${id}.design.md -n ${id}`,
    "```",
    "",
  ].join("\n");
}

/** Render a theme CSS into a DESIGN.md document (YAML frontmatter + prose). */
export function themeCssToDesignMd(options: DesignMdOptions): string {
  const { id, css, specVersion = DESIGN_SPEC_VERSION } = options;
  const tokens = resolveLiveTokens(css);
  const parsed = parseThemeCss(id, css, Buffer.byteLength(css, "utf8"));
  const title = parsed.title || humanizeId(id);
  const description = parsed.description || parsed.subtitle || `ColaMD theme ${title}`;
  const tone = classifyTone(tokens["--bg-color"]);
  const accentTemp = classifyAccent(tokens["--link-color"]);
  const bodyKind = bodyTypographyKind(tokens["--font-body"]);

  const lines: string[] = [
    "---",
    `spec: ${DESIGN_SPEC_ID}`,
    `specVersion: ${quoteYaml(specVersion)}`,
    `name: ${quoteYaml(id)}`,
    `title: ${quoteYaml(title)}`,
    `description: ${quoteYaml(description)}`,
    `tone: ${tone}`,
    `accentTemperature: ${accentTemp}`,
  ];
  for (const section of ["colors", "typography", "spacing", "diagram"] as DesignSection[]) {
    lines.push(`${section}:`);
    for (const def of DESIGN_TOKEN_DEFS.filter((d) => d.section === section)) {
      lines.push(`  ${def.key}: ${quoteYaml(tokens[def.variable])}`);
    }
  }
  lines.push("---", "");
  return `${lines.join("\n")}\n${buildProse(id, title, description, tokens, { tone, accentTemp, bodyKind })}\n`;
}

export interface DesignMdTarget {
  id: string;
  css: string;
}

/**
 * Resolve a theme name (built-in / registered custom / `.css` path / default)
 * to the CSS that DESIGN.md export should read.
 */
export async function loadThemeCssForDesign(theme?: string): Promise<DesignMdTarget> {
  const resolved = await resolveTheme(theme);
  const idFromName = (name: string): string =>
    name.startsWith("custom:") ? name.slice("custom:".length) : name;

  if (resolved.customCSS) {
    return { id: idFromName(resolved.themeName), css: resolved.customCSS };
  }

  // Built-in theme without a local contract CSS: themes/core/colamd-<name>.css
  const builtin = idFromName(resolved.themeName);
  const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
  const candidates = [
    join(process.cwd(), "themes", "core", `colamd-${builtin}.css`),
    join(rootDir, "themes", "core", `colamd-${builtin}.css`),
    join(rootDir, "themes", `${builtin}.css`),
    join(process.cwd(), "themes", `${builtin}.css`),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return { id: builtin, css: readFileSync(candidate, "utf-8") };
    }
  }
  // Built-in with no shipped CSS file (e.g. newsprint): export the ColaMD defaults.
  return { id: builtin, css: "" };
}

// ═══════════════════════════════════════════════════════════
// Import: DESIGN.md → ThemeStyle
// ═══════════════════════════════════════════════════════════

export interface ParsedDesignMd {
  tokens: Partial<Record<LiveVariable, string>>;
  warnings: string[];
  name?: string;
  title?: string;
  description?: string;
  specVersion?: string;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  return value as Record<string, unknown>;
}

function extractFrontmatter(markdown: string): string | undefined {
  const text = markdown.replace(/^\uFEFF/, "");
  const fm = /^\s*---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (fm?.[1]) return fm[1];
  const fenced = /```ya?ml\s*\n([\s\S]*?)```/i.exec(text);
  return fenced?.[1];
}

/** Parse a DESIGN.md document into DESIGN.md tokens + metadata. Throws on invalid input. */
export function parseDesignMd(markdown: string): ParsedDesignMd {
  const yamlText = extractFrontmatter(markdown);
  if (!yamlText) {
    throw new Error("Invalid DESIGN.md: missing YAML frontmatter (--- ... ---)");
  }
  let data: unknown;
  try {
    data = loadYaml(yamlText);
  } catch (err) {
    throw new Error(`Invalid DESIGN.md: YAML parse failed: ${(err as Error).message}`);
  }
  const root = asRecord(data);
  if (!root) {
    throw new Error("Invalid DESIGN.md: YAML frontmatter must be a mapping");
  }

  const tokens: Partial<Record<LiveVariable, string>> = {};
  const warnings: string[] = [];
  const sections: DesignSection[] = ["colors", "typography", "spacing", "diagram"];
  let sawSection = false;

  for (const section of sections) {
    const record = asRecord(root[section]);
    if (!record) continue;
    sawSection = true;
    for (const [rawKey, rawValue] of Object.entries(record)) {
      const variable = KEY_LOOKUP[section].get(normalizeKey(rawKey));
      if (!variable) continue;
      if (rawValue === null || rawValue === undefined) {
        warnings.push(`DESIGN.md token ${section}.${rawKey} is empty; ignored.`);
        continue;
      }
      if (typeof rawValue !== "string" && typeof rawValue !== "number") {
        warnings.push(`DESIGN.md token ${section}.${rawKey} must be a string; ignored.`);
        continue;
      }
      let value = String(rawValue).trim();
      if (value === "") continue;
      if (typeof rawValue === "number" && (variable === "--editor-font-size" || variable === "--editor-column-width" || variable === "--pele-radius")) {
        value = `${value}px`;
      }
      tokens[variable] = value;
    }
  }

  if (!sawSection) {
    throw new Error("Invalid DESIGN.md: expected at least one of colors / typography / spacing / diagram sections");
  }
  const colors = asRecord(root.colors);
  if (!colors) {
    throw new Error("Invalid DESIGN.md: missing colors section");
  }
  if (tokens["--bg-color"] === undefined && tokens["--text-color"] === undefined) {
    throw new Error("Invalid DESIGN.md: colors.background and colors.text are required");
  }

  const missing = LIVE_VARIABLES.filter((v) => tokens[v] === undefined);
  if (missing.length > 0) {
    warnings.push(`Missing ${missing.length} DESIGN.md token(s), fell back to ColaMD defaults: ${missing.join(", ")}`);
  }

  const str = (value: unknown): string | undefined =>
    typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

  return {
    tokens,
    warnings,
    name: str(root.name),
    title: str(root.title),
    description: str(root.description),
    specVersion: str(root.specVersion),
  };
}

// ── DESIGN.md compliance validation ──

export type DesignIssueLevel = "MUST" | "MUST_NOT" | "SHOULD" | "SHOULD_NOT";

export interface DesignValidationIssue {
  ruleId: string;
  level: DesignIssueLevel;
  message: string;
}

/** Detect whether a markdown file is a DESIGN.md document (vs a slides deck). */
export function isDesignMd(markdown: string): boolean {
  const text = markdown.replace(/^\uFEFF/, "");
  const fm = /^\s*---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (!fm?.[1]) return false;
  const body = fm[1];
  if (/^\s*spec:\s*["']?colamd-design\b/m.test(body)) return true;
  return /^\s*colors:\s*$/m.test(body) && (/^\s*typography:\s*$/m.test(body) || /^\s*diagram:\s*$/m.test(body));
}

/**
 * Validate a DESIGN.md document for compliance:
 * - DESIGN-01 (MUST): parseable YAML frontmatter with colors.background / colors.text
 * - DESIGN-02 (MUST_NOT): unsafe or declaration-breaking CSS values
 * - DESIGN-03 (SHOULD): missing live variables (fall back to ColaMD defaults on import)
 * - DESIGN-04 (MUST_NOT): `pt` units (use px / em / rem)
 * - DESIGN-05 (SHOULD): font stacks with CJK fallback ending in a generic family
 */
export function validateDesignMd(markdown: string): DesignValidationIssue[] {
  const issues: DesignValidationIssue[] = [];
  let parsed: ParsedDesignMd;
  try {
    parsed = parseDesignMd(markdown);
  } catch (err) {
    issues.push({ ruleId: "DESIGN-01", level: "MUST", message: (err as Error).message });
    return issues;
  }

  const missing = LIVE_VARIABLES.filter((v) => parsed.tokens[v] === undefined);
  if (missing.length > 0) {
    issues.push({
      ruleId: "DESIGN-03",
      level: "SHOULD",
      message: `Missing ${missing.length} live variable(s); import falls back to ColaMD defaults: ${missing.join(", ")}`,
    });
  }

  for (const [variable, value] of Object.entries(parsed.tokens)) {
    if (value === undefined) continue;
    if (/!important/i.test(value) || /[;{}<>]/.test(value) || /(?:url|expression)\s*\(|javascript\s*:/i.test(value)) {
      issues.push({
        ruleId: "DESIGN-02",
        level: "MUST_NOT",
        message: `${variable} contains unsafe or declaration-breaking CSS: ${value}`,
      });
    }
    if (/(?:^|[\s(,])-?\d*\.?\d+pt\b/i.test(value)) {
      issues.push({
        ruleId: "DESIGN-04",
        level: "MUST_NOT",
        message: `${variable} uses pt units (use px / em / rem): ${value}`,
      });
    }
  }

  const cjkFontRe = /(?:Noto (?:Serif|Sans) (?:SC|TC|HK|JP|KR|CJK)|Source Han|PingFang|Hiragino|Songti|SimSun|SimHei|Microsoft YaHei|微软雅黑|WenQuanYi|LXGW|KaiTi|STSong|Source Han|CJK)/i;
  const genericFontRe = /(?:^|,)\s*(?:serif|sans-serif|monospace|cursive|fantasy|system-ui)\s*$/i;
  for (const variable of ["--font-body", "--font-mono"] as const) {
    const value = parsed.tokens[variable];
    if (!value) continue;
    if (!genericFontRe.test(value) || !cjkFontRe.test(value)) {
      issues.push({
        ruleId: "DESIGN-05",
        level: "SHOULD",
        message: `${variable} should include a CJK fallback and end with a generic family: ${value}`,
      });
    }
  }
  return issues;
}

// ── seed palette derivation ──

function parseColorToHex(input: string | undefined): string | undefined {
  if (!input) return undefined;
  const value = input.trim().toLowerCase();
  const hex = /^#([0-9a-f]{3,8})$/.exec(value);
  if (hex) {
    const digits = hex[1] ?? "";
    const expanded = digits.length === 3 || digits.length === 4
      ? digits.slice(0, 3).split("").map((d) => d + d).join("")
      : digits.slice(0, 6);
    if (expanded.length !== 6) return undefined;
    return `#${expanded}`;
  }
  const fn = /^rgba?\(([^)]+)\)$/.exec(value);
  if (fn) {
    const parts = (fn[1] ?? "").split(/[,\s/]+/).filter(Boolean).slice(0, 3);
    if (parts.length < 3) return undefined;
    const rgb = parts.map((part) => {
      const pct = part.endsWith("%");
      const n = Number.parseFloat(part);
      return Number.isFinite(n) ? Math.max(0, Math.min(255, pct ? (n / 100) * 255 : n)) : 0;
    });
    return rgbToHex(rgb[0]!, rgb[1]!, rgb[2]!);
  }
  return undefined;
}

function mixHex(a: string, b: string, weight: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(
    ar + (br - ar) * weight,
    ag + (bg - ag) * weight,
    ab + (bb - ab) * weight
  );
}

function darkenHex(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(r * (1 - factor), g * (1 - factor), b * (1 - factor));
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

/** Rotate a color's hue to the target hue while keeping saturation and lightness. */
function alignHue(color: string, targetHue: number): string {
  const [r, g, b] = hexToRgb(color);
  const [, s, l] = rgbToHsl(r, g, b);
  return hslToHex(targetHue, s, l);
}

/** Derive a paradigm-consistent seed palette (all hex) from resolved DESIGN.md tokens. */
export function deriveSeedFromTokens(tokens: Partial<Record<LiveVariable, string>>): SeedPalette {
  const defaults = defaultSeedPalette();
  const bgRaw = tokens["--bg-color"] ?? DEFAULT_LIVE_TOKENS["--bg-color"];
  const textRaw = tokens["--text-color"] ?? DEFAULT_LIVE_TOKENS["--text-color"];
  const linkRaw = tokens["--link-color"] ?? DEFAULT_LIVE_TOKENS["--link-color"];

  const surface = parseColorToHex(bgRaw) ?? "#ffffff";
  const ink = parseColorToHex(textRaw) ?? "#24292f";
  const accent = parseColorToHex(linkRaw) ?? "#0969da";
  const dark = !isLightMode(surface);

  let panel = parseColorToHex(tokens["--code-bg"])
    ?? mixHex(surface, ink, dark ? 0.07 : 0.055);
  let panelAlt = parseColorToHex(tokens["--code-block-bg"])
    ?? mixHex(surface, ink, dark ? 0.16 : 0.12);

  // SL-04: keep surface / panel / panelAlt ordered (light: descending L, dark: ascending L)
  const lSurface = hslLightness(surface);
  const ordered = dark
    ? lSurface < hslLightness(panel) && hslLightness(panel) < hslLightness(panelAlt)
    : lSurface > hslLightness(panel) && hslLightness(panel) > hslLightness(panelAlt);
  if (!ordered) {
    panel = mixHex(surface, ink, dark ? 0.07 : 0.055);
    panelAlt = mixHex(surface, ink, dark ? 0.16 : 0.12);
  }

  let inkMuted = parseColorToHex(tokens["--text-secondary"])
    ?? parseColorToHex(DEFAULT_LIVE_TOKENS["--text-secondary"])
    ?? defaults.inkMuted;
  let inkDim = parseColorToHex(tokens["--text-muted"])
    ?? parseColorToHex(DEFAULT_LIVE_TOKENS["--text-muted"])
    ?? inkMuted;

  // NT-01: muted text colors must sit on the same hue axis as ink
  const inkHue = hslHue(ink);
  if (!sameHueAxis(ink, inkMuted, 3)) inkMuted = alignHue(inkMuted, inkHue);
  if (!sameHueAxis(ink, inkDim, 3)) inkDim = alignHue(inkDim, inkHue);

  let border = parseColorToHex(tokens["--border-color"])
    ?? parseColorToHex(DEFAULT_LIVE_TOKENS["--border-color"])
    ?? defaults.border;

  // NT-02: border must stand out from panel
  if (Math.abs(hslLightness(border) - hslLightness(panel)) < 0.08) {
    border = mixHex(panel, ink, dark ? 0.16 : 0.14);
  }

  const highlight = tokens["--highlight-bg"] ?? DEFAULT_LIVE_TOKENS["--highlight-bg"];
  const accentLight = sanitizeCssString(parseColorToHex(highlight) ?? highlight);

  return {
    accent,
    accentLight: accentLight || defaults.accentLight,
    accentDark: darkenHex(accent, 0.15),
    surface,
    panel,
    panelAlt,
    ink,
    inkMuted,
    inkDim,
    border,
    borderStrong: accent,
  };
}

/** Build a ThemeStyle from a DESIGN.md document (ready for the generator pipeline). */
export function designMdToThemeStyle(markdown: string, sourcePath: string): ThemeStyle {
  const parsed = parseDesignMd(markdown);
  const tokens = parsed.tokens;
  const withDefaults = (variable: LiveVariable): string => tokens[variable] ?? DEFAULT_LIVE_TOKENS[variable];

  const base = basename(sourcePath).replace(/\.md$/i, "").replace(/\.design$/i, "");
  const titleSlug = parsed.title
    ? parsed.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    : "";
  const name = parsed.name ?? (titleSlug || base);
  const seed = deriveSeedFromTokens(tokens);
  const seedTypography: SeedTypography = {
    ...defaultSeedTypography(),
    fontBody: sanitizeCssString(withDefaults("--font-body")),
    fontHeading: sanitizeCssString(withDefaults("--font-body")),
    fontCode: sanitizeCssString(withDefaults("--font-mono")),
    fontMermaid: "var(--font-body)",
    fontSizeRoot: withDefaults("--editor-font-size"),
  };
  const contentWidth = withDefaults("--editor-column-width");

  const style = makeThemeStyle(name, "design-md", sourcePath);
  style.description = parsed.description ?? parsed.title ?? `ColaMD theme imported from DESIGN.md (${basename(sourcePath)})`;
  style.seed = seed;
  style.seedTypography = seedTypography;
  style.contentWidth = contentWidth;
  style.colorSystemId = "";
  style.slidePreset = undefined;
  style.palette = {
    ...defaultPalette(),
    bgColor: seed.surface,
    textColor: seed.ink,
    headingColor: seed.ink,
    borderColor: seed.border,
    accentColor: seed.accent,
    codeBg: seed.panel,
    codeColor: seed.ink,
    codeBlockBg: seed.panelAlt,
    codeBlockText: withDefaults("--code-block-text"),
    blockquoteBg: seed.panel,
    blockquoteBorder: seed.accent,
    tableHeaderBg: seed.panel,
    selectionBg: seed.accentLight,
    textMuted: seed.inkMuted,
  };
  style.typography = {
    ...defaultTypography(),
    bodyFontFamily: seedTypography.fontBody,
    headingFontFamily: seedTypography.fontHeading,
    codeFontFamily: seedTypography.fontCode,
    baseFontSize: seedTypography.fontSizeRoot,
  };
  style.spacing = { ...defaultSpacing(), contentMaxWidth: contentWidth };
  style.syntax = defaultSyntax();

  // Carry every DESIGN.md token verbatim so CSS → DESIGN.md → CSS is idempotent.
  const live: Record<string, string> = {};
  for (const variable of LIVE_VARIABLES) {
    if (tokens[variable] !== undefined) live[variable] = tokens[variable]!;
  }
  style.liveTokens = live;

  const warnings = [...parsed.warnings];
  try {
    for (const issue of validateSeedPalette(seed)) {
      if (issue.ruleId.startsWith("CR-")) warnings.push(`Contrast warning [${issue.ruleId}]: ${issue.message}`);
    }
  } catch {
    // Non-hex seed values are already normalised; ignore unexpected palette errors here.
  }
  style.warnings = warnings;

  // Surface a contrast annotation for the most common case (link vs background).
  if (parseColorToHex(tokens["--link-color"]) && parseColorToHex(tokens["--bg-color"])) {
    const ratio = contrastRatio(parseColorToHex(tokens["--link-color"])!, parseColorToHex(tokens["--bg-color"])!);
    if (ratio < 4.5 && !warnings.some((w) => w.includes("CR-04"))) {
      style.warnings.push(`Contrast warning: link color vs background is ${ratio.toFixed(1)}:1 (< 4.5:1)`);
    }
  }
  return style;
}

/** Extractor for `.md` DESIGN.md sources (also auto-detected by `extract`). */
export class DesignMdExtractor implements Extractor {
  canHandle(source: string): boolean {
    return /\.md$/i.test(source) && existsSync(source) && !/^https?:\/\//i.test(source);
  }

  async extract(source: string): Promise<ThemeStyle> {
    const markdown = readFileSync(source, "utf-8");
    const mustIssues = validateDesignMd(markdown).filter(
      (i) => i.level === "MUST" || i.level === "MUST_NOT"
    );
    if (mustIssues.length > 0) {
      throw new Error(
        mustIssues.map((i) => `Invalid DESIGN.md [${i.ruleId}]: ${i.message}`).join("; ")
      );
    }
    return designMdToThemeStyle(markdown, source);
  }
}
