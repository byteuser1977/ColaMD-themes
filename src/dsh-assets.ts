/**
 * DSH 预览 / 导出时的本地图片解析。
 *
 * Markdown 里的图片通常写成相对路径（`![](assets/白板.jpg)`），预览页面却
 * 运行在宿主的 shadow DOM / HTTP 页面里，相对路径会按页面地址解析而不是按
 * 文档所在目录解析，图片因此 404。ColaMD 应用的做法是「保留文档里的路径，
 * 渲染时用文档自己的 file:// 地址解析」；DSH 这边没有 file:// 基址，改成在
 * 服务端把相对路径解析成 data URL，预览、全屏与 PDF 导出共用同一条链。
 *
 * 只处理图片 src：远程地址保持原样，本地文件限制在文档目录内（显式绝对
 * 路径与 file:// 除外），并限制单文件大小，避免误读大文件。
 */
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** 单张图片上限；超过时保留原 src，让浏览器按原路径处理。 */
const MAX_ASSET_BYTES = 24 * 1024 * 1024;
/** 进程内缓存：同一文件在 mtime/size 不变时复用 data URL。 */
const assetCache = new Map<string, { stamp: string; dataUrl: string }>();
const ASSET_CACHE_LIMIT = 64;

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".bmp": "image/bmp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
};

/** `D:\…` 这类 Windows 盘符不是 URL 协议。 */
function hasScheme(raw: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^[a-z]:[\\/]/i.test(raw);
}

/** 逐段解码，坏转义保留原样。 */
function decodeSegments(raw: string): string {
  return raw
    .split("/")
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    })
    .join("/");
}

/**
 * 宿主的文件资源地址 → 本地绝对路径。
 *
 * DSH 用 `dsh-resource://file/absolute/<路径>` 与
 * `dsh-resource://file/session/<会话>/<路径>` 两种作用域寻址文件。前者自带完整
 * 路径；后者在路径本身写成绝对路径时（工作区外的文件就是这种写法）同样能直接
 * 还原。只有会话作用域下的**相对**路径需要工作区根，这里没有那份上下文，返回
 * undefined，让调用方回退到别的基址。
 */
