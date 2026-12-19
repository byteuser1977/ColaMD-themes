/**
 * Theme configuration persistence.
 *
 * Stores default theme and registered custom themes in ~/.colamd-themes/config.json
 * Uses async file I/O to avoid blocking the event loop.
 */

import { mkdir, readFile, writeFile, access, rename, open, unlink } from "node:fs/promises";
import { statSync } from "node:fs";
import { join, basename, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { CLIError, ErrorCode } from "./utils/cli-utils.js";
import { validateThemeSecurity } from "./validators.js";

const CONFIG_DIR = join(homedir(), ".colamd-themes");
const CONFIG_FILE = join(CONFIG_DIR, "config.json");

/** Maximum allowed CSS file size (1MB) to prevent OOM attacks */
const MAX_CSS_SIZE = 1024 * 1024;

/** Built-in themes provided by @bytechain.cn/colamd */
export const BUILTIN_THEMES = ["light", "dark", "elegant", "newsprint"] as const;
export type BuiltinTheme = (typeof BUILTIN_THEMES)[number];

export interface ThemeConfig {
  /** Default theme name (built-in or custom) */
  defaultTheme: string;
  /** Registered custom themes: name → CSS file path */
  themes: Record<string, string>;
}

/** 归一化配置：任何形状异常都回退到安全默认，避免后续属性访问抛 TypeError。 */
function normalizeConfig(raw: unknown): ThemeConfig {
  const fallback: ThemeConfig = { defaultTheme: "elegant", themes: {} };
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return fallback;
  const obj = raw as { defaultTheme?: unknown; themes?: unknown };
  const themes: Record<string, string> = {};
  if (typeof obj.themes === "object" && obj.themes !== null && !Array.isArray(obj.themes)) {
    for (const [key, value] of Object.entries(obj.themes as Record<string, unknown>)) {
      // 拒绝原型链相关的键名，避免 `toString` / `constructor` 被当成已注册主题。
      if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
      if (typeof value === "string") themes[key] = value;
    }
  }
  return {
    defaultTheme:
      typeof obj.defaultTheme === "string" && obj.defaultTheme !== "" ? obj.defaultTheme : fallback.defaultTheme,
    themes,
  };
}

async function readConfig(): Promise<ThemeConfig> {
  try {
    await access(CONFIG_FILE);
    const data = await readFile(CONFIG_FILE, "utf-8");
    return normalizeConfig(JSON.parse(data));
  } catch {
    return { defaultTheme: "elegant", themes: {} };
  }
}

async function writeConfig(config: ThemeConfig): Promise<void> {
  try {
    await access(CONFIG_DIR);
  } catch {
    await mkdir(CONFIG_DIR, { recursive: true });
  }
  const tmpPath = `${CONFIG_FILE}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmpPath, JSON.stringify(config, null, 2), "utf-8");
  await rename(tmpPath, CONFIG_FILE);
}

/**
 * 读-改-写之间加一把跨进程锁（独占创建 `.lock`），避免并发 `set-theme` 丢更新。
 * 抢不到锁时退化为无锁写——配置写入不能因为锁竞争而卡住用户。
 * 超时退化时绝不能 unlink：锁文件属于另一个持锁进程，删掉会让后续竞争者
 * 提前获得锁、真正持锁进程还在写，互斥被级联破坏。
 */
async function withConfigLock<T>(fn: () => Promise<T>): Promise<T> {
  const lockPath = `${CONFIG_FILE}.lock`;
  const deadline = Date.now() + 2000;
  let acquired = false;
  for (;;) {
    try {
      const handle = await open(lockPath, "wx");
      // 先记 acquired 再 close：close 极罕见地抛错时若不置位，finally 不会
      // unlink，锁文件永久残留，后续所有写入都退化为无锁。
      acquired = true;
      await handle.close();
      break;
    } catch {
      if (Date.now() > deadline) break;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  }
  try {
    return await fn();
  } finally {
    if (acquired) {
      await unlink(lockPath).catch(() => {});
    }
  }
}

/** Get the full config. */
export async function getConfig(): Promise<ThemeConfig> {
  return readConfig();
}

/** Set the default theme (built-in name or registered custom name). */
export async function setDefaultTheme(name: string): Promise<void> {
  await withConfigLock(async () => {
    const config = await readConfig();
    config.defaultTheme = name;
    await writeConfig(config);
  });
}

/**
 * Register a custom theme.
 * @param name  Unique name (will be prefixed with "custom:" when applied)
 * @param cssPath  Absolute path to the CSS file
 */
export async function registerTheme(name: string, cssPath: string): Promise<void> {
  await withConfigLock(async () => {
    const config = await readConfig();
    config.themes[name] = cssPath;
    await writeConfig(config);
  });
}

/** Remove a registered custom theme. */
export async function unregisterTheme(name: string): Promise<boolean> {
  return withConfigLock(async () => {
    const config = await readConfig();
    if (!Object.prototype.hasOwnProperty.call(config.themes, name)) return false;
    delete config.themes[name];
    await writeConfig(config);
    return true;
  });
}

/**
 * Sanitize theme name from file path.
 * Removes special characters and limits length to prevent injection.
 */
function sanitizeName(path: string): string {
  return basename(path, ".css")
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 50) || "custom";
}

/**
 * Validate CSS file before reading.
 * Checks extension, size, and basic content validity.
 */
async function validateCssFile(filePath: string): Promise<void> {
  // Check file extension
  if (!filePath.toLowerCase().endsWith(".css")) {
    throw new Error(`Theme file must have .css extension: ${filePath}`);
  }

  // Check file size (synchronous stat is acceptable for metadata)
  let stats;
  try {
    stats = statSync(filePath);
  } catch {
    throw new Error(`Cannot access theme file: ${filePath}`);
  }

  if (stats.size > MAX_CSS_SIZE) {
    throw new Error(
      `Theme file too large (${(stats.size / 1024).toFixed(1)}KB). ` +
      `Maximum size: ${(MAX_CSS_SIZE / 1024).toFixed(0)}MB`
    );
  }

  // Read and validate content
  const content = await readFile(filePath, "utf-8");
  if (content.length < 10) {
    throw new Error(`Theme file appears to be empty or invalid: ${filePath}`);
  }
  const securityIssues = validateThemeSecurity(content);
  if (securityIssues.length > 0) {
    throw new Error(
      `Theme CSS failed security policy (${filePath}): ` +
      securityIssues.map((i) => `[${i.ruleId}] ${i.message}`).join("; ")
    );
  }
}

/**
 * Resolve a theme name to the arguments needed by the ColaMD renderer.
 *
 * @param name  Theme name. If omitted, uses the configured default.
 * @returns { themeName, customCSS? } — themeName is either a built-in name
 *          or "custom:<name>"; customCSS is the CSS content for custom themes.
 */
export async function resolveTheme(name?: string): Promise<{
  themeName: string;
  customCSS?: string;
}> {
  const config = await readConfig();
  const resolved = name ?? config.defaultTheme;

  // Check if it's a registered custom theme
  if (Object.prototype.hasOwnProperty.call(config.themes, resolved)) {
    const cssPath = config.themes[resolved];
    await validateCssFile(cssPath);
    const customCSS = await readFile(cssPath, "utf-8");
    return { themeName: `custom:${resolved}`, customCSS };
  }

  // Check if it's a built-in theme
  if (BUILTIN_THEMES.includes(resolved as BuiltinTheme)) {
    // Prefer our 2.7.8-rc.1 contract CSS when a local theme file exists — our
    // variant of a built-in name (e.g. elegant) wins over the renderer's own
    // palette. applyTheme(name, css) takes over completely.
    for (const base of [process.cwd(), join(dirname(fileURLToPath(import.meta.url)), "..")]) {
      const cssPath = join(base, "themes", `${resolved}.css`);
      try {
        await validateCssFile(cssPath);
        return { themeName: resolved, customCSS: await readFile(cssPath, "utf-8") };
      } catch {
        // No local contract CSS file for this built-in — fall back to the renderer's own.
      }
    }
    return { themeName: resolved };
  }

  // Treat as a direct CSS file path
  try {
    await access(resolved);
  } catch {
    throw new CLIError(
      `Unknown theme: "${resolved}". Use a built-in theme (${BUILTIN_THEMES.join(", ")}), ` +
      `a registered custom theme, or a path to a .css file.`,
      ErrorCode.THEME_ERROR
    );
  }

  // Validate and read direct CSS file
  await validateCssFile(resolved);
  const nameFromPath = sanitizeName(resolved);
  const customCSS = await readFile(resolved, "utf-8");

  return {
    themeName: `custom:${nameFromPath}`,
    customCSS,
  };
}
