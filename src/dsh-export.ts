/**
 * 导出通道：把当前预览的 Markdown 落成真正的文件。
 *
 * - `pdf`：用自带渲染器生成独立文档，交给 puppeteer 打印（不依赖 `@bytechain.cn/colamd`）。
 * - `pptx`：逐页幻灯片转 PPTX（16:9），走零依赖 OOXML 构造器。
 * - `docx`：按块级 AST 转 WordprocessingML，保留标题层级 / 列表 / 表格 / 代码块 / 引用。
 */
import { parseBlocks, paginateDeck, splitDeck, renderSlidesDocument, renderThemePreviewDocument, plainInline } from "./dsh-preview.js";
import type { MdBlock, Slide } from "./dsh-preview.js";
import type { ThemeEntry } from "./dsh-theme-catalog.js";
import { buildDocx, buildPptx } from "./dsh-office.js";
import type { DocBlock, OfficeImage, OfficeMeta } from "./dsh-office.js";
import { resolveDocxTheme, pdfLineHeightCss } from "./docx-theme.js";
import { inlineLocalImages, loadImageAsset, parseImageMarkdown } from "./dsh-assets.js";
import {
  parseIconTokens,
} from "./slides-markdown.js";
import {
  rasterizeIconSvgsToPng,
  resolveIconColorFromCss,
  resolveMarkdownIcons,
  type IconResolveOptions,
} from "./iconify.js";

/** 支持的导出格式。 */
export type ExportFormat = "pdf" | "pptx" | "docx";

/** 预览模式：整篇文档 / 幻灯片。 */
export type ExportMode = "document" | "slides";

/** 导出结果：字节 + 建议文件名 + MIME。 */
export interface ExportedFile {
  bytes: Uint8Array;
  filename: string;
  contentType: string;
}

const PDF_CONTENT_TYPE = "application/pdf";
const PPTX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
const DOCX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** 文件名去噪：保留中英文、数字、空格与短横线，其余替换成短横线。 */
export function safeFilename(title: string, fallback = "colamd"): string {
  const trimmed = title.trim().replace(/\.md$/i, "");
  const cleaned = trimmed
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned === "" ? fallback : cleaned.slice(0, 80);
}

/** 主题令牌 → Office 元信息（字体与主色）。 */
function officeMeta(entry: ThemeEntry, title: string): OfficeMeta {
  return { accent: entry.tokens.accent, title };
}

/** 块级 AST → DOCX 块。 */
interface ImageRefSpec {
  src: string;
  alt: string;
  widthPx?: number;
  heightPx?: number;
}

function attrOf(tag: string, name: string): string | undefined {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  return m ? (m[1] ?? m[2] ?? m[3]) : undefined;
}

function pxAttr(tag: string, name: string): number | undefined {
  const raw = attrOf(tag, name);
  if (raw === undefined) return undefined;
  const m = /^\s*(\d+(?:\.\d+)?)\s*(?:px)?\s*$/i.exec(raw);
  if (m === null) return undefined;
  const v = Number(m[1]);
  return v > 0 && Number.isFinite(v) ? v : undefined;
}

function htmlImageRefs(text: string): ImageRefSpec[] {
  const refs: ImageRefSpec[] = [];
  for (const m of text.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    const src = attrOf(tag, "src");
    if (src === undefined || src === "") continue;
    const widthPx = pxAttr(tag, "width");
    const heightPx = pxAttr(tag, "height");
    refs.push({
      src,
      alt: attrOf(tag, "alt") ?? "",
      ...(widthPx !== undefined ? { widthPx } : {}),
      ...(heightPx !== undefined ? { heightPx } : {}),
    });
  }
  return refs;
}

