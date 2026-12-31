/**
 * 主题预览渲染 —— 自包含的 Markdown → 独立 HTML 文档。
 *
 * 侧边栏预览要把主题「所见即所得」地画出来，但不能依赖 ColaMD 平台渲染器
 * （`@bytechain.cn/colamd` 只是开发依赖，装到 DSH 里并不存在），因此这里
 * 自带一个小型 Markdown 渲染器：只覆盖常用语法，产出语义化 HTML，交给主题
 * 契约第 3 节（`.colamd-document`）补配色。
 *
 * 输出是一份完整 HTML 文档，客户端用 iframe 承载：CSS 完全隔离，主题里的
 * `:root` 变量不会泄漏到 Harness 界面。
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import type { ThemeEntry } from "./dsh-theme-catalog.js";
import { isSafeUrl, sanitizeBlockHtml } from "./html-sanitize.js";
import { stripFrontmatter } from "./slides-markdown.js";

/** 语义标签白名单之外的内容一律转义。 */
const ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>]/g, (ch) => ESCAPE_MAP[ch] ?? ch);
}

function escapeAttr(value: string): string {
  return value.replace(/[&<>"]/g, (ch) => (ch === '"' ? "&quot;" : ESCAPE_MAP[ch] ?? ch));
}

/**
 * 主题 CSS 会被拼进 `<style>`：转义 `</style`，防止第三方主题借此逃逸出样式块
 * 注入脚本（片段里的 CSS 走 `textContent` 不受影响，独立文档必须转义）。
 */
function escapeStyleClose(css: string): string {
  return css.replace(/<\/style/gi, "<\\/style");
}

/** 允许作为行内 HTML 透传的标签（浏览器默认样式即可，无需额外 CSS）。 */
const INLINE_HTML_TAGS = new Set([
  "img", "br", "sub", "sup", "code", "kbd", "b", "i", "strong", "em", "s", "del", "u", "small", "mark", "span", "a",
]);
/** 每个标签允许的属性；其余属性一律丢弃（避免 style/on* 注入）。 */
const INLINE_HTML_ATTRS: Record<string, ReadonlySet<string>> = {
  img: new Set(["src", "alt", "title", "width", "height", "class"]),
  a: new Set(["href", "title"]),
};
/** HTML 空元素，不能写闭合标签。 */
const INLINE_HTML_VOID = new Set(["img", "br"]);
/** 未列出的标签不保留任何属性。 */
const NO_ATTRS: ReadonlySet<string> = new Set();

function unescapeHtmlEntity(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

/**
 * 已转义的行内 HTML 标签 → 清洗后的真实标签。
 *
 * README 的一屏主题图、画廊与徽章都靠 `<img>` / `<br>` / `<sub>` 排版；
 * 只处理白名单标签与白名单属性，未知标签保持转义后的原文，和 extend 的
 * 块级 HTML 透传保持同一策略。
 */
function inlineHtmlTag(closing: boolean, name: string, rawAttrs: string): string | undefined {
  if (!INLINE_HTML_TAGS.has(name)) return undefined;
  if (closing) return INLINE_HTML_VOID.has(name) ? "" : `</${name}>`;

  const attrs = unescapeHtmlEntity(rawAttrs.replace(/\/\s*$/, ""));
  const allowed = INLINE_HTML_ATTRS[name] ?? NO_ATTRS;
  const parts: string[] = [];
  const re = /([a-zA-Z][a-zA-Z0-9-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  for (const match of attrs.matchAll(re)) {
    const key = match[1].toLowerCase();
    if (allowed !== undefined && !allowed.has(key)) continue;
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    if ((key === "src" || key === "href") && !isSafeUrl(value, key === "src")) continue;
    parts.push(`${key}="${escapeAttr(value)}"`);
  }
  return `<${name}${parts.length > 0 ? " " + parts.join(" ") : ""}>`;
}

/** 行内语法：代码 span、行内 HTML、图片、图标（预解析 Map）、链接、粗体、斜体、删除线、高亮。 */
export function renderInline(text: string, icons?: ReadonlyMap<string, string>): string {
  const codes: string[] = [];
  const tags: string[] = [];
  const images: string[] = [];
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, (_all, code: string) => {
    codes.push(code);
    return `\u0000${codes.length - 1}\u0000`;
  });
  // 代码 span 摘掉之后再处理标签，避免把 ```<img>``` 这样的示例变成真图。
  out = out.replace(/&lt;(\/?)([a-zA-Z][a-zA-Z0-9-]*)([\s\S]*?)&gt;/g, (all, slash: string, name: string, attrs: string) => {
    const tag = inlineHtmlTag(slash === "/", name.toLowerCase(), attrs);
    if (tag === undefined) return all;
    tags.push(tag);
    return `\u0001${tags.length - 1}\u0001`;
  });
  out = out.replace(
    /!\[([^\]]*)\]\(([^)\s]+?)(?:\s+"([^"]*)")?\)/g,
    (_all, alt: string, src: string, title: string | undefined) => {
      // 脚本伪协议不生成 <img>，降级成 alt 文本（alt 已是转义后的文本）。
      if (!isSafeUrl(src, true)) return alt;
      // 先藏成占位符，避免后续 **/==高亮== 正则匹配到 base64（含 ==）或 alt 属性里的标记。
      images.push(`<img src="${escapeAttr(src)}" alt="${escapeAttr(alt)}"${title ? ` title="${escapeAttr(title)}"` : ""}>`);
      return `\u0002${images.length - 1}\u0002`;
    }
  );
  out = out.replace(
    /\[([^\]]+)\]\(([^)\s]+?)(?:\s+"([^"]*)")?\)/g,
    (_all, label: string, href: string, title: string | undefined) => {
      if (!isSafeUrl(href, false)) return label;
      return `<a href="${escapeAttr(href)}"${title ? ` title="${escapeAttr(title)}"` : ""}>${label}</a>`;
    }
  );
  if (icons !== undefined && icons.size > 0) {
    // 预解析图标 HTML 复用 images 占位符，避免 base64 或 alt 被粗斜体正则改写；
    // 未命中（非法名 / 404）的 token 原样保留为文本。
    out = out.replace(/:icon-[a-z0-9]+(?:-[a-z0-9]+)*:[a-z0-9]+(?:-[a-z0-9]+)*:/g, (token: string) => {
      const tag = icons.get(token);
      if (tag === undefined) return token;
      images.push(tag);
      return `\u0002${images.length - 1}\u0002`;
    });
  }
  out = out.replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, "<strong>$2</strong>");
  // 边界除了 ASCII 空白/标点，还要允许中文、全角标点紧邻（`**粗体**、*斜体*、`），
  // 否则中文场景里的斜体会漏成字面量星号。
  out = out.replace(
    /(^|[\s(（\[「]|[^\x00-\x7f])(\*|_)(?=\S)([\s\S]*?\S)\2(?=$|[\s)）\]」.,!?;:，。！？；：、]|[^\x00-\x7f])/g,
    "$1<em>$3</em>"
  );
  out = out.replace(/~~(?=\S)([\s\S]*?\S)~~/g, "<del>$1</del>");
  out = out.replace(/==(?=\S)([\s\S]*?\S)==/g, "<mark>$1</mark>");
  out = out.replace(/\u0000(\d+)\u0000/g, (_all, index: string) => `<code>${codes[Number(index)] ?? ""}</code>`);
  out = out.replace(/\u0001(\d+)\u0001/g, (_all, index: string) => tags[Number(index)] ?? "");
  out = out.replace(/\u0002(\d+)\u0002/g, (_all, index: string) => images[Number(index)] ?? "");
  return out;
}

interface ListNode {
  text: string;
  ordered: boolean;
  task: boolean | null;
  children: ListNode[];
}

function paintList(nodes: ListNode[], icons?: ReadonlyMap<string, string>): string {
  if (nodes.length === 0) return "";
  const tag = nodes[0]?.ordered === true ? "ol" : "ul";
  const body = nodes
    .map((node) => {
      if (node.task === null) return `<li>${renderInline(node.text, icons)}${paintList(node.children, icons)}</li>`;
      return (
        `<li class="task-item"><input type="checkbox" disabled${node.task ? " checked" : ""}> ` +
        `${renderInline(node.text, icons)}${paintList(node.children, icons)}</li>`
      );
    })
    .join("");
  return `<${tag}>${body}</${tag}>`;
}

