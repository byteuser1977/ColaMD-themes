/**
 * Shared theme/export operations used by both the DSH host plugin (native
 * tools + slash commands) and the MCP server, so the two integrations never
 * drift apart.
 */

import path from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";

import {
  loadThemeCatalog,
  themeFilePath,
  type ThemeEntry,
  type ThemeGroup,
  type ThemeTone,
} from "./dsh-theme-catalog.js";
import { preRenderMermaidBlocks } from "./dsh-preview.js";
import { exportDocument, type ExportFormat, type ExportMode, type ExportedFile } from "./dsh-export.js";
import type { IconResolveOptions } from "./iconify.js";

export interface UiState {
  theme?: string;
}

/** Selection file shared by the DSH UI, slash commands, and native tools. */
export function uiStateFile(): string {
  const override = process.env.COLAMD_THEMES_DSH_STATE;
  return override !== undefined && override.trim() !== ""
    ? path.resolve(override.trim())
    : path.join(homedir(), ".colamd-themes", "dsh-ui.json");
}

/** Output directory for `/export` and `export_document`. */
export function exportDir(): string {
  const override = process.env.COLAMD_THEMES_EXPORT_DIR;
  return override !== undefined && override.trim() !== ""
    ? path.resolve(override.trim())
    : path.join(homedir(), ".colamd-themes", "exports");
}

export async function readUiState(): Promise<UiState> {
  try {
    const raw = await readFile(uiStateFile(), "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed === "object" && parsed !== null && typeof (parsed as UiState).theme === "string") {
      return { theme: (parsed as UiState).theme };
    }
    return {};
  } catch {
    return {};
  }
}