/** 段落里的全部图片引用：Markdown `![alt](src)`（含链接包裹的 `[![alt](src)](url)`）与 `<img>`。 */
function inlineImageRefs(text: string): ImageRefSpec[] {
  const map = new Map<string, ImageRefSpec>();
  for (const m of text.matchAll(/!\[([^\]]*)\]\(\s*(<[^>]*>|[^)\s]+)(?:\s+"[^"]*")?\s*\)/g)) {
    const src = (m[2] ?? "").replace(/^<|>$/g, "");
    if (src !== "" && !map.has(src)) map.set(src, { src, alt: m[1] ?? "" });
  }
  for (const ref of htmlImageRefs(text)) if (!map.has(ref.src)) map.set(ref.src, ref);
  return [...map.values()];
}

/** 图片加载失败时的占位文本，与 ColaMD 应用的 Word 导出保持一致。 */
function imageFallback(alt: string): string {
  return alt !== "" ? `[${alt}]` : "[image]";
}

/** 远程图片偶发网络抖动重试（最多 3 次，短退避），避免徽章退化成 `[alt]` 文本。 */
async function loadOfficeImage(src: string, base?: string): Promise<OfficeImage | undefined> {
  const isRemote = /^https?:|^\/\//i.test(src) || (base !== undefined && /^https?:/i.test(base));
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const asset = await loadImageAsset(src, base);
    if (asset !== undefined || !isRemote || attempt === 2) return asset;
    await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
  }
  return undefined;
}

async function loadImagesRecord(text: string, base?: string): Promise<Record<string, OfficeImage>> {
  const refs = inlineImageRefs(text);
  const result: Record<string, OfficeImage> = {};
  let cursor = 0;
  const workers = Array.from({ length: Math.min(4, refs.length) }, async () => {
    while (cursor < refs.length) {
      const ref = refs[cursor++]!;
      const asset = await loadOfficeImage(ref.src, base);
      if (asset !== undefined) result[ref.src] = asset;
    }
  });
  await Promise.all(workers);
  return result;
}

/** 表格单元格里的图片：Markdown 图片或裸 `<img>` 都认。 */
function cellImageSrc(cell: string): { src: string; alt: string } | null {
  const markdown = parseImageMarkdown(cell);
  if (markdown !== null) return markdown;
  const refs = htmlImageRefs(cell);
  return refs.length > 0 ? { src: refs[0]!.src, alt: refs[0]!.alt } : null;
}

