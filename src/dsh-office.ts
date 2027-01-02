/**
 * 最小 OOXML 生成器 —— 纯同步、零依赖，产出真正的 `.docx` / `.pptx`。
 *
 * 两个 builder 都只做「够用」的那一层：WordprocessingML 按 `docx-theme.ts`
 * 从主题 CSS 解析出的 DocxTheme 逐段写显式属性（字体/字号/颜色/行距/段距/
 * 缩进/边框/底纹与 PDF 同源），PresentationML 给出 master + 单个 blank
 * layout + theme，每页用显式文本框排标题、正文与代码块。包体通过 `zipStore`
 * 以 STORE 方式写出，字节可复现。
 *
 * 单位备忘：Word 用 twip（1/20 磅），DrawingML 用 EMU（914400 = 1 英寸），
 * 字号一律写半磅（`w:sz`）或百分之一磅（`a:rPr@sz`）。
 */

import { zipStore } from "./dsh-zip.js";
import {
  defaultDocxTheme,
  inlineRuns,
  overrideDocxThemeFonts,
  paragraphLineTwips,
  type DocxAlign,
  type DocxBorder,
  type DocxFont,
  type DocxInlineImage,
  type DocxPadding,
  type DocxParagraphStyle,
  type DocxRunStyle,
  type DocxTextRun,
  type DocxTheme,
} from "./docx-theme.js";
import {
  crossPlatformFontAltName,
  needsEastAsiaHint,
  splitSymbolFontSegments,
  symbolFontFamily,
} from "./docx-font.js";

/** 文档块模型：docx 与将来的其它导出器共用。 */
export type DocBlock =
  | { kind: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; text: string; images?: Record<string, OfficeImage> }
  | { kind: "paragraph"; text: string; images?: Record<string, OfficeImage> }
  | { kind: "list"; ordered: boolean; items: string[]; checked?: (boolean | null)[] }
  | { kind: "code"; text: string; lang?: string }
  | { kind: "quote"; text: string }
  | { kind: "table"; header: string[]; rows: string[][]; aligns?: string[]; headerImages?: (OfficeImage | undefined)[]; rowImages?: (OfficeImage | undefined)[][] }
  | { kind: "divider" }
  | ({ kind: "image"; alt?: string } & OfficeImage);

/** 可直接嵌入 Office 包体的位图。 */
export interface OfficeImage {
  data: Uint8Array;
  mime: "image/png" | "image/jpeg" | "image/gif";
  ext: "png" | "jpeg" | "gif";
  width: number;
  height: number;
  /** 显式显示尺寸（如 HTML `<img width>`），给定后优先于原始像素宽高等比缩放。 */
  widthPx?: number;
  heightPx?: number;
}

/** 版式与字体覆盖项；缺省值见各 builder。 */
export interface OfficeMeta {
  /** 主色，形如 `#b0401f`；docx 仅在给出时用于标题/引用，pptx 标题始终使用。 */
  accent?: string;
  /** 正文字体，例如 `Source Han Serif SC`。 */
  fontBody?: string;
  /** 等宽字体，例如 `JetBrains Mono`。 */
  fontMono?: string;
  /** 文档标题，写入 core.xml。 */
  title?: string;
}

const XML_DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
/** 所有 zip 条目共用的固定时间戳，保证同一输入产出同一字节。 */
const FIXED_DATE = new Date(Date.UTC(2024, 0, 1));
const DEFAULT_ACCENT = "B0401F";
const DEFAULT_FONT_BODY = "Calibri";
const DEFAULT_FONT_MONO = "Consolas";

const W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const P_NS = "http://schemas.openxmlformats.org/presentationml/2006/main";
const A_NS = "http://schemas.openxmlformats.org/drawingml/2006/main";
const PKG_REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
const CT_NS = "http://schemas.openxmlformats.org/package/2006/content-types";

