/**
 * Markdown → PPT Markdown generator + slide-directive validator.
 *
 * Targets the ColaMD-extend 2.7.13+ slide layout system:
 *   - pages split on `---` (HorizontalRule); every line after the rule opens
 *     a new page — identical semantics to upstream editor/slide-directives.ts
 *   - a page header block `<!-- slide: layout` + `kicker/label/chapter -->`
 *     is only effective *before* the page's first real content
 *   - a deck block `<!-- deck logo/brand/title/meta -->` at the top drives the
 *     per-page chrome
 *
 * The generator converts a plain Markdown document into a deck by splitting
 * it into pages (h1 always breaks; h2 breaks unless it is the cover subtitle
 * or the page so far is just title+lead) and inferring one of the fifteen
 * built-in layouts per page. Unknown shapes emit no directive — upstream
 * renders those pages in the default article layout, which is always safe.
 *
 * Parsing uses @lezer/markdown (the same parser family as upstream) so
 * HorizontalRule vs setext `---`, code fences and HTML comment blocks are
 * recognized with identical semantics.
 */

import { parser, GFM } from "@lezer/markdown";
import type { ValidationIssue } from "./validators.js";

// ── Shared scanning helpers ──────────────────────────────────────────────────

const mdParser = parser.configure(GFM);

/** Upstream known layouts; unknown names degrade harmlessly but warn. */
export const KNOWN_LAYOUTS: readonly string[] = Object.freeze([
  "cover", "section", "chapter", "statement", "agenda", "kpi", "stat",
  "timeline", "steps", "matrix", "two-col", "table", "figure", "quote", "closing",
]);

export const PAGE_FIELD_KEYS = new Set(["kicker", "label", "chapter"]);
export const DECK_FIELD_KEYS = new Set(["logo", "brand", "title", "meta"]);

const LAYOUT_NAME_RE = /^[a-z][a-z0-9-]*$/;

/** `<!-- slide: name` … first line of a page header block. */
const LAYOUT_RE = /^<!--\s*slide\s*:\s*([a-z][a-z0-9-]*)\b([\s\S]*?)-->$/;
/** `<!-- deck … -->` block. */
const DECK_BLOCK_RE = /^<!--\s*deck(?:\s+([\s\S]*?))?-->$/;
/** Single-line page field: `<!-- slide-kicker: … -->` etc. */
const PAGE_KEY_RE = /^<!--\s*slide-(kicker|label|chapter)\s*:\s*([\s\S]*?)-->$/;
/** Single-line deck field: `<!-- deck-logo: … -->` etc. */
const DECK_KEY_RE = /^<!--\s*deck-(logo|brand|title|meta)\s*:\s*([\s\S]*?)-->$/;
const CSS_RE = /^<!--\s*slide-css\b\s*([\s\S]*?)-->$/;
const JS_RE = /^<!--\s*slide-js\b\s*([\s\S]*?)-->$/;

/** Page-level `key: value` line inside a multi-line header block. */
const FIELD_LINE_RE = /^([a-z][a-z0-9-]*)\s*:\s*(.+)$/;

type CommentBlock = {
  source: string;
  fromLine: number;
  toLine: number;
};

/** Frontmatter range (1-based inclusive line numbers), or null. */
function frontmatterLines(lines: string[]): { from: number; to: number } | null {
  if (lines[0]?.trim() !== "---") return null;
  for (let n = 1; n < lines.length; n++) {
    if (/^(---|\.\.\.)\s*$/.test(lines[n])) return { from: 1, to: n + 1 };
  }
  return null;
}

/**
 * 去掉 YAML frontmatter 区间（含收尾 `---` 行）。
 *
 * 校验/页数统计已按 frontmatter 区间豁免，但渲染器仍把收尾 `---` 当分页符，
 * 会把 frontmatter 单独渲染成一张页（PDF-03 MUST 失败）——送渲染前必须剥离。
 * deck 块与 `<!-- slide: -->` 指令都在 frontmatter 之后，chrome 不受影响。
 */
export function stripFrontmatter(md: string): string {
  // 先剥离 BOM：Windows 工具（PowerShell `Set-Content -Encoding utf8`、部分编辑器）
  // 会把 `\uFEFF` 写在文件头，平台认不出首行 deck 块，会把它当正文打印到幻灯片上。
  const text = md.replace(/^\uFEFF/, "");
  const normalized = text.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const front = frontmatterLines(lines);
  // 无 frontmatter 时返回归一化（剥 BOM、统一 LF）后的原文：所有消费方
  // （渲染器、DSH splitDeck）都按 `\n` 切行，CRLF 原样透传会让行尾带 `\r`。
  if (front === null) return normalized;
  const rest = lines.slice(front.to);
  // 丢弃 frontmatter 后的前导空行：deck 块必须从第一行开始，平台才会把它
  // 当 chrome 解析；残留空行会让 deck 块降级为普通注释（丢 chrome）。
  let start = 0;
  while (start < rest.length && rest[start].trim() === "") start++;
  return rest.slice(start).join("\n");
}

interface DocScan {
  pages: Map<number, number[]>;      // page index → 1-based line numbers
  pageOfLine: number[];              // 0-based line → page index
  comments: CommentBlock[];
  commentLines: Set<number>;
  front: { from: number; to: number } | null;
}

/**
 * Scan a document: page assignment (`---` ends its page, next line opens a
 * new one — mirrors upstream pageOfLines) and HTML comment blocks.
 */
function scanDocument(md: string): DocScan {
  const normalized = md.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const front = frontmatterLines(lines);
  const tree = mdParser.parse(normalized);

  // HorizontalRule line numbers (frontmatter excluded — lezer parses the
  // leading `---` block as setext/hr noise, upstream skips it the same way).
  const breaks: number[] = [];
  const comments: CommentBlock[] = [];
  const frontEndChar = front
    ? lines.slice(0, front.to).reduce((acc, l) => acc + l.length + 1, 0)
    : 0;
  tree.iterate({
    enter: (node) => {
      if (node.name === "Document") return true;
      if (front && node.from < frontEndChar) return false;
      if (node.name === "HorizontalRule") {
        breaks.push(lineAt(normalized, node.from));
      } else if (node.name === "HTMLBlock" || node.name === "CommentBlock") {
        const source = normalized.slice(node.from, node.to).trim();
        if (source.startsWith("<!--")) {
          const fromLine = lineAt(normalized, node.from);
          const toLine = lineAt(normalized, Math.max(node.from, node.to - 1));
          comments.push({ source, fromLine, toLine });
        }
      }
      return true;
    },
  });

  const commentLines = new Set<number>();
  for (const c of comments) {
    for (let n = c.fromLine; n <= c.toLine; n++) commentLines.add(n);
  }

  // pageOfLine: `---` belongs to the page it ends.
  const pageOfLine: number[] = new Array(lines.length);
  let page = 0;
  let nextBreak = 0;
  for (let n = 1; n <= lines.length; n++) {
    pageOfLine[n - 1] = page;
    if (nextBreak < breaks.length && breaks[nextBreak] === n) {
      page++;
      nextBreak++;
    }
  }

  const pages = new Map<number, number[]>();
  for (let n = 1; n <= lines.length; n++) {
    const p = pageOfLine[n - 1];
    const list = pages.get(p);
    if (list) list.push(n);
    else pages.set(p, [n]);
  }

  return { pages, pageOfLine, comments, commentLines, front };
}