/** 判断一行是否开启新的块级元素（段落收集到此为止）。 */
function startsBlock(line: string): boolean {
  return (
    /^\s*$/.test(line) ||
    /^\s*(#{1,6})\s+/.test(line) ||
    /^\s*(```|~~~)/.test(line) ||
    /^\s*>/.test(line) ||
    /^\s*([-*+]|\d+[.)])\s+/.test(line) ||
    /^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line) ||
    /^\s*<[a-zA-Z!]/.test(line)
  );
}

/** 列表项：保留缩进深度、是否有序与任务框状态。 */
export interface MdListItem {
  text: string;
  /** 0 为顶层，逐级 +1。 */
  depth: number;
  ordered: boolean;
  /** `true` / `false` 表示任务框勾选态，`null` 表示普通条目。 */
  task: boolean | null;
}

/** 块级 AST：预览与导出（DOCX / PPTX / PDF）共用同一份解析结果。 */
export type MdBlock =
  | { kind: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "code"; text: string; lang: string }
  | { kind: "quote"; text: string }
  | { kind: "list"; ordered: boolean; items: MdListItem[] }
  | { kind: "table"; header: string[]; aligns: string[]; rows: string[][] }
  /** 块级 HTML（内联 SVG 图、figure 容器等）：原样透传，不转义。 */
  | { kind: "html"; text: string }
  | { kind: "divider" };

const LIST_MARKER = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const TASK_MARKER = /^\[([ xX])\]\s+(.*)$/;

/** 行数组 → 块级 AST。 */
export function parseBlocksLines(lines: string[]): MdBlock[] {
  const out: MdBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? "";
    if (/^\s*$/.test(line)) {
      index += 1;
      continue;
    }

    // 围栏标记捕获整串重复字符（``` 与 ```` 各自成围栏）：嵌套围栏（4 反引号包
    // 3 反引号）只有同长的标记才能关，````markdown 里夹的 ```mermaid 不会提前闭合
    const fence = /^\s*(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/.exec(line);
    if (fence !== null) {
      const marker = fence[1] ?? "```";
      const language = fence[2] ?? "";
      const buffer: string[] = [];
      index += 1;
      while (index < lines.length && !(lines[index] ?? "").trimStart().startsWith(marker)) {
        buffer.push(lines[index] ?? "");
        index += 1;
      }
      index += 1;
      out.push({ kind: "code", text: buffer.join("\n"), lang: language });
      continue;
    }

    const heading = /^\s*(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (heading !== null) {
      const level = (heading[1] ?? "#").length as 1 | 2 | 3 | 4 | 5 | 6;
      out.push({ kind: "heading", level, text: heading[2] ?? "" });
      index += 1;
      continue;
    }

    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      out.push({ kind: "divider" });
      index += 1;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quoted: string[] = [];
      while (index < lines.length && /^\s*>/.test(lines[index] ?? "")) {
        quoted.push((lines[index] ?? "").replace(/^\s*>\s?/, ""));
        index += 1;
      }
      const inner = parseBlocksLines(quoted);
      out.push({ kind: "quote", text: inner.map((block) => blockPlainText(block)).join("\n") });
      continue;
    }

    // 表格：表头 + 分隔行
    const next = lines[index + 1] ?? "";
    if (line.includes("|") && /^\s*\|?[\s:|-]*-[\s:|-]*\|?\s*$/.test(next) && next.includes("-")) {
      const cells = (row: string): string[] =>
        row
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((cell) => cell.trim());
      const header = cells(line);
      const aligns = cells(next).map((cell) => {
        const left = cell.startsWith(":");
        const right = cell.endsWith(":");
        if (left && right) return "center";
        if (right) return "right";
        if (left) return "left";
        return "";
      });
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length && (lines[index] ?? "").includes("|") && !/^\s*$/.test(lines[index] ?? "")) {
        rows.push(cells(lines[index] ?? ""));
        index += 1;
      }
      out.push({ kind: "table", header, aligns, rows });
      continue;
    }

    // 块级 HTML：以 `<` 开头的行到空行为止收集，整体过白名单清洗后再透传
    // （内联 SVG、figure 容器等保留；script/on*/style/iframe 之类一律丢弃）。
    if (/^\s*<[a-zA-Z!]/.test(line)) {
      const buffer: string[] = [];
      while (index < lines.length && !/^\s*$/.test(lines[index] ?? "")) {
        buffer.push(lines[index] ?? "");
        index += 1;
      }
      out.push({ kind: "html", text: sanitizeBlockHtml(buffer.join("\n")) });
      continue;
    }

    const listItem = LIST_MARKER.exec(line);
    if (listItem !== null) {
      const items: MdListItem[] = [];
      let ordered = /\d/.test(listItem[2] ?? "");
      while (index < lines.length) {
        const current = lines[index] ?? "";
        const match = LIST_MARKER.exec(current);
        if (match !== null) {
          ordered = ordered || /\d/.test(match[2] ?? "");
          const depth = Math.floor((match[1] ?? "").replace(/\t/g, "  ").length / 2);
          const raw = match[3] ?? "";
          const task = TASK_MARKER.exec(raw);
          items.push({
            text: task ? task[2] ?? "" : raw,
            depth,
            ordered: /\d/.test(match[2] ?? ""),
            task: task ? task[1] !== " " : null,
          });
          index += 1;
          continue;
        }
        if (/^\s{2,}\S/.test(current) && !/^\s*$/.test(current)) {
          const previous = items[items.length - 1];
          if (previous !== undefined) {
            previous.text = `${previous.text} ${current.trim()}`;
          }
          index += 1;
          continue;
        }
        break;
      }
      out.push({ kind: "list", ordered, items });
      continue;
    }

    // 段落：至少消费当前一行。未归入任何分支的行（如 ````markdown 这类超长
    // 围栏标记的变体）也要前进，否则外层循环原地打转，瞬间吃满堆内存。
    const paragraph: string[] = [];
    do {
      paragraph.push((lines[index] ?? "").trim());
      index += 1;
    } while (index < lines.length && !startsBlock(lines[index] ?? ""));
    out.push({ kind: "paragraph", text: paragraph.join(" ") });
  }

  return out;
}

/**
 * 去掉 HTML 注释（含跨行），但代码块里的原样保留。
 *
 * 幻灯片指令 `<!-- slide: cover label: … -->` / `<!-- deck-brand: … -->` 在
 * ColaMD-extend 的编辑器里是注释行、不可见；文档模式若不摘掉，转义后会变成
 * 正文里的字面量 `&lt;!-- slide: … --&gt;`。
 */
function stripHtmlComments(lines: readonly string[]): string[] {
  const out: string[] = [];
  let inFence = false;
  let inComment = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }
    if (inFence) {
      out.push(line);
      continue;
    }
    let rest = line;
    let kept = "";
    while (rest !== "") {
      if (inComment) {
        const close = rest.indexOf("-->");
        if (close < 0) {
          rest = "";
          break;
        }
        rest = rest.slice(close + 3);
        inComment = false;
        continue;
      }
      const open = rest.indexOf("<!--");
      if (open < 0) {
        kept += rest;
        break;
      }
      kept += rest.slice(0, open);
      rest = rest.slice(open + 4);
      inComment = true;
    }
    out.push(kept);
  }
  return out;
}

/** Markdown → 块级 AST。 */
export interface ParseOptions {
  /** 摘掉 HTML 注释（\`<!-- … -->\`）。仅导出 PDF 时打开；屏幕预览要保持原样可见。 */
  stripComments?: boolean;
}

export function parseBlocks(markdown: string, options: ParseOptions = {}): MdBlock[] {
  const raw = markdown.replace(/\r\n?/g, "\n").split("\n");
  const lines = options.stripComments === true ? stripHtmlComments(raw) : raw;
  return parseBlocksLines(lines);
}

/** 取块的纯文本（去掉行内标记），供导出与引用块复用。 */
export function blockPlainText(block: MdBlock): string {
  if (block.kind === "heading" || block.kind === "paragraph") return plainInline(block.text);
  if (block.kind === "code") return block.text;
  if (block.kind === "quote") return block.text;
  if (block.kind === "list") return block.items.map((item) => plainInline(item.text)).join("\n");
  if (block.kind === "table") return [block.header, ...block.rows].map((row) => row.join(" | ")).join("\n");
  return "";
}

/** 去掉行内 Markdown 标记，得到导出用的纯文本。 */
export function plainInline(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/(^|[^\w*])\*([^*]+)\*/g, "$1$2")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/==([^=]+)==/g, "$1")
    .trim();
}

/* ─── Mermaid 预渲染（Pele）────────────────────────────────────────────────
 * DSH 预览没有 ColaMD 平台的渲染器，```mermaid 之前只能当代码块显示。这里用
 * pele（ColaMD 应用同款图表引擎，零运行时依赖）把围栏画成 SVG，替换成块级
 * HTML 交给下方解析器原样输出。惰性加载：不含 mermaid 的文档不为它付启动成本。
 */

// 与 ColaMD-extend 的 mermaid-bridge 同款字体：图内文字的测量与绘制必须是同一
// 字族，否则 CJK 标签会被量窄、裁掉右半边。
const MERMAID_FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
const MERMAID_FONT_MONO = "'SF Mono', 'Fira Code', Menlo, Consolas, monospace";

type PeleLazy = typeof import("pele/lazy");
let peleModule: Promise<PeleLazy> | null = null;
function loadPele(): Promise<PeleLazy> {
  peleModule ??= import("pele/lazy");
  return peleModule;
}

/** 渲染结果按源码缓存：同一张图在 document / slides / present 三条路径只画一次。 */
const mermaidCache = new Map<string, string>();
const MERMAID_CACHE_MAX = 64;

/** 画一张 mermaid 图；失败返回 null（调用方保留源码围栏——宁可难看，不吞用户的字）。 */
async function renderMermaidSvg(code: string): Promise<string | null> {
  const cached = mermaidCache.get(code);
  if (cached !== undefined) return cached;
  try {
    const { renderAsync } = await loadPele();
    const { svg } = await renderAsync(code, {
      fontFamily: MERMAID_FONT,
      fontFamilyMono: MERMAID_FONT_MONO,
    });
    if (mermaidCache.size >= MERMAID_CACHE_MAX) {
      const oldest = mermaidCache.keys().next();
      if (!oldest.done) mermaidCache.delete(oldest.value);
    }
    mermaidCache.set(code, svg);
    return svg;
  } catch {
    return null;
  }
}

const FENCE_LINE = /^\s*(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/;

/**
 * 把 markdown 里的 ```mermaid 围栏预渲染成 `.mermaid-svg` HTML 块，后续解析把它
 * 当块级 HTML 原样输出。渲染失败的图保留原围栏（显示源码）。文档里没有 mermaid
 * 时原串返回，零开销。
 *
 * 扫描与解析器同一套围栏规则：任何围栏（含 ````markdown 这类嵌套围栏）都整块
 * 跳过到自己的闭合标记——外层围栏夹着的 ```mermaid 是「展示围栏语法」的示例，
 * 不是真图，不渲染。
 */
export async function preRenderMermaidBlocks(markdown: string): Promise<string> {
  if (!/^```mermaid/m.test(markdown)) return markdown;
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let index = 0;
  let changed = false;
  while (index < lines.length) {
    const line = lines[index] ?? "";
    const fence = FENCE_LINE.exec(line);
    if (fence === null) {
      out.push(line);
      index += 1;
      continue;
    }
    const start = index;
    const marker = fence[1] ?? "```";
    const isMermaid = fence[2] === "mermaid";
    index += 1;
    const body: string[] = [];
    while (index < lines.length && !(lines[index] ?? "").trimStart().startsWith(marker)) {
      body.push(lines[index] ?? "");
      index += 1;
    }
    // 未闭合围栏：保持原样（连同已收集的内容行一起回填），不做部分替换。
    if (index >= lines.length) {
      out.push(...lines.slice(start));
      break;
    }
    index += 1;
    if (!isMermaid) {
      out.push(...lines.slice(start, index));
      continue;
    }
    const svg = await renderMermaidSvg(body.join("\n"));
    if (svg !== null) {
      changed = true;
      out.push(`<div class="mermaid-svg">`, svg, `</div>`);
    } else {
      out.push(...lines.slice(start, index));
    }
  }
  return changed ? out.join("\n") : markdown;
}

/** 列表条目 → 嵌套 `<ul>/<ol>`（按 depth 建树后交给 paintList）。 */
function renderListBlock(block: { ordered: boolean; items: MdListItem[] }, icons?: ReadonlyMap<string, string>): string {
  const roots: ListNode[] = [];
  const stack: { node: ListNode; depth: number }[] = [];
  for (const item of block.items) {
    const node: ListNode = { text: item.text, ordered: item.ordered, task: item.task, children: [] };
    while (stack.length > 0 && (stack[stack.length - 1]?.depth ?? -1) >= item.depth) {
      stack.pop();
    }
    const parent = stack[stack.length - 1];
    if (parent === undefined) roots.push(node);
    else parent.node.children.push(node);
    stack.push({ node, depth: item.depth });
  }
  return paintList(roots, icons);
}

/** 图片独占一段：`![](…)`，允许可选的 title。 */
function isImageParagraph(text: string): boolean {
  return /^!\[[^\]]*\]\([^)\s]+(?:\s+"[^"]*")?\)$/.test(text.trim());
}

