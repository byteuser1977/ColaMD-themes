/**
 * 块级 HTML 白名单清洗 + 地址协议白名单。
 *
 * 预览渲染器（`dsh-preview.ts`）会把 Markdown 里的块级 HTML 原样透传，再由
 * 客户端 `innerHTML` 挂进 shadow root；文档可能来自外部（分享、爬取、第三方
 * 主题包），因此透传前必须清洗：只保留结构性与 SVG 标签、只保留白名单属性，
 * 事件处理器（`on*`）、`style`、`script`/`iframe`/`object` 之类一律丢弃。
 *
 * 实现是单趟标签扫描器，不依赖 DOM：未知标签丢弃标签本身但保留其文本内容，
 * 危险标签连同子树一起丢弃，文本与属性值里的 `<` `>` `"` 一律转义。
 */

/** 允许保留的标签（结构 + 表格 + 常用 SVG 绘图元素，SVG 元素名保持驼峰）。 */
const ALLOWED_TAGS = [
  // 结构
  "div", "span", "p", "br", "hr", "figure", "figcaption", "picture", "source", "img",
  "details", "summary", "blockquote", "pre", "code",
  // 表格
  "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption", "colgroup", "col",
  // SVG（mermaid / 内联图标）
  "svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "text", "tspan",
  "defs", "linearGradient", "radialGradient", "stop", "clipPath", "mask", "pattern", "marker",
  "symbol", "use", "title", "desc", "switch", "foreignObject",
];

/** 连同子树一起丢弃的标签：脚本、样式、嵌入内容、表单与文档级元信息。 */
const DROP_WITH_CONTENT = new Set([
  "script", "style", "iframe", "object", "embed", "template", "noscript", "form", "select",
  "textarea", "button", "input", "link", "meta", "base", "applet", "frame", "frameset", "audio", "video",
]);

/** 原始文本元素：内容到第一个闭合标记为止（HTML 规范），不做嵌套计数。 */
const RAW_TEXT_TAGS = new Set(["script", "style"]);

/** 允许保留的属性；不在表里的属性（含全部 `on*`、`style`）一律丢弃。 */
const ALLOWED_ATTRS = [
  // 通用
  "class", "id", "width", "height", "alt", "title", "colspan", "rowspan", "align", "valign",
  "role", "aria-label", "aria-hidden", "aria-labelledby", "aria-describedby",
  // SVG 几何与描边（大小写敏感，必须按原名输出）
  "viewBox", "xmlns", "xmlns:xlink", "d", "x", "y", "x1", "y1", "x2", "y2",
  "cx", "cy", "r", "rx", "ry", "points", "transform", "opacity", "offset",
  "fill", "fill-opacity", "fill-rule", "stroke", "stroke-width", "stroke-opacity",
  "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "stroke-dashoffset", "stroke-miterlimit",
  "stop-color", "stop-opacity", "gradientUnits", "gradientTransform", "spreadMethod",
  "clip-path", "clip-rule", "mask", "maskUnits", "maskContentUnits",
  "patternUnits", "patternTransform", "markerWidth", "markerHeight", "markerUnits",
  "refX", "refY", "orient", "preserveAspectRatio",
  "text-anchor", "dominant-baseline", "alignment-baseline",
  "font-size", "font-family", "font-weight", "letter-spacing", "word-spacing",
  // 地址（走 isSafeUrl 校验）
  "src", "href", "xlink:href",
];

/** 小写名 → 规范名（保留 SVG 驼峰写法）。 */
const TAG_LOOKUP = new Map<string, string>(ALLOWED_TAGS.map((tag) => [tag.toLowerCase(), tag]));
const ATTR_LOOKUP = new Map<string, string>(ALLOWED_ATTRS.map((attr) => [attr.toLowerCase(), attr]));

/** 需要按地址协议校验的属性。 */
const URL_ATTRS = new Set(["src", "href", "xlink:href"]);

/** 允许的协议：网络地址、邮件/电话，以及本地文件与 DSH 资源地址（预览要能显示本地图片）。 */
const ALLOWED_SCHEMES = new Set(["http", "https", "mailto", "tel", "file", "dsh-resource"]);

