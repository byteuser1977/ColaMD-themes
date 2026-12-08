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
import { isPrivateHost } from "./net-guard.js";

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

/**
 * 按魔数判断图片类型（不信任扩展名）。
 *
 * 只有真正是图片的字节才允许被内联成 data URL——文档里的
 * `![](C:/Users/x/.ssh/id_rsa)` 之类引用因此不会把任意本地文件读出来回传。
 * 覆盖 `MIME_BY_EXT` 里的全部格式；无法识别时返回 undefined，保留原 src。
 */
function sniffImageMime(bytes: Uint8Array): string | undefined {
  const ascii = (start: number, length: number): string =>
    String.fromCharCode(...bytes.slice(start, start + length));
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 4 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return "image/gif";
  if (bytes.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return "image/webp";
  if (bytes.length >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4d) return "image/bmp";
  if (bytes.length >= 12 && ascii(4, 4) === "ftyp") {
    const brand = ascii(8, 4);
    if (brand === "avif" || brand === "avis") return "image/avif";
  }
  if (bytes.length >= 4 && bytes[0] === 0x00 && bytes[1] === 0x00 && bytes[2] === 0x01 && bytes[3] === 0x00) return "image/x-icon";
  // SVG：文本开头允许 BOM / XML 声明 / 注释，随后必须是 <svg。
  const head = Buffer.from(bytes.slice(0, Math.min(bytes.length, 512))).toString("utf8").trimStart();
  if (/^(?:<\?xml[^>]*\?>)?\s*(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(head)) return "image/svg+xml";
  return undefined;
}

/** 去掉 URL 的查询串/片段：本地文件不认这两个，和浏览器 file:// 的解析一致。 */
function stripQueryHash(value: string): string {
  const cut = value.search(/[?#]/);
  return cut === -1 ? value : value.slice(0, cut);
}

/** Markdown 图片地址允许写成 `<…>`（CommonMark 用来包住带空格的路径）。 */
function cleanImageSrc(raw: string): string {
  return raw.trim().replace(/^<|>$/g, "").trim();
}

async function localTarget(src: string, dir: string | undefined): Promise<string | undefined> {
  const value = cleanImageSrc(src);
  if (/^file:/i.test(value)) {
    try {
      return fileURLToPath(value);
    } catch {
      return undefined;
    }
  }
  const decoded = decodePath(stripQueryHash(value)).replace(/\\/g, "/");
  if (path.isAbsolute(decoded)) return decoded;
  if (dir === undefined) return undefined;
  // 与 ColaMD 应用一致：相对路径按文档目录解析，允许 `../` 指向文档目录之外；
  // 文档里的原始路径不改写，只在渲染时换算。
  return path.resolve(dir, decoded);
}

async function dataUrlFor(file: string): Promise<string | undefined> {
  try {
    const info = await stat(file);
    if (!info.isFile() || info.size === 0 || info.size > MAX_ASSET_BYTES) return undefined;
    const stamp = `${info.size}:${info.mtimeMs}`;
    const hit = assetCache.get(file);
    if (hit !== undefined && hit.stamp === stamp) return hit.dataUrl;
    const bytes = await readFile(file);
    // 只内联真正的图片：按魔数判定，不信任扩展名。文档里的 `![](C:/Users/x/.ssh/id_rsa)`
    // 之类引用因此不会被读出并以 base64 回传（任意文件读），而合法图片不受影响。
    const mime = sniffImageMime(bytes);
    if (mime === undefined) return undefined;
    const dataUrl = `data:${mime};base64,${bytes.toString("base64")}`;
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
  const value = cleanImageSrc(src);
  if (value === "" || value.startsWith("#")) return src;
  if (/^(?:data:|blob:|https?:|\/\/)/i.test(value)) return value;
  // 以 / 开头的站内绝对路径交给页面自己处理。
  if (value.startsWith("/") && !value.startsWith("//")) return value;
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

/** 可嵌入 Word / PowerPoint 的图片：只接受三种 Office 通用位图。 */
export interface ImageAsset {
  data: Uint8Array;
  mime: "image/png" | "image/jpeg" | "image/gif";
  ext: "png" | "jpeg" | "gif";
  width: number;
  height: number;
}

/** `![alt](src)` / `![alt](<src> "title")`；解析不了返回 null。 */
export function parseImageMarkdown(text: string): { alt: string; src: string } | null {
  const match = /^!\[([^\]]*)\]\(\s*(<[^>]*>|[^)\s]+)(?:\s+"[^"]*")?\s*\)$/.exec(text.trim());
  if (match === null) return null;
  return { alt: match[1], src: match[2] };
}

function be32(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0;
}

function le16(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

/** 扫 JPEG 的 SOF 段拿宽高（不依赖图像库）。 */
function jpegSize(bytes: Uint8Array): { width: number; height: number } | undefined {
  let index = 2;
  while (index + 9 <= bytes.length) {
    if (bytes[index] !== 0xff) {
      index += 1;
      continue;
    }
    let marker = bytes[index + 1];
    while (marker === 0xff) {
      index += 1;
      marker = bytes[index + 1];
    }
    if (marker === 0xd8 || marker === 0xd9) {
      index += 2;
      continue;
    }
    const length = (bytes[index + 2] << 8) | bytes[index + 3];
    if (length < 2) return undefined;
    const sof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (sof) {
      const height = (bytes[index + 5] << 8) | bytes[index + 6];
      const width = (bytes[index + 7] << 8) | bytes[index + 8];
      return width > 0 && height > 0 ? { width, height } : undefined;
    }
    index += 2 + length;
  }
  return undefined;
}

/** 魔数识别 PNG / JPEG / GIF，并读出像素宽高；其它格式返回 undefined。 */
function imageInfo(bytes: Uint8Array): Omit<ImageAsset, "data"> | undefined {
  if (bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    const width = be32(bytes, 16);
    const height = be32(bytes, 20);
    if (width > 0 && height > 0) return { mime: "image/png", ext: "png", width, height };
  }
  if (bytes.length >= 10 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    const width = le16(bytes, 6);
    const height = le16(bytes, 8);
    if (width > 0 && height > 0) return { mime: "image/gif", ext: "gif", width, height };
  }
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    const size = jpegSize(bytes);
    if (size !== undefined) return { mime: "image/jpeg", ext: "jpeg", ...size };
  }
  return undefined;
}

function dataBytes(value: string): Uint8Array | undefined {
  const comma = value.indexOf(",");
  if (comma < 0) return undefined;
  const meta = value.slice(5, comma);
  const payload = value.slice(comma + 1);
  try {
    if (/;base64/i.test(meta)) return new Uint8Array(Buffer.from(payload, "base64"));
    return new Uint8Array(Buffer.from(decodeURIComponent(payload), "latin1"));
  } catch {
    return undefined;
  }
}

/** 远程图片：逐跳校验 + 流式限流，避免 SSRF 与「先整包缓冲再判大小」。 */
async function fetchRemote(url: string, depth = 0): Promise<Uint8Array | undefined> {
  if (depth > 3) return undefined;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return undefined;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return undefined;
  if (await isPrivateHost(parsed.hostname)) return undefined;
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "ColaMD", Accept: "image/*,*/*;q=0.8" },
      // 手动跟随：每一跳都重新过私网判定，302 到 127.0.0.1 / 169.254.169.254 会被挡下。
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (location === null || location === "") return undefined;
      return fetchRemote(new URL(location, url).href, depth + 1);
    }
    if (!response.ok) return undefined;
    const declared = Number(response.headers.get("content-length") ?? "0");
    if (Number.isFinite(declared) && declared > MAX_ASSET_BYTES) return undefined;
    const body = response.body;
    if (body === null) return undefined;
    // 流式累计：content-length 缺失或撒谎时也不会把超大响应整个读进内存。
    const chunks: Uint8Array[] = [];
    let total = 0;
    const reader = body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value === undefined) continue;
      total += value.byteLength;
      if (total > MAX_ASSET_BYTES) {
        await reader.cancel().catch(() => {});
        return undefined;
      }
      chunks.push(value);
    }
    if (total === 0) return undefined;
    const buffer = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      buffer.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return buffer;
  } catch {
    return undefined;
  }
}