/** 块级 AST → HTML。 */
export function renderBlocksHtml(blocks: readonly MdBlock[], icons?: ReadonlyMap<string, string>): string {
  const out: string[] = [];
  for (const block of blocks) {
    if (block.kind === "heading") {
      out.push(`<h${block.level}>${renderInline(block.text, icons)}</h${block.level}>`);
      continue;
    }
    if (block.kind === "paragraph") {
      const cls = isImageParagraph(block.text) ? ' class="cm-md-image"' : "";
      out.push(`<p${cls}>${renderInline(block.text, icons)}</p>`);
      continue;
    }
    if (block.kind === "code") {
      const cls = block.lang ? ` class="language-${escapeAttr(block.lang)}"` : "";
      out.push(`<pre><code${cls}>${escapeHtml(block.text)}</code></pre>`);
      continue;
    }
    if (block.kind === "html") {
      out.push(`<div class="html-block">\n${block.text}\n</div>`);
      continue;
    }
    if (block.kind === "quote") {
      out.push(`<blockquote>\n${renderBlocksHtml(parseBlocks(block.text), icons)}\n</blockquote>`);
      continue;
    }
    if (block.kind === "divider") {
      out.push("<hr>");
      continue;
    }
    if (block.kind === "list") {
      out.push(renderListBlock(block, icons));
      continue;
    }
    const th = block.header
      .map((cell, i) => `<th${block.aligns[i] ? ` style="text-align:${block.aligns[i]}"` : ""}>${renderInline(cell, icons)}</th>`)
      .join("");
    const body = block.rows
      .map(
        (row) =>
          `<tr>${row
            .map((cell, i) => `<td${block.aligns[i] ? ` style="text-align:${block.aligns[i]}"` : ""}>${renderInline(cell, icons)}</td>`)
            .join("")}</tr>`
      )
      .join("\n");
    out.push(`<table>\n<thead><tr>${th}</tr></thead>\n<tbody>\n${body}\n</tbody>\n</table>`);
  }
  return out.join("\n");
}

/** Markdown → 语义化 HTML（不含 `<html>` 外壳）。 */
export function renderMarkdown(markdown: string, options: ParseOptions & { icons?: ReadonlyMap<string, string> } = {}): string {
  return renderBlocksHtml(parseBlocks(markdown, options), options.icons);
}

/** 一页幻灯片。 */
export interface Slide {
  /** 版式名（cover / section / chapter / statement / agenda / kpi / stat / timeline / steps / matrix / two-col / table / figure / quote / closing），空串为默认版式。 */
  layout: string;
  /** 页标题（页首第一个标题行）。 */
  title: string;
  /** 标题上方的小字（页头指令优先，其次取标题前紧邻的段落）。 */
  kicker: string;
  /** 页头右上的 label（`label: …`）。 */
  label: string;
  /** 页头右上的章节名（`chapter: …`）。 */
  chapter: string;
  /** 标题后的第一段，按导语排版（更大、次要色）。 */
  lead: string;
  /** 其余正文块。 */
  blocks: MdBlock[];
  /** 是否为一个 section 的首屏（续页为 false，two-col 的导出规则依赖它）。 */
  pageStart: boolean;
  /** 指令块后源文件是否有空行（app 的 CM6 DOM 会渲染成真实空行，隔开指令行与正文）。 */
  blankAfterDirective?: boolean;
}

/** deck 级页眉页脚（`<!-- deck-brand: … -->` 一类指令）。 */
export interface DeckChrome {
  logo: string;
  brand: string;
  title: string;
  meta: string;
}

const SLIDE_COMMENT_OPEN = /^\s*<!--\s*(?:slide|deck)\b/;
const PAGE_FIELD_RE = /^([a-z][a-z0-9-]*)\s*:\s*(.+)$/;
const PAGE_FIELD_KEYS = new Set(["kicker", "label", "chapter"]);
const DECK_FIELD_KEYS = new Set(["logo", "brand", "title", "meta"]);
const LAYOUT_NAME_RE = /^[a-z][a-z0-9-]*$/;
const HR_LINE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const HEADING_LINE = /^\s*#{1,2}\s+/;
/** 取出一段 HTML 注释的正文；`<!-- slide: cover` 这种跨行块会一直吃到 `-->`。 */
function takeCommentBlock(lines: readonly string[], start: number): { body: string; next: number } {
  const first = lines[start] ?? "";
  const open = first.indexOf("<!--");
  const rest = open >= 0 ? first.slice(open + 4) : first;
  const close = rest.indexOf("-->");
  if (close >= 0) return { body: rest.slice(0, close), next: start + 1 };
  const parts: string[] = [rest];
  let i = start + 1;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    const end = line.indexOf("-->");
    if (end >= 0) {
      parts.push(line.slice(0, end));
      i += 1;
      break;
    }
    parts.push(line);
    i += 1;
  }
  return { body: parts.join("\n"), next: i };
}

/** 把 `kicker: 路线图 label: 四章` 这种同行多字段拆成字段行。 */
function splitFieldLine(text: string): string[] {
  return text
    .split(/\n/)
    .flatMap((line) => line.split(/\s+(?=[a-z][a-z0-9-]*\s*:)/))
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

/** 读页头字段（kicker/label/chapter）。 */
function readPageFields(text: string, target: { kicker: string; label: string; chapter: string }): void {
  for (const line of splitFieldLine(text)) {
    const field = PAGE_FIELD_RE.exec(line);
    if (field === null) continue;
    const key = field[1] ?? "";
    if (!PAGE_FIELD_KEYS.has(key)) continue;
    target[key as "kicker" | "label" | "chapter"] = (field[2] ?? "").trim();
  }
}

/** 读 deck 级字段（logo/brand/title/meta）。 */
function readDeckFields(text: string, chrome: DeckChrome): void {
  for (const line of splitFieldLine(text)) {
    const field = PAGE_FIELD_RE.exec(line);
    if (field === null) continue;
    const key = field[1] ?? "";
    if (!DECK_FIELD_KEYS.has(key)) continue;
    chrome[key as keyof DeckChrome] = (field[2] ?? "").trim();
  }
}

/** 解析一页的标题/导语/kicker 角色（与上游 PageRoles 同规则）。 */
function readRoles(blocks: readonly MdBlock[]): { titleIndex: number; leadIndex: number; kickerIndex: number } {
  let titleIndex = -1;
  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    if (block.kind === "paragraph" && block.text.trim() === "") continue;
    if (block.kind === "heading" && block.level <= 4) titleIndex = i;
    break;
  }
  let leadIndex = -1;
  if (titleIndex >= 0) {
    for (let i = titleIndex + 1; i < blocks.length; i += 1) {
      const block = blocks[i];
      if (block.kind === "paragraph" && block.text.trim() === "") continue;
      if (block.kind === "paragraph") leadIndex = i;
      break;
    }
  }
  let kickerIndex = -1;
  if (titleIndex > 0) {
    for (let i = titleIndex - 1; i >= 0; i -= 1) {
      const block = blocks[i];
      if (block.kind === "paragraph" && block.text.trim() === "") continue;
      if (block.kind === "paragraph") kickerIndex = i;
      break;
    }
  }
  return { titleIndex, leadIndex, kickerIndex };
}

/** 把一页的原始行收成一页幻灯片。 */
function buildSlide(
  pageLines: readonly string[],
  directives: { layout: string; kicker: string; label: string; chapter: string },
  pageStart: boolean
): Slide | null {
  const blocks = parseBlocksLines([...pageLines]);
  const { titleIndex, leadIndex, kickerIndex } = readRoles(blocks);
  const heading = titleIndex >= 0 ? blocks[titleIndex] : undefined;
  const title = heading !== undefined && heading.kind === "heading" ? heading.text.trim() : "";
  const leadBlock = leadIndex >= 0 ? blocks[leadIndex] : undefined;
  const lead = leadBlock !== undefined && leadBlock.kind === "paragraph" ? leadBlock.text : "";
  const kickerBlock = kickerIndex >= 0 && directives.kicker === "" ? blocks[kickerIndex] : undefined;
  const kicker =
    directives.kicker !== ""
      ? directives.kicker
      : kickerBlock !== undefined && kickerBlock.kind === "paragraph"
        ? plainInline(kickerBlock.text)
        : "";
  const body = blocks.filter((_, i) => i !== titleIndex && i !== leadIndex && i !== kickerIndex);
  while (body.length > 0 && body[0]?.kind === "divider") body.shift();
  while (body.length > 0 && body[body.length - 1]?.kind === "divider") body.pop();
  if (title === "" && lead === "" && body.length === 0 && kicker === "") return null;
  return {
    layout: directives.layout,
    title,
    kicker,
    label: directives.label,
    chapter: directives.chapter,
    lead,
    blocks: body,
    pageStart,
    // pageLines 首行是指令块后紧跟的内容时为非空；源文件在指令块后留了空行
    // （deck 约定的标准写法）时为 ""。渲染时据此补一个空行，让
    // `directive + blockquote` 相邻选择器与 app 的 DOM 命中情况一致。
    blankAfterDirective: (pageLines[0]?.trim() ?? "") === "",
  };
}

/**
 * 把 Markdown 切成幻灯片页。
 *
 * 分页与上游 ColaMD-extend 一致：`---` 分隔线归它结束的那一页，下一行开新页；
 * 页首可写 `<!-- slide: <layout>` 多行块（内含 `kicker:/label:/chapter:` 字段），
 * 也兼容单行 `<!-- slide-kicker: … -->`；`<!-- deck-brand: … -->` 一类进入 deck 页眉。
 * 一个 `---` 都没有的普通文档退回「按 `#`/`##` 标题分页」，避免把长文切碎。
 */