/**
 * 地址协议白名单。
 *
 * URL 解析会先剔除 ASCII 制表符/换行再判协议，所以比较前先把控制字符全部去掉，
 * 否则 `java\nscript:` 之类写法能绕过前缀黑名单。
 *
 * @param value 原始地址
 * @param allowDataImage 是否放行 `data:image/*`（仅图片地址放行，链接不放行）
 */
export function isSafeUrl(value: string, allowDataImage: boolean): boolean {
  const cleaned = value.replace(/[\u0000-\u0020\u007f]+/g, "").trim().toLowerCase();
  if (cleaned === "" || cleaned.startsWith("#")) return true;
  if (cleaned.startsWith("data:")) {
    if (!allowDataImage) return false;
    return /^data:image\/(?:png|jpe?g|gif|webp|avif|bmp|x-icon|vnd\.microsoft\.icon|svg\+xml)[;,]/.test(cleaned);
  }
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(cleaned);
  // 相对路径、协议相对地址（//host）没有 scheme，直接放行。
  if (scheme === null) return true;
  const name = scheme[1] ?? "";
  // Windows 盘符路径（`C:/tmp/a.png`）看起来像单字母协议。
  if (name.length === 1 && /^[a-z]:[\\/]/.test(cleaned)) return true;
  return ALLOWED_SCHEMES.has(name);
}

/** 文本节点只需挡住标签成形：`&` 保持原样以保留既有的实体写法（`&amp;`、`&lt;`）。 */
function escapeText(value: string): string {
  return value.replace(/[<>]/g, (ch) => (ch === "<" ? "&lt;" : "&gt;"));
}

/** 属性值转义：引号与尖括号必须转义，`&` 同样保持原样。 */
function escapeAttrValue(value: string): string {
  return value.replace(/[<>"`]/g, (ch) =>
    ch === '"' ? "&quot;" : ch === "<" ? "&lt;" : ch === ">" ? "&gt;" : "&#96;"
  );
}

/** 标签扫描：支持带引号的属性值（值里可以出现 `>`）。 */
const TAG_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9:._-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/y;

/** 属性扫描：`name="v"` / `name='v'` / `name=v` / 布尔属性。 */
const ATTR_RE = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

const dropRegexCache = new Map<string, RegExp>();

function dropRegex(name: string): RegExp {
  let re = dropRegexCache.get(name);
  if (re === undefined) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    re = new RegExp(`<(/?)${escaped}(?=[\\s/>])`, "gi");
    dropRegexCache.set(name, re);
  }
  re.lastIndex = 0;
  return re;
}

/** 原始文本元素的闭合标记（`</script>` / `</style>`）。 */
function rawTextCloseRegex(name: string): RegExp {
  const key = `close:${name}`;
  let re = dropRegexCache.get(key);
  if (re === undefined) {
    re = new RegExp(`</${name}\\s*>`, "gi");
    dropRegexCache.set(key, re);
  }
  return re;
}

/** 从 `from` 起跳过整个 `<name>…</name>` 子树，返回其后的下标。 */
function skipElement(html: string, from: number, name: string): number {
  const re = dropRegex(name);
  re.lastIndex = from;
  let depth = 1;
  while (depth > 0) {
    const match = re.exec(html);
    if (match === null) return html.length;
    const gt = html.indexOf(">", match.index + match[0].length);
    const end = gt === -1 ? html.length : gt + 1;
    if (match[1] === "/") {
      depth -= 1;
    } else if (!html.slice(match.index, end).trimEnd().endsWith("/>")) {
      // 自闭合写法（`<script/>`）不增加深度。
      depth += 1;
    }
    re.lastIndex = end;
  }
  return re.lastIndex;
}

