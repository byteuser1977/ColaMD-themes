/**
 * Tagged PDF（PDF/UA 可访问性）支持。
 *
 * Chromium 的 printToPDF 在 `tagged: true` 时会按导出 DOM 的语义生成结构树
 * （/StructTreeRoot、/MarkInfo、/ParentTree，H1–H6 / P / L / Table / Link …），
 * 这里在 PDF 产出后再用 pdf-lib 做规范化与兜底：
 *
 * - 补全 /MarkInfo <</Marked true>>、/Lang、/ViewerPreferences /DisplayDocTitle；
 * - 宿主 Chromium 不支持 tagged 输出（缺少 /StructTreeRoot）时，按 Markdown 结构
 *   用 pdf-lib 注入一棵最小结构树（标题层级 / 段落 / 列表 / 表格 / 链接）；
 * - 提供 `inspectPdfStructure` 供 pdf-check 的 PDF-07 规则复用。
 */
import {
  PDFArray,
  PDFBool,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRef,
  PDFString,
  type PDFContext,
  type PDFObject,
} from "pdf-lib";

/** Markdown 结构提示（仅在原生结构树缺失时用于注入兜底结构树）。 */
export type MarkdownStructureKind = "heading" | "paragraph" | "list" | "table" | "link";

export interface MarkdownStructureNode {
  kind: MarkdownStructureKind;
  /** heading 专用：1–6 */
  level?: number;
}

/** PDF 结构树探测结果（pdf-check PDF-07 的数据来源）。 */
export interface PdfStructureInfo {
  /** /MarkInfo Marked=true、/StructTreeRoot 存在且至少有一个结构元素 */
  tagged: boolean;
  hasMarkInfo: boolean;
  marked: boolean;
  hasStructTreeRoot: boolean;
  structElementCount: number;
  /** 按文档顺序遍历结构树得到的标题层级序列（H1 → 1 …） */
  headingLevels: number[];
  lang?: string;
}

export interface FinalizeTaggedOptions {
  /** 源 Markdown：原生结构树缺失时作为兜底结构树来源，并用于推断 /Lang */
  markdown?: string;
  /** 显式 /Lang（BCP-47）；省略时按内容含 CJK 推断为 zh-CN */
  lang?: string;
  /** 文档标题（保留参数：/DisplayDocTitle 使用 PDF 元数据里的标题） */
  title?: string;
}

export interface FinalizeTaggedResult {
  buffer: Buffer;
  structure: PdfStructureInfo;
  /** 是否由 pdf-lib 注入了兜底结构树（原生 tagged 输出缺失时） */
  injectedStructure: boolean;
}

const CJK_RE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;

