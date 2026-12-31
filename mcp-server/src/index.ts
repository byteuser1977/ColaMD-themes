#!/usr/bin/env node

/**
 * ColaMD-themes MCP Server
 * 
 * Exposes all ColaMD-themes CLI functionality as MCP tools:
 * - Theme extraction (from URL, DOCX, PDF, auto-detect)
 * - Theme management (list, validate, check-fonts)
 * - Color systems listing
 * - Export (HTML, PDF, batch)
 * - Theme registration & default setting
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ErrorCode,
  McpError,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { spawn } from "node:child_process";
import { resolve, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, "..");
// When running from dist/, __dirname is mcp-server/dist, so project root is ../../
// When running from src/ (tsx), __dirname is mcp-server/src, so project root is ../
const PROJECT_ROOT = resolve(__dirname, "../..");
const CTHEMES_CLI = resolve(PROJECT_ROOT, "dist/cli.js");

// Ensure CLI is built
if (!existsSync(CTHEMES_CLI)) {
  console.error("[MCP] CLI not built. Run `npm run build` in project root first.", { cwd: PROJECT_ROOT });
  process.exit(1);
}

// Shared implementations with the DSH native tools (list_themes / apply_theme / export_document).
let sharedToolsPromise: Promise<any> | undefined;
function loadSharedTools(): Promise<any> {
  if (sharedToolsPromise === undefined) {
    sharedToolsPromise = import(pathToFileURL(resolve(PROJECT_ROOT, "dist/theme-agent-tools.js")).href);
  }
  return sharedToolsPromise;
}

/**
 * Execute a cthemes command and return structured result
 */
async function runCThemesCommand(args: string[], cwd = PROJECT_ROOT): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  return new Promise((done) => {
    // 用当前 Node 可执行文件：桌面端 / MCP 客户端的 PATH 里未必有 `node`。
    const proc = spawn(process.execPath, [CTHEMES_CLI, ...args], {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, FORCE_COLOR: "0" }, // Disable color codes for cleaner output
    });

    const MAX_OUTPUT = 1024 * 1024; // 单次输出上限，避免把 MCP 响应撑爆
    let stdout = "";
    let stderr = "";
    let truncated = false;
    const append = (current: string, chunk: string): string => {
      if (current.length >= MAX_OUTPUT) {
        truncated = true;
        return current;
      }
      const next = current + chunk;
      if (next.length > MAX_OUTPUT) {
        truncated = true;
        return next.slice(0, MAX_OUTPUT);
      }
      return next;
    };

    proc.stdout?.on("data", (data) => { stdout = append(stdout, data.toString()); });
    proc.stderr?.on("data", (data) => { stderr = append(stderr, data.toString()); });

    // CLI 会拉起 Puppeteer：10 分钟没结束就终止，避免 MCP 调用永久挂起。
    const timer = setTimeout(() => {
      proc.kill();
      done({
        stdout: stdout.trim(),
        stderr: (stderr + "\n[timeout] 命令超过 10 分钟未结束，已终止").trim(),
        exitCode: 124,
      });
    }, 10 * 60 * 1000);

    proc.on("close", (code) => {
      clearTimeout(timer);
      const note = truncated ? "\n[truncated] 输出超过 1 MB，已截断" : "";
      done({ stdout: (stdout + note).trim(), stderr: stderr.trim(), exitCode: code ?? 0 });
    });

    proc.on("error", (err) => {
      clearTimeout(timer);
      done({ stdout: "", stderr: err.message, exitCode: 1 });
    });
  });
}

// ============================================================================
// Tool Definitions (Zod schemas for validation)
// ============================================================================

const ExtractCommonOptions = {
  name: z.string().optional().describe("Theme name"),
  output: z.string().optional().describe("Output CSS file path"),
  themesDir: z.string().optional().default("themes").describe("Themes directory"),
  colorSystem: z.string().optional().describe("Force a color system ID (use list_color_systems to see options)"),
  autoMatch: z.boolean().optional().describe("Auto-match a color system from the extracted palette"),
  force: z.boolean().optional().describe("Write the theme even when the generated CSS fails the 2.8.5 contract (CLI --force)"),
};

/**
 * When theme name contains non-ASCII characters (e.g. Chinese),
 * the CLI's safeName filter will strip them. To preserve the name,
 * we construct the full output path so CLI uses it directly.
 */
function resolveExtractOutput(name: string | undefined, output: string | undefined, themesDir: string): string | undefined {
  if (output) return output; // User explicitly provided output path
  if (!name) return undefined; // No name, let CLI decide
  // Check for non-ASCII characters
  const hasNonAscii = /[^\u0000-\u007F]/.test(name);
  if (!hasNonAscii) return undefined; // Pure ASCII, let CLI's safeName handle it
  // Construct full path to preserve the Chinese name
  const safeFileName = `${name}.css`;
  return join(PROJECT_ROOT, themesDir, safeFileName);
}