/** 重建一个开标签：只保留白名单属性，地址属性过协议校验。 */
function rebuildOpenTag(name: string, rawAttrs: string, allowStyleAttr = false): string {
  const parts: string[] = [];
  ATTR_RE.lastIndex = 0;
  for (const match of rawAttrs.matchAll(ATTR_RE)) {
    const key = (match[1] ?? "").toLowerCase();
    const canonical = ATTR_LOOKUP.get(key);
    if (canonical === undefined && !(allowStyleAttr && key === "style")) continue;
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    if (URL_ATTRS.has(key) && !isSafeUrl(value, key === "src")) continue;
    if (key === "style") {
      // SVG 子树放行 style 属性：pele 的圆角（style="rx:var(--_r)"）等
      // 表现层写法靠它，与 fill/stroke 属性同级的表现能力。
      parts.push(`style="${escapeAttrValue(value)}"`);
      continue;
    }
    if (canonical === undefined) continue;
    parts.push(value === "" ? canonical : `${canonical}="${escapeAttrValue(value)}"`);
  }
  const selfClosing = /\/\s*$/.test(rawAttrs) ? " /" : "";
  return `<${name}${parts.length > 0 ? " " + parts.join(" ") : ""}${selfClosing}>`;
}

/**
 * 清洗一段块级 HTML。
 *
 * @param html 原始 HTML 片段（Markdown 里的块级 HTML 或预渲染的 mermaid SVG）
 * @returns 只含白名单标签与属性、文本已转义的安全片段
 */
export function sanitizeBlockHtml(html: string): string {
  let out = "";
  let index = 0;
  // SVG 嵌套深度：pele 预渲染的 SVG 自带 <style>（--_s: var(--pele-surface)
  // 这类私有变量映射）与表现层 style 属性，离开它们配色只剩兜底浅灰、圆角
  // 全丢。SVG 子树内放行这两者；文档级 <style> 照旧连同内容丢弃。
  let svgDepth = 0;
  while (index < html.length) {
    const lt = html.indexOf("<", index);
    if (lt === -1) {
      out += escapeText(html.slice(index));
      break;
    }
    out += escapeText(html.slice(index, lt));

    // 注释、DOCTYPE、CDATA、处理指令：整段丢弃。
    if (html.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      index = end === -1 ? html.length : end + 3;
      continue;
    }
    if (html.startsWith("<!", lt) || html.startsWith("<?", lt)) {
      const end = html.indexOf(">", lt);
      index = end === -1 ? html.length : end + 1;
      continue;
    }

    TAG_RE.lastIndex = lt;
    const tag = TAG_RE.exec(html);
    if (tag === null) {
      // 孤立的 `<`：当普通文本处理。
      out += "&lt;";
      index = lt + 1;
      continue;
    }
    const closing = tag[1] === "/";
    const name = (tag[2] ?? "").toLowerCase();
    const rawAttrs = tag[3] ?? "";
    const afterTag = TAG_RE.lastIndex;

    // SVG 子树内的 style 属性放行（rebuildOpenTag 的 allowStyleAttr）；
    // <style> 标签无论嵌套多深一律丢弃，CSS 注入口子不开。
    if (DROP_WITH_CONTENT.has(name)) {
      if (!closing && RAW_TEXT_TAGS.has(name)) {
        // script / style 的内容是原始文本，到第一个闭合标记为止（不做嵌套计数）。
        const closeRe = rawTextCloseRegex(name);
        closeRe.lastIndex = afterTag;
        const close = closeRe.exec(html);
        index = close === null ? html.length : close.index + close[0].length;
        continue;
      }
      index = closing ? afterTag : skipElement(html, afterTag, name);
      continue;
    }
    const canonical = TAG_LOOKUP.get(name);
    if (canonical === undefined) {
      // 未知标签：丢弃标签本身，保留其内容（文本仍会被转义）。
      index = afterTag;
      continue;
    }
    if (canonical === "svg") {
      // 自闭合写法（<svg …/>）不影响深度。
      if (closing) svgDepth = Math.max(0, svgDepth - 1);
      else if (!/\/\s*$/.test(rawAttrs)) svgDepth += 1;
    }
    out += closing ? `</${canonical}>` : rebuildOpenTag(canonical, rawAttrs, svgDepth > 0);
    index = afterTag;
  }
  return out;
}