function fileAddressPath(raw: string): string | undefined {
  if (!/^dsh-resource:\/\/file\//i.test(raw)) return undefined;
  let pathname: string;
  try {
    pathname = new URL(raw).pathname;
  } catch {
    return undefined;
  }
  const absolute = /^\/absolute\/(.*)$/i.exec(pathname);
  if (absolute !== null) return asLocalPath(decodeSegments(absolute[1]));
  const session = /^\/session\/[^/]+\/(.*)$/i.exec(pathname);
  if (session === null) return undefined;
  const decoded = decodeSegments(session[1]);
  // 会话作用域下只有绝对路径能脱离工作区根还原，相对路径交回调用方。
  if (!/^[a-z]:\//i.test(decoded) && !decoded.startsWith("/")) return undefined;
  return asLocalPath(decoded);
}

/** 解码后的地址路径 → 本地路径；空串视为无法还原。 */
function asLocalPath(decoded: string): string | undefined {
  if (decoded === "") return undefined;
  // 盘符路径（`C:/x`）原样交给 path；其余补回前导斜杠（UNC 的 `//server` 也走这里）。
  const candidate = /^[a-z]:\//i.test(decoded) ? decoded : "/" + decoded;
  return path.normalize(candidate);
}

/** 文档地址 → 本地目录；URL 或无法判定时返回 undefined。 */
function localBaseDir(base: string): string | undefined {
  const raw = base.trim();
  if (raw === "") return undefined;
  if (/^file:/i.test(raw)) {
    try {
      return path.dirname(fileURLToPath(raw));
    } catch {
      return undefined;
    }
  }
  const fromAddress = fileAddressPath(raw);
  if (fromAddress !== undefined) return path.dirname(fromAddress);
  // 其它协议（http / https / dsh / trae …）交给 URL 解析。
  if (hasScheme(raw)) return undefined;
  if (!path.isAbsolute(raw)) return undefined;
  return path.dirname(raw);
}

/** 文档地址 → URL 基址（用于相对图片地址的 URL 解析）。 */
function urlBase(base: string): URL | undefined {
  const raw = base.trim();
  if (!hasScheme(raw)) return undefined;
  try {
    const url = new URL(raw);
    // file: 已经在 localBaseDir 里转成本地目录，不再走 URL 分支。
    if (url.protocol === "file:") return undefined;
    // 宿主的资源地址不是浏览器能加载的 URL：session 作用域还原不了目录时，
    // 宁可保留文档里的原路径，也不要拼出一个必然 404 的地址。
    if (url.protocol === "dsh-resource:") return undefined;
    return url;
  } catch {
    return undefined;
  }
}

function decodePath(value: string): string {
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    /* 保留原串 */
  }
  return decoded.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function mimeFor(file: string): string {
  return MIME_BY_EXT[path.extname(file).toLowerCase()] ?? "application/octet-stream";
}

async function localTarget(src: string, dir: string | undefined): Promise<string | undefined> {
  if (/^file:/i.test(src)) {
    try {
      return fileURLToPath(src);
    } catch {
      return undefined;
    }
  }
  const decoded = decodePath(src);
  if (path.isAbsolute(decoded)) return decoded;
  if (dir === undefined) return undefined;
  const resolved = path.resolve(dir, decoded);
  const rel = path.relative(dir, resolved);
  if (rel.startsWith("..") || path.isAbsolute(rel)) return undefined;
  return resolved;
}

async function dataUrlFor(file: string): Promise<string | undefined> {
  try {
    const info = await stat(file);
    if (!info.isFile() || info.size === 0 || info.size > MAX_ASSET_BYTES) return undefined;
    const stamp = `${info.size}:${info.mtimeMs}`;
    const hit = assetCache.get(file);
    if (hit !== undefined && hit.stamp === stamp) return hit.dataUrl;
    const bytes = await readFile(file);
    const dataUrl = `data:${mimeFor(file)};base64,${bytes.toString("base64")}`;
    if (assetCache.size >= ASSET_CACHE_LIMIT) {
      const oldest = assetCache.keys().next();
      if (oldest.done !== true) assetCache.delete(oldest.value);
    }
    assetCache.set(file, { stamp, dataUrl });
    return dataUrl;
  } catch {
    return undefined;
  }
}

/** 解析单个图片地址：远程保持原样，本地转 data URL。 */
async function resolveImageSrc(src: string, dir: string | undefined, baseUrl: URL | undefined): Promise<string> {
  const value = src.trim();
  if (value === "" || value.startsWith("#")) return src;
  if (/^(?:data:|blob:|https?:|\/\/)/i.test(value)) return src;
  // 以 / 开头的站内绝对路径交给页面自己处理。
  if (value.startsWith("/") && !value.startsWith("//")) return src;
  if (baseUrl !== undefined) {
    try {
      return new URL(value, baseUrl).href;
    } catch {
      return src;
    }
  }
  const target = await localTarget(value, dir);
  if (target === undefined) return src;
  return (await dataUrlFor(target)) ?? src;
}

/**
 * 把 HTML 里的 `<img src>` 按文档地址解析。
 *
 * - `base` 是文档文件地址（`props.resourceAddress` / `props.absolutePath`）
 * - 相对路径按文档所在目录解析并内联为 data URL
 * - `http(s)` 文档地址按 URL 解析相对图片
 * - 解析失败或超限时保留原 src，不影响页面其它内容
 */
export async function inlineLocalImages(html: string, base: string | undefined): Promise<string> {
  if (typeof base !== "string" || base.trim() === "") return html;
  const dir = localBaseDir(base);
  const baseUrl = dir === undefined ? urlBase(base) : undefined;
  if (dir === undefined && baseUrl === undefined) return html;

  const pattern = /(<img\b[^>]*\bsrc\s*=\s*)("([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  let cursor = 0;
  let result = "";
  for (const match of html.matchAll(pattern)) {
    const quoted = match[3] ?? match[4];
    const raw = quoted ?? match[5] ?? "";
    const resolved = await resolveImageSrc(raw, dir, baseUrl);
    if (resolved === raw) continue;
    const quote = match[3] !== undefined ? '"' : match[4] !== undefined ? "'" : "";
    result += html.slice(cursor, (match.index ?? 0) + match[1].length);
    result += quote + resolved + quote;
    cursor = (match.index ?? 0) + match[0].length;
  }
  return cursor === 0 ? html : result + html.slice(cursor);
}