const ToolSchemas = {
  // Theme Extraction
  extract_from_url: z.object({
    url: z.string().url().describe("URL of the web page to extract theme from"),
    ...ExtractCommonOptions,
  }),

  extract_from_docx: z.object({
    file: z.string().describe("Path to the .docx file"),
    ...ExtractCommonOptions,
  }),

  extract_from_pdf: z.object({
    file: z.string().describe("Path to the PDF file"),
    ...ExtractCommonOptions,
  }),

  extract_from_design_md: z.object({
    file: z.string().describe("Path to the DESIGN.md file (YAML tokens + prose)"),
    ...ExtractCommonOptions,
  }),

  extract_auto: z.object({
    source: z.string().describe("URL, .docx file, or .pdf file (auto-detected); .md files are read as DESIGN.md"),
    ...ExtractCommonOptions,
  }),

  // Theme Management
  list_themes: z.object({
    themesDir: z.string().optional().default("themes").describe("Themes directory to scan"),
  }),

  apply_theme: z.object({
    id: z.string().describe("Theme id from list_themes"),
    themesDir: z.string().optional().default("themes").describe("Themes directory"),
  }),

  validate_theme: z.object({
    file: z.string().describe("Path to a theme CSS, slides markdown, or DESIGN.md file to validate"),
  }),

  check_fonts: z.object({
    theme: z.string().optional().describe("Theme name (built-in, registered custom, or .css file path); omit to check all"),
  }),

  // Color Systems
  list_color_systems: z.object({
    json: z.boolean().optional().default(false).describe("Output as JSON"),
  }),

  // Export
  export_html: z.object({
    input: z.string().describe("Path to .md file"),
    theme: z.string().optional().describe("Theme name (built-in, custom, or CSS file path)"),
    output: z.string().optional().describe("Output HTML file path"),
    offline: z.boolean().optional().default(false).describe("Resolve Iconify icons from local cache only"),
    iconCache: z.string().optional().describe("Iconify SVG cache directory"),
  }),

  export_pdf: z.object({
    input: z.string().describe("Path to .md file"),
    theme: z.string().optional().describe("Theme name (built-in, custom, or CSS file path)"),
    output: z.string().optional().describe("Output PDF file path"),
    format: z.enum(["A4", "Letter", "A3"]).optional().default("A4").describe("Page format"),
    tagged: z.boolean().optional().default(false).describe("Produce a tagged (accessible) PDF with /MarkInfo and /StructTreeRoot"),
    offline: z.boolean().optional().default(false).describe("Resolve Iconify icons from local cache only"),
    iconCache: z.string().optional().describe("Iconify SVG cache directory"),
  }),

  export_batch: z.object({
    inputs: z.array(z.string()).describe("Paths to .md files or directories (globs are not expanded — pass explicit paths)"),
    format: z.enum(["html", "pdf"]).optional().default("html").describe("Output format"),
    theme: z.string().optional().describe("Theme name"),
    outputDir: z.string().optional().default(".").describe("Output directory"),
  }),

  export_docx: z.object({
    input: z.string().describe("Path to .md file"),
    theme: z.string().optional().describe("Theme name (built-in, custom, or CSS file path)"),
    output: z.string().optional().describe("Output DOCX file path"),
  }),

  export_pptx: z.object({
    input: z.string().describe("Path to .md or slide-deck .md file"),
    theme: z.string().optional().describe("Theme name (built-in, custom, or CSS file path)"),
    output: z.string().optional().describe("Output PPTX file path"),
    offline: z.boolean().optional().default(false).describe("Resolve Iconify icons from local cache only"),
    iconCache: z.string().optional().describe("Iconify SVG cache directory"),
  }),

  export_document: z.object({
    format: z.enum(["pdf", "docx", "pptx"]).describe("Output format"),
    mode: z.enum(["document", "slides"]).optional().describe("Layout mode (default document; pptx defaults to slides)"),
    markdown: z.string().describe("Markdown source to export"),
    title: z.string().optional().describe("Optional document title"),
    tagged: z.boolean().optional().default(false).describe("PDF only: produce a tagged (accessible) PDF"),
  }),

  export_design_md: z.object({
    theme: z.string().optional().describe("Theme name (built-in, custom, or .css file path); omit to use the configured default"),
    output: z.string().optional().describe("Output DESIGN.md file path"),
    specVersion: z.string().optional().describe("DESIGN.md spec version label (default 2026-04)"),
    json: z.boolean().optional().default(true).describe("Return one-line JSON"),
  }),

  // Slides / PPT (ColaMD 2.7.13)
  ppt: z.object({
    input: z.string().describe("Path to the source .md file"),
    theme: z.string().optional().describe("Theme name (built-in, custom, or CSS file path)"),
    outputDir: z.string().optional().describe("Output directory (default: alongside the input)"),
    deckBrand: z.string().optional().describe("Deck chrome brand"),
    deckTitle: z.string().optional().describe("Deck chrome title"),
    deckMeta: z.string().optional().describe("Deck chrome meta (e.g. date)"),
    deckLogo: z.string().optional().describe("Deck chrome logo path"),
    adapt: z.boolean().optional().default(true).describe("Adapt page content to the layout contracts"),
    mdOnly: z.boolean().optional().default(false).describe("Stop after writing the deck markdown"),
    tagged: z.boolean().optional().default(false).describe("Produce a tagged (accessible) PDF"),
    offline: z.boolean().optional().default(false).describe("Resolve Iconify icons from local cache only"),
    iconCache: z.string().optional().describe("Iconify SVG cache directory"),
    json: z.boolean().optional().default(true).describe("Return one-line JSON (recommended for agents)"),
  }),

  to_slides: z.object({
    input: z.string().describe("Path to the source .md file"),
    output: z.string().optional().describe("Output deck .md path (default: <input>.slides.md)"),
    deckBrand: z.string().optional().describe("Deck chrome brand"),
    deckTitle: z.string().optional().describe("Deck chrome title"),
    deckMeta: z.string().optional().describe("Deck chrome meta"),
    deckLogo: z.string().optional().describe("Deck chrome logo path"),
    adapt: z.boolean().optional().default(true).describe("Adapt page content to the layout contracts"),
    json: z.boolean().optional().default(true).describe("Return one-line JSON"),
  }),

  export_slides: z.object({
    input: z.string().describe("Path to a deck .md file"),
    theme: z.string().optional().describe("Theme name"),
    output: z.string().optional().describe("Output PDF path"),
    tagged: z.boolean().optional().default(false).describe("Produce a tagged (accessible) PDF"),
    offline: z.boolean().optional().default(false).describe("Resolve Iconify icons from local cache only"),
    iconCache: z.string().optional().describe("Iconify SVG cache directory"),
    json: z.boolean().optional().default(true).describe("Return one-line JSON"),
  }),

  check_pdf: z.object({
    file: z.string().describe("Path to an exported .pdf"),
    deck: z.string().optional().describe("Companion deck markdown (enables page-count & chrome checks)"),
    tagged: z.boolean().optional().default(false).describe("Require tagged PDF structure (PDF-07 fails when missing)"),
    json: z.boolean().optional().default(true).describe("Return one-line JSON"),
  }),

  // Theme Registration
  set_theme: z.object({
    name: z.string().describe("Theme name (built-in or custom)"),
    css: z.string().optional().describe("Register as custom theme using this CSS file"),
    default: z.boolean().optional().describe("Set as the default export theme"),
    remove: z.boolean().optional().describe("Unregister a custom theme"),
  }),
};