export async function toDocBlocks(blocks: readonly MdBlock[], base?: string): Promise<DocBlock[]> {
  const out: DocBlock[] = [];
  for (const block of blocks) {
    // 行内 Markdown 保留原样：DOCX 侧用与 PDF 相同的 renderInline 解析成
    // 带样式 run（粗体/斜体/删除线/高亮/行内代码/链接）；此前 plainInline
    // 会把这些标记提前剥掉，导出的 Word 全是纯文本。
    if (block.kind === "heading") out.push({ kind: "heading", level: block.level, text: block.text });
    else if (block.kind === "paragraph") {
      const image = parseImageMarkdown(block.text);
      if (image === null) {
        // 链接徽章 / 行内图片 / 一行多图：预加载后在段落行内渲染真实 w:drawing，而非退化为 alt 文本。
        const images = await loadImagesRecord(block.text, base);
        out.push({ kind: "paragraph", text: block.text, ...(Object.keys(images).length > 0 ? { images } : {}) });
      } else {
        const asset = await loadOfficeImage(image.src, base);
        out.push(asset === undefined ? { kind: "paragraph", text: imageFallback(image.alt) } : { kind: "image", ...asset, alt: image.alt });
      }
    } else if (block.kind === "html") {
      const refs = htmlImageRefs(block.text);
      for (const ref of refs) {
        const asset = await loadOfficeImage(ref.src, base);
        if (asset !== undefined) {
          out.push({
            kind: "image",
            ...asset,
            alt: ref.alt,
            ...(ref.widthPx !== undefined ? { widthPx: ref.widthPx } : {}),
            ...(ref.heightPx !== undefined ? { heightPx: ref.heightPx } : {}),
          });
        } else {
          out.push({ kind: "paragraph", text: imageFallback(ref.alt) });
        }
      }
    } else if (block.kind === "code") out.push({ kind: "code", text: block.text, lang: block.lang });
    else if (block.kind === "quote") out.push({ kind: "quote", text: block.text });
    else if (block.kind === "divider") out.push({ kind: "divider" });
    else if (block.kind === "table") {
      let hasImage = false;
      const header: string[] = [];
      const headerImages: (OfficeImage | undefined)[] = [];
      for (const cell of block.header) {
        const image = cellImageSrc(cell);
        if (image === null) {
          header.push(cell);
          headerImages.push(undefined);
          continue;
        }
        const asset = await loadOfficeImage(image.src, base);
        header.push(imageFallback(image.alt));
        headerImages.push(asset);
        if (asset !== undefined) hasImage = true;
      }
      const rows: string[][] = [];
      const rowImages: (OfficeImage | undefined)[][] = [];
      for (const row of block.rows) {
        const texts: string[] = [];
        const cellImages: (OfficeImage | undefined)[] = [];
        for (const cell of row) {
          const image = cellImageSrc(cell);
          if (image === null) {
            texts.push(cell);
            cellImages.push(undefined);
            continue;
          }
          const asset = await loadOfficeImage(image.src, base);
          texts.push(imageFallback(image.alt));
          cellImages.push(asset);
          if (asset !== undefined) hasImage = true;
        }
        rows.push(texts);
        rowImages.push(cellImages);
      }
      out.push({ kind: "table", header, rows, aligns: block.aligns, ...(hasImage ? { headerImages, rowImages } : {}) });
    } else if (block.kind === "list") {
      // 任务列表：勾选态随条目透传（buildDocx 以 ☑/☐ 前缀保留）。
      const checked = block.items.map((item) => (item.task === null ? null : item.task === true));
      const hasTask = checked.some((mark) => mark !== null);
      out.push({
        kind: "list",
        ordered: block.ordered,
        items: block.items.map((item) => item.text),
        ...(hasTask ? { checked } : {}),
      });
    }
  }
  return out;
}

function isIconOnlyText(text: string): boolean {
  const tokens = parseIconTokens(text);
  if (tokens.length === 0) return false;
  let rest = text;
  for (const node of tokens) rest = rest.replace(node.raw, "");
  return rest.trim() === "";
}

/** 文本里的行内图标在 PPTX 文本框中没有内联锚点，剥掉 token 保留可读正文。 */
function stripInlineIconTokens(text: string): string {
  let out = text;
  for (const node of parseIconTokens(text)) out = out.split(node.raw).join("");
  return out.replace(/[ \t]{2,}/g, " ").trim();
}