/** 扫描 Markdown 的块级结构（忽略代码围栏、HTML 注释与 frontmatter）。 */
export function collectMarkdownStructure(markdown: string): MarkdownStructureNode[] {
  const nodes: MarkdownStructureNode[] = [];
  const cleaned = markdown
    .replace(/^\uFEFF/, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
  const lines = cleaned.split(/\r?\n/);
  let fence: string | null = null;
  let inTable = false;
  let inList = false;
  let paragraphOpen = false;

  const addLinks = (line: string): void => {
    for (const match of line.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      if (match[0].trim() !== "") nodes.push({ kind: "link" });
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const fenceMatch = /^(`{3,}|~{3,})/.exec(line);
    if (fenceMatch !== null) {
      const marker = fenceMatch[1];
      if (fence === null) fence = marker;
      else if (marker[0] === fence[0] && marker.length >= fence.length) fence = null;
      paragraphOpen = false;
      inTable = false;
      inList = false;
      continue;
    }
    if (fence !== null) continue;

    if (line === "") {
      paragraphOpen = false;
      inTable = false;
      inList = false;
      continue;
    }

    const heading = /^(#{1,6})\s+(.+?)\s*#*$/.exec(line);
    if (heading !== null) {
      paragraphOpen = false;
      inTable = false;
      inList = false;
      nodes.push({ kind: "heading", level: heading[1].length });
      addLinks(line);
      continue;
    }

    if (/^\|.*\|$/.test(line) || (/^\|/.test(line) && line.includes("|"))) {
      paragraphOpen = false;
      inList = false;
      if (!inTable) {
        nodes.push({ kind: "table" });
        inTable = true;
      }
      addLinks(line);
      continue;
    }
    inTable = false;

    if (/^(?:[-*+]|\d+[.)])\s+/.test(line)) {
      paragraphOpen = false;
      if (!inList) {
        nodes.push({ kind: "list" });
        inList = true;
      }
      addLinks(line);
      continue;
    }
    inList = false;

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      paragraphOpen = false;
      continue;
    }

    if (!paragraphOpen) {
      nodes.push({ kind: "paragraph" });
      paragraphOpen = true;
    }
    addLinks(line);
  }
  return nodes;
}

interface WalkState {
  count: number;
  headingLevels: number[];
}

function resolveName(ctx: PDFContext, value: PDFObject | undefined): string | undefined {
  if (value === undefined) return undefined;
  const resolved = ctx.lookup(value);
  return resolved instanceof PDFName ? resolved.decodeText() : undefined;
}

function walkStructure(ctx: PDFContext, node: PDFObject | undefined, state: WalkState, seen: Set<string>, depth: number): void {
  if (node === undefined || depth > 128) return;
  let target: PDFObject | undefined = node;
  if (target instanceof PDFRef) {
    const key = target.toString();
    if (seen.has(key)) return;
    seen.add(key);
    target = ctx.lookup(target);
  }
  if (target === undefined) return;
  if (target instanceof PDFArray) {
    for (let i = 0; i < target.size(); i++) walkStructure(ctx, target.get(i), state, seen, depth + 1);
    return;
  }
  if (target instanceof PDFDict) {
    const tag = resolveName(ctx, target.get(PDFName.of("S")));
    if (tag !== undefined) {
      state.count++;
      const heading = /^H([1-6])$/.exec(tag);
      if (heading !== null) state.headingLevels.push(Number(heading[1]));
    }
    const kids = target.get(PDFName.of("K"));
    if (kids !== undefined) walkStructure(ctx, kids, state, seen, depth + 1);
  }
}

function readCatalogStructure(doc: PDFDocument): Omit<PdfStructureInfo, "lang"> & { lang?: string } {
  const ctx = doc.context;
  const catalog = doc.catalog;
  const markInfo = catalog.lookupMaybe(PDFName.of("MarkInfo"), PDFDict);
  const marked = markInfo?.lookupMaybe(PDFName.of("Marked"), PDFBool)?.asBoolean() ?? false;
  const structTreeRoot = catalog.lookupMaybe(PDFName.of("StructTreeRoot"), PDFDict);
  const state: WalkState = { count: 0, headingLevels: [] };
  if (structTreeRoot !== undefined) {
    walkStructure(ctx, structTreeRoot.get(PDFName.of("K")), state, new Set(), 0);
  }
  let lang: string | undefined;
  const langObj = catalog.get(PDFName.of("Lang"));
  if (langObj !== undefined) {
    const resolved = ctx.lookup(langObj);
    if (resolved instanceof PDFString) lang = resolved.decodeText();
    else if (resolved) {
      const candidate = resolved as unknown as { decodeText?: () => string };
      if (typeof candidate.decodeText === "function") lang = candidate.decodeText();
    }
  }
  const hasMarkInfo = markInfo !== undefined;
  const hasStructTreeRoot = structTreeRoot !== undefined;
  return {
    tagged: hasMarkInfo && marked && hasStructTreeRoot && state.count > 0,
    hasMarkInfo,
    marked,
    hasStructTreeRoot,
    structElementCount: state.count,
    headingLevels: state.headingLevels,
    lang,
  };
}

/** 解析 PDF 的标记与结构树信息；无法解析时返回空结果（不抛错）。 */
export async function inspectPdfStructure(pdf: Buffer): Promise<PdfStructureInfo> {
  try {
    const doc = await PDFDocument.load(pdf, { updateMetadata: false, ignoreEncryption: true });
    return readCatalogStructure(doc);
  } catch {
    return {
      tagged: false,
      hasMarkInfo: false,
      marked: false,
      hasStructTreeRoot: false,
      structElementCount: 0,
      headingLevels: [],
    };
  }
}

/** 按 Markdown 结构注入最小结构树（原生 tagged 输出缺失时的兜底）。 */
function buildFallbackStructTree(doc: PDFDocument, nodes: readonly MarkdownStructureNode[]): PDFRef {
  const ctx = doc.context;
  const rootRef = ctx.nextRef();
  const documentRef = ctx.nextRef();
  const kids: PDFObject[] = [];
  for (const node of nodes) {
    const tag =
      node.kind === "heading"
        ? `H${node.level ?? 1}`
        : node.kind === "list"
          ? "L"
          : node.kind === "table"
            ? "Table"
            : node.kind === "link"
              ? "Link"
              : "P";
    const ref = ctx.nextRef();
    ctx.assign(ref, ctx.obj({ Type: "StructElem", S: tag, P: documentRef }));
    kids.push(ref);
  }
  ctx.assign(documentRef, ctx.obj({ Type: "StructElem", S: "Document", P: rootRef, K: kids }));
  ctx.assign(
    rootRef,
    ctx.obj({
      Type: "StructTreeRoot",
      K: documentRef,
      ParentTree: ctx.obj({ Nums: [] }),
      ParentTreeNextKey: 0,
    })
  );
  return rootRef;
}

/**
 * 规范化 tagged PDF：确保 /MarkInfo、/Lang、/ViewerPreferences 齐全，并在
 * 原生结构树缺失时用 pdf-lib 注入兜底结构树。返回新 buffer 与结构信息。
 */
export async function finalizeTaggedPdf(
  pdf: Buffer,
  options: FinalizeTaggedOptions = {}
): Promise<FinalizeTaggedResult> {
  const doc = await PDFDocument.load(pdf, { updateMetadata: false, ignoreEncryption: true });
  const ctx = doc.context;
  const catalog = doc.catalog;
  const before = readCatalogStructure(doc);

  let injectedStructure = false;
  if (!before.hasStructTreeRoot) {
    const nodes = collectMarkdownStructure(options.markdown ?? "");
    const rootRef = buildFallbackStructTree(doc, nodes);
    catalog.set(PDFName.of("StructTreeRoot"), rootRef);
    injectedStructure = true;
  }

  const markInfo = catalog.lookupMaybe(PDFName.of("MarkInfo"), PDFDict);
  if (markInfo !== undefined) {
    markInfo.set(PDFName.of("Marked"), PDFBool.True);
  } else {
    catalog.set(PDFName.of("MarkInfo"), ctx.obj({ Type: "MarkInfo", Marked: true }));
  }

  const explicitLang = options.lang?.trim();
  const desiredLang =
    explicitLang !== undefined && explicitLang !== ""
      ? explicitLang
      : options.markdown !== undefined && CJK_RE.test(options.markdown)
        ? "zh-CN"
        : undefined;
  if (desiredLang !== undefined) {
    catalog.set(PDFName.of("Lang"), PDFString.of(desiredLang));
  } else if (catalog.get(PDFName.of("Lang")) === undefined) {
    catalog.set(PDFName.of("Lang"), PDFString.of("en"));
  }

  const viewerPrefs = catalog.lookupMaybe(PDFName.of("ViewerPreferences"), PDFDict);
  if (viewerPrefs !== undefined) {
    if (viewerPrefs.get(PDFName.of("DisplayDocTitle")) === undefined) {
      viewerPrefs.set(PDFName.of("DisplayDocTitle"), PDFBool.True);
    }
  } else {
    catalog.set(PDFName.of("ViewerPreferences"), ctx.obj({ DisplayDocTitle: true }));
  }

  // useObjectStreams: false — 保持对象头未压缩，check-pdf 的原始扫描（/MediaBox 等）仍可工作。
  const buffer = Buffer.from(await doc.save({ useObjectStreams: false }));
  const structure = await inspectPdfStructure(buffer);
  return { buffer, structure, injectedStructure };
}