async function bytesForImage(src: string, dir: string | undefined, baseUrl: URL | undefined): Promise<Uint8Array | undefined> {
  const value = cleanImageSrc(src);
  if (value === "" || value.startsWith("#")) return undefined;
  if (/^data:/i.test(value)) return dataBytes(value);
  if (/^blob:/i.test(value)) return undefined;
  if (value.startsWith("//")) return fetchRemote(`https:${value}`);
  if (/^https?:/i.test(value)) return fetchRemote(value);
  if (baseUrl !== undefined) {
    try {
      return await fetchRemote(new URL(value, baseUrl).href);
    } catch {
      return undefined;
    }
  }
  const target = await localTarget(value, dir);
  if (target === undefined) return undefined;
  try {
    const info = await stat(target);
    if (!info.isFile() || info.size === 0 || info.size > MAX_ASSET_BYTES) return undefined;
    return new Uint8Array(await readFile(target));
  } catch {
    return undefined;
  }
}

/**
 * 读取一张图片供 Office 导出嵌入。
 *
 * 本地相对路径按文档目录解析（允许 `../`），`file:` 转本地路径，`http(s)` 下载，
 * `data:` 直接解码；只认 PNG / JPEG / GIF，其余（含 SVG）返回 undefined，
 * 由调用方降级成 `[alt]` 文本——和 ColaMD 应用 Word 导出的策略一致。
 */
export async function loadImageAsset(src: string, base?: string): Promise<ImageAsset | undefined> {
  const dir = base !== undefined && base.trim() !== "" ? localBaseDir(base) : undefined;
  const baseUrl = dir === undefined && base !== undefined && base.trim() !== "" ? urlBase(base) : undefined;
  const bytes = await bytesForImage(src, dir, baseUrl);
  if (bytes === undefined) return undefined;
  const info = imageInfo(bytes);
  if (info === undefined) return undefined;
  return { data: bytes, ...info };
}