/** 幻灯片 → PPTX 页内容（kicker + 标题 + 导语/段落 + 列表 + 图片 + 首个代码块）。 */
export async function toPptxSlides(
  slides: readonly Slide[],
  base?: string,
  iconSvgs?: ReadonlyMap<string, string>
): Promise<{ kicker?: string; title?: string; paragraphs?: string[]; bullets?: string[]; code?: string; images?: OfficeImage[] }[]> {
  // 独占一段的图标先整册一次性栅格化为 PNG，嵌入 PPTX 原生媒体（复用 buildPptx 排版）。
  const iconImages = new Map<string, OfficeImage>();
  if (iconSvgs !== undefined && iconSvgs.size > 0) {
    const needed = new Map<string, string>();
    const collect = (text: string): void => {
      if (!isIconOnlyText(text)) return;
      for (const node of parseIconTokens(text)) {
        const svg = iconSvgs.get(node.raw);
        if (svg !== undefined) needed.set(node.raw, svg);
      }
    };
    for (const slide of slides) {
      collect(slide.lead);
      for (const block of slide.blocks) {
        if (block.kind === "paragraph" || block.kind === "heading" || block.kind === "quote") collect(block.text);
        else if (block.kind === "list") for (const item of block.items) collect(item.text);
      }
    }
    const tokens = [...needed.keys()];
    const raster = await rasterizeIconSvgsToPng(tokens.map((t) => needed.get(t)!), 128);
    if (raster !== null) {
      tokens.forEach((token, i) => {
        const png = raster[i];
        if (png) iconImages.set(token, { ...png, mime: "image/png", ext: "png" });
      });
    }
  }

  const out: { kicker?: string; title?: string; paragraphs?: string[]; bullets?: string[]; code?: string; images?: OfficeImage[] }[] = [];
  for (const slide of slides) {
    const paragraphs: string[] = [];
    const bullets: string[] = [];
    const images: OfficeImage[] = [];
    let code: string | undefined;
    const addImage = async (src: string, alt: string): Promise<void> => {
      const asset = await loadImageAsset(src, base);
      if (asset === undefined) paragraphs.push(imageFallback(alt));
      else images.push(asset);
    };
    const pushParagraph = (text: string): void => {
      if (iconSvgs !== undefined && iconImages.size > 0 && isIconOnlyText(text)) {
        const nodes = parseIconTokens(text);
        if (nodes.every((n) => iconImages.has(n.raw))) {
          for (const node of nodes) images.push(iconImages.get(node.raw)!);
          return;
        }
      }
      const cleaned = iconSvgs !== undefined ? stripInlineIconTokens(plainInline(text)) : plainInline(text);
      if (cleaned !== "") paragraphs.push(cleaned);
    };
    if (slide.lead !== "") {
      const image = parseImageMarkdown(slide.lead);
      if (image === null) pushParagraph(slide.lead);
      else await addImage(image.src, image.alt);
    }
    for (const block of slide.blocks) {
      if (block.kind === "paragraph") {
        const image = parseImageMarkdown(block.text);
        if (image === null) pushParagraph(block.text);
        else await addImage(image.src, image.alt);
      } else if (block.kind === "html") {
        const src = htmlImageRefs(block.text)[0]?.src;
        if (src !== undefined) await addImage(src, "");
      } else if (block.kind === "quote") pushParagraph(block.text);
      else if (block.kind === "heading") pushParagraph(block.text);
      else if (block.kind === "list") {
        for (const item of block.items) {
          if (iconSvgs !== undefined && iconImages.size > 0 && isIconOnlyText(item.text) && parseIconTokens(item.text).every((n) => iconImages.has(n.raw))) {
            for (const node of parseIconTokens(item.text)) images.push(iconImages.get(node.raw)!);
            continue;
          }
          const text = iconSvgs !== undefined ? stripInlineIconTokens(plainInline(item.text)) : plainInline(item.text);
          if (text !== "") bullets.push(item.depth > 0 ? `· ${text}` : text);
        }
      } else if (block.kind === "code" && code === undefined) code = block.text;
      else if (block.kind === "table") {
        for (const cell of block.header) {
          const image = cellImageSrc(cell);
          if (image !== null) await addImage(image.src, image.alt);
        }
        for (const row of block.rows) {
          const texts: string[] = [];
          for (const cell of row) {
            const image = cellImageSrc(cell);
            if (image === null) texts.push(plainInline(cell));
            else await addImage(image.src, image.alt);
          }
          if (texts.length > 0) bullets.push(texts.join(" · "));
        }
      }
    }
    const page: { kicker?: string; title?: string; paragraphs?: string[]; bullets?: string[]; code?: string; images?: OfficeImage[] } = {};
    const kicker = slide.kicker !== "" ? slide.kicker : slide.label;
    if (kicker !== "") page.kicker = iconSvgs !== undefined ? stripInlineIconTokens(plainInline(kicker)) : plainInline(kicker);
    if (slide.title !== "") page.title = iconSvgs !== undefined ? stripInlineIconTokens(plainInline(slide.title)) : plainInline(slide.title);
    if (paragraphs.length > 0) page.paragraphs = paragraphs;
    if (bullets.length > 0) page.bullets = bullets;
    if (code !== undefined) page.code = code;
    if (images.length > 0) page.images = images;
    out.push(page);
  }
  return out;
}