export function splitDeck(markdown: string, fallbackTitle = ""): Slide[] {
  const source = stripFrontmatter(markdown);
  const lines = source.split("\n");
  const chrome: DeckChrome = { logo: "", brand: "", title: "", meta: "" };

  type Page = { lines: string[]; layout: string; kicker: string; label: string; chapter: string; hasContent: boolean };
  const pages: Page[] = [];
  let page: Page = { lines: [], layout: "", kicker: "", label: "", chapter: "", hasContent: false };
  const flush = (): void => {
    if (page.hasContent || page.layout !== "" || page.kicker !== "" || page.label !== "" || page.chapter !== "") pages.push(page);
    page = { lines: [], layout: "", kicker: "", label: "", chapter: "", hasContent: false };
  };

  let sawRule = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    if (SLIDE_COMMENT_OPEN.test(line)) {
      const { body, next } = takeCommentBlock(lines, i);
      i = next - 1;
      const text = body.trim();
      if (/^slide-(css|js)\b/.test(text)) continue;
      // `<!-- deck-brand: X -->` 与跨行的 `<!-- deck-brand: X` + `deck-meta: Y -->` 都归到 deck 字段。
      if (/^deck\b/.test(text)) {
        const normalized = text
          .split("\n")
          .map((line) => line.trim().replace(/^deck-/, "").replace(/^deck\s+/, ""))
          .join("\n");
        readDeckFields(normalized, chrome);
        continue;
      }
      const layout = /^slide\s*:\s*([a-z][a-z0-9-]*)\b([\s\S]*)$/.exec(text);
      if (layout !== null) {
        // 页头指令只在「本页还没出现正文」时生效，落在正文里的当普通注释丢掉。
        if (!page.hasContent) {
          page.layout = layout[1] ?? "";
          readPageFields(layout[2] ?? "", page);
        }
        continue;
      }
      const keyed = /^slide-(kicker|label|chapter)\s*:\s*([\s\S]*)$/.exec(text);
      if (keyed !== null) {
        if (!page.hasContent) {
          const key = keyed[1] as "kicker" | "label" | "chapter";
          page[key] = (keyed[2] ?? "").trim();
        }
        continue;
      }
      // 未知指令：整段吞掉，绝不能让 `<!-- … -->` 变成正文。
      continue;
    }
    if (HR_LINE.test(line)) {
      sawRule = true;
      flush();
      continue;
    }
    if (line.trim() !== "") page.hasContent = true;
    page.lines.push(line);
  }
  flush();

  let slides: Slide[] = [];
  // 单页文档也可能带页头指令（`<!-- slide: kpi -->`），有指令就走页路径，别退回按标题分页。
  const hasDirectives = pages.some((entry) => entry.layout !== "" || entry.kicker !== "" || entry.label !== "" || entry.chapter !== "");
  if (sawRule || pages.length > 1 || hasDirectives) {
    for (const entry of pages) {
      const slide = buildSlide(entry.lines, entry, true);
      if (slide !== null) slides.push(slide);
    }
  }
  if (slides.length === 0) {
    // 没有分页符的普通文档：按 `#`/`##` 标题分页，保持旧行为。
    const hasHeading = lines.some((line) => HEADING_LINE.test(line));
    const chunks: string[][] = [];
    let buffer: string[] = [];
    for (const line of lines) {
      if (SLIDE_COMMENT_OPEN.test(line)) continue;
      if (hasHeading && HEADING_LINE.test(line) && buffer.some((entry) => entry.trim() !== "")) {
        chunks.push(buffer);
        buffer = [];
      }
      buffer.push(line);
    }
    if (buffer.some((line) => line.trim() !== "")) chunks.push(buffer);
    for (const chunk of chunks) {
      const slide = buildSlide(chunk, { layout: "", kicker: "", label: "", chapter: "" }, true);
      if (slide !== null) slides.push(slide);
    }
  }

  if (slides.length === 0) {
    slides.push({ layout: "cover", title: fallbackTitle, kicker: "", label: "", chapter: "", lead: "", blocks: [], pageStart: true });
  }
  const first = slides[0];
  if (first !== undefined && first.title === "" && fallbackTitle !== "" && first.blocks.length === 0) {
    slides[0] = { ...first, title: fallbackTitle };
  }
  deckChromeCache.set(slides, chrome);
  return slides;
}

/**
 * deck 级页眉页脚只解析一次，但 `splitDeck` 的返回值是数组，
 * 这里用 WeakMap 挂一下，渲染时取出来；没有就退回主题名。
 */
const deckChromeCache = new WeakMap<readonly Slide[], DeckChrome>();

/** 取该 deck 的页眉页脚信息。 */
export function deckChrome(slides: readonly Slide[]): DeckChrome {
  return deckChromeCache.get(slides) ?? { logo: "", brand: "", title: "", meta: "" };
}

/** 幻灯片版式：尺寸一律按容器宽度（cqw）缩放，令牌可覆盖；`--slide-fit` 用于溢出时整体缩排。 */
/* ══════════════════ 幻灯片：与上游 ColaMD-extend 共用 slides.css ══════════════════
 *
 * 上游没有第二套幻灯片 HTML —— 它把编辑器的行（`div.cm-line`）加上 `cm-md-page-N`
 * / `cm-md-slide-<layout>` / `cm-md-page-title` 这类类名，再用 `themes/slides.css`
 * 排版，放映靠「只显示当前页的行」，导出靠「每页第一行 break-before: page」。
 *
 * 这里照同一套契约输出行级 DOM，样式表直接复用上游 `slides.css`（构建时随
 * `src/templates` 拷进 `dist/templates`），只在选择器层面做三处映射：
 *   `body.presenting` → `.ct-stage.presenting`、`body.slides-printing` → `.ct-stage.printing`、
 *   `#editor` → `.cm-page`（每页一个纸盒，版式属性挂在盒上）。
 * 这样主题令牌、字号阶梯、chrome/页脚、十五种版式的观感与上游逐字一致。
 */

/** 上游样式表位置（构建后位于 dist/templates/slides.css）。 */
const UPSTREAM_SLIDES_CSS = new URL("./templates/slides.css", import.meta.url);

let upstreamSlidesCss: string | null = null;

function loadUpstreamSlidesCss(): string {
  if (upstreamSlidesCss !== null) return upstreamSlidesCss;
  try {
    upstreamSlidesCss = readFileSync(UPSTREAM_SLIDES_CSS, "utf8");
  } catch (error) {
    upstreamSlidesCss = "";
    // 不能静默：少了这份样式表，页标题的 font-family 与十五套版式会整体退化，
    // 最终落到浏览器默认字体（中文 Windows 即宋体）。构建脚本会预先校验，
    // 这里兜住「旧 dist / 手工拷贝缺文件」的运行时场景。
    console.error(
      `[colamd-themes] 读取上游幻灯片样式失败：${fileURLToPath(UPSTREAM_SLIDES_CSS)}\n` +
        "幻灯片版式与标题字体会退回兜底值；请先运行 npm run build 生成 dist/templates/slides.css。",
      error
    );
  }
  return upstreamSlidesCss;
}

/** 把上游样式表的入口选择器映射到我们的舞台与页盒。
 *
 * 除了 `body.presenting` / `#editor` 这类结构替换，还要把 `vw` / `vh` 换成
 * `cqw` / `cqh`：主题与上游都用视口单位描述纸面比例，而我们每页是固定
 * 1920×1080 的容器，只有按容器解析才能在任何窗口尺寸下得到与上游同一套数值
 * （`--slide-page-pad-x: 3.2vw` 在 1920 宽纸上就是 61.44px）。
 */