// ============================================================================
// MCP Server Setup
// ============================================================================

const requirePkg = createRequire(import.meta.url);
const PACKAGE_VERSION = (() => {
  try {
    return String(requirePkg("../package.json").version ?? "0.0.0");
  } catch {
    return "0.0.0";
  }
})();

const server = new Server(
  {
    name: "colamd-themes",
    version: PACKAGE_VERSION,
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      // Theme Extraction
      {
        name: "extract_from_url",
        description: "Extract a ColaMD 2.8.5 contract theme from a web page URL. Analyzes CSS, computes color palette, generates theme CSS.",
        inputSchema: {
          type: "object",
          properties: {
            url: { type: "string", format: "uri", description: "URL of the web page to extract theme from" },
            name: { type: "string", description: "Theme name" },
            output: { type: "string", description: "Output CSS file path" },
            themesDir: { type: "string", description: "Themes directory", default: "themes" },
            colorSystem: { type: "string", description: "Force a color system ID" },
            autoMatch: { type: "boolean", description: "Auto-match a color system from the extracted palette" },
            force: { type: "boolean", description: "Write the theme even when the generated CSS fails the 2.8.5 contract (CLI --force)" },
          },
          required: ["url"],
        },
      },
      {
        name: "extract_from_docx",
        description: "Extract a theme from a .docx Word document. Reads styles (headings, tables, code blocks) and maps to theme variables.",
        inputSchema: {
          type: "object",
          properties: {
            file: { type: "string", description: "Path to the .docx file" },
            name: { type: "string", description: "Theme name" },
            output: { type: "string", description: "Output CSS file path" },
            themesDir: { type: "string", description: "Themes directory", default: "themes" },
            colorSystem: { type: "string", description: "Force a color system ID" },
            autoMatch: { type: "boolean", description: "Auto-match a color system from the extracted palette" },
            force: { type: "boolean", description: "Write the theme even when the generated CSS fails the 2.8.5 contract (CLI --force)" },
          },
          required: ["file"],
        },
      },
      {
        name: "extract_from_pdf",
        description: "Extract a theme from a PDF document using heuristic analysis of layout and typography.",
        inputSchema: {
          type: "object",
          properties: {
            file: { type: "string", description: "Path to the PDF file" },
            name: { type: "string", description: "Theme name" },
            output: { type: "string", description: "Output CSS file path" },
            themesDir: { type: "string", description: "Themes directory", default: "themes" },
            colorSystem: { type: "string", description: "Force a color system ID" },
            autoMatch: { type: "boolean", description: "Auto-match a color system from the extracted palette" },
            force: { type: "boolean", description: "Write the theme even when the generated CSS fails the 2.8.5 contract (CLI --force)" },
          },
          required: ["file"],
        },
      },
      {
        name: "extract_from_design_md",
        description: "Extract a ColaMD 2.8.5 contract theme CSS from a DESIGN.md file (YAML tokens + prose). Missing tokens fall back to ColaMD defaults; low-contrast palettes are reported as warnings.",
        inputSchema: {
          type: "object",
          properties: {
            file: { type: "string", description: "Path to the DESIGN.md file" },
            name: { type: "string", description: "Theme name" },
            output: { type: "string", description: "Output CSS file path" },
            themesDir: { type: "string", description: "Themes directory", default: "themes" },
            colorSystem: { type: "string", description: "Force a color system ID" },
            autoMatch: { type: "boolean", description: "Auto-match a color system from the extracted palette" },
            force: { type: "boolean", description: "Write the theme even when the generated CSS fails the 2.8.5 contract (CLI --force)" },
          },
          required: ["file"],
        },
      },
      {
        name: "extract_auto",
        description: "Auto-detect source type (URL, .docx, .pdf, or DESIGN.md) and extract theme.",
        inputSchema: {
          type: "object",
          properties: {
            source: { type: "string", description: "URL, .docx file, .pdf file, or DESIGN.md file" },
            name: { type: "string", description: "Theme name" },
            output: { type: "string", description: "Output CSS file path" },
            themesDir: { type: "string", description: "Themes directory", default: "themes" },
            colorSystem: { type: "string", description: "Force a color system ID" },
            autoMatch: { type: "boolean", description: "Auto-match a color system from the extracted palette" },
            force: { type: "boolean", description: "Write the theme even when the generated CSS fails the 2.8.5 contract (CLI --force)" },
          },
          required: ["source"],
        },
      },

      // Theme Management
      {
        name: "list_themes",
        description: "List all generated themes in the themes directory.",
        inputSchema: {
          type: "object",
          properties: {
            themesDir: { type: "string", description: "Themes directory to scan", default: "themes" },
          },
        },
      },
      {
        name: "apply_theme",
        description: "Switch the current ColaMD theme by id and persist the selection (shared with DSH native tools).",
        inputSchema: {
          type: "object",
          properties: {
            id: { type: "string", description: "Theme id from list_themes" },
            themesDir: { type: "string", description: "Themes directory", default: "themes" },
          },
          required: ["id"],
        },
      },
      {
        name: "validate_theme",
        description: "Validate a theme CSS against the ColaMD 2.8.5 contract and paradigm rules (15+ design constraints), or validate slides markdown / DESIGN.md files. Reports contrast, palette, and structural issues.",
        inputSchema: {
          type: "object",
          properties: {
            file: { type: "string", description: "Path to theme CSS file to validate" },
          },
          required: ["file"],
        },
      },
      {
        name: "check_fonts",
        description: "Check whether theme fonts are installed on the system. Helps avoid font fallback during export.",
        inputSchema: {
          type: "object",
          properties: {
            theme: { type: "string", description: "Theme name (built-in, registered custom, or .css file path); omit to check all" },
          },
        },
      },

      // Color Systems
      {
        name: "list_color_systems",
        description: "List all 15 built-in color systems (Morandi, Macaron, Nordic, Vintage, Mint, etc.) with their seed palettes.",
        inputSchema: {
          type: "object",
          properties: {
            json: { type: "boolean", description: "Output as JSON", default: false },
          },
        },
      },

      // Export
      {
        name: "export_html",
        description: "Export a Markdown file to standalone HTML with theme applied (supports :icon-<collection>:<name>: Iconify icons via offline / iconCache). Includes Mermaid diagrams and KaTeX math rendering.",
        inputSchema: {
          type: "object",
          properties: {
            input: { type: "string", description: "Path to .md file" },
            theme: { type: "string", description: "Theme name (built-in, custom, or CSS file path)" },
            output: { type: "string", description: "Output HTML file path" },
            offline: { type: "boolean", description: "Resolve Iconify icons from local cache only", default: false },
            iconCache: { type: "string", description: "Iconify SVG cache directory" },
          },
          required: ["input"],
        },
      },
      {
        name: "export_pdf",
        description: "Export a Markdown file to PDF with theme applied (supports :icon-<collection>:<name>: Iconify icons via offline / iconCache). Uses print media styles for faithful color reproduction.",
        inputSchema: {
          type: "object",
          properties: {
            input: { type: "string", description: "Path to .md file" },
            theme: { type: "string", description: "Theme name (built-in, custom, or CSS file path)" },
            output: { type: "string", description: "Output PDF file path" },
            format: { type: "string", enum: ["A4", "Letter", "A3"], description: "Page format", default: "A4" },
            tagged: { type: "boolean", description: "Produce a tagged (accessible) PDF with /MarkInfo and /StructTreeRoot", default: false },
            offline: { type: "boolean", description: "Resolve Iconify icons from local cache only", default: false },
            iconCache: { type: "string", description: "Iconify SVG cache directory" },
          },
          required: ["input"],
        },
      },
      {
        name: "export_batch",
        description: "Batch export multiple Markdown files to HTML or PDF with the same theme.",
        inputSchema: {
          type: "object",
          properties: {
            inputs: { type: "array", items: { type: "string" }, description: "Paths to .md files or directories (globs are not expanded — pass explicit paths)" },
            format: { type: "string", enum: ["html", "pdf"], description: "Output format", default: "html" },
            theme: { type: "string", description: "Theme name" },
            outputDir: { type: "string", description: "Output directory", default: "." },
          },
          required: ["inputs"],
        },
      },
      {
        name: "export_docx",
        description:
          "Export a Markdown file to DOCX (Word) preserving headings, lists, tables, code blocks, quotes and embedded images.",
        inputSchema: {
          type: "object",
          properties: {
            input: { type: "string", description: "Path to .md file" },
            theme: { type: "string", description: "Theme name (built-in, custom, or CSS file path)" },
            output: { type: "string", description: "Output DOCX file path" },
          },
          required: ["input"],
        },
      },
      {
        name: "export_pptx",
        description:
          "Export a Markdown or slide-deck file to PPTX (16:9 slides) preserving kicker, title, bullets, code, images and tables.",
        inputSchema: {
          type: "object",
          properties: {
            input: { type: "string", description: "Path to .md or slide-deck .md file" },
            theme: { type: "string", description: "Theme name (built-in, custom, or CSS file path)" },
            output: { type: "string", description: "Output PPTX file path" },
            offline: { type: "boolean", description: "Resolve Iconify icons from local cache only", default: false },
            iconCache: { type: "string", description: "Iconify SVG cache directory" },
          },
          required: ["input"],
        },
      },
      {
        name: "export_document",
        description:
          "Export Markdown content to PDF, DOCX, or PPTX with the current theme and return the output path (shared with DSH native tools).",
        inputSchema: {
          type: "object",
          properties: {
            format: { type: "string", enum: ["pdf", "docx", "pptx"], description: "Output format" },
            mode: { type: "string", enum: ["document", "slides"], description: "Layout mode (default document; pptx defaults to slides)" },
            markdown: { type: "string", description: "Markdown source to export" },
            title: { type: "string", description: "Optional document title" },
            tagged: { type: "boolean", description: "PDF only: produce a tagged (accessible) PDF", default: false },
          },
          required: ["format", "markdown"],
        },
      },
      {
        name: "export_design_md",
        description:
          "Export a ColaMD theme as a DESIGN.md file (YAML frontmatter with all 27 live variables in colors / typography / spacing / diagram sections, plus prose for AI coding agents).",
        inputSchema: {
          type: "object",
          properties: {
            theme: { type: "string", description: "Theme name (built-in, custom, or .css file path); omit to use the configured default" },
            output: { type: "string", description: "Output DESIGN.md file path" },
            specVersion: { type: "string", description: "DESIGN.md spec version label (default 2026-04)" },
            json: { type: "boolean", description: "Return one-line JSON", default: true },
          },
        },
      },
      {
        name: "ppt",
        description:
          "ONE-SHOT: markdown → slide-deck markdown → validated 16:9 PDF. Generates <input>.slides.md, " +
          "runs the directive/content contract, exports a 1440×810pt PDF and content-checks it (PDF-01~07). " +
          "Preferred over chaining to_slides + export_slides + check_pdf. Returns one line of JSON by default.",
        inputSchema: {
          type: "object",
          properties: {
            input: { type: "string", description: "Path to the source .md file" },
            theme: { type: "string", description: "Theme name (built-in, custom, or CSS file path)" },
            outputDir: { type: "string", description: "Output directory (default: alongside the input)" },
            deckBrand: { type: "string", description: "Deck chrome brand" },
            deckTitle: { type: "string", description: "Deck chrome title" },
            deckMeta: { type: "string", description: "Deck chrome meta (e.g. date)" },
            deckLogo: { type: "string", description: "Deck chrome logo path" },
            adapt: { type: "boolean", description: "Adapt page content to the layout contracts", default: true },
            mdOnly: { type: "boolean", description: "Stop after writing the deck markdown", default: false },
            tagged: { type: "boolean", description: "Produce a tagged (accessible) PDF", default: false },
            offline: { type: "boolean", description: "Resolve Iconify icons from local cache only", default: false },
            iconCache: { type: "string", description: "Iconify SVG cache directory" },
            json: { type: "boolean", description: "Return one-line JSON", default: true },
          },
          required: ["input"],
        },
      },
      {
        name: "to_slides",
        description:
          "Convert a markdown document into slide-deck markdown only (15 ColaMD 2.8.5 layouts, auto pagination, " +
          "content adaptation + contract self-check). Use when the deck markdown itself is the deliverable.",
        inputSchema: {
          type: "object",
          properties: {
            input: { type: "string", description: "Path to the source .md file" },
            output: { type: "string", description: "Output deck .md path (default: <input>.slides.md)" },
            deckBrand: { type: "string", description: "Deck chrome brand" },
            deckTitle: { type: "string", description: "Deck chrome title" },
            deckMeta: { type: "string", description: "Deck chrome meta" },
            deckLogo: { type: "string", description: "Deck chrome logo path" },
            adapt: { type: "boolean", description: "Adapt page content to the layout contracts", default: true },
            json: { type: "boolean", description: "Return one-line JSON", default: true },
          },
          required: ["input"],
        },
      },
      {
        name: "export_slides",
        description:
          "Export an existing deck markdown to a 16:9 slide PDF (1440×810pt) and content-check it (supports :icon-<collection>:<name>: Iconify icons via offline / iconCache). " +
          "Input must already contain <!-- deck ... --> or <!-- slide: ... --> directives.",
        inputSchema: {
          type: "object",
          properties: {
            input: { type: "string", description: "Path to a deck .md file" },
            theme: { type: "string", description: "Theme name" },
            output: { type: "string", description: "Output PDF path" },
            tagged: { type: "boolean", description: "Produce a tagged (accessible) PDF", default: false },
            offline: { type: "boolean", description: "Resolve Iconify icons from local cache only", default: false },
            iconCache: { type: "string", description: "Iconify SVG cache directory" },
            json: { type: "boolean", description: "Return one-line JSON", default: true },
          },
          required: ["input"],
        },
      },
      {
        name: "check_pdf",
        description:
          "Content-check an exported PDF: PDF-01~07 (parses, paper size consistency, 16:9 for decks, " +
          "page count vs deck, blank pages, deck chrome, tagged structure). Pass deck to enable page-count/chrome checks; " +
          "tagged requires /MarkInfo + /StructTreeRoot (PDF-07).",
        inputSchema: {
          type: "object",
          properties: {
            file: { type: "string", description: "Path to an exported .pdf" },
            deck: { type: "string", description: "Companion deck markdown" },
            tagged: { type: "boolean", description: "Require tagged PDF structure (PDF-07 fails when missing)", default: false },
            json: { type: "boolean", description: "Return one-line JSON", default: true },
          },
          required: ["file"],
        },
      },

      // Theme Registration
      {
        name: "set_theme",
        description: "Register a custom theme CSS, set default theme, or unregister a custom theme.",
        inputSchema: {
          type: "object",
          properties: {
            name: { type: "string", description: "Theme name (built-in or custom)" },
            css: { type: "string", description: "Register as custom theme using this CSS file" },
            default: { type: "boolean", description: "Set as the default export theme" },
            remove: { type: "boolean", description: "Unregister a custom theme" },
          },
          required: ["name"],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result: { stdout: string; stderr: string; exitCode: number };

    switch (name) {
      // Theme Extraction
      case "extract_from_url": {
        const parsed = ToolSchemas.extract_from_url.parse(args);
        const cmdArgs = ["from-url", parsed.url];
        if (parsed.name) cmdArgs.push("-n", parsed.name);
        const resolvedOutput = resolveExtractOutput(parsed.name, parsed.output, parsed.themesDir);
        if (resolvedOutput) cmdArgs.push("-o", resolvedOutput);
        if (parsed.themesDir) cmdArgs.push("-d", parsed.themesDir);
        if (parsed.colorSystem) cmdArgs.push("-c", parsed.colorSystem);
        if (parsed.autoMatch) cmdArgs.push("-A");
        if (parsed.force) cmdArgs.push("--force");
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      case "extract_from_docx": {
        const parsed = ToolSchemas.extract_from_docx.parse(args);
        const cmdArgs = ["from-docx", parsed.file];
        if (parsed.name) cmdArgs.push("-n", parsed.name);
        const resolvedOutput2 = resolveExtractOutput(parsed.name, parsed.output, parsed.themesDir);
        if (resolvedOutput2) cmdArgs.push("-o", resolvedOutput2);
        if (parsed.themesDir) cmdArgs.push("-d", parsed.themesDir);
        if (parsed.colorSystem) cmdArgs.push("-c", parsed.colorSystem);
        if (parsed.autoMatch) cmdArgs.push("-A");
        if (parsed.force) cmdArgs.push("--force");
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      case "extract_from_pdf": {
        const parsed = ToolSchemas.extract_from_pdf.parse(args);
        const cmdArgs = ["from-pdf", parsed.file];
        if (parsed.name) cmdArgs.push("-n", parsed.name);
        const resolvedOutput3 = resolveExtractOutput(parsed.name, parsed.output, parsed.themesDir);
        if (resolvedOutput3) cmdArgs.push("-o", resolvedOutput3);
        if (parsed.themesDir) cmdArgs.push("-d", parsed.themesDir);
        if (parsed.colorSystem) cmdArgs.push("-c", parsed.colorSystem);
        if (parsed.autoMatch) cmdArgs.push("-A");
        if (parsed.force) cmdArgs.push("--force");
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      case "extract_from_design_md": {
        const parsed = ToolSchemas.extract_from_design_md.parse(args);
        const cmdArgs = ["from-design-md", parsed.file];
        if (parsed.name) cmdArgs.push("-n", parsed.name);
        const resolvedOutput5 = resolveExtractOutput(parsed.name, parsed.output, parsed.themesDir);
        if (resolvedOutput5) cmdArgs.push("-o", resolvedOutput5);
        if (parsed.themesDir) cmdArgs.push("-d", parsed.themesDir);
        if (parsed.colorSystem) cmdArgs.push("-c", parsed.colorSystem);
        if (parsed.autoMatch) cmdArgs.push("-A");
        if (parsed.force) cmdArgs.push("--force");
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      case "extract_auto": {
        const parsed = ToolSchemas.extract_auto.parse(args);
        const cmdArgs = ["extract", parsed.source];
        if (parsed.name) cmdArgs.push("-n", parsed.name);
        const resolvedOutput4 = resolveExtractOutput(parsed.name, parsed.output, parsed.themesDir);
        if (resolvedOutput4) cmdArgs.push("-o", resolvedOutput4);
        if (parsed.themesDir) cmdArgs.push("-d", parsed.themesDir);
        if (parsed.colorSystem) cmdArgs.push("-c", parsed.colorSystem);
        if (parsed.autoMatch) cmdArgs.push("-A");
        if (parsed.force) cmdArgs.push("--force");
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      // Theme Management
      case "list_themes": {
        const parsed = ToolSchemas.list_themes.parse(args);
        const shared = await loadSharedTools();
        const listed = await shared.listAgentThemes({ themesDir: resolve(PROJECT_ROOT, parsed.themesDir) });
        result = { stdout: listed.message, stderr: "", exitCode: 0 };
        break;
      }

      case "apply_theme": {
        const parsed = ToolSchemas.apply_theme.parse(args);
        const shared = await loadSharedTools();
        const applied = await shared.applyAgentTheme(parsed.id, {
          themesDir: resolve(PROJECT_ROOT, parsed.themesDir),
        });
        result = { stdout: applied.message, stderr: applied.ok ? "" : applied.message, exitCode: applied.ok ? 0 : 1 };
        break;
      }

      case "validate_theme": {
        const parsed = ToolSchemas.validate_theme.parse(args);
        result = await runCThemesCommand(["validate", parsed.file]);
        break;
      }

      case "check_fonts": {
        const parsed = ToolSchemas.check_fonts.parse(args);
        const cmdArgs = ["check-fonts"];
        if (parsed.theme) cmdArgs.push(parsed.theme);
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      // Color Systems
      case "list_color_systems": {
        const parsed = ToolSchemas.list_color_systems.parse(args);
        const cmdArgs = ["color-systems"];
        if (parsed.json) cmdArgs.push("-j");
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      // Export
      case "export_html": {
        const parsed = ToolSchemas.export_html.parse(args);
        const cmdArgs = ["export-html", parsed.input];
        if (parsed.theme) cmdArgs.push("-t", parsed.theme);
        if (parsed.output) cmdArgs.push("-o", parsed.output);
        if (parsed.offline) cmdArgs.push("--offline");
        if (parsed.iconCache) cmdArgs.push("--icon-cache", parsed.iconCache);
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      case "export_pdf": {
        const parsed = ToolSchemas.export_pdf.parse(args);
        const cmdArgs = ["export-pdf", parsed.input];
        if (parsed.theme) cmdArgs.push("-t", parsed.theme);
        if (parsed.output) cmdArgs.push("-o", parsed.output);
        if (parsed.format) cmdArgs.push("--format", parsed.format);
        if (parsed.tagged) cmdArgs.push("--tagged");
        if (parsed.offline) cmdArgs.push("--offline");
        if (parsed.iconCache) cmdArgs.push("--icon-cache", parsed.iconCache);
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      case "export_batch": {
        const parsed = ToolSchemas.export_batch.parse(args);
        const cmdArgs = ["export", "--format", parsed.format, ...parsed.inputs];
        if (parsed.theme) cmdArgs.push("-t", parsed.theme);
        if (parsed.outputDir) cmdArgs.push("-d", parsed.outputDir);
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      case "export_docx": {
        const parsed = ToolSchemas.export_docx.parse(args);
        const cmdArgs = ["export-docx", parsed.input];
        if (parsed.theme) cmdArgs.push("-t", parsed.theme);
        if (parsed.output) cmdArgs.push("-o", parsed.output);
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      case "export_pptx": {
        const parsed = ToolSchemas.export_pptx.parse(args);
        const cmdArgs = ["export-pptx", parsed.input];
        if (parsed.theme) cmdArgs.push("-t", parsed.theme);
        if (parsed.output) cmdArgs.push("-o", parsed.output);
        if (parsed.offline) cmdArgs.push("--offline");
        if (parsed.iconCache) cmdArgs.push("--icon-cache", parsed.iconCache);
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      case "export_document": {
        const parsed = ToolSchemas.export_document.parse(args);
        const shared = await loadSharedTools();
        const exported = await shared.exportAgentDocument({
          format: parsed.format,
          mode: parsed.mode,
          markdown: parsed.markdown,
          title: parsed.title,
          tagged: parsed.tagged === true,
          themesDir: resolve(PROJECT_ROOT, "themes"),
        });
        result = { stdout: exported.message, stderr: exported.ok ? "" : exported.message, exitCode: exported.ok ? 0 : 1 };
        break;
      }

      case "export_design_md": {
        const parsed = ToolSchemas.export_design_md.parse(args);
        const cmdArgs = ["export-design-md"];
        if (parsed.theme) cmdArgs.push("-t", parsed.theme);
        if (parsed.output) cmdArgs.push("-o", parsed.output);
        if (parsed.specVersion) cmdArgs.push("--spec-version", parsed.specVersion);
        if (parsed.json) cmdArgs.push("--json");
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      // Slides / PPT
      case "ppt": {
        const parsed = ToolSchemas.ppt.parse(args);
        const cmdArgs = ["ppt", parsed.input];
        if (parsed.theme) cmdArgs.push("-t", parsed.theme);
        if (parsed.outputDir) cmdArgs.push("-d", parsed.outputDir);
        if (parsed.deckBrand) cmdArgs.push("--deck-brand", parsed.deckBrand);
        if (parsed.deckTitle) cmdArgs.push("--deck-title", parsed.deckTitle);
        if (parsed.deckMeta) cmdArgs.push("--deck-meta", parsed.deckMeta);
        if (parsed.deckLogo) cmdArgs.push("--deck-logo", parsed.deckLogo);
        if (parsed.adapt === false) cmdArgs.push("--no-adapt");
        if (parsed.mdOnly) cmdArgs.push("--md-only");
        if (parsed.tagged) cmdArgs.push("--tagged");
        if (parsed.offline) cmdArgs.push("--offline");
        if (parsed.iconCache) cmdArgs.push("--icon-cache", parsed.iconCache);
        if (parsed.json) cmdArgs.push("--json");
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      case "to_slides": {
        const parsed = ToolSchemas.to_slides.parse(args);
        const cmdArgs = ["to-slides", parsed.input];
        if (parsed.output) cmdArgs.push("-o", parsed.output);
        if (parsed.deckBrand) cmdArgs.push("--deck-brand", parsed.deckBrand);
        if (parsed.deckTitle) cmdArgs.push("--deck-title", parsed.deckTitle);
        if (parsed.deckMeta) cmdArgs.push("--deck-meta", parsed.deckMeta);
        if (parsed.deckLogo) cmdArgs.push("--deck-logo", parsed.deckLogo);
        if (parsed.adapt === false) cmdArgs.push("--no-adapt");
        if (parsed.json) cmdArgs.push("--json");
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      case "export_slides": {
        const parsed = ToolSchemas.export_slides.parse(args);
        const cmdArgs = ["export-slides", parsed.input];
        if (parsed.theme) cmdArgs.push("-t", parsed.theme);
        if (parsed.output) cmdArgs.push("-o", parsed.output);
        if (parsed.tagged) cmdArgs.push("--tagged");
        if (parsed.offline) cmdArgs.push("--offline");
        if (parsed.iconCache) cmdArgs.push("--icon-cache", parsed.iconCache);
        if (parsed.json) cmdArgs.push("--json");
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      case "check_pdf": {
        const parsed = ToolSchemas.check_pdf.parse(args);
        const cmdArgs = ["check-pdf", parsed.file];
        if (parsed.deck) cmdArgs.push("-d", parsed.deck);
        if (parsed.tagged) cmdArgs.push("--tagged");
        if (parsed.json) cmdArgs.push("--json");
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      // Theme Registration
      case "set_theme": {
        const parsed = ToolSchemas.set_theme.parse(args);
        const cmdArgs = ["set-theme", parsed.name];
        if (parsed.css) cmdArgs.push("--css", parsed.css);
        if (parsed.default) cmdArgs.push("--default");
        if (parsed.remove) cmdArgs.push("--remove");
        result = await runCThemesCommand(cmdArgs);
        break;
      }

      default:
        throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
    }

    // Format response
    const isError = result.exitCode !== 0;
    const content = result.stdout || result.stderr || (isError ? "Command failed with no output" : "Command completed successfully");

    return {
      content: [
        {
          type: "text",
          text: content,
        },
      ],
      isError,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new McpError(ErrorCode.InvalidParams, `Invalid arguments: ${error.errors.map(e => `${e.path.join(".")}: ${e.message}`).join(", ")}`);
    }
    if (error instanceof McpError) throw error;
    throw new McpError(ErrorCode.InternalError, `Tool execution failed: ${(error as Error).message}`);
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[MCP] ColaMD-themes server started");
}

main().catch((err) => {
  console.error("[MCP] Fatal error:", err);
  process.exit(1);
});