/**
 * 用 puppeteer 打印 PDF；调用方负责兜底错误（未安装 Chromium 时会抛）。
 *
 * 只接受 `format`（文稿的 A4/Letter/A3）。幻灯片不传尺寸：纸面由文档自身的
 * `@page { size: 1920px 1080px }` 经 `preferCSSPageSize` 决定（20×11.25in
 * @96dpi → PDF 1440×810pt），再传 width/height 也只会被忽略。
 */
async function printPdf(html: string, options: { format?: string; tagged?: boolean }): Promise<Uint8Array> {
  const puppeteerModule = (await import("puppeteer")) as unknown as {
    default?: { launch: (options?: Record<string, unknown>) => Promise<PuppeteerBrowser> };
    launch?: (options?: Record<string, unknown>) => Promise<PuppeteerBrowser>;
  };
  const launcher = puppeteerModule.default ?? puppeteerModule;
  if (typeof launcher.launch !== "function") throw new Error("puppeteer 不可用");
  const browser = await launcher.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  try {
    const page = await browser.newPage();
    // 放映/打印的纸面是 1920×1080（20in×11.25in@96dpi）；不先把视口对齐，
    // 量出来的溢出和真实分页对不上，缩放就会漏算。
    if (typeof page.setViewport === "function") {
      await page.setViewport({ width: 1920, height: 1080 });
    }
    await page.setContent(html, { waitUntil: "load" });
    // 打印媒体下的盒模型与屏幕略有差异（容器查询单位、分页），切过去再量一次，
    // 否则幻灯片会带着屏幕量出的缩放值被印到纸上。
    if (typeof page.emulateMediaType === "function") await page.emulateMediaType("print");
    if (typeof page.evaluate === "function") {
      await page.evaluate(() => document.fonts && document.fonts.ready ? document.fonts.ready.then(() => undefined) : undefined);
      // 与上游导出同一条路线：页面装不下时对内容整体 zoom，字体与 px 元素一起缩。
      // scrollHeight 与 zoom 无关，一次算出比例即可，避免循环里越缩越小。
      await page.evaluate(() => {
        const papers = Array.from(document.querySelectorAll<HTMLElement>(".cm-page"));
        for (const paper of papers) {
          const content = paper.querySelector<HTMLElement>(".cm-content");
          if (!content) continue;
          content.style.zoom = "";
          const room = paper.clientHeight;
          const need = content.scrollHeight;
          if (!room || !need || need <= room + 1) continue;
          content.style.zoom = Math.max(0.2, (room / need) * 0.995).toFixed(4);
        }
      });
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
    const buffer = await page.pdf({
      format: options.format,
      printBackground: true,
      margin: { top: "0", bottom: "0", left: "0", right: "0" },
      preferCSSPageSize: true,
      ...(options.tagged ? { tagged: true } : {}),
    } as Record<string, unknown>);
    return new Uint8Array(buffer);
  } finally {
    await browser.close().catch(() => undefined);
  }
}

interface PuppeteerBrowser {
  newPage: () => Promise<{
    setContent: (html: string, options?: Record<string, unknown>) => Promise<void>;
    setViewport?: (viewport: { width: number; height: number }) => Promise<void>;
    pdf: (options: Record<string, unknown>) => Promise<Uint8Array | Buffer>;
    evaluate?: (fn: () => unknown) => Promise<unknown>;
    emulateMediaType?: (type: string) => Promise<void>;
  }>;
  close: () => Promise<void>;
}

/** 导出单个文件。`theme` 决定配色与字体，`mode` 决定版式。 */
export async function exportDocument(input: {
  format: ExportFormat;
  mode: ExportMode;
  markdown: string;
  theme: ThemeEntry;
  css: string;
  title: string;
  /** 文档地址：相对图片路径按它解析（与 ColaMD 应用一致）。 */
  base?: string;
  /** PDF：产出 tagged/可访问 PDF（/MarkInfo + /StructTreeRoot）。 */
  tagged?: boolean;
  /** Iconify 图标缓存目录 / 离线模式（`--icon-cache` / `--offline`）。 */
  iconOptions?: IconResolveOptions;
  /** 目标操作系统平台（默认当前进程平台；用于跨平台字体回退与测试）。 */
  platform?: string;
}): Promise<ExportedFile> {
  const { format, mode, markdown, theme, css, title, base: documentBase } = input;
  const base = safeFilename(title, theme.id);
  // 图标在排版/写盘前统一解析：离线未命中缓存或断网无缓存时直接抛可读错误，不产半成品。
  const iconColor = resolveIconColorFromCss(css, theme.tokens.accent || "#2563eb");
  const resolvedIcons = (format === "pdf" || format === "pptx") && parseIconTokens(markdown).length > 0
    ? await resolveMarkdownIcons(markdown, { ...input.iconOptions, color: iconColor })
    : undefined;
  const finishPdf = async (bytes: Uint8Array): Promise<Uint8Array> => {
    if (input.tagged !== true) return bytes;
    const { finalizeTaggedPdf } = await import("./tagged-pdf.js");
    return (await finalizeTaggedPdf(Buffer.from(bytes), { markdown, title })).buffer;
  };

  if (format === "docx") {
    // 与 PDF 一致：注释只在导出时摘掉，屏幕预览仍保留。
    const blocks = await toDocBlocks(parseBlocks(markdown, { stripComments: true }), documentBase);
    // 样式与 PDF 同源：把主题 CSS（外加 BASE_CSS）按浏览器层叠解析成 DocxTheme。
    const bytes = buildDocx({
      blocks,
      meta: officeMeta(theme, title),
      theme: resolveDocxTheme(css, { platform: input.platform }),
      platform: input.platform,
    });
    return { bytes, filename: `${base}.docx`, contentType: DOCX_CONTENT_TYPE };
  }

  if (format === "pptx") {
    // 文稿模式在路由层已被拒绝（400 bad-format），这里统一按幻灯片分页。
    const slides = paginateDeck(splitDeck(markdown, title));
    const bytes = buildPptx({
      slides: await toPptxSlides(slides, documentBase, resolvedIcons?.svgByToken),
      meta: officeMeta(theme, title),
    });
    return { bytes, filename: `${base}.pptx`, contentType: PPTX_CONTENT_TYPE };
  }

  if (mode === "slides") {
    const html = renderSlidesDocument(theme, css, markdown, { title, print: true, icons: resolvedIcons?.htmlByToken });
    // 与预览共用相对图片解析：本地图片内联成 data URL，PDF 不再丢图。
    const withAssets = await inlineLocalImages(html, documentBase);
    // 纸面在幻灯片文档里由 `@page { size: 1920px 1080px }` 声明，preferCSSPageSize
    // 会用它而不是调用参数，因此这里不再传宽高（旧的 1280×720 一直是死参数）。
    const bytes = await printPdf(withAssets, { tagged: input.tagged === true });
    return { bytes: await finishPdf(bytes), filename: `${base}.slides.pdf`, contentType: PDF_CONTENT_TYPE };
  }

  // 注释（含 `<!-- slide: … -->` 指令）只在导出 PDF 时摘掉；屏幕预览保持原样。
  // 行距与 Word 同源：直接取 resolveDocxTheme 的段落行高缇值（与 w:lineRule="atLeast" 同值）。
  const html = renderThemePreviewDocument(theme, css, markdown, {
    title,
    print: true,
    stripComments: true,
    extraPrintCss: pdfLineHeightCss(resolveDocxTheme(css)),
    icons: resolvedIcons?.htmlByToken,
  });
  const bytes = await printPdf(await inlineLocalImages(html, documentBase), {
    format: "A4",
    tagged: input.tagged === true,
  });
  return { bytes: await finishPdf(bytes), filename: `${base}.pdf`, contentType: PDF_CONTENT_TYPE };
}