export async function writeUiState(state: UiState): Promise<void> {
  const file = uiStateFile();
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(state, null, 2)}\n`, "utf8");
}

/** Current selection: fall back to elegant, then the first catalog entry. */
export function resolveSelection(entries: ThemeEntry[], stored: UiState): string {
  const ids = new Set(entries.map((entry) => entry.id));
  if (stored.theme !== undefined && ids.has(stored.theme)) return stored.theme;
  if (ids.has("elegant")) return "elegant";
  return entries[0]?.id ?? "";
}

/** Read a theme stylesheet after whitelisting its id against the catalog. */
export async function readThemeCssById(
  themesDir: string,
  entries: ThemeEntry[],
  id: string
): Promise<string | undefined> {
  const found = entries.find((entry) => entry.id === id);
  if (found === undefined) return undefined;
  try {
    return await readFile(themeFilePath(found, themesDir), "utf8");
  } catch {
    return undefined;
  }
}

/** Compact catalog entry returned by the agent-facing `list_themes` tool. */
export interface ThemeToolEntry {
  id: string;
  title: string;
  tone: ThemeTone;
  group: ThemeGroup;
}

export interface ListAgentThemesResult {
  ok: true;
  count: number;
  selected: string;
  themes: ThemeToolEntry[];
  message: string;
}

export async function listAgentThemes(options: { themesDir: string }): Promise<ListAgentThemesResult> {
  const entries = await loadThemeCatalog(options.themesDir);
  const selected = resolveSelection(entries, await readUiState());
  const themes: ThemeToolEntry[] = entries.map(({ id, title, tone, group }) => ({ id, title, tone, group }));
  const lines = themes.map(
    (theme) => `${theme.id === selected ? "* " : "  "}${theme.id} — ${theme.title} [${theme.tone}/${theme.group}]`
  );
  return {
    ok: true,
    count: themes.length,
    selected,
    themes,
    message: `可用主题 / Themes (${themes.length}) · 当前 / current: ${selected}\n${lines.join("\n")}`,
  };
}

export interface ApplyAgentThemeResult {
  ok: boolean;
  id: string;
  title?: string;
  tone?: ThemeTone;
  group?: ThemeGroup;
  message: string;
}

export async function applyAgentTheme(
  id: string,
  options: { themesDir: string }
): Promise<ApplyAgentThemeResult> {
  const trimmed = id.trim();
  if (trimmed === "") {
    return {
      ok: false,
      id: "",
      message: "缺少主题 id / Missing theme id. Use list_themes or /theme list to browse themes.",
    };
  }
  const entries = await loadThemeCatalog(options.themesDir);
  const found = entries.find((entry) => entry.id === trimmed);
  if (found === undefined) {
    return {
      ok: false,
      id: trimmed,
      message: `未知主题 / Unknown theme: ${trimmed}. Use list_themes or /theme list to browse ${entries.length} themes.`,
    };
  }
  await writeUiState({ theme: found.id });
  return {
    ok: true,
    id: found.id,
    title: found.title,
    tone: found.tone,
    group: found.group,
    message: `已切换主题 / Theme switched: ${found.id} — ${found.title}`,
  };
}

/** PDF export pre-renders mermaid blocks exactly like the HTTP route. */
export async function buildExportDocument(input: {
  format: ExportFormat;
  mode: ExportMode;
  markdown: string;
  theme: ThemeEntry;
  css: string;
  title: string;
  base?: string;
  /** PDF：产出 tagged/可访问 PDF。 */
  tagged?: boolean;
  /** Iconify cache / offline options. */
  iconOptions?: IconResolveOptions;
}): Promise<ExportedFile> {
  const markdown = input.format === "pdf" ? await preRenderMermaidBlocks(input.markdown) : input.markdown;
  return exportDocument({
    format: input.format,
    mode: input.mode,
    markdown,
    theme: input.theme,
    css: input.css,
    title: input.title,
    base: input.base,
    tagged: input.tagged,
    iconOptions: input.iconOptions,
  });
}

export interface ExportAgentDocumentInput {
  format: ExportFormat;
  mode?: ExportMode;
  markdown: string;
  title?: string;
  /** Explicit theme override; omitted uses the persisted selection. */
  themeId?: string;
  base?: string;
  /** PDF：产出 tagged/可访问 PDF。 */
  tagged?: boolean;
  themesDir: string;
  /** Defaults to `~/.colamd-themes/exports/`. */
  outputDir?: string;
}

export interface ExportAgentDocumentResult {
  ok: boolean;
  format: ExportFormat;
  mode: ExportMode;
  theme: string;
  title: string;
  filename: string;
  path: string;
  message: string;
}

const EXPORT_LABELS: Record<string, string> = {
  "pdf/document": "PDF",
  "pdf/slides": "slides PDF",
  "docx/document": "DOCX",
  "pptx/slides": "PPTX",
};

export async function exportAgentDocument(
  input: ExportAgentDocumentInput
): Promise<ExportAgentDocumentResult> {
  const format = input.format;
  const requestedMode = input.mode;
  const mode: ExportMode = requestedMode ?? (format === "pptx" ? "slides" : "document");
  const baseResult = {
    format,
    mode,
    theme: input.themeId ?? "",
    title: input.title ?? "",
    filename: "",
    path: "",
  };
  if (format !== "pdf" && format !== "docx" && format !== "pptx") {
    return { ...baseResult, ok: false, message: `未知导出格式 / Unknown export format: ${String(format)}` };
  }
  if (mode !== "document" && mode !== "slides") {
    return { ...baseResult, ok: false, message: `未知导出模式 / Unknown export mode: ${String(mode)}` };
  }
  if (format === "pptx" && mode !== "slides") {
    return { ...baseResult, ok: false, message: "pptx 仅支持 slides 模式 / pptx requires mode: \"slides\"" };
  }
  if (format === "docx" && mode === "slides") {
    return { ...baseResult, ok: false, message: "docx 仅支持 document 模式 / docx only supports mode: \"document\"" };
  }
  if (typeof input.markdown !== "string" || input.markdown.trim() === "") {
    return { ...baseResult, ok: false, message: "Markdown 内容为空 / Markdown content is empty" };
  }
  const entries = await loadThemeCatalog(input.themesDir);
  let id: string;
  if (input.themeId !== undefined && input.themeId.trim() !== "") {
    id = input.themeId.trim();
    if (!entries.some((entry) => entry.id === id)) {
      return { ...baseResult, ok: false, message: `未知主题 / Unknown theme: ${id}` };
    }
  } else {
    id = resolveSelection(entries, await readUiState());
  }
  const entry = entries.find((item) => item.id === id);
  const css = entry === undefined ? undefined : await readThemeCssById(input.themesDir, entries, id);
  if (entry === undefined || css === undefined) {
    return { ...baseResult, ok: false, message: `主题不可用 / theme unavailable: ${id}` };
  }
  const title = input.title !== undefined && input.title.trim() !== "" ? input.title.trim() : entry.title;
  try {
    const file = await buildExportDocument({
      format,
      mode,
      markdown: input.markdown,
      theme: entry,
      css,
      title,
      base: input.base,
      tagged: input.tagged,
    });
    const dir = input.outputDir !== undefined ? path.resolve(input.outputDir) : exportDir();
    await mkdir(dir, { recursive: true });
    const outputPath = path.join(dir, file.filename);
    await writeFile(outputPath, file.bytes);
    const label = EXPORT_LABELS[`${format}/${mode}`] ?? format.toUpperCase();
    return {
      ok: true,
      format,
      mode,
      theme: id,
      title,
      filename: file.filename,
      path: outputPath,
      message: `已导出 / Exported ${label}: ${outputPath}（主题 / theme: ${id}）`,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    const hint =
      format === "pdf"
        ? " PDF 导出需要 Puppeteer 自带 Chromium；可执行 npm rebuild puppeteer 或改用 docx/pptx。 / PDF export needs Chromium; try docx or pptx."
        : "";
    return {
      ...baseResult,
      ok: false,
      theme: id,
      title,
      message: `导出失败 / Export failed: ${message.slice(0, 300)}${hint}`,
    };
  }
}