function adaptSlidesCss(css: string): string {
  return css
    // 2026-11-30：侧边栏（DSH 预览/放映）的幻灯片标题**不再**被统一改写成
    // var(--font-heading, var(--font-body, …))——那会让标题显示成文档正文字体
    // （用户反馈「侧边栏幻灯片模式字体不对」）。主题与 slides.css 预设声明的
    // --slide-title-font 原样保留，侧边栏与 CLI 导出、ColaMD 应用放映一致。
    .replace(/body\.slides-printing/g, ".ct-stage.printing")
    // 换底页（cover/matrix/quote/steps/closing 等）的 stage 级 :has() 背景规则：
    // app 放映一次一页，#editor 的 layout 属性跟当前页走；DSH 的舞台 DOM 里
    // 全部页共存（flow 堆叠、presenting 隐藏非活动页），:has() 只要在场一页
    // 换底就命中，底色会泄漏给非换底页。改为绑定 **活动页**（[data-active]），
    // 与 app「当前页决定舞台底色」同语义；flow 整册预览没有「当前页」概念，
    // 由 :not([data-flow]) 排除（页级换底由 .cm-page[data-slide-layout] 规则
    // 自己画）。必须在链首运行（晚了输入已被改写）；产出用**不带引号**的属性
    // 值，避开下方 :has(.cm-page[data-slide-layout='…']) 映射的二次改写。
    .replace(
      /body\.presenting:has\(#editor\[data-slide-layout=('|")([a-z0-9-]+)\1\]\)/g,
      ".ct-stage.presenting:not([data-flow]):has(.cm-page[data-slide-layout=$2][data-active])",
    )
    // 上游与主题的全部版式规则都限定在 body.presenting / body.slides-printing
    // 作用域。flow（侧边栏/页签的非全屏预览）由 deckStageHtml 直接挂
    // `presenting` 作用域类 + `data-flow` 属性命中同一套规则（文本替换无法
    // 复制复合选择器），否则表格不撑满、引言缩成正文、字号掉档——正是
    // 「DSH 显示与 ColaMD 应用不一致」的根源。
    .replace(/body\.presenting/g, ".ct-stage.presenting")
    .replace(/#editor/g, ".cm-page")
    .replace(/:has\(\.cm-page\[data-slide-layout='([a-z0-9-]+)'\]\)/g, "[data-slide-layout='$1']")
    .replace(/(\d*\.?\d+)vw\b/g, "$1cqw")
    .replace(/(\d*\.?\d+)vh\b/g, "$1cqh");
}

/** 纸面与舞台：1920×1080（20 × 11.25 英寸 @96dpi，与上游 PRINT_PAPER 同一个解）。 */
const DECK_CSS = `
html, body { margin: 0; padding: 0; }
body { background: var(--page-bg, var(--bg-color, var(--seed-surface, #fff))); }
.ct-stage {
  print-color-adjust: exact;
  -webkit-print-color-adjust: exact;
  position: relative;
  box-sizing: border-box;
  background: var(--page-bg, var(--bg-color, var(--seed-surface, #fff)));
  color: var(--text-color, var(--seed-ink, #1f1f1f));
  font-family: var(--font-body, system-ui, -apple-system, "Segoe UI", sans-serif);
}
.ct-stage .cm-page {
  position: relative;
  box-sizing: border-box;
  width: 1920px;
  height: 1080px;
  margin: 0 auto;
  overflow: hidden;
  container-type: size;
}
.ct-stage .cm-scroller { height: 100%; }
.ct-stage .cm-page .cm-content { height: 100%; box-sizing: border-box; }
/* 页标题字体兜底：slides.css 缺失或 --slide-title-font 没落上时，也只回退到
   文档正文字体，而不是浏览器默认的宋体。主题自己的高权重页题规则（1.6.x）
   仍优先于这条。 */
.ct-stage .cm-md-page-title {
  font-family: var(--slide-title-font, var(--font-body, sans-serif));
}
.ct-stage .cm-line { box-sizing: border-box; }
/* 纸面 = 上游导出同一条路线：视口派生的 8 个令牌按 1920×1080 设计空间钉成 px。
   正文基准不在此钉定——slides.css 的 --slide-body-size（25.92px @1920）与
   主题的后续覆盖按级联生效，与 ColaMD 应用放映一致。 */
.ct-stage.printing .cm-page {
  --slide-page-pad-x: 115.2px;
  --slide-kicker-size: 13.824px;
  --slide-chrome-pad-y: 34.56px;
  --slide-page-top-pad: 24px;
  --slide-chrome-logo-h: 30px;
  --slide-foot-pad-y: 25.92px;
  --slide-img-max-h: 777.6px;
  --slide-figure-max-h: 712.8px;
}
/* 正文行距。字号不在此钉定：上游 slides.css 以 --slide-body-size（1920 纸面
   = 25.92px）设定正文基准，主题可在其后覆盖（如 pink-script §1.6.0 的 28px）
   ——与 ColaMD 应用放映同一套级联。此前这里钉 var(--editor-font-size, 16px)
   且排在主题 CSS 之后，把主题的基准压回去，是「DSH 比应用小一号」的根源。 */
.ct-stage.presenting .cm-page .cm-content,
.ct-stage.printing .cm-page .cm-content,
.ct-stage[data-flow] .cm-page .cm-content {
  line-height: 1.7;
}
/* 纸面居中（2.8.4 起上游 slides-export 给每一页补 (纸高 − 内容高)/2 的空白，
   不再只居中 cover/closing）。这里沿用放映的 scroller 居中结构：内容高度回落到
   自身高度，块流内的 margin 照常合并，与上游 spacer 的观感一致。 */
.ct-stage.printing .cm-page .cm-scroller {
  display: flex;
  align-items: safe center;
}
.ct-stage.printing .cm-page .cm-content {
  flex: 0 0 auto;
  height: auto;
}
.ct-stage .cm-md-table-widget table { border-collapse: collapse; }
/* table 版式：上游编辑面是就地编辑的 .cm-md-table-row / .cm-md-table-cell，
   这里渲染的是真实 <table>，所以按页版式属性再补一份，放映与纸面都能命中。
   画法对齐应用 slides.css 的 table 版式（表头深底加粗、斑马纹、无边框）；
   真实 <table> 还要显式压掉浏览器 UA 的 th 居中、上游兜底规则的 2px
   --pele-accent 下划线与标题字体栈——app 的 DOM 里这些规则根本不存在。 */
.ct-stage .cm-page[data-slide-layout="table"] .cm-md-table-widget { width: 100%; font-size: 0.95em; }
/* DSH 渲染的是真实 <table>（app 是 100% 宽的 BlockWrapper 行）——table 版式页
   的表格要撑满 widget，否则缩在版心一角，与 app 观感不一致。 */
.ct-stage .cm-page[data-slide-layout="table"] .cm-md-table-widget table { width: 100%; }
.ct-stage .cm-page[data-slide-layout="table"] .cm-md-table-widget th {
  background: var(--table-header-bg);
  font-weight: 700;
  font-family: inherit;
  letter-spacing: normal;
  text-transform: none;
  text-align: left;
  padding: 0.6em 0.9em;
  border: none;
}
.ct-stage .cm-page[data-slide-layout="table"] .cm-md-table-widget td {
  padding: 0.6em 0.9em;
  border: none;
}
.ct-stage .cm-page[data-slide-layout="table"] .cm-md-table-widget tbody tr:nth-child(even) td {
  background: color-mix(in srgb, var(--text-color) 4%, transparent);
}
/* 图形 widget：块级 HTML（内联 SVG）与预渲染的 mermaid，都是一张图占一行。 */
.ct-stage .cm-md-html-widget,
.ct-stage .mermaid-svg { line-height: 1; }
.ct-stage .cm-md-html-widget svg,
.ct-stage .mermaid-svg svg { max-width: 100%; height: auto; }
.ct-stage.presenting {
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  width: 100%;
  height: 100%;
}
.ct-stage[data-flow] {
  display: block;
  /* 整体缩放：纸面固定 1920×1080 排版，容器查询单位按纸面解析，
     缩放只改变视觉尺寸，不改字号层级（与全屏、PDF 完全同一套数值）。 */
  zoom: var(--deck-scale, 0.5);
  height: auto;
  overflow: visible;
}
.ct-stage[data-flow] .cm-page {
  display: block;
  width: 1920px;
  height: 1080px;
  margin: 0 auto 24px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.16);
}
.ct-stage[data-flow] .cm-page:last-of-type { margin-bottom: 0; }
/* flow（侧栏/页签非全屏预览）与全屏放映共用同一套页内结构：.cm-scroller 是
   flex 滚动容器（safe center 垂直居中）、.cm-content 高度随内容。此前 flow 的
   .cm-content 被钉成 height:100%，留白大的页（section / cover / closing 等）
   内容贴着页顶，与全屏的整页居中完全对不上。 */
.ct-stage[data-flow] .cm-page .cm-scroller {
  display: flex;
  align-items: safe center;
  width: 100%;
  height: 100%;
  overflow: auto;
}
.ct-stage[data-flow] .cm-page .cm-content {
  flex: 0 0 auto;
  height: auto;
}
.ct-stage.presenting .cm-page:not([data-active]) { display: none; }
/* 纸面（导出与分页预览）与全屏放映共用一个舞台，只是舞台与页流回到文档流。 */
.ct-stage.printing { display: block !important; width: auto !important; height: auto !important; overflow: visible !important; }
/* 放映 = ColaMD 应用 base.css + slides.css 的 presenting 结构：
   页盒（#editor 等价物）是普通块级容器，.cm-scroller 才是 flex 滚动容器
   （safe center 垂直居中），.cm-content 由 slides.css 的全出血规则撑满
   （width:100% !important + padding: 0 var(--slide-page-pad-x)）。
   此前把页盒设成 flex：.cm-scroller 成了 flex 项、宽度塌缩到 fit-content，
   全出血的 width:100% 只能等于塌缩后的父宽——整列（表格、标题）缩在
   左侧 ~38%，与应用「表格撑满版心」完全对不上。
   字号基准挂在 --slide-font-size 上，由 PRESENT_SCRIPT 按 slideshow.ts
   layout() 的同一公式 round(clamp(24 × min(w/1440, h/900), 20, 44)) 解出。
   没有 1920 纸面、没有 zoom；container-type(size) 保留，页高钉 100vh
   使版式里的 cqh 与应用的 vh 同值。 */
.ct-stage.presenting:not([data-flow]) .cm-page[data-active] {
  display: block;
  width: 100vw;
  height: 100vh;
  margin: 0;
  overflow: hidden;
  zoom: 1;
}
.ct-stage.presenting:not([data-flow]) .cm-page[data-active] .cm-scroller {
  display: flex;
  align-items: safe center;
  width: 100%;
  height: 100%;
  overflow: auto;
}
.ct-stage.presenting:not([data-flow]) .cm-page[data-active] .cm-content {
  flex: 0 0 auto;
  height: auto;
}
.ct-stage.printing .cm-page { break-after: page; }
.ct-stage.printing .cm-page:last-of-type { break-after: auto; }
@media print {
  @page { size: 1920px 1080px; margin: 0; }
}
`;

/** 行内语法：复用文档渲染器的解析，只把标签换成编辑面的类名。 */
function slideInline(text: string, icons?: ReadonlyMap<string, string>): string {
  return renderInline(text, icons)
    .replace(/<strong>/g, '<span class="cm-md-strong">')
    .replace(/<\/strong>/g, "</span>")
    .replace(/<em>/g, '<span class="cm-md-em">')
    .replace(/<\/em>/g, "</span>")
    .replace(/<del>/g, '<span class="cm-md-strike">')
    .replace(/<\/del>/g, "</span>")
    .replace(/<mark>/g, '<span class="cm-md-highlight">')
    .replace(/<\/mark>/g, "</span>")
    .replace(/<code>/g, '<span class="cm-md-inlinecode">')
    .replace(/<\/code>/g, "</span>")
    .replace(/<a /g, '<a class="cm-md-link" ');
}

function cmLine(classes: readonly string[], inner: string, page: number, extra = ""): string {
  return `<div class="cm-line ${classes.join(" ")}" data-page="${page}"${extra}>${inner}</div>`;
}

function listMark(item: MdListItem): string {
  if (item.ordered) return "";
  if (item.task === null) return "•";
  return item.task ? "☑" : "☐";
}

/** 一页的行级 DOM。 */
function slidePageHtml(slide: Slide, index: number, active: boolean, icons?: ReadonlyMap<string, string>): string {
  const layout = slide.layout === "" ? "default" : slide.layout;
  const pageNo = index + 1;
  const rows: string[] = [];
  let started = false;
  const push = (classes: string[], inner: string, extra = ""): void => {
    const list = [...classes, `cm-md-page-${pageNo}`];
    // 上游默认页用 cm-md-page-default（slides.css 的默认版式就挂在这个类上）；
    // 声明了版式的页才加 cm-md-slide-<layout>。
    if (layout === "default") list.push("cm-md-page-default");
    else list.push(`cm-md-slide-${layout}`);
    if (!started) {
      list.push("cm-md-page-start");
      started = true;
    }
    rows.push(cmLine(list, inner, pageNo, extra));
  };

  /* 上游 DOM 保留页首指令行（隐藏）：page-start 落在它上面，
     quote 的 `directive + blockquote::before`、steps 的 counter-reset 才有落点。 */
  if (slide.layout !== "" || slide.kicker !== "" || slide.label !== "" || slide.chapter !== "") {
    push(["cm-md-slide-directive"], "", ' aria-hidden="true"');
    // 源文件指令块后的空行在 app（CM6）里是一个真实空行，隔开了指令行与首个
    // 正文行——上游 `directive + blockquote::before` 小引号因此不命中。
    // DSH 合成 DOM 默认紧邻，会多画一个引号；补一个裸空行（不带版式类，
    // 避免主题规则误命中），相邻性与 app 一致。
    if (slide.blankAfterDirective === true) rows.push(cmLine([], "", pageNo, ' aria-hidden="true"'));
  }
  if (slide.title !== "") {
    const attr = slide.kicker === "" ? "" : ` data-slide-kicker="${escapeAttr(slide.kicker)}"`;
    push(["cm-md-page-title", "cm-md-atxheading1"], slideInline(slide.title, icons), attr);
  }
  if (slide.lead !== "") {
    push(isImageParagraph(slide.lead) ? ["cm-md-page-lead", "cm-md-image"] : ["cm-md-page-lead"], slideInline(slide.lead, icons));
  }

  let ordered = 0;
  for (const block of slide.blocks) {
    if (block.kind === "heading") {
      push([`cm-md-atxheading${block.level}`], slideInline(block.text, icons));
      continue;
    }
    if (block.kind === "paragraph") {
      push(isImageParagraph(block.text) ? ["cm-md-image"] : [], slideInline(block.text, icons));
      continue;
    }
    if (block.kind === "divider") continue;
    if (block.kind === "quote") {
      // 上游放映/导出里引用标记不参与排版（只在编辑时显示），这里也不再注入 `>`，
      // 否则纸面引文会多出一个灰色尖括号（参考 PDF 里没有）。
      push(["cm-md-blockquote"], slideInline(block.text, icons));
      continue;
    }
    if (block.kind === "code") {
      const lines = block.text.split("\n");
      lines.forEach((line, i) => {
        const cls = ["cm-md-codeblock"];
        if (i === 0) cls.push("cm-md-codeblock-first");
        if (i === lines.length - 1) cls.push("cm-md-codeblock-last");
        push(cls, `<span class="cm-md-codeblock-text">${escapeHtml(line) || "&nbsp;"}</span>`);
      });
      continue;
    }
    if (block.kind === "html") {
      push(["cm-md-html-widget"], block.text);
      continue;
    }
    if (block.kind === "table") {
      const head = `<tr>${block.header.map((cell) => `<th>${slideInline(cell, icons)}</th>`).join("")}</tr>`;
      const body = block.rows
        .map((row) => `<tr>${row.map((cell) => `<td>${slideInline(cell, icons)}</td>`).join("")}</tr>`)
        .join("");
      push(
        ["cm-md-table-widget"],
        `<table><thead>${head}</thead><tbody>${body}</tbody></table>`,
      );
      continue;
    }
    // list
    ordered = 0;
    for (const item of block.items) {
      ordered = item.ordered ? ordered + 1 : 0;
      const mark = item.ordered ? `${ordered}.` : listMark(item);
      const indent = item.depth > 0 ? ` style="padding-left:${(item.depth * 1.6).toFixed(1)}em"` : "";
      const cls = ["cm-md-li"];
      if (item.depth > 0) cls.push("cm-md-li-nested");
      push(
        cls,
        `<span class="cm-md-listmark">${mark}</span><span class="cm-md-listitem">${slideInline(item.text, icons)}</span>`,
        indent,
      );
    }
  }

  const activeAttr = active ? ' data-active=""' : "";
  // 渲染层不再注入页眉/页脚：全屏、分页预览与 PDF 都只保留 Markdown 内容本身，
  // deck 块里的 logo/brand/title/meta 仅作为元数据，不落到纸面。
  return (
    `<section class="cm-page" data-page="${pageNo}" data-slide-layout="${escapeAttr(layout)}"${activeAttr}>` +
    `<div class="cm-scroller"><div class="cm-content">${rows.join("")}</div></div>` +
    `</section>`
  );
}

/** 舞台：三种模式共用同一份内容结构，均不带渲染层页眉/页脚。 */
function deckStageHtml(
  slides: readonly Slide[],
  mode: "flow" | "presenting" | "printing",
  icons?: ReadonlyMap<string, string>
): string {
  // 纸面（导出 / 分页预览）只走 printing 作用域，presenting-only 规则不再泄漏；
  // 全屏放映挂 presenting。flow 挂同一个 presenting 作用域类——上游与主题的
  // 版式规则（表格撑满、引言声部、字号基准）对非全屏预览原样生效，与 app 一致；
  // flow 自身的舞台行为（整册缩放、页盒堆叠）由 DECK_CSS 的 [data-flow] 规则
  // 后到覆盖 presenting 的舞台规则。
  const pages = slides
    .map((slide, index) => slidePageHtml(slide, index, mode !== "presenting" || index === 0, icons))
    .join("\n");
  const first = slides[0];
  const layout = first === undefined || first.layout === "" ? "default" : first.layout;
  const stageClass = mode === "printing" ? "printing" : "presenting";
  const flowAttr = mode === "flow" ? ' data-flow="1"' : "";
  return `<div class="ct-stage ${stageClass}" data-slide-layout="${escapeAttr(layout)}"${flowAttr}>${pages}</div>`;
}

/** 逐页排版：与上游 `paginateDeck` 同一个预算，续页沿用标题。 */
export function paginateDeck(slides: readonly Slide[], budget = 820): Slide[] {
  const pages: Slide[] = [];
  for (const slide of slides) {
    const weight = blockWeights(slide.blocks);
    if (weight <= budget) {
      pages.push({ ...slide, pageStart: true });
      continue;
    }
    let current: MdBlock[] = [];
    let used = slide.title === "" ? 0 : 60;
    let pageIndex = 0;
    const flush = (): void => {
      if (current.length === 0) return;
      pages.push({
        ...slide,
        title: pageIndex === 0 ? slide.title : "",
        lead: pageIndex === 0 ? slide.lead : "",
        blocks: current,
        pageStart: pageIndex === 0,
      });
      pageIndex += 1;
      current = [];
      used = 0;
    };
    for (const block of slide.blocks) {
      const size = blockWeight(block);
      if (used + size > budget && current.length > 0) flush();
      if (size > budget) {
        for (const part of splitBlock(block, budget)) {
          if (used + blockWeight(part) > budget && current.length > 0) flush();
          current.push(part);
          used += blockWeight(part);
        }
        continue;
      }
      current.push(block);
      used += size;
    }
    flush();
  }
  return pages;
}

function blockWeight(block: MdBlock): number {
  if (block.kind === "heading") return block.text.length + 30;
  if (block.kind === "paragraph") return block.text.length + 24;
  if (block.kind === "quote") return block.text.length + 30;
  if (block.kind === "code") return block.text.split("\n").length * 34 + 40;
  if (block.kind === "table") return (block.rows.length + 1) * 34 + 40;
  if (block.kind === "html") return 320;
  if (block.kind === "divider") return 30;
  return block.items.reduce((sum, item) => sum + item.text.length + 20, 0) + 30;
}

function blockWeights(blocks: readonly MdBlock[]): number {
  return blocks.reduce((sum, block) => sum + blockWeight(block), 0);
}

function splitBlock(block: MdBlock, budget: number): MdBlock[] {
  if (block.kind === "code") {
    const lines = block.text.split("\n");
    const chunks: MdBlock[] = [];
    let current: string[] = [];
    let used = 40;
    for (const line of lines) {
      if (used + 34 > budget && current.length > 0) {
        chunks.push({ ...block, text: current.join("\n") });
        current = [];
        used = 40;
      }
      current.push(line);
      used += 34;
    }
    if (current.length > 0) chunks.push({ ...block, text: current.join("\n") });
    return chunks;
  }
  if (block.kind === "table") {
    const rows = block.rows;
    const chunks: MdBlock[] = [];
    let current: string[][] = [];
    let used = 74;
    for (const row of rows) {
      if (used + 34 > budget && current.length > 0) {
        chunks.push({ ...block, rows: current });
        current = [];
        used = 74;
      }
      current.push(row);
      used += 34;
    }
    if (current.length > 0) chunks.push({ ...block, rows: current });
    return chunks;
  }
  if (block.kind === "list") {
    const chunks: MdBlock[] = [];
    let current: MdListItem[] = [];
    let used = 30;
    for (const item of block.items) {
      if (used + item.text.length + 20 > budget && current.length > 0) {
        chunks.push({ ...block, items: current });
        current = [];
        used = 30;
      }
      current.push(item);
      used += item.text.length + 20;
    }
    if (current.length > 0) chunks.push({ ...block, items: current });
    return chunks;
  }
  return [block];
}

/**
 * 放映路径的主题收敛：与 ColaMD 应用的契约一致，主题只带字体、配色与版式
 * 细节进放映面；字号阶梯走 slides.css 的上游默认（封面 6.8em、页题 4.2em），
 * 基准字号挂在 --slide-font-size 上由脚本按屏幕分辨率解出。主题的
 * --slide-*-size 令牌与 §1.6.0 的固定 28px 基准会把巨题推到 302px 固定值，
 * 任何窗口都放不下（应用对主题 CSS 也只消费 :root 契约变量与 @font-face）。
 */
const PRESENT_SIZE_FALLBACKS: Record<string, string> = {
  "--slide-title-size": "4.2em",
  "--slide-cover-title-size": "6.8em",
  "--slide-section-title-size": "5.2em",
  "--slide-closing-title-size": "4.2em",
  "--slide-lead-size": "1.25em",
  "--slide-kicker-size": "clamp(11px, 0.72vw, 15px)",
  "--slide-kpi-number-size": "3.8em",
  "--slide-quote-size": "2.4em",
  "--slide-stat-number-size": "3.8em",
};

function sanitizePresentTheme(css: string): string {
  return (
    css
      // 主题声明的幻灯片字号令牌全部移除（slides.css 自己的 :root 默认不受影响）。
      .replace(/--slide-[a-z0-9-]+-size\s*:[^;]*;?/g, "")
      // 页边距令牌同样回落上游默认（页顶安全区随窗口高度、左右 6vw）。
      .replace(/--slide-page-(?:top-pad|pad-x)\s*:[^;]*;?/g, "")
      // §1.6.0 的固定 28px 基准改挂 --slide-font-size：放映由脚本按分辨率写入；
      // printing 作用域没有该变量，回落 28px，导出纸面不受影响。
      .replace(/font-size:\s*28px\s*;/g, "font-size: var(--slide-font-size, 28px);")
      // 主题里裸引用字号令牌的地方补上游默认——令牌已删，不给 fallback 会
      // invalid-at-computed-value 退化成继承，页题会掉到正文字号。
      .replace(/var\((--slide-[a-z0-9-]+-size)\)/g, (match, token: string) =>
        PRESENT_SIZE_FALLBACKS[token] ? `var(${token}, ${PRESENT_SIZE_FALLBACKS[token]})` : match,
      )
      // 主题的文档式表格/分隔线样式（mono 大写表头、粉色分隔线）不进放映面：
      // 应用契约下这些 #editor 文档规则不会命中放映 DOM，表格观感由
      // DECK_CSS 的 table 版式规则给出（表头深底加粗、斑马纹、左对齐）。
      .replace(/([^{}]+)\{[^{}]*\}/g, (rule: string, sel: string) =>
        sel.includes(".cm-md-table-widget") || sel.includes(".cm-md-hr") ? "" : rule,
      )
  );
}

/** 幻灯片片段：交给 shadow DOM / 预览页，`css` 已含主题与上游版式表。 */
export function renderSlidesFragment(
  entry: ThemeEntry,
  css: string,
  markdown: string,
  options: { title?: string; width?: number; print?: boolean; present?: boolean; icons?: ReadonlyMap<string, string> } = {},
): ThemeFragment {
  const deck = splitDeck(markdown, options.title ?? entry.title);
  // 纸面页数与 `---` 一一对应（与 extend 导出一致）；超长页交给整页缩放收敛，
  // 不再做内容二次分页，否则会出现参考里没有的续页。
  const slides = deck;
  const stageMode: "flow" | "presenting" | "printing" =
    options.print === true ? "printing" : options.present === true ? "presenting" : "flow";
  const stage = deckStageHtml(slides, stageMode, options.icons);
  // 片段是挂进 shadow root 的：:root 在 shadow 里不成立，主题令牌（字族、配色、
  // 间距）会全部落到 slides.css 的兜底值——这正是「文档模式正常、幻灯片字体不对」
  // 的原因。片段里统一改写成 :host，独立文档仍用 :root。
  const shadowRoot = (value: string): string => value.replace(/:root\b/g, ":host");
  const slidesCss = shadowRoot(adaptSlidesCss(loadUpstreamSlidesCss()));
  // 主题自己的幻灯片规则同样写在 body.presenting / #editor 作用域里，
  // 不一起映射就会丢掉分版式的配色（例如 pink-script-dark 的品红封面标题）。
  const adaptedTheme = shadowRoot(adaptSlidesCss(css));
  // 放映路径再做一次收敛：字号阶梯走上游默认，基准随屏幕分辨率（见
  // sanitizePresentTheme）。flow / printing 保持主题全量（侧栏预览与导出纸面
  // 仍是 1920×1080 设计空间，主题令牌在那里成立）。
  const themeCss = stageMode === "presenting" ? sanitizePresentTheme(adaptedTheme) : adaptedTheme;
  const widthRule = options.width === undefined ? "" : `.ct-stage { width: ${options.width}px; margin: 0 auto; }`;
  return {
    // 上游的顺序是「先 slides.css 基础份，后主题覆盖」，反过来会把主题的
    // --slide-page-top-pad / --slide-kicker-size 这类令牌压回默认值。
    css: `${slidesCss}\n${themeCss}\n${DECK_CSS}\n${FRAGMENT_CSS}\n${widthRule}`,
    html: stage,
  };
}

/** 逐页 fit：装不下的页把内容整体缩小，纸面尺寸不变（与上游 zoom 方案一致）。 */
export const SLIDE_FIT_SCRIPT = `(function () {
  // 与上游一致：页面装不下时对整页内容做 zoom（字体、px 元素、间距一起缩），
  // 不再只改字号——96px 步骤序号、320px 引号这类 px 值不会跟着字号缩，比例会走样。
  // scrollHeight 与 zoom 无关，一次算出比例即可，避免循环里越缩越小。
  // flow（侧边栏/页签非全屏预览）与 printing/presenting 用同一套收敛，
  // 否则同一页在非全屏下被裁切、全屏下正常，观感不一致。
  var pages = [].slice.call(document.querySelectorAll('.ct-stage.printing .cm-page, .ct-stage[data-flow] .cm-page'));

  function fitPaper(paper) {
    var content = paper.querySelector('.cm-content');
    if (!content) return;
    content.style.zoom = '';
    var room = paper.clientHeight;
    var need = content.scrollHeight;
    if (!room || !need || need <= room + 1) return;
    content.style.zoom = Math.max(0.2, (room / need) * 0.995).toFixed(4);
  }

  window.__colamdFitSlides = function () {
    pages.forEach(fitPaper);
    return true;
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { window.__colamdFitSlides(); });
  window.addEventListener('load', function () { window.__colamdFitSlides(); });
})();
`;

/** 独立幻灯片文档：预览页签、全屏演示、幻灯片 PDF 都走这里。 */
export function renderSlidesDocument(
  entry: ThemeEntry,
  css: string,
  markdown: string = DEMO_MARKDOWN,
  options: { title?: string; width?: number; print?: boolean; present?: boolean; icons?: ReadonlyMap<string, string> } = {},
): string {
  const fragment = renderSlidesFragment(entry, css, markdown, options);
  const standaloneCss = escapeStyleClose(fragment.css.replace(/:host\b/g, ":root"));
  const title = options.title ?? entry.title;
  const bodyClass =
    options.print === true ? "colamd-slidesprinting" : options.present === true ? "colamd-slidespresenting" : "colamd-slidesflow";
  return (
    `<!doctype html>\n<html lang="zh-CN" data-theme="${escapeAttr(entry.id)}" data-tone="${entry.tone}">\n<head>\n` +
    `<meta charset="utf-8" />\n<meta name="viewport" content="width=device-width, initial-scale=1" />\n` +
    `<title>${escapeHtml(title)}</title>\n` +
    `<style data-colamd-theme>${standaloneCss}</style>\n` +
    `</head>\n<body class="${bodyClass}">\n${fragment.html}\n<script>${SLIDE_FIT_SCRIPT}</script>\n</body>\n</html>\n`
  );
}

export const DEMO_MARKDOWN = `# 幕间评审：ColaMD 主题样张

> 一段引用用来观察主题的引用配色与左侧竖线。主题决定气质，样张负责暴露细节。

## 一、排版基线

正文的中英混排以 **灰度、行高与字距** 三项最敏感。行内代码写作 \`colamd-themes build\`，
链接形如 [主题目录](https://example.com/themes)，删除线 ~~已废弃~~ 与高亮 ==关键结论== 也要能区分。

### 1.1 列表层级

- 一级条目：主题令牌集中在 \`:root\`
  - 二级条目：种子色（seed）决定整页基调
  - 二级条目：语义色（semantic）负责组件级差异
- 一级条目：导出的 HTML 只补配色，版式交给文档外壳
1. 有序条目强调顺序
2. 有序条目亦可与无序混排

## 二、表格与代码

| 主题 | 明暗 | 主色 | 适用场景 |
| --- | --- | --- | --- |
| Elegant | 浅色 | 朱砂红 | 长文阅读、会议纪要 |
| Swiss Lemon | 浅色 | 柠檬黄 | 提案、课程讲义 |
| Linear Dark | 深色 | 冷蓝 | 技术文档、夜读 |

\`\`\`ts
const theme = await resolveTheme("elegant");
const html = render(theme.customCSS ?? "");
console.log(/\\d+/.test(html) ? "ok" : "check");
\`\`\`

## 三、收尾

- [ ] 校对所有主题的标题层级
- [x] 确认表格斑马纹可读
- [ ] 复核代码块对比度

---

样张到此结束：**换主题只需换一张样式表**。
`;

/** 预览外壳的基础版式（主题契约第 3 节只补配色，这里补齐结构与间距）。 */
export const BASE_CSS = `*, *::before, *::after { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body {
  margin: 0;
  padding: 0;
  background: var(--page-bg, var(--bg-color, var(--seed-surface, #f6f5f2)));
  color: var(--text-color, var(--seed-ink, #262626));
  font-family: var(--font-body, -apple-system, "Segoe UI", "Noto Sans SC", "PingFang SC", sans-serif);
  font-size: var(--editor-font-size, 16px);
  line-height: var(--leading-body, 1.78);
  letter-spacing: 0.01em;
  -webkit-font-smoothing: antialiased;
}
.colamd-document {
  max-width: var(--editor-column-width, 46rem);
  margin: 0 auto;
  padding: 3.4rem 2.2rem 6rem;
  overflow-wrap: break-word;
}
.colamd-document > :first-child { margin-top: 0; }
.colamd-document h1, .colamd-document h2, .colamd-document h3,
.colamd-document h4, .colamd-document h5, .colamd-document h6 {
  font-weight: var(--weight-display, 700);
  line-height: var(--leading-display, 1.3);
  letter-spacing: var(--tracking-display, -0.01em);
  margin: 2.1em 0 0.7em;
}
.colamd-document h1 { font-size: var(--type-display, 2rem); }
.colamd-document h2 {
  font-size: var(--type-section, 1.5rem);
  font-weight: var(--weight-section, 700);
  letter-spacing: var(--tracking-section, 0);
  margin-top: 2.4em;
}
.colamd-document h3 {
  font-size: var(--type-subhead, 1.2rem);
  font-weight: var(--weight-subhead, 650);
  letter-spacing: var(--tracking-subhead, 0);
}
.colamd-document h4 { font-size: var(--type-body, 1.05rem); }
.colamd-document p { margin: 0 0 1.05em; }
.colamd-icon { display: inline-block; width: 1em; height: 1em; max-width: 100%; margin: 0 0.12em; vertical-align: -0.14em; object-fit: contain; border-radius: 0; }
.colamd-document a { color: var(--link-color, var(--seed-accent, #8a5a2b)); text-decoration: underline; text-underline-offset: 0.18em; text-decoration-thickness: 1px; }
.colamd-document strong { font-weight: var(--weight-body, 700); color: var(--seed-emphasis, inherit); }
.colamd-document em { font-style: italic; }
.colamd-document del { color: var(--text-muted, var(--seed-ink-dim, #8a8a8a)); }
.colamd-document mark { background: var(--highlight-bg, rgba(255, 214, 102, 0.42)); color: inherit; padding: 0 0.15em; border-radius: 2px; }
.colamd-document code {
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
  font-size: 0.9em;
  background: var(--code-bg, rgba(0, 0, 0, 0.05));
  padding: 0.15em 0.38em;
  border-radius: var(--layout-radius, 4px);
}
.colamd-document pre {
  background: var(--code-block-bg, #23252b);
  color: var(--code-block-text, #e7e7ea);
  padding: 1.05rem 1.2rem;
  border-radius: var(--layout-radius, 8px);
  overflow-x: auto;
  margin: 1.2em 0 1.5em;
  line-height: 1.62;
}
.colamd-document pre code { background: none; padding: 0; font-size: 0.86em; color: inherit; }
.colamd-document .html-block { margin: 1.2em 0; }
.colamd-document .mermaid-svg { text-align: center; margin: 1.4em 0; }
.colamd-document .html-block svg,
.colamd-document .mermaid-svg svg { max-width: 100%; height: auto; }
.colamd-document blockquote {
  margin: 1.4em 0;
  padding: 0.35em 1.1em;
  border-left: 3px solid var(--blockquote-border, var(--seed-accent, #b0401f));
  background: var(--blockquote-bg, transparent);
  color: var(--text-secondary, var(--seed-ink-muted, #555));
}
.colamd-document blockquote > :last-child { margin-bottom: 0; }
.colamd-document ul, .colamd-document ol { margin: 0 0 1.05em; padding-left: 1.5em; }
.colamd-document li { margin: 0.32em 0; }
.colamd-document li > ul, .colamd-document li > ol { margin: 0.32em 0 0.2em; }
.colamd-document li::marker { color: var(--layout-list-marker, var(--seed-accent, #b0401f)); }
.colamd-document table {
  width: 100%;
  border-collapse: collapse;
  margin: 1.3em 0 1.6em;
  font-size: 0.94em;
  border: 1px solid var(--border-color, var(--seed-border, #d8d6d2));
}
.colamd-document thead th {
  background: var(--table-header-bg, var(--seed-panel, #eaeae9));
  font-weight: 650;
  text-align: left;
  padding: 0.6em 0.8em;
  border-bottom: 1px solid var(--border-color, var(--seed-border, #d8d6d2));
}
.colamd-document tbody td {
  padding: 0.58em 0.8em;
  border-bottom: 1px solid var(--border-color, var(--seed-border, #d8d6d2));
}
.colamd-document tbody tr:last-child td { border-bottom: none; }
.colamd-document tbody tr:nth-child(even) { background: color-mix(in srgb, var(--seed-panel, #eaeae9) 45%, transparent); }
.colamd-document hr {
  border: none;
  border-top: 1px solid var(--border-color, var(--seed-border, #d8d6d2));
  margin: 2.6em 0;
}
.colamd-document img { max-width: 100%; height: auto; border-radius: var(--layout-radius, 6px); }
.colamd-document ul:has(> li > input[type="checkbox"]) { list-style: none; padding-left: 0.2em; }
.colamd-document li > input[type="checkbox"] { margin-right: 0.5em; accent-color: var(--seed-accent, #b0401f); }
::selection { background: var(--selection-bg, var(--seed-accent-light, rgba(176, 64, 31, 0.18))); }`;

/**
 * 片段版基础样式：把独立文档里的 `html` / `body` 层改写到 shadow 宿主。
 * 主题样式表的 `:root` 由 {@link renderThemeFragment} 改写成 `:host`，两层变量因此都落在宿主上。
 */
const FRAGMENT_CSS = `${BASE_CSS.replace(/html \{[^}]*\}/, "").replace(/\nbody \{/, "\n:host {")}
:host { display: block; }
.ct-document-mount { min-height: 100%; }
/* 侧边栏普遍偏窄，主题的两端对齐会拉出字间大空档，片段渲染统一改左对齐。 */
.colamd-document p,
.colamd-document li,
.colamd-document blockquote p { text-align: start; }`;

/** 可直接注入 shadow DOM 的主题片段。 */
export interface ThemeFragment {
  /** 主题样式表（`:root` 已改写成 `:host`）加片段版基础样式。 */
  css: string;
  /** `article.colamd-document` 包裹的语义 HTML。 */
  html: string;
}

/**
 * 渲染一段真实 Markdown，产出可直接塞进 shadow root 的片段。
 *
 * @param entry 目录条目（决定 `data-theme` 与 `color-scheme`）。
 * @param css 主题样式表全文。
 * @param markdown 文档正文。
 * @returns 片段样式与正文 HTML。
 */
export function renderThemeFragment(
  entry: Pick<ThemeEntry, "id" | "title" | "subtitle" | "tone">,
  css: string,
  markdown: string,
  options: { icons?: ReadonlyMap<string, string> } = {}
): ThemeFragment {
  const tone = entry.tone === "dark" ? "dark" : "light";
  return {
    css: `${css.replace(/:root\b/g, ":host")}\n${FRAGMENT_CSS}`,
    html: `<article class="colamd-document" data-theme="${escapeAttr(entry.id)}" data-tone="${tone}" style="color-scheme:${tone}">\n${renderMarkdown(markdown, { icons: options.icons })}\n</article>`,
  };
}

/** 文档缩放到固定画布宽度的选项。 */
export interface PreviewOptions {
  /** 画布宽度上限（px），用于「手机 / 桌面」切换；不传则自适应。 */
  width?: number;
  /** 文档标题，覆盖由主题条目推导的默认标题。 */
  title?: string;
  /** 打印/导出为 A4：去掉屏幕内边距，改由 @page 提供一致的页边距。 */
  print?: boolean;
  /** 导出时摘掉 HTML 注释（预览不摘）。 */
  stripComments?: boolean;
  /** 打印/PDF 附加样式（排在 DOCUMENT_PRINT_CSS 之后，例如与 Word 对齐的行距覆盖）。 */
  extraPrintCss?: string;
  /** 预解析图标 token → 内联 HTML 映射（`resolveMarkdownIcons` 的 `htmlByToken`）。 */
  icons?: ReadonlyMap<string, string>;
}

/** 打印/导出用：A4 无边距 + 逐页克隆内边距，续页也有左右与上下留白。 */
const DOCUMENT_PRINT_CSS = `
@page { size: A4; margin: 0; }
html, body { margin: 0 !important; padding: 0 !important; background: var(--page-bg, var(--bg-color, var(--seed-surface, #fff))); }
.colamd-document {
  max-width: none !important;
  padding: 15mm 20mm !important;
  background: var(--page-bg, var(--bg-color, var(--seed-surface, #fff)));
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}
.colamd-document pre, .colamd-document table, .colamd-document blockquote { break-inside: avoid; }
.colamd-document h1, .colamd-document h2, .colamd-document h3 { break-after: avoid; }
`;

/**
 * 组装独立预览文档。
 *
 * @param entry 目录条目（决定标题与兜底配色）。
 * @param css 主题样式表全文。
 * @param markdown 示例文档，默认用 {@link DEMO_MARKDOWN}。
 * @param options 画布宽度等。
 * @returns 完整 HTML 文本。
 */
export function renderThemePreviewDocument(
  entry: Pick<ThemeEntry, "id" | "title" | "subtitle" | "tone">,
  css: string,
  markdown: string = DEMO_MARKDOWN,
  options: PreviewOptions = {}
): string {
  const safeCss = escapeStyleClose(css);
  const widthRule =
    options.width !== undefined && options.width > 0
      ? `\n.colamd-document { max-width: ${Math.round(options.width)}px; }`
      : "";
  const colorScheme = entry.tone === "dark" ? "dark" : "light";
  const title = options.title ?? (entry.subtitle ? `${entry.title} · ${entry.subtitle}` : entry.title);
  return `<!doctype html>
<html lang="zh-CN" data-theme="${escapeAttr(entry.id)}" data-tone="${colorScheme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="${colorScheme}">
<title>${escapeHtml(title)}</title>
<style>
/* ── ColaMD 主题：${escapeHtml(entry.id)} ── */
${safeCss}
</style>
<style>
${BASE_CSS}${widthRule}
</style>
${options.print === true ? `<style data-colamd-print>\n${DOCUMENT_PRINT_CSS}\n</style>\n` : ""}${options.extraPrintCss !== undefined ? `<style data-colamd-leading>\n${escapeStyleClose(options.extraPrintCss)}\n</style>\n` : ""}</head>
<body>
<article class="colamd-document">
${renderMarkdown(markdown, { stripComments: options.stripComments === true, icons: options.icons })}
</article>
</body>
</html>
`;
}

/** 全屏演示层的样式：文档模式居中限宽，幻灯片模式一次只显示一页。 */
const PRESENT_STYLE = `<style data-colamd-present>
body.colamd-present { margin: 0; background: var(--page-bg, var(--bg-color, #f4f4f3)); }
body.colamd-present-doc .colamd-document {
  max-width: 920px;
  margin: 0 auto;
  padding: 56px 32px 88px;
}
body.colamd-present-slides { overflow: hidden; height: 100vh; }
body.colamd-present-slides .ct-stage {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.present-hud {
  position: fixed;
  left: 50%;
  bottom: 18px;
  z-index: 2147483647;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 14px;
  border-radius: 999px;
  font: 12px/1 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  letter-spacing: .02em;
  color: #fff;
  background: rgba(12, 12, 12, .62);
  backdrop-filter: blur(8px);
  opacity: 0;
  transition: opacity .18s ease;
  pointer-events: none;
}
body.present-hud-on .present-hud { opacity: 1; }
</style>`;

/** 全屏演示层的交互：幻灯片 ←/→ 翻页、F 切全屏、左右半屏点击翻页。 */
const PRESENT_SCRIPT = `<script data-colamd-present>
(function () {
  var body = document.body;
  body.classList.add('colamd-present');
  var stage = document.querySelector('.ct-stage.presenting');
  var pages = stage ? Array.prototype.slice.call(stage.querySelectorAll('.cm-page')) : [];
  var isSlides = pages.length > 0;
  body.classList.add(isSlides ? 'colamd-present-slides' : 'colamd-present-doc');
  var hud = document.createElement('div');
  hud.className = 'present-hud';
  body.appendChild(hud);
  var index = 0;
  // 与 ColaMD 应用 slideshow.ts layout() 同一公式：基准字号按屏幕实际分辨率
  // 等比缩放（1440×900 设计基准，clamp [20,44]px），版式字号全部 em 派生。
  // 没有 zoom——缩放只发生在字号层，任何窗口下与应用放映同一比例。
  function layout() {
    if (!stage) return;
    var scale = Math.min(window.innerWidth / 1440, window.innerHeight / 900);
    var size = Math.round(Math.min(Math.max(24 * scale, 20), 44));
    // 必须带 px 单位：无单位的自定义属性值会让 font-size 的 var() 替换后
    // 非法（invalid at computed-value time），整层字号回落到 body 的 16px。
    stage.style.setProperty('--slide-font-size', String(size) + 'px');
  }
  function paint() {
    layout();
    if (isSlides) {
      for (var i = 0; i < pages.length; i++) {
        if (i === index) pages[i].setAttribute('data-active', '');
        else pages[i].removeAttribute('data-active');
      }
      var pageLayout = pages[index].getAttribute('data-slide-layout') || 'default';
      stage.setAttribute('data-slide-layout', pageLayout);
      hud.textContent = (index + 1) + ' / ' + pages.length + '  \\u2190/\\u2192 \\u7ffb\\u9875 \\u00b7 F \\u5168\\u5c4f' +
        (isFullscreen() ? '' : ' \\u00b7 \\u70b9\\u51fb\\u8fdb\\u5165\\u5168\\u5c4f');
    } else {
      hud.textContent = 'F \\u5168\\u5c4f' + (isFullscreen() ? '' : ' \\u00b7 \\u70b9\\u51fb\\u8fdb\\u5165\\u5168\\u5c4f');
    }
    body.classList.add('present-hud-on');
    clearTimeout(paint.timer);
    paint.timer = setTimeout(function () { body.classList.remove('present-hud-on'); }, 2200);
  }
  function go(delta) {
    if (!isSlides) return;
    var next = index + delta;
    if (next < 0 || next >= pages.length) return;
    index = next;
    paint();
  }
  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }
  function requestFullscreen() {
    if (isFullscreen()) return;
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (!req) return;
    try {
      var pending = req.call(el);
      if (pending && pending.catch) pending.catch(function () {});
    } catch (error) {}
  }
  function toggleFullscreen() {
    if (isFullscreen()) {
      var exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) { try { exit.call(document); } catch (error) {} }
    } else requestFullscreen();
  }
  // 只有顶层窗口才自己抢全屏；嵌在 DSH 的演示层 iframe 里时交给外层容器。
  if (window.self === window.top) {
    requestFullscreen();
    setTimeout(requestFullscreen, 260);
  }
  ['click', 'keydown'].forEach(function (name) {
    window.addEventListener(name, function once() {
      requestFullscreen();
      window.removeEventListener(name, once);
    }, { once: true });
  });
  document.addEventListener('keydown', function (event) {
    var key = event.key;
    if (key === 'ArrowRight' || key === 'PageDown' || key === ' ' || key === 'Enter') { event.preventDefault(); go(1); }
    else if (key === 'ArrowLeft' || key === 'PageUp') { event.preventDefault(); go(-1); }
    else if (key === 'Home') { event.preventDefault(); index = 0; paint(); }
    else if (key === 'End') { event.preventDefault(); index = Math.max(0, pages.length - 1); paint(); }
    else if (key === 'f' || key === 'F') { event.preventDefault(); toggleFullscreen(); }
  });
  document.addEventListener('click', function (event) {
    if (event.target && event.target.closest && event.target.closest('a')) return;
    // 还没进全屏时，第一次点击用来进全屏，不翻页。
    if (!isFullscreen()) { requestFullscreen(); return; }
    if (!isSlides) return;
    go(event.clientX > window.innerWidth / 2 ? 1 : -1);
  });
  document.addEventListener('mousemove', paint);
  window.addEventListener('resize', paint);
  // webfont 加载会改变行高：字体就绪后重算 fit，否则首屏 fit 用的是回退字体的度量。
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { paint(); });
  paint();
})();
</script>`;

/**
 * 全屏演示文档：独立弹出窗口 / 新标签用它。
 *
 * 幻灯片模式一次只显示一页并带 ←/→ 翻页与 F 全屏；文稿模式居中限宽。
 */
export function renderPresentDocument(
  entry: ThemeEntry,
  css: string,
  markdown: string = DEMO_MARKDOWN,
  options: { title?: string; mode?: "document" | "slides"; icons?: ReadonlyMap<string, string> } = {}
): string {
  const mode = options.mode === "slides" ? "slides" : "document";
  const base =
    mode === "slides"
      ? renderSlidesDocument(entry, css, markdown, { title: options.title, present: true, icons: options.icons })
      : renderThemePreviewDocument(entry, css, markdown, { title: options.title, icons: options.icons });
  return base.replace("</head>", `${PRESENT_STYLE}\n</head>`).replace("</body>", `${PRESENT_SCRIPT}\n</body>`);
}
