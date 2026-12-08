/**
 * Shared utility functions for CLI commands.
 * Provides consistent file path resolution and error handling.
 */

import { existsSync } from "node:fs";
import { resolve, isAbsolute, basename } from "node:path";

/**
 * Resolve input file path with validation.
 * Converts relative paths to absolute and checks existence.
 *
 * @param input  File path provided by user
 * @returns Resolved absolute path
 * @throws Error if file does not exist
 */
export function resolveInputPath(input: string): string {
  const path = isAbsolute(input) ? input : resolve(process.cwd(), input);
  if (!existsSync(path)) {
    throw new CLIError(`File not found: ${path}`, ErrorCode.FILE_NOT_FOUND);
  }
  return path;
}

/**
 * 两个路径是否指向同一个文件。
 *
 * Windows 文件系统大小写不敏感，`-o DOC.MD` 与源 `doc.md` 是同一文件但逐字符
 * 比较不相等——覆盖源文件的守卫会被这种写法绕过，所以 win32 下按小写比较。
 */
export function isSameFilePath(a: string, b: string): boolean {
  const na = resolve(a);
  const nb = resolve(b);
  return process.platform === "win32"
    ? na.toLowerCase() === nb.toLowerCase()
    : na === nb;
}

/**
 * Resolve output file path with sensible defaults.
 * If output path is not specified, derives it from input path by replacing extension.
 *
 * @param inputPath  Resolved absolute input path
 * @param output  Optional explicit output path
 * @param ext  Target extension (default: ".html")
 * @returns Resolved absolute output path
 */
export function resolveOutputPath(inputPath: string, output?: string, ext = ".html"): string {
  const target = output
    ? isAbsolute(output) ? output : resolve(process.cwd(), output)
    : inputPath.replace(/\.md$/i, ext);
  // 输入不是 `.md` 时 replace 空转，输出路径会等于输入路径——写盘即覆盖源文件。
  if (isSameFilePath(target, inputPath)) {
    throw new CLIError(
      `输出路径与输入文件相同，拒绝覆盖源文件: ${inputPath}（请用 -o 指定输出路径）`,
      ErrorCode.INVALID_INPUT
    );
  }
  return target;
}

/**
 * Get base filename without extension for use as document title.
 *
 * @param filePath  Absolute or relative file path
 * @returns Filename without extension
 */
export function getDocumentTitle(filePath: string): string {
  return basename(filePath, ".md");
}

/**
 * Standard error codes for CLI operations.
 * Enables consistent error handling across all commands.
 */
export enum ErrorCode {
  /** Input file not found */
  FILE_NOT_FOUND = 1,
  /** Theme resolution failed */
  THEME_ERROR = 2,
  /** Rendering/export failed */
  RENDER_ERROR = 3,
  /** Invalid arguments or configuration */
  INVALID_INPUT = 4,
  /** Unknown/unexpected error */
  UNKNOWN = 99,
}

/**
 * Custom error class for CLI operations with structured error codes.
 * Replaces direct process.exit() calls for better error propagation.
 */
export class CLIError extends Error {
  constructor(
    message: string,
    public code: ErrorCode = ErrorCode.UNKNOWN,
    public cause?: Error
  ) {
    super(message);
    this.name = "CLIError";
    if (cause) {
      this.stack = `${this.message}\nCaused by: ${cause.stack}`;
    }
  }
}