/** 1-based line number of a character offset. */
function lineAt(doc: string, pos: number): number {
  let line = 1;
  for (let i = 0; i < pos && i < doc.length; i++) {
    if (doc[i] === "\n") line++;
  }
  return line;
}

// ── Validation ───────────────────────────────────────────────────────────────

const UNSAFE_CSS_RE = /position\s*:\s*(absolute|fixed)|z-index\s*:|javascript\s*:|vbscript\s*:|data:text\/html/i;

/**
 * Parse the top-level blocks of one page slice. Comments, frontmatter and page
 * rules are blanked first so lezer does not fold a trailing `---` into a
 * setext heading.
 */
function pageBlocksOf(
  lines: string[],
  pageLines: number[],
  commentLines: Set<number>,
  front: { from: number; to: number } | null
): Block[] {
  const text = pageLines
    .map((n) => {
      if (commentLines.has(n)) return "";
      if (front && n >= front.from && n <= front.to) return "";
      const raw = lines[n - 1] ?? "";
      return /^ {0,3}---\s*$/.test(raw) ? "" : raw;
    })
    .join("\n");

  const blocks: Block[] = [];
  const tree = mdParser.parse(text);
  tree.iterate({
    enter: (node) => {
      if (node.name === "Document") return true;
      const raw = text.slice(node.from, node.to);
      if (node.name === "ATXHeading1") blocks.push({ kind: "h1", text: raw, title: headingTitle(raw) });
      else if (node.name === "ATXHeading2" || node.name === "SetextHeading1") blocks.push({ kind: "h2", text: raw, title: headingTitle(raw) });
      else if (/^ATXHeading[3-6]$/.test(node.name) || node.name === "SetextHeading2") blocks.push({ kind: "h3", text: raw, title: headingTitle(raw) });
      else if (node.name === "Paragraph") blocks.push({ kind: "paragraph", text: raw });
      else if (node.name === "OrderedList") blocks.push({ kind: "orderedList", text: raw });
      else if (node.name === "BulletList") blocks.push({ kind: "unorderedList", text: raw });
      else if (node.name === "Blockquote") blocks.push({ kind: "blockquote", text: raw });
      else if (node.name === "FencedCode" || node.name === "CodeBlock") {
        blocks.push({ kind: /^```mermaid/m.test(raw) ? "mermaid" : "code", text: raw });
      } else if (node.name === "Table") blocks.push({ kind: "table", text: raw });
      return false;
    },
  });
  return blocks;
}

/** SLIDES-07 findings: does the page content match its declared layout? */
function checkLayoutContent(
  layout: string,
  contract: LayoutContract,
  blocks: Block[],
  pageIndex: number
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (message: string, fix?: string) =>
    issues.push({ ruleId: "SLIDES-07", level: "SHOULD", message, fix });

  if (contract.firstPage && pageIndex !== 0) {
    add(`cover 版式只对首页生效，当前是第 ${pageIndex + 1} 页（上游仍会渲染，但封面语义丢失）`);
  }
  if (contract.requiresFigure &&
      !blocks.some((b) => b.kind === "mermaid" || b.kind === "table" || /!\[[^\]]*\]\([^)]+\)/.test(b.text) || /<img\s/i.test(b.text))) {
    add(`${layout} 版式应以图片 / Mermaid / 表格为主体，当前页没有图`);
  }
  if (contract.requiresQuote && !blocks.some((b) => b.kind === "blockquote")) {
    add(`${layout} 版式应以引用块为主体，当前页没有引用块`);
  }
  if (contract.requiresTwoColumns) {
    const h2 = blocks.filter((b) => b.kind === "h2").length;
    if (h2 !== 2) add(`two-col 需要两个 h2 对半，当前有 ${h2} 个`);
  }

  if (!contract.items) return issues;
  const list = blocks.find((b) => b.kind === "orderedList" || b.kind === "unorderedList");
  if (!list) {
    add(`${layout} 版式需要列表内容，当前页没有列表`);
    return issues;
  }
  if (contract.list && (list.kind === "orderedList" ? "ordered" : "unordered") !== contract.list) {
    add(`${layout} 版式应使用${contract.list === "ordered" ? "有序" : "无序"}列表`);
  }
  const items = parseListItems(list.text);
  const { min, max } = contract.items;
  if (items.length < min || items.length > max) {
    add(`${layout} 版式的列表应为 ${min}–${max} 项，当前 ${items.length} 项`);
  }
  if (contract.requiresStrong) {
    const lacking = items.filter((it) => !strongOf(it.raw)).length;
    if (lacking > 0) add(`${lacking} 个列表项缺少 \`**行标题**\` 前缀（to-slides 默认会自动补）`);
  }
  if (contract.requiresNumeric) {
    const strongs = items.map((it) => strongOf(it.raw)).filter(Boolean);
    const numeric = strongs.filter((s) => NUMERIC_START_RE.test(s)).length;
    if (numeric < Math.ceil(strongs.length / 2)) {
      add(`${layout} 的 \`**行标题**\` 应以数字/单位开头（当前 ${numeric}/${strongs.length} 项符合）`, "无数字时建议改用 matrix 版式");
    }
  }
  if (contract.requiresDate) {
    const dated = items.filter((it) => DATE_RE.test(it.raw)).length;
    if (dated < 2) add(`timeline 至少两项要带年份/日期（当前 ${dated} 项符合）`, "无日期时建议改用 matrix 版式");
  }
  return issues;
}

/**
 * Validate a slides markdown document against the 2.7.13+ directive
 * contract: layout name syntax, known layout/field keys, page-first
 * placement, and the slide-css safety subset (mirrors upstream
 * scopeSlideCSS's rejection of position:absolute/fixed, z-index and
 * pseudo-protocol URLs).
 */
export function validateSlidesMarkdown(md: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const scan = scanDocument(md);
  const lines = md.replace(/\r\n?/g, "\n").split("\n");

  // First real content line per page (comments, blanks and rules don't count).
  const firstContent = new Map<number, number>();
  for (let n = 1; n <= scan.pageOfLine.length; n++) {
    const page = scan.pageOfLine[n - 1];
    if (firstContent.has(page)) continue;
    const text = lines[n - 1] ?? "";
    if (!text.trim()) continue;
    if (/^ {0,3}(?:---|\*\*\*|___)\s*$/.test(text)) continue;
    if (scan.commentLines.has(n)) continue;
    // YAML frontmatter 是文档元数据，不算「首页首个内容」——否则它后面的
    // `<!-- slide: … -->` 会被误判成 SLIDES-01（页头块出现在内容之后）。
    if (scan.front && n >= scan.front.from && n <= scan.front.to) continue;
    firstContent.set(page, n);
  }

  const layoutByPage = new Map<number, string>();

  for (const comment of scan.comments) {
    const { source, fromLine } = comment;

    const layout = LAYOUT_RE.exec(source);
    if (layout) {
      const name = layout[1];
      if (!LAYOUT_NAME_RE.test(name)) {
        issues.push({
          ruleId: "SLIDES-02",
          level: "MUST_NOT",
          message: `版式名不符合 [a-z][a-z0-9-]* 语法：${name}`,
          fix: "版式名只能小写字母开头，含小写字母、数字、连字符",
        });
      } else if (!KNOWN_LAYOUTS.includes(name)) {
        issues.push({
          ruleId: "SLIDES-03",
          level: "SHOULD",
          message: `未知版式名 ${name}（上游无害降级为无内置样式，可被自定义 CSS 接住）`,
        });
      }
      // Page-first rule: a header block only takes effect before the page's
      // first real content; later it silently degrades to a plain comment.
      const page = scan.pageOfLine[fromLine - 1];
      if (KNOWN_LAYOUTS.includes(name)) layoutByPage.set(page, name);
      const first = firstContent.get(page);
      if (first !== undefined && fromLine > first) {
        issues.push({
          ruleId: "SLIDES-01",
          level: "MUST_NOT",
          message: `slide 页头块出现在第 ${page + 1} 页首个内容之后（第 ${fromLine} 行），上游会降级为普通注释`,
          fix: "把页头块移到该页第一个真实内容之前",
        });
      }
      for (const raw of source.split("\n").slice(1)) {
        const field = FIELD_LINE_RE.exec(raw.trim());
        if (field && !PAGE_FIELD_KEYS.has(field[1])) {
          issues.push({
            ruleId: "SLIDES-04",
            level: "MUST_NOT",
            message: `页头块字段键不在 kicker/label/chapter 之列：${field[1]}`,
          });
        }
      }
      continue;
    }

    const deckBlock = DECK_BLOCK_RE.exec(source);
    if (deckBlock) {
      for (const raw of (deckBlock[1] ?? "").split("\n")) {
        const field = FIELD_LINE_RE.exec(raw.trim());
        if (field && !DECK_FIELD_KEYS.has(field[1])) {
          issues.push({
            ruleId: "SLIDES-05",
            level: "MUST_NOT",
            message: `deck 块字段键不在 logo/brand/title/meta 之列：${field[1]}`,
          });
        }
      }
      continue;
    }

    const pageKey = PAGE_KEY_RE.exec(source);
    if (pageKey) continue; // single-line legacy form, key set is fixed by the regex

    const deckKey = DECK_KEY_RE.exec(source);
    if (deckKey) continue;

    const css = CSS_RE.exec(source);
    if (css && UNSAFE_CSS_RE.test(css[1])) {
      issues.push({
        ruleId: "SLIDES-06",
        level: "MUST_NOT",
        message: "slide-css 含被上游白名单拒绝的声明（position: absolute/fixed、z-index 或伪协议 URL），整段会被丢弃",
        fix: "改用布局属性（flex/grid/transform）或调整 --slide-* 令牌",
      });
      continue;
    }
    // slide-js is allowed (sandboxed upstream); nothing to check statically.
    void JS_RE;
  }

  // SLIDES-07 / SLIDES-08: does each page's content match its declared layout,
  // and is it likely to fit one sheet?
  for (const [page, layout] of layoutByPage) {
    const pageLines = scan.pages.get(page) ?? [];
    const blocks = pageBlocksOf(lines, pageLines, scan.commentLines, scan.front);
    const contract = LAYOUT_CONTRACT[layout];
    if (contract) issues.push(...checkLayoutContent(layout, contract, blocks, page));
    const estimated = estimatePageLines(blocks);
    if (estimated > SHEET_LINE_BUDGET) {
      issues.push({
        ruleId: "SLIDES-08",
        level: "SHOULD",
        message: `第 ${page + 1} 页估算 ${Math.round(estimated)} 行内容，超出单页容量（约 ${SHEET_LINE_BUDGET} 行），导出时可能把一页挤出两张纸`,
        fix: "精简内容或拆页；to-slides 的自动适配会拆列表超量，但长段落需手工分页",
      });
    }
  }

  return issues;
}

// ── Generation ───────────────────────────────────────────────────────────────

type BlockKind =
  | "h1" | "h2" | "h3" | "paragraph" | "orderedList" | "unorderedList"
  | "blockquote" | "code" | "mermaid" | "table" | "html" | "other";

interface Block {
  kind: BlockKind;
  text: string;
  /** Heading text only. */
  title?: string;
}

interface Page {
  blocks: Block[];
}

/**
 * Per-layout content contract (what makes a page an actual `kpi` page rather
 * than a plain list). Consumed twice: `markdownToSlides()` adapts pages to it,
 * and `validateSlidesMarkdown()` reports SLIDES-07 findings.
 */
export interface LayoutContract {
  /** List item count range for list-driven layouts. */
  items?: { min: number; max: number };
  /** Required list marker style. */
  list?: "ordered" | "unordered";
  /** Every item must open with `**…**`. */
  requiresStrong?: boolean;
  /** The `**…**` prefix must start with a number + optional unit (kpi). */
  requiresNumeric?: boolean;
  /** At least two items must carry a year/date (timeline). */
  requiresDate?: boolean;
  /** At least one image / mermaid / table must be present. */
  requiresFigure?: boolean;
  /** At least one blockquote must be present. */
  requiresQuote?: boolean;
  /** Exactly two h2 halves. */
  requiresTwoColumns?: boolean;
  /** Only meaningful as the deck's first page. */
  firstPage?: boolean;
}

export const LAYOUT_CONTRACT: Record<string, LayoutContract> = {
  cover: { firstPage: true },
  section: {},
  // Counts follow the upstream layout conventions. Pages that still exceed
  // one 16:9 sheet are handled at export time by the sheet-type auto-fit;
  // only truly extreme lists are split into continuation pages.
  agenda: { items: { min: 3, max: 6 }, list: "ordered", requiresStrong: true },
  kpi: { items: { min: 2, max: 6 }, list: "unordered", requiresStrong: true, requiresNumeric: true },
  timeline: { items: { min: 3, max: 6 }, list: "unordered", requiresStrong: true, requiresDate: true },
  steps: { items: { min: 3, max: 5 }, list: "ordered", requiresStrong: true },
  matrix: { items: { min: 3, max: 8 }, list: "unordered", requiresStrong: true },
  "two-col": { requiresTwoColumns: true },
  figure: { requiresFigure: true },
  quote: { requiresQuote: true },
  closing: { items: { min: 2, max: 8 }, list: "unordered" },
  // ── dashi-derived additions (richer page types for themes to style) ──
  /** A lone markdown table (no image/mermaid on the page). */
  table: { requiresFigure: true },
  /** Title-only chapter divider opened by an h1. */
  chapter: {},
  /** Title-only statement/claim page opened by an h2. */
  statement: {},
  /** A single hero statistic: one unordered item with a numeric row title. */
  stat: { items: { min: 1, max: 1 }, list: "unordered", requiresStrong: true, requiresNumeric: true },
};

/** Rough sheet capacity in text lines (chrome + padding already deducted). */
const SHEET_LINE_BUDGET = 14;
/** CJK-ish average characters per line at the slide body size. */
const CHARS_PER_LINE = 46;

interface ListItem {
  /** Leading `**…**` bold text, if any. */
  strong: string;
  rest: string;
  raw: string;
}

export interface DeckOptions {
  brand?: string;
  title?: string;
  meta?: string;
  logo?: string;
  /**
   * Adapt page content to the inferred layout contract (default true):
   * add `**row titles**`, downgrade kpi/timeline when their signature data is
   * missing, split over-capacity lists into continuation pages, and split
   * oversized paragraphs at sentence boundaries. `--no-adapt` turns it off.
   */
  adapt?: boolean;
}

const AGENDA_TITLE_RE = /议程|agenda|目录|contents|今天的安排/i;
const CLOSING_TITLE_RE = /总结|结语|下一步|收束|closing|summary|感谢|thanks/i;
const NUMERIC_START_RE = /^[$￥€]?[\d.,]+\s*(?:万|亿|%|‰|k|m|b)?/i;
const DATE_RE = /\b(?:19|20)\d{2}\s*(?:年|[-/.]\d{1,2})/;

function headingTitle(text: string): string {
  return text.replace(/^#{1,6}\s+/, "").replace(/\s+#+\s*$/, "").trim();
}

function parseListItems(text: string): ListItem[] {
  const items: ListItem[] = [];
  for (const rawLine of text.split("\n")) {
    const stripped = rawLine.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "");
    if (!stripped.trim() || stripped === rawLine) continue; // skip non-item lines
    const strongMatch = /^\*\*(.+?)\*\*\s*(.*)$/.exec(stripped.trim());
    if (strongMatch) {
      items.push({ strong: strongMatch[1].trim(), rest: strongMatch[2].trim(), raw: stripped.trim() });
    } else {
      items.push({ strong: "", rest: stripped.trim(), raw: stripped.trim() });
    }
  }
  return items;
}

/** Split a plain document into pages according to slide pagination rules. */
function splitIntoPages(md: string, scan: DocScan): Page[] {
  const normalized = md.replace(/\r\n?/g, "\n");
  const tree = mdParser.parse(normalized);

  interface TopBlock { name: string; from: number; to: number }
  const topBlocks: TopBlock[] = [];
  tree.iterate({
    enter: (node) => {
      if (node.name === "Document") return true;
      if (scan.front && node.from < normalized.length) {
        const line = lineAt(normalized, node.from);
        if (line >= scan.front.from && line <= scan.front.to) return false;
      }
      topBlocks.push({ name: node.name, from: node.from, to: node.to });
      return false; // top-level blocks only
    },
  });

  const blockOf = (b: TopBlock): Block | null => {
    const text = normalized.slice(b.from, b.to);
    if (/^ATXHeading1$/.test(b.name)) return { kind: "h1", text, title: headingTitle(text) };
    if (/^ATXHeading2$|^SetextHeading1$/.test(b.name)) return { kind: "h2", text, title: headingTitle(text) };
    if (/^ATXHeading[3-6]$|^SetextHeading2$/.test(b.name)) return { kind: "h3", text, title: headingTitle(text) };
    if (b.name === "Paragraph") return { kind: "paragraph", text };
    if (b.name === "OrderedList") return { kind: "orderedList", text };
    if (b.name === "BulletList") return { kind: "unorderedList", text };
    if (b.name === "Blockquote") return { kind: "blockquote", text };
    if (b.name === "FencedCode" || b.name === "CodeBlock") {
      const isMermaid = /^```mermaid/m.test(text);
      return { kind: isMermaid ? "mermaid" : "code", text };
    }
    if (b.name === "Table") return { kind: "table", text };
    if (b.name === "HTMLBlock" || b.name === "CommentBlock") return { kind: "html", text };
    if (b.name === "HorizontalRule") return null; // page boundary, handled below
    return { kind: "other", text };
  };

  const pages: Page[] = [];
  let current: Page = { blocks: [] };
  pages.push(current);

  // Top-level block names for two-col lookahead (h2 + 1 paragraph + h2 + list).
  for (let bi = 0; bi < topBlocks.length; bi++) {
    const b = topBlocks[bi];
    if (b.name === "HorizontalRule") {
      // `---` ends its page; next block opens a new one.
      if (current.blocks.length > 0) {
        current = { blocks: [] };
        pages.push(current);
      }
      continue;
    }
    const block = blockOf(b);
    if (!block) continue;

    const isHeading = block.kind === "h1" || block.kind === "h2";
    if (isHeading && current.blocks.length > 0) {
      const content = current.blocks;
      const first = content[0];
      const rest = content.slice(1).filter((x) => x.kind !== "html");
      let doSplit = true;
      if (block.kind === "h2" && (first?.kind === "h1" || first?.kind === "h2")) {
        // h2 directly after the page title: cover subtitle (h1 + h2, nothing
        // between) or two-col second half (title + exactly one paragraph,
        // second half opens with a list) — keep it on the same page.
        // The two-col shape requires the *first* half to be an h2; an h1
        // opening with a paragraph then another h2 is a cover followed by a
        // new section, not two columns.
        const isSubtitle = rest.length === 0;
        const isTwoCol =
          first?.kind === "h2" &&
          rest.length === 1 &&
          rest[0].kind === "paragraph" &&
          twoColLookahead(topBlocks, bi);
        if (isSubtitle || isTwoCol) doSplit = false;
      }
      if (block.kind === "h1" || doSplit) {
        current = { blocks: [] };
        pages.push(current);
      }
    }

    // A quote that follows list/prose content is its own slide: upstream's
    // quote layout is a hero page and the quote would otherwise overflow the
    // previous page's card grid.
    if (
      block.kind === "blockquote" &&
      current.blocks.some((b) => b.kind !== "html" && b.kind !== "h1" && b.kind !== "h2")
    ) {
      current = { blocks: [] };
      pages.push(current);
    }

    current.blocks.push(block);
  }

  // Drop trailing empty pages.
  return pages.filter((p, i) => p.blocks.length > 0 || i === 0);
}

function hasFigure(page: Page): boolean {
  return page.blocks.some((b) => b.kind === "mermaid" || b.kind === "table" || /!\[[^\]]*\]\([^)]+\)/.test(b.text) || /<img\s/i.test(b.text));
}

/**
 * two-col lookahead: the h2 at topBlocks[index] counts as the second column
 * when its content (until the next heading) opens with a bullet list —
 * matching the upstream "left = judgement, right = evidence list" shape.
 * Without the list requirement, two consecutive section pages would
 * misclassify as two-col.
 */
function twoColLookahead(topBlocks: Array<{ name: string; from: number; to: number }>, index: number): boolean {
  for (let i = index + 1; i < topBlocks.length; i++) {
    const name = topBlocks[i].name;
    if (/^ATXHeading[12]$|^SetextHeading[12]$/.test(name)) return false; // next page heading
    if (name === "BulletList") return true;
    if (name === "HorizontalRule") return false;
  }
  return false;
}

function inferLayout(page: Page, index: number, total: number): string | null {
  const headings = page.blocks.filter((b) => b.kind === "h1" || b.kind === "h2");
  const firstHeading = headings[0];
  const lists = page.blocks.filter((b) => b.kind === "orderedList" || b.kind === "unorderedList");
  const paragraphCount = page.blocks.filter((b) => b.kind === "paragraph").length;
  const title = firstHeading?.title ?? "";

  // 1. Cover: first page opened by an h1.
  if (index === 0 && firstHeading?.kind === "h1") return "cover";

  // 2. Quote: a blockquote is the main body (no lists).
  if (page.blocks.some((b) => b.kind === "blockquote") && lists.length === 0) return "quote";

  // 3. Figure: image / mermaid dominates; a page whose only visual is a
  // markdown table gets the dedicated `table` layout instead.
  if (hasFigure(page)) {
    const hasVisual = page.blocks.some(
      (b) => b.kind === "mermaid" || /!\[[^\]]*\]\([^)]+\)/.test(b.text) || /<img\s/i.test(b.text),
    );
    if (!hasVisual) return "table";
    return "figure";
  }

  // 4. two-col: exactly two h2 halves.
  const h2s = headings.filter((b) => b.kind === "h2");
  if (h2s.length === 2 && headings.length === 2) return "two-col";

  // 5. List-driven layouts.
  if (lists.length === 1) {
    const list = lists[0];
    const ordered = list.kind === "orderedList";
    const items = parseListItems(list.text);

    if (ordered) {
      if (AGENDA_TITLE_RE.test(title)) return "agenda";
      return "steps";
    }

    // Unordered: stat → timeline → kpi → closing → matrix → default.
    const strongItems = items.filter((it) => it.strong);
    if (items.length === 1 && strongItems.length === 1 && NUMERIC_START_RE.test(strongItems[0].strong)) {
      return "stat";
    }
    if (items.length >= 3 && items.length <= 6 && items.filter((it) => DATE_RE.test(it.raw)).length >= 2) {
      return "timeline";
    }
    if (items.length >= 2 && items.length <= 6 &&
        strongItems.length >= Math.max(2, Math.ceil(items.length / 2)) &&
        strongItems.filter((it) => NUMERIC_START_RE.test(it.strong)).length >= Math.max(1, Math.ceil(strongItems.length / 2))) {
      return "kpi";
    }
    if (index === total - 1 && CLOSING_TITLE_RE.test(title) && items.length >= 2) {
      return "closing";
    }
    if (items.length >= 3 && items.length <= 8 && strongItems.length >= Math.ceil(items.length / 2)) {
      return "matrix";
    }
    // Last page with a plain checklist closes the deck (upstream closing layout).
    if (index === total - 1 && items.length >= 2 && items.length <= 8) return "closing";
    if (index === total - 1 && CLOSING_TITLE_RE.test(title)) return "closing";
    return null;
  }

  // 5b. Title-only pages: an h1 divider becomes a chapter page, a lone h2
  // claim becomes a statement page (both previously fell through to default).
  if (page.blocks.length === 1 && firstHeading) {
    if (firstHeading.kind === "h1") return "chapter";
    if (firstHeading.kind === "h2") return "statement";
  }

  // 6. Section: a lone title with a one-sentence statement.
  if (firstHeading && paragraphCount === 1 && lists.length === 0 && page.blocks.length <= 3 && !hasFigure(page)) {
    return "section";
  }

  // 7. Everything else: default article page (no directive).
  return null;
}

/** One-line-ify a page title for the chrome label (keep it short). */
function chromeLabel(title: string): string {
  const clean = title.replace(/[*_`]/g, "").trim();
  return clean.length > 24 ? clean.slice(0, 23) + "…" : clean;
}

function directiveBlock(layout: string, fields: Array<[string, string]>): string {
  const present = fields.filter(([, value]) => value);
  if (present.length === 0) return `<!-- slide: ${layout} -->`;
  const lines = [`<!-- slide: ${layout}`];
  for (const [key, value] of present) lines.push(`${key}: ${value}`);
  lines.push("-->");
  return lines.join("\n");
}

// ── Content adaptation (layout contracts) ────────────────────────────────────

interface EmittedPage {
  page: Page;
  layout: string | null;
  /** Continuation of a split list — repeats the title, marks the chrome label. */
  continuation: boolean;
}

/** The single list block of a page, if any. */
function findList(page: Page): { block: Block; kind: "orderedList" | "unorderedList" } | null {
  const block = page.blocks.find((b) => b.kind === "orderedList" || b.kind === "unorderedList");
  return block ? { block, kind: block.kind as "orderedList" | "unorderedList" } : null;
}

function strongOf(item: string): string {
  const m = /^\*\*(.+?)\*\*/.exec(item.trim());
  return m ? m[1].trim() : "";
}

/**
 * Give a plain item a bold row title. `数字：说明` / `名称 说明` become
 * `**数字** 说明`; items with no clear title boundary are left untouched
 * (SLIDES-07 then reports them instead of inventing a split).
 */
function withRowTitle(raw: string): string {
  if (/^\*\*.+?\*\*/.test(raw.trim())) return raw.trim();
  const text = raw.trim().replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "");
  const m = /^([^：:，,。.；;、\s]{1,12})[\s：:，,。.；;、]+([\s\S]+)$/.exec(text);
  return m ? `**${m[1]}** ${m[2].trim()}` : text;
}

function serializeItems(kind: "orderedList" | "unorderedList", items: string[]): string {
  return items
    .map((item, i) => {
      const text = item.trim().replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "");
      return kind === "orderedList" ? `${i + 1}. ${text}` : `- ${text}`;
    })
    .join("\n");
}

/** Replace the page's list with `items` (other blocks are preserved verbatim). */
function pageWithItems(page: Page, target: Block, kind: "orderedList" | "unorderedList", items: string[]): Page {
  return {
    blocks: page.blocks.map((b) => (b === target ? { ...b, kind, text: serializeItems(kind, items) } : b)),
  };
}

/** Estimated printed height of a page, in slide text lines. */
export function estimatePageLines(blocks: Block[]): number {
  let lines = 0;
  for (const b of blocks) {
    if (b.kind === "h1") lines += Math.ceil((b.title?.length ?? 8) / 16) + 1.4;
    else if (b.kind === "h2") lines += Math.ceil((b.title?.length ?? 8) / 20) + 1;
    else if (b.kind === "h3") lines += 0.9;
    else if (b.kind === "paragraph") lines += Math.ceil(b.text.replace(/\s+/g, "").length / CHARS_PER_LINE) * 1.15;
    else if (b.kind === "orderedList" || b.kind === "unorderedList") {
      for (const it of parseListItems(b.text)) {
        lines += Math.max(1, Math.ceil(it.raw.replace(/\s+/g, "").length / CHARS_PER_LINE)) * 1.2;
      }
    } else if (b.kind === "mermaid" || b.kind === "table" || b.kind === "code") lines += 8;
    else if (b.kind === "blockquote") lines += Math.ceil(b.text.replace(/\s+/g, "").length / CHARS_PER_LINE) * 1.2 + 1;
    else if (b.kind === "html") continue;
    else lines += 1;
  }
  return lines;
}

/** Split a block of prose at sentence boundaries into chunks under `maxChars`. */
function splitSentences(text: string, maxChars: number): string[] {
  const sentences = text.match(/[^。！？!?；;]+[。！？!?；;]?/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    if (current && (current + sentence).length > maxChars) {
      chunks.push(current.trim());
      current = "";
    }
    current += sentence;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [text];
}

/**
 * Adapt pages to their layout contract. Returns emission units where a single
 * source page may become several (continuation) pages.
 */
function adaptPages(pages: Page[], layouts: Array<string | null>, explicit: ReadonlySet<number> = new Set()): EmittedPage[] {
  const out: EmittedPage[] = [];

  pages.forEach((page, index) => {
    const layout = layouts[index];

    // An explicit `<!-- slide: … -->` head is author intent: keep the page
    // verbatim (SLIDES-07/08 report any contract/overflow mismatch instead of
    // silently re-fitting content the author already chose a layout for).
    if (explicit.has(index)) {
      out.push({ page, layout, continuation: false });
      return;
    }

    // Oversized prose: split at sentence boundaries into proper pages
    // (never for the cover — a second cover page loses its first-page role).
    const prose = page.blocks.filter((b) => b.kind === "paragraph");
    const heading = page.blocks.find((b) => b.kind === "h1" || b.kind === "h2");
    if (layout !== "cover" && prose.length === 1 && estimatePageLines(page.blocks) > SHEET_LINE_BUDGET) {
      const chunks = splitSentences(prose[0].text, CHARS_PER_LINE * (SHEET_LINE_BUDGET - 4));
      if (chunks.length > 1) {
        chunks.forEach((chunk, ci) => {
          const blocks: Block[] = [
            ...(heading ? [heading] : []),
            { kind: "paragraph", text: chunk },
          ];
          out.push({ page: { blocks }, layout, continuation: ci > 0 });
        });
        return;
      }
    }

    const contract = layout ? LAYOUT_CONTRACT[layout] : undefined;
    if (!layout || !contract?.items) {
      out.push({ page, layout, continuation: false });
      return;
    }

    const list = findList(page);
    if (!list) {
      out.push({ page, layout, continuation: false });
      return;
    }

    let effective = layout;
    let items = parseListItems(list.block.text).map((it) => it.raw);
    if (contract.requiresStrong) items = items.map(withRowTitle);

    // Signature downgrades: kpi without numbers and timeline without dates
    // read wrong upstream, so fall back to the generic name+note matrix.
    if (effective === "kpi") {
      const strongs = items.map(strongOf).filter(Boolean);
      if (strongs.filter((s) => NUMERIC_START_RE.test(s)).length < Math.ceil(strongs.length / 2)) {
        effective = "matrix";
      }
    }
    if (effective === "timeline") {
      if (items.filter((it) => DATE_RE.test(it)).length < 2) effective = "matrix";
    }

    const range = LAYOUT_CONTRACT[effective].items!;
    if (items.length < range.min) {
      // Too thin for the layout: emit as a default article page instead of a
      // half-empty card grid.
      out.push({ page: pageWithItems(page, list.block, list.kind, items), layout: null, continuation: false });
      return;
    }

    // Over capacity: chunk the list across continuation pages.
    for (let start = 0, part = 0; start < items.length; start += range.max, part++) {
      const chunk = items.slice(start, start + range.max);
      out.push({
        page: pageWithItems(page, list.block, list.kind, chunk),
        layout: effective,
        continuation: part > 0,
      });
    }
  });

  return out;
}

/** Explicit layout of a page: its first `<!-- slide: name -->` head, if any. */
const EXPLICIT_LAYOUT_RE = /<!--\s*slide\s*:\s*([a-z][a-z0-9-]*)\b[\s\S]*?-->/;

function explicitLayout(page: Page): string | null {
  for (const block of page.blocks) {
    if (block.kind !== "html") continue;
    const match = EXPLICIT_LAYOUT_RE.exec(block.text);
    if (match !== null && LAYOUT_NAME_RE.test(match[1])) return match[1];
  }
  return null;
}

/**
 * Convert a plain Markdown document into slide-deck Markdown.
 * Returns the converted document (deck block + pages joined by `---`).
 */
export function markdownToSlides(md: string, deck: DeckOptions = {}): string {
  const normalized = md.replace(/\r\n?/g, "\n");
  const scan = scanDocument(normalized);
  const pages = splitIntoPages(normalized, scan);

  // Deck chrome: explicit options win, then frontmatter title, then first h1.
  const lines = normalized.split("\n");
  let fmTitle = "";
  if (scan.front) {
    for (let n = scan.front.from; n < scan.front.to - 1 && n <= lines.length; n++) {
      const m = /^(title|标题)\s*:\s*(.+)$/i.exec(lines[n - 1]?.trim() ?? "");
      if (m) { fmTitle = m[2].trim(); break; }
    }
  }
  const firstH1 = pages.flatMap((p) => p.blocks).find((b) => b.kind === "h1");
  const deckTitle = deck.title || fmTitle || firstH1?.title || "";
  const deckBrand = deck.brand || "";
  const deckMeta = deck.meta || "";
  const deckLogo = deck.logo || "";

  const head: string[] = [];

  // Preserve frontmatter verbatim.
  if (scan.front) {
    head.push(lines.slice(scan.front.from - 1, scan.front.to).join("\n"));
  }

  // Deck block (only when there is at least a title to show).
  if (deckTitle || deckBrand || deckMeta || deckLogo) {
    const deckLines = ["<!-- deck"];
    if (deckLogo) deckLines.push(`logo: ${deckLogo}`);
    if (deckBrand) deckLines.push(`brand: ${deckBrand}`);
    if (deckTitle) deckLines.push(`title: ${deckTitle}`);
    if (deckMeta) deckLines.push(`meta: ${deckMeta}`);
    deckLines.push("-->");
    head.push(deckLines.join("\n"));
  }

  // Each page is one emission unit: directive + body, joined by `---`.
  // Content adaptation may turn one source page into several continuation
  // pages, so infer layouts on the source pages first, then adapt. An
  // explicit `<!-- slide: … -->` head inside the page wins over inference
  // (SLIDES-03 already blesses unknown slugs as a custom-CSS extension point).
  const explicitNames = pages.map((p) => explicitLayout(p));
  const layouts = pages.map((p, index) => explicitNames[index] ?? inferLayout(p, index, pages.length));
  const explicitPages = new Set<number>();
  explicitNames.forEach((name, i) => {
    if (name !== null) explicitPages.add(i);
  });
  const emitted: EmittedPage[] = deck.adapt === false
    ? pages.map((p, index) => ({ page: p, layout: layouts[index], continuation: false }))
    : adaptPages(pages, layouts, explicitPages);

  const pageStrings: string[] = [];
  let chapter = "";
  emitted.forEach(({ page, layout, continuation }, index) => {
    // Chapter tracking: h1 (non-cover) and section pages promote a chapter.
    const h1 = page.blocks.find((b) => b.kind === "h1");
    if (!continuation && index > 0 && (h1 || layout === "section")) {
      const heading = h1 ?? page.blocks.find((b) => b.kind === "h2");
      if (heading?.title) chapter = heading.title;
    }

    const body = page.blocks.map((b) => b.text.trim()).join("\n\n");
    if (layout) {
      const pageTitle = page.blocks.find((b) => b.kind === "h1" || b.kind === "h2")?.title ?? "";
      let label = chromeLabel(pageTitle);
      if (continuation && label) label = chromeLabel(label.replace(/…$/, "") + "（续）");
      const fields: Array<[string, string]> = [
        ["kicker", chromeLabel(chapter)],
        ["label", label && label !== deckTitle ? label : ""],
        ["chapter", chapter],
      ];
      pageStrings.push(directiveBlock(layout, fields) + "\n\n" + body);
    } else {
      pageStrings.push(body);
    }
  });

  const headText = head.length > 0 ? head.join("\n\n") + "\n\n" : "";
  return headText + pageStrings.join("\n\n---\n\n") + "\n";
}

// ── Deck introspection（PDF 内容检查用）─────────────────────────────────────

/** Number of slide pages in a deck markdown (frontmatter merges into page 1). */
export function countDeckPages(md: string): number {
  return scanDocument(md).pages.size;
}

/**
 * Split a deck markdown into consecutive chunks of at most `maxPages` slide
 * pages each. Chunks are contiguous source slices cut at page boundaries, so
 * every chunk keeps its `<!-- slide: -->` directives, the deck block and the
 * frontmatter (all page-0 lines). Used by the slide PDF export to work around
 * the platform's headless-render viewport trim on long decks.
 */
export function exportDeckChunks(md: string, maxPages: number): string[] {
  const normalized = md.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const scan = scanDocument(normalized);
  const pageNums = Array.from(scan.pages.keys()).sort((a, b) => a - b);
  if (pageNums.length === 0) return [normalized];
  const chunks: string[] = [];
  // Non-first chunks start on a mid-deck page, so they lose the `<!-- deck -->`
  // block that lives on page 0 — and with it the printed chrome (brand/foot).
  // Re-attach just that comment: it is not a page, so page counts stay exact.
  let deckBlock = "";
  const front = scan.front;
  for (let i = 0; i < lines.length; i++) {
    // frontmatter 的 `---` 不是分页符：必须跳过，否则带 frontmatter 的 deck 在第一行
    // 就 break，deckBlock 永远为空，第 2 块起丢掉全部 chrome（PDF-05 也检测不到）。
    if (front !== null && i + 1 >= front.from && i + 1 <= front.to) continue;
    if (/^---+\s*$/.test(lines[i])) break;
    if (/^\s*<!--\s*deck\b/.test(lines[i])) {
      const end = lines.findIndex((_line, idx) => idx >= i && lines[idx].includes("-->"));
      if (end >= 0) deckBlock = lines.slice(i, end + 1).join("\n") + "\n\n";
      break;
    }
  }
  for (let start = 0; start < pageNums.length; start += maxPages) {
    const group = pageNums.slice(start, start + maxPages);
    const firstLine = Math.min(...(scan.pages.get(group[0]) ?? []));
    const lastLine = Math.max(...(scan.pages.get(group[group.length - 1]) ?? []));
    const body = lines.slice(firstLine - 1, lastLine);
    // The scan attributes the `---` that *starts* the following page to the
    // last page of this group. Shipping it would append an empty page to the
    // chunk (a 12-page deck at 6/chunk exported as 7+6 sheets), so drop the
    // trailing separator and the blank lines that trail it.
    while (body.length > 0) {
      const last = body[body.length - 1];
      if (last.trim() === "") { body.pop(); continue; }
      if (/^---+$/.test(last.trim())) { body.pop(); continue; }
      break;
    }
    const prefix = start > 0 ? deckBlock : "";
    chunks.push(prefix + body.join("\n") + "\n");
  }
  return chunks;
}

/** Deck chrome fields (logo/brand/title/meta) from the deck block, with the
 * first h1 as title fallback. */
export function extractDeckChrome(md: string): { logo: string; brand: string; title: string; meta: string } {
  const normalized = md.replace(/\r\n?/g, "\n");
  const chrome = { logo: "", brand: "", title: "", meta: "" };
  const tree = mdParser.parse(normalized);
  tree.iterate({
    enter: (node) => {
      if (node.name === "Document") return true;
      if (node.name === "HTMLBlock" || node.name === "CommentBlock") {
        const source = normalized.slice(node.from, node.to).trim();
        const deck = DECK_BLOCK_RE.exec(source);
        if (deck) {
          for (const raw of (deck[1] ?? "").split("\n")) {
            const field = FIELD_LINE_RE.exec(raw.trim());
            if (field && DECK_FIELD_KEYS.has(field[1])) {
              chrome[field[1] as keyof typeof chrome] = field[2].trim();
            }
          }
        }
      }
      return false;
    },
  });
  if (!chrome.title) {
    const lines = normalized.split("\n");
    const firstH1 = lines.find((l) => /^#\s+\S/.test(l));
    if (firstH1) chrome.title = headingTitle(firstH1);
  }
  return chrome;
}

// ── Iconify token parsing (`:icon-<collection>:<name>:`) ─────────────────────

export interface IconTokenNode {
  kind: "icon";
  collection: string;
  name: string;
  /** Original literal token, e.g. `:icon-mdi:rocket-launch:`. */
  raw: string;
  /** Inclusive character offset in the source markdown. */
  from: number;
  /** Exclusive character offset in the source markdown. */
  to: number;
}

/** Collection and icon names are lowercase hyphen-separated segments. */
const ICON_NAME_PART = "[a-z0-9]+(?:-[a-z0-9]+)*";
const ICON_TOKEN_SOURCE = `:icon-(${ICON_NAME_PART}):(${ICON_NAME_PART}):`;

export function parseIconToken(raw: string): { collection: string; name: string } | null {
  const m = new RegExp(`^${ICON_TOKEN_SOURCE}$`).exec(raw);
  if (!m) return null;
  return { collection: m[1]!, name: m[2]! };
}

/**
 * Scan markdown for `:icon-<collection>:<name>:` tokens outside YAML
 * frontmatter, fenced code blocks, inline code spans and HTML comments.
 * Offsets refer to the original `markdown` string so callers can splice it
 * without normalizing line endings. Malformed names (`:icon-mdi:Bad:`,
 * `:icon-:foo:`, trailing/double hyphens) never produce nodes and therefore
 * degrade to literal text downstream.
 */
export function parseIconTokens(markdown: string): IconTokenNode[] {
  const re = new RegExp(ICON_TOKEN_SOURCE, "g");
  const nodes: IconTokenNode[] = [];
  const lines = markdown.match(/[^\n]*(?:\n|$)/g) ?? [];
  const front = frontmatterLines(markdown.replace(/\r\n?/g, "\n").split("\n"));

  let offset = 0;
  let inFence: { char: string; len: number } | null = null;
  let inComment = false;

  for (let lineNo = 1; lineNo <= lines.length; lineNo++) {
    const rawLine = lines[lineNo - 1] ?? "";
    if (rawLine === "" && lineNo === lines.length) break;
    const line = rawLine.replace(/\r?\n$/, "");
    const lineStart = offset;
    offset += rawLine.length;

    if (front && lineNo >= front.from && lineNo <= front.to) continue;

    if (inFence) {
      const close = /^\s*(`+|~+)\s*$/.exec(line);
      if (close && close[1]![0] === inFence.char && close[1]!.length >= inFence.len) inFence = null;
      continue;
    }
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      inFence = { char: open[1]![0]!, len: open[1]!.length };
      continue;
    }

    // Strip HTML comments (which may span multiple lines) and inline code spans
    // from this line while keeping segment positions relative to lineStart.
    const segments: Array<{ text: string; start: number }> = [];
    let cursor = 0;
    while (cursor <= line.length) {
      if (inComment) {
        const end = line.indexOf("-->", cursor);
        if (end === -1) break;
        cursor = end + 3;
        inComment = false;
        continue;
      }
      const openComment = line.indexOf("<!--", cursor);
      const segEnd = openComment === -1 ? line.length : openComment;
      // Split [cursor, segEnd) around inline code spans (`...`, ``...``).
      let inner = cursor;
      while (inner < segEnd) {
        const tick = line.indexOf("`", inner);
        if (tick === -1 || tick >= segEnd) {
          if (segEnd > inner) segments.push({ text: line.slice(inner, segEnd), start: lineStart + inner });
          break;
        }
        if (tick > inner) segments.push({ text: line.slice(inner, tick), start: lineStart + inner });
        let runEnd = tick;
        while (runEnd < segEnd && line[runEnd] === "`") runEnd++;
        const runLen = runEnd - tick;
        // Find a matching closing backtick run of the same length.
        let closeAt = runEnd;
        let foundEnd = -1;
        while (closeAt < segEnd) {
          const nextTick = line.indexOf("`", closeAt);
          if (nextTick === -1 || nextTick >= segEnd) break;
          let nextEnd = nextTick;
          while (nextEnd < segEnd && line[nextEnd] === "`") nextEnd++;
          if (nextEnd - nextTick === runLen) {
            foundEnd = nextEnd;
            break;
          }
          closeAt = nextEnd;
        }
        if (foundEnd === -1) {
          // Unclosed inline backtick: treat the backticks as ordinary text.
          segments.push({ text: line.slice(tick, runEnd), start: lineStart + tick });
          inner = runEnd;
          continue;
        }
        inner = foundEnd;
      }
      if (openComment === -1) break;
      cursor = openComment + 4;
      inComment = true;
    }

    for (const seg of segments) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(seg.text)) !== null) {
        // Skip escaped forms such as `\:icon-mdi:home:` (odd backslash count).
        let backslashes = 0;
        for (let k = seg.start - lineStart + m.index - 1; k >= 0 && line[k] === "\\"; k--) backslashes++;
        if (backslashes % 2 === 1) continue;
        const parsed = parseIconToken(m[0]);
        if (!parsed) continue;
        nodes.push({
          kind: "icon",
          collection: parsed.collection,
          name: parsed.name,
          raw: m[0],
          from: seg.start + m.index,
          to: seg.start + m.index + m[0].length,
        });
      }
    }
  }
  return nodes;
}

/**
 * Replace icon tokens outside code/comments via `replacer`. Returning
 * `undefined` (or omitting a mapping) keeps the original literal token, which
 * is how unknown / invalid icons degrade to plain text.
 */
export function replaceIconTokens(
  markdown: string,
  replacer: (node: IconTokenNode) => string | undefined
): string {
  const nodes = parseIconTokens(markdown);
  if (nodes.length === 0) return markdown;
  let out = "";
  let cursor = 0;
  for (const node of nodes) {
    if (node.from < cursor) continue;
    out += markdown.slice(cursor, node.from);
    out += replacer(node) ?? node.raw;
    cursor = node.to;
  }
  out += markdown.slice(cursor);
  return out;
}