/** 转义 XML 文本/属性，并剔除 XML 1.0 不接受的控制字符。 */
function esc(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** 把 `#b0401f` / `b0401f` 规范成大写六位 RGB；非法值退回 fallback。 */
function hex(value: string | undefined, fallback: string): string {
  if (value === undefined) return fallback;
  const raw = value.trim().replace(/^#/, "");
  return /^[0-9a-fA-F]{6}$/.test(raw) ? raw.toUpperCase() : fallback;
}

/** 字体名只做去空白与转义，保留调用方给的原名。 */
function font(value: string | undefined, fallback: string): string {
  const name = (value ?? "").trim();
  return name === "" ? fallback : name;
}

/** 把若干「路径 → 文本/二进制」条目打包成 zip。 */
function pack(files: ReadonlyArray<readonly [string, string | Uint8Array]>): Uint8Array {
  const encoder = new TextEncoder();
  return zipStore(
    files.map(([path, content]) => ({
      path,
      data: typeof content === "string" ? encoder.encode(content) : content,
      date: FIXED_DATE,
    }))
  );
}

// ---------------------------------------------------------------------------
// docx
// ---------------------------------------------------------------------------

function wParagraph(inner: string, pPr = ""): string {
  return `<w:p>${pPr === "" ? "" : `<w:pPr>${pPr}</w:pPr>`}${inner}</w:p>`;
}

/** run 属性（rPr）：按 OOXML 序列顺序输出字体/字形/颜色/字号等。 */
function rPrXml(run: DocxRunStyle, eastAsiaHint = false): string {
  const parts = [wFonts(run.font, eastAsiaHint)];
  if (run.bold) parts.push("<w:b/><w:bCs/>");
  if (run.italic) parts.push("<w:i/><w:iCs/>");
  if (run.strike) parts.push("<w:strike/>");
  parts.push(`<w:color w:val="${run.color}"/>`);
  if (run.spacingTwips !== undefined && run.spacingTwips !== 0) {
    parts.push(`<w:spacing w:val="${run.spacingTwips}"/>`);
  }
  parts.push(`<w:sz w:val="${run.size}"/><w:szCs w:val="${run.size}"/>`);
  if (run.underline) parts.push('<w:u w:val="single"/>');
  if (run.shading !== undefined) parts.push(`<w:shd w:val="clear" w:color="auto" w:fill="${run.shading}"/>`);
  if (run.vertAlign !== undefined) parts.push(`<w:vertAlign w:val="${run.vertAlign}"/>`);
  return parts.join("");
}

/**
 * 文本 run 序列：换行拆成 `w:br`；特殊符号（勾选框/箭头/数学符号等）切到平台符号字体
 * run，避免正文字体缺字形时 Word 随机替换；全角/中文标点片段加 `w:hint="eastAsia"`
 * 明确走 eastAsia 中文字体槽。多个 `w:r` 同级返回，可直接放进 `w:p` 或 `w:hyperlink`。
 */
function runXml(text: string, run: DocxRunStyle, platform?: string): string {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const symbolFont = symbolFontFamily(platform);
  const symbolSlots: DocxFont = { ascii: symbolFont, eastAsia: symbolFont };
  return lines
    .map((line, lineIndex) => {
      const br = lineIndex > 0 ? "<w:br/>" : "";
      if (line === "") return `${br}<w:r><w:rPr>${rPrXml(run)}</w:rPr><w:t xml:space="preserve"></w:t></w:r>`;
      return (
        br +
        splitSymbolFontSegments(line)
          .map((segment) => {
            const segRun: DocxRunStyle = segment.symbol ? { ...run, font: symbolSlots } : run;
            const hint = !segment.symbol && needsEastAsiaHint(segment.text);
            return `<w:r><w:rPr>${rPrXml(segRun, hint)}</w:rPr><w:t xml:space="preserve">${esc(segment.text)}</w:t></w:r>`;
          })
          .join("")
      );
    })
    .join("");
}

function runsXml(
  runs: readonly DocxTextRun[],
  links?: LinkRegistry,
  imageRun?: (item: DocxTextRun) => string,
  platform?: string
): string {
  return runs
    .map((item) => {
      const rid = links !== undefined && item.href !== undefined ? links.ridOf(item.href) : undefined;
      const run = item.image !== undefined && imageRun !== undefined ? imageRun(item) : runXml(item.text, item.run, platform);
      return rid === undefined ? run : `<w:hyperlink r:id="${rid}">${run}</w:hyperlink>`;
    })
    .join("");
}

/** 超链接关系注册表：同一 href 复用同一 rId，编号从 startIndex 起不与图片冲突。 */
interface LinkRegistry {
  ridOf(href: string): string;
  entries(): ReadonlyArray<readonly [string, string]>;
}

function createLinkRegistry(startIndex: number): LinkRegistry {
  const rids = new Map<string, string>();
  let next = startIndex;
  return {
    ridOf(href: string): string {
      const existing = rids.get(href);
      if (existing !== undefined) return existing;
      const rid = `rId${next}`;
      next += 1;
      rids.set(href, rid);
      return rid;
    },
    entries(): ReadonlyArray<readonly [string, string]> {
      return [...rids.entries()];
    },
  };
}

interface PPrExtras {
  pStyle?: string;
  numPr?: string;
  keepNext?: boolean;
  keepLines?: boolean;
  outlineLvl?: number;
  /** 覆盖默认缩进（列表悬挂缩进用），值为已拼好的 `w:ind` 属性串。 */
  ind?: string;
}

const lineTwips = paragraphLineTwips;

/** 段落属性（pPr）：按 OOXML 序列顺序输出边框/底纹/间距/缩进/对齐。 */
function pPrXml(style: DocxParagraphStyle, extras: PPrExtras = {}): string {
  const parts: string[] = [];
  if (extras.pStyle !== undefined) parts.push(`<w:pStyle w:val="${extras.pStyle}"/>`);
  if (extras.keepNext === true) parts.push("<w:keepNext/>");
  if (extras.keepLines === true) parts.push("<w:keepLines/>");
  if (extras.numPr !== undefined) parts.push(extras.numPr);
  const borders = style.borders;
  if (borders !== undefined) {
    const edge = (name: "top" | "left" | "bottom" | "right", border: DocxBorder | undefined): string =>
      border === undefined
        ? ""
        : `<w:${name} w:val="single" w:sz="${border.size}" w:space="${border.space ?? 0}" w:color="${border.color}"/>`;
    const xml =
      edge("top", borders.top) +
      edge("left", borders.left) +
      edge("bottom", borders.bottom) +
      edge("right", borders.right);
    if (xml !== "") parts.push(`<w:pBdr>${xml}</w:pBdr>`);
  }
  if (style.background !== undefined) parts.push(`<w:shd w:val="clear" w:color="auto" w:fill="${style.background}"/>`);
  parts.push(
    `<w:spacing w:before="${style.spaceBeforeTwips}" w:after="${style.spaceAfterTwips}" w:line="${lineTwips(style)}" w:lineRule="atLeast"/>`
  );
  if (extras.ind !== undefined) {
    parts.push(`<w:ind ${extras.ind}/>`);
  } else if (style.firstLineIndentTwips < 0) {
    parts.push(
      `<w:ind w:left="${style.leftIndentTwips}" w:right="${style.rightIndentTwips}" w:hanging="${-style.firstLineIndentTwips}"/>`
    );
  } else {
    parts.push(
      `<w:ind w:left="${style.leftIndentTwips}" w:right="${style.rightIndentTwips}" w:firstLine="${style.firstLineIndentTwips}"/>`
    );
  }
  parts.push(`<w:jc w:val="${style.align}"/>`);
  if (extras.outlineLvl !== undefined) parts.push(`<w:outlineLvl w:val="${extras.outlineLvl}"/>`);
  return parts.join("");
}

interface DocxImageRef {
  rid: string;
  target: string;
  name: string;
  id: number;
  cx: number;
  cy: number;
}

interface MediaRef {
  rid: string;
  name: string;
  id: number;
}

/** 页面版心可容纳的最大图片尺寸（EMU）：宽度随主题版心，高度不超过可打印页高的 75%。 */
function pageImageBoxEmu(theme: DocxTheme): { maxWidth: number; maxHeight: number } {
  const printableHeightTwips = 16838 - theme.page.topTwips - theme.page.bottomTwips;
  return {
    maxWidth: Math.max(1, Math.floor(theme.contentWidthTwips * 635)),
    maxHeight: Math.max(1, Math.floor(printableHeightTwips * 635 * 0.75)),
  };
}

/** 1px = 9525 EMU（96dpi）；等比缩小至容器上限，支持 `<img>` 显式宽高（只缩不放）。 */
function imageExtent(
  width: number,
  height: number,
  maxWidth = 6_000_000,
  maxHeight = 7_000_000,
  target?: { widthPx?: number; heightPx?: number }
): { cx: number; cy: number } {
  let baseW = width;
  let baseH = height;
  const w = target?.widthPx;
  const h = target?.heightPx;
  if (w !== undefined && h !== undefined) {
    baseW = w;
    baseH = h;
  } else if (w !== undefined) {
    baseW = w;
    baseH = (w * height) / Math.max(1, width);
  } else if (h !== undefined) {
    baseH = h;
    baseW = (h * width) / Math.max(1, height);
  }
  let cx = Math.max(1, Math.round(baseW * 9525));
  let cy = Math.max(1, Math.round(baseH * 9525));
  const scale = Math.min(1, maxWidth / cx, maxHeight / cy);
  cx = Math.max(1, Math.round(cx * scale));
  cy = Math.max(1, Math.round(cy * scale));
  return { cx, cy };
}

function drawingXml(media: MediaRef, cx: number, cy: number): string {
  const name = esc(media.name);
  return (
    `<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">` +
    `<wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>` +
    `<wp:docPr id="${media.id}" name="Picture ${media.id}"/>` +
    `<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
    `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
    `<pic:pic><pic:nvPicPr><pic:cNvPr id="${media.id}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr>` +
    `<pic:blipFill><a:blip r:embed="${media.rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>` +
    `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>` +
    `</a:graphicData></a:graphic></wp:inline></w:drawing>`
  );
}

/** 一张居中的内联图片。 */
function docxImageParagraph(ref: DocxImageRef): string {
  return `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r>${drawingXml(ref, ref.cx, ref.cy)}</w:r></w:p>`;
}

/** 四槽字体统一出口：ascii/hAnsi/cs 同源西文，eastAsia 中文；eastAsiaHint 仅在含全角/中文标点时开启。 */
const wFonts = (font: DocxFont, eastAsiaHint = false): string =>
  `<w:rFonts w:ascii="${esc(font.ascii)}" w:hAnsi="${esc(font.ascii)}" w:eastAsia="${esc(font.eastAsia)}" w:cs="${esc(font.ascii)}"${eastAsiaHint ? ' w:hint="eastAsia"' : ""}/>`;

/**
 * `word/fontTable.xml`：列出主题实际用到的字体，并写入跨平台备用名（`w:altName`）。
 * 当打开文档的系统未装原字体时，Word 优先用 altName 替代，减少跨平台字体错位。
 */
function fontTableXml(theme: DocxTheme, platform?: string): string {
  const names = new Set<string>([
    "PingFang SC",
    "Microsoft YaHei",
    "Songti SC",
    "SimSun",
    "Menlo",
    "Consolas",
    "Helvetica Neue",
    symbolFontFamily(platform),
  ]);
  const collect = (font: DocxFont): void => {
    names.add(font.ascii);
    names.add(font.eastAsia);
  };
  collect(theme.font);
  collect(theme.paragraph.run.font);
  collect(theme.listItem.run.font);
  collect(theme.codeBlock.run.font);
  collect(theme.quote.run.font);
  collect(theme.table.header.run.font);
  collect(theme.table.cell.run.font);
  collect(theme.inline.code.font);
  for (const level of [1, 2, 3, 4, 5, 6] as const) collect(theme.headings[level].run.font);
  const fonts = [...names]
    .filter((name) => name.trim() !== "")
    .sort()
    .map((name) => {
      const alt = crossPlatformFontAltName(name);
      return `<w:font w:name="${esc(name)}">${alt === undefined ? "" : `<w:altName w:val="${esc(alt)}"/>`}</w:font>`;
    })
    .join("");
  return `${XML_DECL}<w:fonts xmlns:w="${W_NS}">${fonts}</w:fonts>`;
}

/** Heading1-6 样式：字号/颜色/行距/段距/缩进/对齐全部来自主题解析结果。 */
function headingStyleXml(level: 1 | 2 | 3 | 4 | 5 | 6, theme: DocxTheme): string {
  const style = theme.headings[level];
  const pPr = pPrXml(style, { keepNext: true, keepLines: true, outlineLvl: level - 1 });
  return `<w:style w:type="paragraph" w:styleId="Heading${level}"><w:name w:val="heading ${level}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="9"/><w:qFormat/><w:pPr>${pPr}</w:pPr><w:rPr>${rPrXml(style.run)}</w:rPr></w:style>`;
}

/**
 * 9 级编号定义：bullet（numId 1）与 decimal（numId 2），标记颜色随主题。
 * 无序符号按层级循环 `•/○/■` 并用符号字体（跨平台必有字形）；有序数字跟随主题
 * 列表字体而非写死 Arial，保证列表数字与正文字体一致。
 */
function numberingXml(markerColor: string | undefined, listFont: DocxFont, platform?: string): string {
  const bulletMarks = ["•", "○", "■"];
  const bulletFont: DocxFont = { ascii: symbolFontFamily(platform), eastAsia: symbolFontFamily(platform) };
  const levels = (ordered: boolean): string =>
    Array.from({ length: 9 }, (_, lvl) => {
      const indent = 720 + lvl * 360;
      const fmt = ordered ? "decimal" : "bullet";
      const text = ordered ? `%${lvl + 1}.` : (bulletMarks[lvl % bulletMarks.length] ?? "•");
      const suff = ordered ? '<w:suff w:val="space"/>' : "";
      const color = markerColor === undefined ? "" : `<w:color w:val="${markerColor}"/>`;
      const fonts = ordered ? wFonts(listFont) : wFonts(bulletFont);
      return `<w:lvl w:ilvl="${lvl}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/>${suff}<w:lvlText w:val="${text}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${indent}" w:hanging="360"/></w:pPr><w:rPr>${fonts}${color}</w:rPr></w:lvl>`;
    }).join("");
  return `${XML_DECL}<w:numbering xmlns:w="${W_NS}"><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${levels(false)}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>${levels(true)}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>`;
}

function docxStyles(theme: DocxTheme): string {
  const normalRPr = rPrXml(theme.paragraph.run);
  const normalLine = lineTwips(theme.paragraph);
  const normalSpacing = `<w:spacing w:before="0" w:after="${theme.paragraph.spaceAfterTwips}" w:line="${normalLine}" w:lineRule="atLeast"/>`;
  const headings = ([1, 2, 3, 4, 5, 6] as const).map((level) => headingStyleXml(level, theme)).join("");
  return `${XML_DECL}<w:styles xmlns:w="${W_NS}"><w:docDefaults><w:rPrDefault><w:rPr>${normalRPr}<w:lang w:val="en-US" w:eastAsia="zh-CN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr>${normalSpacing}</w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr>${normalSpacing}</w:pPr><w:rPr>${normalRPr}</w:rPr></w:style>${headings}</w:styles>`;
}

/** 表格：列宽按正文宽度均分；边框/底纹/内边距/对齐/斑马纹全部来自主题。 */
function tableXml(
  block: Extract<DocBlock, { kind: "table" }>,
  theme: DocxTheme,
  links: LinkRegistry,
  headerImages: readonly (DocxImageRef | undefined)[] = [],
  rowImages: readonly (readonly (DocxImageRef | undefined)[])[] = [],
  platform?: string
): string {
  const t = theme.table;
  let cols = block.header.length;
  for (const row of block.rows) cols = Math.max(cols, row.length);
  if (cols === 0) return "";
  const width = Math.floor(theme.contentWidthTwips / cols);
  const grid = `<w:tblGrid>${`<w:gridCol w:w="${width}"/>`.repeat(cols)}</w:tblGrid>`;
  const edge = (
    name: "top" | "left" | "bottom" | "right" | "insideH" | "insideV",
    border: DocxBorder | undefined
  ): string =>
    border === undefined
      ? `<w:${name} w:val="none" w:sz="0" w:space="0" w:color="auto"/>`
      : `<w:${name} w:val="single" w:sz="${border.size}" w:space="${border.space ?? 0}" w:color="${border.color}"/>`;
  // 竖线取 td 的左右边框（网格类主题的 `td { border: … }` 简写会展开到四边）；
  // 横线风格主题（BASE_CSS 只有 td border-bottom）取不到 → 竖线保持 none。
  const vertical = t.cellBorderLeft ?? t.cellBorderRight;
  const tblBorders =
    `<w:tblBorders>${edge("top", t.borderTop)}${edge("left", t.borderLeft ?? vertical)}${edge("bottom", t.borderBottom)}` +
    `${edge("right", t.borderRight ?? vertical)}${edge("insideH", t.cellBorderBottom)}${edge("insideV", vertical)}</w:tblBorders>`;
  const tblPr =
    `<w:tblPr><w:tblW w:w="${theme.contentWidthTwips}" w:type="dxa"/>${tblBorders}` +
    `<w:tblLayout w:type="fixed"/>` +
    `<w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr>`;
  const paddingXml = (pad: DocxPadding): string =>
    `<w:tcMar><w:top w:w="${pad.top}" w:type="dxa"/><w:left w:w="${pad.left}" w:type="dxa"/>` +
    `<w:bottom w:w="${pad.bottom}" w:type="dxa"/><w:right w:w="${pad.right}" w:type="dxa"/></w:tcMar>`;
  const alignOf = (column: number, fallback: DocxAlign): DocxAlign => {
    const raw = block.aligns?.[column];
    return raw === "center" || raw === "right" || raw === "left" ? raw : fallback;
  };
  const cell = (
    text: string,
    column: number,
    isHeader: boolean,
    image: DocxImageRef | undefined,
    even: boolean
  ): string => {
    const style = isHeader ? t.header : t.cell;
    const fill = isHeader ? t.headerFill : even && t.evenRowFill !== undefined ? t.evenRowFill : t.cellFill;
    // CT_TcPr 顺序：tcW → tcBorders → shd → tcMar → vAlign。
    const tcPrParts = [`<w:tcW w:w="${width}" w:type="dxa"/>`];
    if (isHeader && t.headerBorderBottom !== undefined) {
      const hb = t.headerBorderBottom;
      tcPrParts.push(
        `<w:tcBorders><w:bottom w:val="single" w:sz="${hb.size}" w:space="${hb.space ?? 0}" w:color="${hb.color}"/></w:tcBorders>`
      );
    }
    if (fill !== undefined) tcPrParts.push(`<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>`);
    tcPrParts.push(paddingXml(isHeader ? t.headerPadding : t.cellPadding));
    tcPrParts.push(`<w:vAlign w:val="${style.verticalAlign ?? "top"}"/>`);
    const inner =
      image !== undefined
        ? docxImageParagraph(image)
        : wParagraph(
            runsXml(inlineRuns(text, style.run, theme), links, undefined, platform),
            pPrXml({ ...style, align: alignOf(column, style.align) })
          );
    return `<w:tc><w:tcPr>${tcPrParts.join("")}</w:tcPr>${inner}</w:tc>`;
  };
  const row = (
    cells: readonly string[],
    isHeader: boolean,
    images: readonly (DocxImageRef | undefined)[],
    even: boolean
  ): string =>
    `<w:tr>${isHeader ? "<w:trPr><w:tblHeader/></w:trPr>" : ""}${cells
      .map((text, i) => cell(text, i, isHeader, images[i], even))
      .join("")}</w:tr>`;
  const headerRow = block.header.length === 0 ? "" : row(block.header, true, headerImages, false);
  const bodyRows = block.rows
    .map((cells, rowIndex) => {
      const padded = Array.from({ length: cols }, (_, i) => cells[i] ?? "");
      return row(padded, false, rowImages[rowIndex] ?? [], rowIndex % 2 === 1);
    })
    .join("");
  return `<w:tbl>${tblPr}${grid}${headerRow}${bodyRows}</w:tbl>`;
}

function docxDocument(
  blocks: readonly DocBlock[],
  images: ReadonlyMap<DocBlock, DocxImageRef>,
  tables: ReadonlyMap<DocBlock, { header: (DocxImageRef | undefined)[]; rows: (DocxImageRef | undefined)[][] }>,
  theme: DocxTheme,
  /** 超链接关系的起始 rId 编号（排在 styles/numbering/settings/图片之后）。 */
  linkStartIndex: number,
  mediaByImage: ReadonlyMap<DocxInlineImage, MediaRef>,
  platform?: string
): { xml: string; links: LinkRegistry } {
  const links = createLinkRegistry(linkStartIndex);
  const pageBox = pageImageBoxEmu(theme);
  const inlineImageRun = (item: DocxTextRun): string => {
    if (item.image === undefined) return runXml(item.text, item.run, platform);
    const media = mediaByImage.get(item.image);
    if (media === undefined) return runXml(item.text || "[image]", item.run, platform);
    const { cx, cy } = imageExtent(item.image.width, item.image.height, pageBox.maxWidth, pageBox.maxHeight, {
      widthPx: item.widthPx,
      heightPx: item.heightPx,
    });
    return `<w:r><w:rPr>${rPrXml(item.run)}</w:rPr>${drawingXml(media, cx, cy)}</w:r>`;
  };
  const body: string[] = [];
  let lastWasTable = false;
  let pushedAny = false;
  for (const block of blocks) {
    const topFlush = !pushedAny;
    const beforeLen = body.length;
    if (block.kind !== "table") lastWasTable = false;
    switch (block.kind) {
      case "heading": {
        const level = Math.min(Math.max(block.level, 1), 6) as 1 | 2 | 3 | 4 | 5 | 6;
        const baseStyle = theme.headings[level];
        const style = topFlush ? { ...baseStyle, spaceBeforeTwips: 0 } : baseStyle;
        const resolveImg = block.images ? (src: string) => block.images![src] : undefined;
        const runs = inlineRuns(block.text, style.run, theme, resolveImg);
        body.push(
          wParagraph(
            runsXml(runs, links, inlineImageRun, platform),
            pPrXml(style, { pStyle: `Heading${level}`, keepNext: true, keepLines: true, outlineLvl: level - 1 })
          )
        );
        break;
      }
      case "paragraph": {
        if (block.text.trim() === "") break;
        const style = topFlush ? { ...theme.paragraph, spaceBeforeTwips: 0 } : theme.paragraph;
        const resolveImg = block.images ? (src: string) => block.images![src] : undefined;
        body.push(
          wParagraph(
            runsXml(inlineRuns(block.text, theme.paragraph.run, theme, resolveImg), links, inlineImageRun, platform),
            pPrXml(style)
          )
        );
        break;
      }
      case "list": {
        const numId = block.ordered ? 2 : 1;
        const hanging = Math.min(360, Math.max(120, Math.round(theme.listIndentTwips / 2)));
        for (const [index, item] of block.items.entries()) {
          if (item.trim() === "") continue;
          const numPr = `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${numId}"/></w:numPr>`;
          const ind = `w:left="${theme.listIndentTwips}" w:hanging="${hanging}"`;
          // 任务列表：勾选态以 ☑/☐ 前缀保留（PDF 侧是真实复选框）。
          const check = block.checked?.[index];
          const text = check === true ? `☑ ${item}` : check === false ? `☐ ${item}` : item;
          body.push(
            wParagraph(runsXml(inlineRuns(text, theme.listItem.run, theme), links, undefined, platform), pPrXml(theme.listItem, { numPr, ind }))
          );
        }
        break;
      }
      case "code": {
        const style = topFlush ? { ...theme.codeBlock, spaceBeforeTwips: 0 } : theme.codeBlock;
        body.push(wParagraph(runXml(block.text, theme.codeBlock.run, platform), pPrXml(style)));
        break;
      }
      case "quote": {
        if (block.text.trim() === "") break;
        const style = topFlush ? { ...theme.quote, spaceBeforeTwips: 0 } : theme.quote;
        body.push(wParagraph(runsXml(inlineRuns(block.text, theme.quote.run, theme), links, undefined, platform), pPrXml(style)));
        break;
      }
      case "table": {
        const refs = tables.get(block);
        const table = tableXml(block, theme, links, refs?.header, refs?.rows, platform);
        if (table !== "") {
          body.push(table);
          lastWasTable = true;
        }
        break;
      }
      case "divider": {
        const d = theme.divider;
        body.push(
          `<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="${d.size}" w:space="1" w:color="${d.color}"/></w:pBdr>` +
            `<w:spacing w:before="${d.beforeTwips}" w:after="${d.afterTwips}" w:line="240" w:lineRule="auto"/></w:pPr></w:p>`
        );
        break;
      }
      case "image": {
        const ref = images.get(block);
        if (ref !== undefined) body.push(docxImageParagraph(ref));
        else {
          const text = block.alt !== undefined && block.alt !== "" ? `[${block.alt}]` : "[image]";
          body.push(wParagraph(runXml(text, theme.paragraph.run, platform), pPrXml(theme.paragraph)));
        }
        break;
      }
    }
    if (body.length > beforeLen) pushedAny = true;
  }
  if (lastWasTable) body.push("<w:p/>"); // Word 不希望 body 直接以表格收尾
  const background =
    theme.pageBackground === undefined ? "" : `<w:background w:color="${theme.pageBackground}"/>`;
  const sectPr =
    `<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>` +
    `<w:pgMar w:top="${theme.page.topTwips}" w:right="${theme.page.rightTwips}" w:bottom="${theme.page.bottomTwips}" w:left="${theme.page.leftTwips}" w:header="720" w:footer="720" w:gutter="0"/>` +
    `<w:cols w:space="720"/><w:docGrid w:linePitch="312"/></w:sectPr>`;
  // ECMA-376 CT_Document：w:background 是 w:document 的子元素，位于 w:body 之前。
  const xml = `${XML_DECL}<w:document xmlns:w="${W_NS}" xmlns:r="${R_NS}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="${A_NS}" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">${background}<w:body>${body.join("")}${sectPr}</w:body></w:document>`;
  return { xml, links };
}

function coreXml(title: string): string {
  return `${XML_DECL}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(title)}</dc:title><dc:creator>ColaMD</dc:creator><cp:lastModifiedBy>ColaMD</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">2024-01-01T00:00:00Z</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">2024-01-01T00:00:00Z</dcterms:modified></cp:coreProperties>`;
}

function appXml(kind: "docx" | "pptx", slides = 0): string {
  const extra = kind === "pptx" ? `<PresentationFormat>Widescreen</PresentationFormat><Slides>${slides}</Slides><Notes>0</Notes><HiddenSlides>0</HiddenSlides><MMClips>0</MMClips>` : "";
  return `${XML_DECL}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>ColaMD</Application>${extra}<DocSecurity>0</DocSecurity><ScaleCrop>false</ScaleCrop><Company></Company><LinksUpToDate>false</LinksUpToDate><SharedDoc>false</SharedDoc><HyperlinksChanged>false</HyperlinksChanged><AppVersion>16.0000</AppVersion></Properties>`;
}

/**
 * 生成一份 Word 文档。
 *
 * 样式来自 `docx-theme.ts` 解析出的 DocxTheme（与 PDF 同源：主题 CSS +
 * BASE_CSS 的层叠结果）；Heading1-6 保留内置样式名供导航窗格/目录使用，
 * 列表依赖 numbering.xml 里的 numId 1（圆点）与 2（十进制），表格边框与
 * 底纹内联在 tblPr/tcPr，不依赖 TableGrid 样式。
 */
export function buildDocx(input: { blocks: DocBlock[]; meta?: OfficeMeta; theme?: DocxTheme; platform?: string }): Uint8Array {
  const meta = input.meta ?? {};
  const title = meta.title ?? "ColaMD Document";
  const platform = input.platform ?? process.platform;
  // meta.fontBody / fontMono 显式覆盖优先于主题解析结果；不修改缓存的默认 theme。
  const theme = overrideDocxThemeFonts(
    input.theme ?? defaultDocxTheme(platform),
    {
      fontBody: meta.fontBody,
      fontMono: meta.fontMono,
    },
    { platform }
  );

  const refs = new Map<DocBlock, DocxImageRef>();
  const tableRefs = new Map<DocBlock, { header: (DocxImageRef | undefined)[]; rows: (DocxImageRef | undefined)[][] }>();
  const media: Array<readonly [string, Uint8Array]> = [];
  const imageRels: string[] = [];
  const mimeByExt = new Map<string, string>();
  const mediaByImage = new Map<DocxInlineImage, MediaRef>();
  const pageBox = pageImageBoxEmu(theme);
  let seq = 0;
  // 按对象引用幂等注册媒体关系，保证同一张图多处引用共享 rId 且 rId 排在超链接之前。
  const registerMedia = (image: OfficeImage): MediaRef => {
    const existing = mediaByImage.get(image);
    if (existing !== undefined) return existing;
    seq += 1;
    const target = `media/image${seq}.${image.ext}`;
    const rid = `rId${seq + 4}`; // rId1 styles / rId2 numbering / rId3 settings / rId4 fontTable
    const mediaRef: MediaRef = { rid, name: `image${seq}.${image.ext}`, id: seq };
    mediaByImage.set(image, mediaRef);
    media.push([`word/${target}`, image.data]);
    imageRels.push(`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${target}"/>`);
    mimeByExt.set(image.ext, image.mime);
    return mediaRef;
  };
  const addImage = (image: OfficeImage, maxWidth: number, maxHeight = pageBox.maxHeight): DocxImageRef => {
    const m = registerMedia(image);
    const { cx, cy } = imageExtent(image.width, image.height, maxWidth, maxHeight, {
      widthPx: image.widthPx,
      heightPx: image.heightPx,
    });
    return { ...m, target: `media/${m.name}`, cx, cy };
  };
  for (const block of input.blocks) {
    if (block.kind === "image") {
      refs.set(block, addImage(block, pageBox.maxWidth, pageBox.maxHeight));
    } else if ((block.kind === "paragraph" || block.kind === "heading") && block.images !== undefined) {
      for (const image of Object.values(block.images)) registerMedia(image);
    } else if (block.kind === "table" && (block.headerImages !== undefined || block.rowImages !== undefined)) {
      const cols = Math.max(block.header.length, ...block.rows.map((row) => row.length), 1);
      const colTwips = Math.floor(theme.contentWidthTwips / cols);
      // 图片按均分列宽再扣掉单元格左右内边距与安全余量（1 twip = 635 EMU，1px = 9525 EMU）。
      const maxWidthFor = (pad: DocxPadding): number =>
        Math.max(228_600, colTwips * 635 - (pad.left + pad.right) * 635 - 8 * 9525);
      const headerMaxWidth = maxWidthFor(theme.table.headerPadding);
      const cellMaxWidth = maxWidthFor(theme.table.cellPadding);
      tableRefs.set(block, {
        header: (block.headerImages ?? []).map((image) =>
          image === undefined ? undefined : addImage(image, headerMaxWidth, pageBox.maxHeight)
        ),
        rows: (block.rowImages ?? []).map((row) =>
          row.map((image) => (image === undefined ? undefined : addImage(image, cellMaxWidth, pageBox.maxHeight)))
        ),
      });
    }
  }
  const imageDefaults = [...mimeByExt].map(([ext, mime]) => `<Default Extension="${ext}" ContentType="${mime}"/>`).join("");

  const contentTypes = `${XML_DECL}<Types xmlns="${CT_NS}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${imageDefaults}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`;
  const rootRels = `${XML_DECL}<Relationships xmlns="${PKG_REL_NS}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`;
  const doc = docxDocument(input.blocks, refs, tableRefs, theme, seq + 5, mediaByImage, platform);
  // 行内链接的关系注册：Target 是外部 URL，必须带 TargetMode="External"。
  const linkRels = doc.links
    .entries()
    .map(
      ([href, rid]) =>
        `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${esc(href)}" TargetMode="External"/>`
    )
    .join("");
  const documentRels = `${XML_DECL}<Relationships xmlns="${PKG_REL_NS}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable" Target="fontTable.xml"/>${imageRels.join("")}${linkRels}</Relationships>`;
  return pack([
    ["[Content_Types].xml", contentTypes],
    ["_rels/.rels", rootRels],
    ["docProps/core.xml", coreXml(title)],
    ["docProps/app.xml", appXml("docx")],
    ["word/document.xml", doc.xml],
    ["word/_rels/document.xml.rels", documentRels],
    ["word/styles.xml", docxStyles(theme)],
    ["word/numbering.xml", numberingXml(theme.listMarkerColor, theme.listItem.run.font, platform)],
    ["word/fontTable.xml", fontTableXml(theme, platform)],
    // displayBackgroundShape：深色主题的 w:background 才会在 Word 里显示。
    ["word/settings.xml", `${XML_DECL}<w:settings xmlns:w="${W_NS}"><w:displayBackgroundShape/></w:settings>`],
    ...media,
  ]);
}

// ---------------------------------------------------------------------------
// pptx
// ---------------------------------------------------------------------------

interface Box {
  x: number;
  y: number;
  cx: number;
  cy: number;
}

/** 16:9 版式坐标（EMU）：标题、正文、底部代码框。 */
const TITLE_BOX: Box = { x: 838200, y: 457200, cx: 10515600, cy: 914400 };
const KICKER_BOX: Box = { x: 838200, y: 274320, cx: 10515600, cy: 274320 };
const BODY_BOX: Box = { x: 838200, y: 1600200, cx: 10515600, cy: 4572000 };
const CODE_BOX: Box = { x: 838200, y: 5486400, cx: 10515600, cy: 1005840 };
/** 纯图页占满标题以下；图文同页时图片占上方约三分之二，下方留给说明文字/代码。 */
const IMAGE_BOX_FULL: Box = { x: 838200, y: 1500000, cx: 10515600, cy: 4700000 };
const IMAGE_BOX_TEXT: Box = { x: 838200, y: 1500000, cx: 10515600, cy: 3000000 };
const CAPTION_BOX: Box = { x: 838200, y: 4550000, cx: 10515600, cy: 800000 };

interface PptxImageRef {
  rid: string;
  name: string;
  width: number;
  height: number;
}

/** 等比放进盒子并居中。 */
function fitImage(width: number, height: number, area: Box): Box {
  const scale = Math.min(area.cx / Math.max(1, width), area.cy / Math.max(1, height));
  const cx = Math.max(1, Math.round(width * scale));
  const cy = Math.max(1, Math.round(height * scale));
  return { x: area.x + Math.round((area.cx - cx) / 2), y: area.y + Math.round((area.cy - cy) / 2), cx, cy };
}

/** 一张图片（p:pic），`r:embed` 指向本页 rels 里的媒体关系。 */
function pictureXml(id: number, image: PptxImageRef, box: Box): string {
  const name = esc(image.name);
  return `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="${name}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${image.rid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${box.x}" y="${box.y}"/><a:ext cx="${box.cx}" cy="${box.cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
}

interface RunStyle {
  size: number;
  color: string;
  fontFace: string;
  bold?: boolean;
}

/** DrawingML run：始终带 latin/ea/cs 字体，避免回退到主题字体。 */
function aRun(text: string, style: RunStyle): string {
  const bold = style.bold === true ? ' b="1"' : "";
  return `<a:r><a:rPr lang="zh-CN" altLang="en-US" sz="${style.size}"${bold} dirty="0"><a:solidFill><a:srgbClr val="${style.color}"/></a:solidFill><a:latin typeface="${esc(style.fontFace)}"/><a:ea typeface="${esc(style.fontFace)}"/><a:cs typeface="${esc(style.fontFace)}"/></a:rPr><a:t>${esc(text)}</a:t></a:r>`;
}

/** 一个 a:p；multiline 文本按 `a:br` 拆行，bullet 时加项目符号。 */
function aParagraph(text: string, style: RunStyle, bullet = false): string {
  const pPr = bullet
    ? '<a:pPr marL="285750" indent="-285750"><a:lnSpc><a:spcPct val="125000"/></a:lnSpc><a:spcBef><a:spcPts val="600"/></a:spcBef><a:buFont typeface="Arial"/><a:buChar char="•"/></a:pPr>'
    : '<a:pPr><a:lnSpc><a:spcPct val="125000"/></a:lnSpc><a:spcBef><a:spcPts val="600"/></a:spcBef></a:pPr>';
  const runs = text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line, i) => `${i > 0 ? "<a:br/>" : ""}${aRun(line, style)}`)
    .join("");
  return `<a:p>${pPr}${runs}</a:p>`;
}

/** 一个显式文本框（txBox），可选纯色底。 */
function textBox(id: number, name: string, box: Box, paragraphs: string, fill?: string): string {
  const fillXml = fill === undefined ? "<a:noFill/>" : `<a:solidFill><a:srgbClr val="${fill}"/></a:solidFill>`;
  const lineXml = fill === undefined ? "" : '<a:ln w="12700"><a:noFill/></a:ln>';
  const inset = fill === undefined ? 91440 : 137160;
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${esc(name)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${box.x}" y="${box.y}"/><a:ext cx="${box.cx}" cy="${box.cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${fillXml}${lineXml}</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="${inset}" tIns="${inset}" rIns="${inset}" bIns="${inset}" anchor="t"/><a:lstStyle/>${paragraphs}</p:txBody></p:sp>`;
}

const EMPTY_TREE = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

/** 主题：色板以 accent 为 accent1，major/minor 字体都取 fontBody。 */
function themeXml(accent: string, bodyFont: string): string {
  const solid = (val: string): string => `<a:solidFill><a:srgbClr val="${val}"/></a:solidFill>`;
  const scheme = (val: string): string => `<a:solidFill><a:schemeClr val="${val}"/></a:solidFill>`;
  return `${XML_DECL}<a:theme xmlns:a="${A_NS}" name="ColaMD"><a:themeElements><a:clrScheme name="ColaMD"><a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1><a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1><a:dk2>${solid("1F1F1F")}</a:dk2><a:lt2>${solid("F5F3EF")}</a:lt2><a:accent1>${solid(accent)}</a:accent1><a:accent2>${solid("2F5D62")}</a:accent2><a:accent3>${solid("8C6A3F")}</a:accent3><a:accent4>${solid("3F6C8C")}</a:accent4><a:accent5>${solid("6C3F8C")}</a:accent5><a:accent6>${solid("3F8C5A")}</a:accent6><a:hlink>${solid("1F5C99")}</a:hlink><a:folHlink>${solid("7A3F8C")}</a:folHlink></a:clrScheme><a:fontScheme name="ColaMD"><a:majorFont><a:latin typeface="${esc(bodyFont)}"/><a:ea typeface="${esc(bodyFont)}"/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="${esc(bodyFont)}"/><a:ea typeface="${esc(bodyFont)}"/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="ColaMD"><a:fillStyleLst>${scheme("phClr")}<a:solidFill><a:schemeClr val="phClr"><a:tint val="50000"/></a:schemeClr></a:solidFill><a:solidFill><a:schemeClr val="phClr"><a:shade val="80000"/></a:schemeClr></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525" cap="flat" cmpd="sng" algn="ctr">${scheme("phClr")}<a:prstDash val="solid"/><a:miter lim="800000"/></a:ln><a:ln w="19050" cap="flat" cmpd="sng" algn="ctr">${scheme("phClr")}<a:prstDash val="solid"/><a:miter lim="800000"/></a:ln><a:ln w="28575" cap="flat" cmpd="sng" algn="ctr">${scheme("phClr")}<a:prstDash val="solid"/><a:miter lim="800000"/></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst>${scheme("phClr")}<a:solidFill><a:schemeClr val="phClr"><a:tint val="95000"/></a:schemeClr></a:solidFill><a:solidFill><a:schemeClr val="phClr"><a:shade val="90000"/></a:schemeClr></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`;
}

function slideMasterXml(): string {
  return `${XML_DECL}<p:sldMaster xmlns:a="${A_NS}" xmlns:r="${R_NS}" xmlns:p="${P_NS}"><p:cSld><p:bg><p:bgPr><a:solidFill><a:schemeClr val="bg1"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>${EMPTY_TREE}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr><a:defRPr sz="3200" b="1"/></a:lvl1pPr></p:titleStyle><p:bodyStyle><a:lvl1pPr><a:defRPr sz="1800"/></a:lvl1pPr></p:bodyStyle><p:otherStyle><a:lvl1pPr><a:defRPr sz="1800"/></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>`;
}

function slideLayoutXml(): string {
  return `${XML_DECL}<p:sldLayout xmlns:a="${A_NS}" xmlns:r="${R_NS}" xmlns:p="${P_NS}" type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>${EMPTY_TREE}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
}

/** 一页幻灯片：标题 + 正文（段落/项目符号）+ 可选底部代码框。 */
function slideXml(
  slide: { kicker?: string; title?: string; paragraphs?: string[]; bullets?: string[]; code?: string },
  meta: { accent: string; bodyFont: string; monoFont: string; ink: string },
  images: PptxImageRef[] = [],
): string {
  const shapes: string[] = [];
  let id = 2;
  if (slide.kicker !== undefined && slide.kicker !== "") {
    shapes.push(textBox(id++, "Kicker", KICKER_BOX, `<a:p>${aRun(slide.kicker.toUpperCase(), { size: 1200, bold: false, color: meta.accent, fontFace: meta.monoFont })}</a:p>`));
  }
  if (slide.title !== undefined && slide.title !== "") {
    shapes.push(textBox(id++, "Title", TITLE_BOX, `<a:p>${aRun(slide.title, { size: 3200, bold: true, color: meta.accent, fontFace: meta.bodyFont })}</a:p>`));
  }
  const hasText = (slide.paragraphs?.length ?? 0) + (slide.bullets?.length ?? 0) > 0;
  const hasCode = slide.code !== undefined && slide.code !== "";
  if (images.length > 0) {
    const area = hasText || hasCode ? IMAGE_BOX_TEXT : IMAGE_BOX_FULL;
    const slotHeight = Math.max(1, Math.floor(area.cy / images.length));
    images.forEach((image, index) => {
      const slot = { x: area.x, y: area.y + index * slotHeight, cx: area.cx, cy: slotHeight };
      shapes.push(pictureXml(id++, image, fitImage(image.width, image.height, slot)));
    });
    if (hasText) {
      const caption: string[] = [];
      for (const text of slide.paragraphs ?? []) caption.push(aParagraph(text, { size: 1400, color: meta.ink, fontFace: meta.bodyFont }));
      for (const text of slide.bullets ?? []) caption.push(aParagraph(text, { size: 1200, color: meta.ink, fontFace: meta.bodyFont }, true));
      shapes.push(textBox(id++, "Caption", CAPTION_BOX, caption.join("")));
    }
  } else {
    const bodyParts: string[] = [];
    for (const text of slide.paragraphs ?? []) {
      bodyParts.push(aParagraph(text, { size: 1800, color: meta.ink, fontFace: meta.bodyFont }));
    }
    for (const text of slide.bullets ?? []) {
      bodyParts.push(aParagraph(text, { size: 1600, color: meta.ink, fontFace: meta.bodyFont }, true));
    }
    if (bodyParts.length > 0) shapes.push(textBox(id++, "Body", BODY_BOX, bodyParts.join("")));
  }
  if (hasCode) {
    const codeParts = slide.code!
      .replace(/\r\n?/g, "\n")
      .replace(/\t/g, "    ")
      .split("\n")
      .map((line) => `<a:p><a:pPr><a:lnSpc><a:spcPct val="100000"/></a:lnSpc></a:pPr>${aRun(line, { size: 1200, color: "FFFFFF", fontFace: meta.monoFont })}</a:p>`);
    shapes.push(textBox(id++, "Code", CODE_BOX, codeParts.join(""), "1F1F1F"));
  }
  return `${XML_DECL}<p:sld xmlns:a="${A_NS}" xmlns:r="${R_NS}" xmlns:p="${P_NS}"><p:cSld><p:spTree>${EMPTY_TREE}${shapes.join("")}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
}

/**
 * 生成一份 PowerPoint 演示文稿。
 *
 * 包内只有 1 个 slideMaster、1 个 blank slideLayout 和 1 份 theme；每页的
 * 内容都是显式文本框，因此不依赖占位符继承。`widthEmu` / `heightEmu`
 * 只改 `p:sldSz`，文本框坐标仍按默认 16:9 版式计算。
 */
export function buildPptx(input: {
  slides: { kicker?: string; title?: string; paragraphs?: string[]; bullets?: string[]; code?: string; images?: OfficeImage[] }[];
  meta?: OfficeMeta & { widthEmu?: number; heightEmu?: number };
}): Uint8Array {
  const meta = input.meta ?? {};
  const accent = hex(meta.accent, DEFAULT_ACCENT);
  const bodyFont = font(meta.fontBody, DEFAULT_FONT_BODY);
  const monoFont = font(meta.fontMono, DEFAULT_FONT_MONO);
  const title = meta.title ?? "ColaMD Presentation";
  const width = meta.widthEmu !== undefined && meta.widthEmu > 0 ? Math.round(meta.widthEmu) : 12192000;
  const height = meta.heightEmu !== undefined && meta.heightEmu > 0 ? Math.round(meta.heightEmu) : 6858000;
  const slides = input.slides.length > 0 ? input.slides : [{}];
  const ink = "262626";

  // 图片先统一编号：媒体文件全局唯一，每页 rels 从 rId2 起指向本页图片。
  const media: Array<readonly [string, Uint8Array]> = [];
  const mimeByExt = new Map<string, string>();
  const slideImages: PptxImageRef[][] = [];
  let mediaSeq = 0;
  for (const slide of slides) {
    const refs = (slide.images ?? []).map((image, index) => {
      mediaSeq += 1;
      const name = `image${mediaSeq}.${image.ext}`;
      media.push([`ppt/media/${name}`, image.data]);
      mimeByExt.set(image.ext, image.mime);
      return { rid: `rId${index + 2}`, name, width: image.width, height: image.height };
    });
    slideImages.push(refs);
  }
  const imageDefaults = [...mimeByExt].map(([ext, mime]) => `<Default Extension="${ext}" ContentType="${mime}"/>`).join("");

  const masterRels = `${XML_DECL}<Relationships xmlns="${PKG_REL_NS}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>`;
  const layoutRels = `${XML_DECL}<Relationships xmlns="${PKG_REL_NS}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>`;

  const presentationRels = `${XML_DECL}<Relationships xmlns="${PKG_REL_NS}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>${slides.map((_, i) => `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`).join("")}<Relationship Id="rId${slides.length + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/presProps" Target="presProps.xml"/></Relationships>`;

  const slideIds = slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join("");
  const presentation = `${XML_DECL}<p:presentation xmlns:a="${A_NS}" xmlns:r="${R_NS}" xmlns:p="${P_NS}" saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slideIds}</p:sldIdLst><p:sldSz cx="${width}" cy="${height}" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle><a:lvl1pPr><a:defRPr sz="1800"/></a:lvl1pPr></p:defaultTextStyle></p:presentation>`;

  const slideOverrides = slides.map((_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join("");
  const contentTypes = `${XML_DECL}<Types xmlns="${CT_NS}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${imageDefaults}<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/>${slideOverrides}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`;
  const rootRels = `${XML_DECL}<Relationships xmlns="${PKG_REL_NS}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`;

  const files: Array<readonly [string, string | Uint8Array]> = [
    ["[Content_Types].xml", contentTypes],
    ["_rels/.rels", rootRels],
    ["docProps/core.xml", coreXml(title)],
    ["docProps/app.xml", appXml("pptx", slides.length)],
    ["ppt/presentation.xml", presentation],
    ["ppt/_rels/presentation.xml.rels", presentationRels],
    ["ppt/presProps.xml", `${XML_DECL}<p:presentationPr xmlns:a="${A_NS}" xmlns:r="${R_NS}" xmlns:p="${P_NS}"/>`],
    ["ppt/slideMasters/slideMaster1.xml", slideMasterXml()],
    ["ppt/slideMasters/_rels/slideMaster1.xml.rels", masterRels],
    ["ppt/slideLayouts/slideLayout1.xml", slideLayoutXml()],
    ["ppt/slideLayouts/_rels/slideLayout1.xml.rels", layoutRels],
    ["ppt/theme/theme1.xml", themeXml(accent, bodyFont)],
  ];
  slides.forEach((slide, i) => {
    const images = slideImages[i] ?? [];
    const rels = `${XML_DECL}<Relationships xmlns="${PKG_REL_NS}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>${images.map((image) => `<Relationship Id="${image.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${image.name}"/>`).join("")}</Relationships>`;
    files.push([`ppt/slides/slide${i + 1}.xml`, slideXml(slide, { accent, bodyFont, monoFont, ink }, images)]);
    files.push([`ppt/slides/_rels/slide${i + 1}.xml.rels`, rels]);
  });
  return pack([...files, ...media]);
}
