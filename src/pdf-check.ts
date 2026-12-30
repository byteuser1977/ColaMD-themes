/**
 * Export-PDF content checks — the artifact-side contract (v0.6.2).
 *
 * The theme CSS contract guards what goes INTO the renderer; these checks
 * guard what comes OUT of `page.pdf()`. They parse the produced PDF directly
 * (pdf-parse + raw MediaBox scan) so the CLI can answer "was the export
 * actually faithful?" without opening a viewer:
 *
 *   PDF-01 (MUST)   the PDF parses and has ≥1 page
 *   PDF-02 (MUST*)  page size consistent; slide decks must be 16:9 paper
 *                   (Chromium prints the 1920×1080 slide paper — 20×11.25in —
 *                   as 1440×810 pt)
 *   PDF-03 (MUST*)  slide page count matches the deck markdown
 *   PDF-04 (SHOULD) no blank pages (page text extraction < 5 chars)
 *   PDF-05 (SHOULD) deck chrome fidelity — deck title present in the PDF text
 *   PDF-06 (SHOULD) deck directive block printed as page text
 *   PDF-07 (MUST*)  tagged PDF structure: /MarkInfo + /StructTreeRoot present when
 *                   tagging is expected, heading levels continuous (H1 → H3 skips
 *                   are flagged as SHOULD)
 *
 * (*) enforced only when the source is a slide deck (deck directives present,
 *     or a companion deck markdown was supplied); document exports keep the
 *     historical A4/Letter behavior and only get PDF-01/02-consistency/04.
 */

import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { StringDecoder } from "node:string_decoder";
import type { ValidationIssue } from "./validators.js";
import { inspectPdfStructure, type PdfStructureInfo } from "./tagged-pdf.js";

export interface PdfCheckOptions {
  /** Companion deck markdown — enables page-count and chrome checks. */
  deckMd?: string;
  /** Force slide expectations; auto-detected from the paper ratio when unset. */
  slides?: boolean;
  /** Expect a tagged (accessible) PDF — PDF-07 fails when structure tags are missing. */
  tagged?: boolean;
}

export interface PdfCheckResult {
  issues: ValidationIssue[];
  pageCount: number;
  /** Unique MediaBox sizes in pt (w×h) as printed by Chromium. */
  paperSizes: PaperSize[];
  pageTexts: string[];
  /** Detected tagged-PDF status (/MarkInfo Marked=true + /StructTreeRoot + elements). */
  tagged: boolean;
}

export interface PaperSize {
  w: number;
  h: number;
}

/** MediaBox entries are inherited by pages; unique sizes = paper formats. */
function parseMediaBoxes(buffer: Buffer): PaperSize[] {
  const raw = buffer.toString("latin1");
  const sizes = new Map<string, PaperSize>();
  for (const m of raw.matchAll(/\/MediaBox\s*\[\s*(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s*\]/g)) {
    const w = Math.abs(Number(m[3]) - Number(m[1]));
    const h = Math.abs(Number(m[4]) - Number(m[2]));
    if (w > 0 && h > 0) sizes.set(`${w.toFixed(1)}x${h.toFixed(1)}`, { w, h });
  }
  return [...sizes.values()];
}

function isSixteenNine(w: number, h: number): boolean {
  const ratio = w / h;
  return Math.abs(ratio - 16 / 9) < 0.01 * (16 / 9);
}

/**
 * Extract per-page text by spawning a clean `node` child process.
 *
 * Why a subprocess: pdf-parse bundles pdf.js v1.10, whose worker mis-parses
 * perfectly valid PDFs when loaded through tsx's esbuild module transform
 * (deterministic "bad XRef entry" FormatError on files that plain `node`
 * parses fine — verified against real Chromium exports). Running pdf-parse in
 * a pristine `node -e` child is deterministic in every environment.
 *
 * The buffer goes over stdin; the child writes one JSON line to stdout.
 */
async function extractPageTexts(buffer: Buffer): Promise<string[]> {
  // Resolve pdf-parse from THIS package's dependency graph, not the child's cwd.
  const pdfParsePath = createRequire(import.meta.url).resolve("pdf-parse");
  const workerScript = `
    const m = require(process.env.PDF_PARSE_PATH);
    const chunks = [];
    process.stdin.on("data", (c) => chunks.push(c));
    process.stdin.on("end", async () => {
      const texts = [];
      try {
        const buf = Buffer.concat(chunks);
        await m(buf, {
          pagerender: (pd) => pd.getTextContent().then((tc) => {
            const t = tc.items.map((i) => i.str || "").join(" ").trim();
            texts.push(t);
            return t;
          }),
        });
        process.stdout.write(JSON.stringify({ ok: true, texts }));
      } catch (e) {
        process.stdout.write(JSON.stringify({ ok: false, error: String((e && e.message) || e) }));
      }
    });
  `;

  return await new Promise<string[]>((resolve, reject) => {
    const child = spawn(process.execPath, ["-e", workerScript], {
      env: { ...process.env, PDF_PARSE_PATH: pdfParsePath },
      stdio: ["pipe", "pipe", "pipe"],
    });
    // 分片独立 toString("utf-8") 会把跨分片的多字节字符（CJK）解成 U+FFFD，
    // 用 StringDecoder 跨分片拼接。
    const decoder = new StringDecoder("utf8");
    let out = "";
    let settled = false;
    // pdf.js 卡死时不能让 CLI 无限等待。timer 用 let 声明 + 后置赋值，
    // finish 与 timer 之间不存在任何前向引用（此前 finish 引用后置 const 的
    // timer，依赖「事件均为异步触发」才不触发 TDZ，属脆弱写法）。
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (fn: () => void): void => {
      if (settled) return;
      settled = true;
      if (timer !== undefined) clearTimeout(timer);
      fn();
    };
    timer = setTimeout(() => {
      child.kill();
      finish(() => reject(new Error("pdf-check 子进程超时（60s），已终止")));
    }, 60_000);
    child.stdout.on("data", (c: Buffer) => {
      out += decoder.write(c);
    });
    const stderr: Buffer[] = [];
    child.stderr.on("data", (c: Buffer) => stderr.push(c));
    child.on("error", (err) => finish(() => reject(err)));
    child.on("close", () => {
      out += decoder.end();
      let payload: { ok: boolean; texts?: string[]; error?: string };
      try {
        payload = JSON.parse(out.trim());
      } catch {
        finish(() =>
          reject(new Error(`pdf-check worker 未返回有效结果: ${Buffer.concat(stderr).toString("utf-8").slice(0, 300)}`))
        );
        return;
      }
      if (payload.ok && payload.texts) finish(() => resolve(payload.texts ?? []));
      else finish(() => reject(new Error(payload.error ?? "pdf-parse 解析失败")));
    });
    // 子进程提前退出时写 stdin 会触发 EPIPE；没有监听会变成未捕获异常。
    child.stdin.on("error", () => {});
    child.stdin.write(buffer);
    child.stdin.end();
  });
}

/**
 * Content-check an exported PDF buffer. Never throws for contract findings —
 * only infrastructure errors (unreadable buffer) surface as PDF-01 issues.
 */
export async function checkExportedPdf(buffer: Buffer, options: PdfCheckOptions = {}): Promise<PdfCheckResult> {
  const issues: ValidationIssue[] = [];
  const paperSizes = parseMediaBoxes(buffer);

  let pageCount = 0;
  let pageTexts: string[] = [];
  try {
    pageTexts = await extractPageTexts(buffer);
    pageCount = pageTexts.length;
  } catch (err) {
    issues.push({
      ruleId: "PDF-01",
      level: "MUST",
      message: `导出 PDF 无法解析（页文本提取失败）：${(err as Error).message}`,
      fix: "重跑 export-pdf；若稳定复现，检查 Puppeteer 版本与磁盘空间",
    });
    return { issues, pageCount: 0, paperSizes, pageTexts: [], tagged: false };
  }

  // PDF-01: at least one page.
  if (pageCount < 1) {
    issues.push({
      ruleId: "PDF-01",
      level: "MUST",
      message: "导出 PDF 没有任何页面（页文本提取为空）",
      fix: "检查源 Markdown 是否为空，或渲染管线是否截断输出",
    });
  }

  // Slide expectation: explicit flag, companion deck, or 16:9 paper ratio.
  const slides =
    options.slides ??
    (options.deckMd !== undefined ||
      (paperSizes.length > 0 && isSixteenNine(paperSizes[0].w, paperSizes[0].h)));

  // PDF-02: paper size consistency (+ slide 16:9 requirement).
  if (paperSizes.length === 0) {
    issues.push({
      ruleId: "PDF-02",
      level: "MUST",
      message: "PDF 中找不到 /MediaBox，无法核对页面尺寸",
    });
  } else {
    if (paperSizes.length > 1) {
      issues.push({
        ruleId: "PDF-02",
        level: "MUST",
        message: `页面尺寸不一致：${paperSizes.map((s) => `${s.w.toFixed(0)}×${s.h.toFixed(0)}pt`).join(" / ")}`,
        fix: "slide 导出应整份一份纸型；检查渲染管线是否混用了多段 @page 规则",
      });
    } else if (slides && !isSixteenNine(paperSizes[0].w, paperSizes[0].h)) {
      issues.push({
        ruleId: "PDF-02",
        level: "MUST",
        message: `slide PDF 纸型应为 16:9（1440×810pt，即 1920×1080@96dpi = 20×11.25in），实际 ${paperSizes[0].w.toFixed(0)}×${paperSizes[0].h.toFixed(0)}pt`,
        fix: "幻灯片导出走 ColaMD 应用内的 slides-printing；文档式 export-pdf 不会产生 16:9 纸面",
      });
    }
  }

  // Deck-driven checks.
  let deckPages = 0;
  let deckTitle = "";
  if (options.deckMd) {
    const { countDeckPages, extractDeckChrome } = await import("./slides-markdown.js");
    deckPages = countDeckPages(options.deckMd);
    deckTitle = extractDeckChrome(options.deckMd).title;
  }

  // PDF-03: slide page count matches the deck markdown.
  if (slides && deckPages > 0 && pageCount !== deckPages) {
    issues.push({
      ruleId: "PDF-03",
      level: "MUST",
      message: `slide 页数与 deck 不一致：PDF ${pageCount} 页 ≠ deck ${deckPages} 页`,
      fix: "检查 deck 分页（--- 数量）与导出截断；常见于内容溢出把一页挤出两张纸",
    });
  }

  // PDF-04: blank pages.
  pageTexts.forEach((text, i) => {
    if (text.length < 5) {
      issues.push({
        ruleId: "PDF-04",
        level: "SHOULD",
        message: `第 ${i + 1} 页几乎无文本内容（疑似空白页，共 ${text.length} 字符）`,
        fix: "检查该页内容是否被版式 CSS 隐藏，或内容溢出后仅剩页首垫高",
      });
    }
  });

  // PDF-05: deck chrome fidelity. Chromium's text extraction can inject
  // spaces between glyph runs — compare with all whitespace stripped.
  if (slides && deckTitle && pageTexts.length > 0) {
    const bare = (s: string) => s.replace(/\s+/g, "");
    const title = bare(deckTitle);
    if (!pageTexts.some((t) => bare(t).includes(title))) {
      issues.push({
        ruleId: "PDF-05",
        level: "SHOULD",
        message: `deck 标题「${deckTitle}」未出现在任何 PDF 页面上（chrome 可能被主题隐藏或换底页被上游 !important 覆盖）`,
        fix: "核对主题的 .slide-chrome/.slide-foot 规则是否被 body.presenting 作用域正确覆盖导出域",
      });
    }
  }

  // PDF-06: deck 指令块被当作正文打印（常见于文件带 BOM 或非 UTF-8 编码，
  // 平台认不出首行注释块）。标题匹配（PDF-05）对这种情况会假阴性——字面
  // 注释里恰好含标题字符串——所以单独用字面量判定。
  // 定为 SHOULD：演示 deck 指令语法的页面会合法地出现字面量，不能硬失败。
  if (slides && options.deckMd && /<!--\s*deck\b/i.test(options.deckMd)) {
    // Chromium 文本提取会拆字：`<!--` 常被拆成 `<<<-`，因此折叠空白与成串的
    // `<` / `-` 后再匹配 `<` + 可选 `!` + 连字符 + `deck`。模式刻意宽松
    // （`<deck>`、R 的 `x <- deck` 等会误报）——拆字形态不确定，收紧会漏报，
    // SHOULD 级警告可接受该噪声。
    const bare = (s: string) =>
      s.toLowerCase().replace(/\s+/g, "").replace(/<{2,}/g, "<").replace(/-{2,}/g, "-");
    if (pageTexts.some((t) => /<!?-*deck/.test(bare(t)))) {
      issues.push({
        ruleId: "PDF-06",
        level: "SHOULD",
        message: "页面文本出现字面 `<!-- deck`：deck 指令块可能被当作正文打印（通常由文件 BOM 或非 UTF-8 编码导致）；若这是有意演示指令语法可忽略",
        fix: "将源文件另存为无 BOM 的 UTF-8；CLI export-slides 会自动剥离 BOM，应用内导出请检查源文件编码",
      });
    }
  }

  // PDF-07: tagged PDF / accessibility structure.
  const tagCheck = await checkTaggedPdfStructure(buffer, { tagged: options.tagged });
  issues.push(...tagCheck.issues);

  return { issues, pageCount, paperSizes, pageTexts, tagged: tagCheck.tagged };
}

/**
 * PDF-07 — tagged PDF structure checks in isolation (no text extraction):
 * structure presence is MUST when tagging is expected; skipped heading levels
 * (e.g. H1 → H3) are SHOULD. Exported separately so the rule is unit-testable
 * against pdf-lib generated fixtures without the pdf-parse subprocess.
 */
export async function checkTaggedPdfStructure(
  buffer: Buffer,
  options: Pick<PdfCheckOptions, "tagged"> = {}
): Promise<{ tagged: boolean; issues: ValidationIssue[]; structure: PdfStructureInfo }> {
  const issues: ValidationIssue[] = [];
  const structure = await inspectPdfStructure(buffer);
  const tagged = structure.tagged;
  if (options.tagged === true && !tagged) {
    const missing: string[] = [];
    if (!structure.hasMarkInfo) missing.push("/MarkInfo");
    if (!structure.hasStructTreeRoot) missing.push("/StructTreeRoot");
    if (structure.hasStructTreeRoot && structure.structElementCount === 0) missing.push("/StructElem");
    issues.push({
      ruleId: "PDF-07",
      level: "MUST",
      message: `未检测到有效的 PDF 结构标签（缺少 ${missing.join("、") || "结构树"}），无法满足可访问性（Tagged PDF）要求`,
      fix: "导出时加 --tagged；若仍失败，确认 Puppeteer/Chromium 版本支持 tagged PDF（Chrome 116+）",
    });
  } else if (tagged && structure.headingLevels.length > 1) {
    for (let i = 1; i < structure.headingLevels.length; i++) {
      const prev = structure.headingLevels[i - 1];
      const curr = structure.headingLevels[i];
      if (curr > prev + 1) {
        issues.push({
          ruleId: "PDF-07",
          level: "SHOULD",
          message: `标题层级不连续：H${prev} 之后直接出现 H${curr}（第 ${i} → ${i + 1} 个标题）`,
          fix: "调整源 Markdown 的标题层级，避免跳级（例如 H1 直接跳 H3）",
        });
      }
    }
  }
  return { tagged, issues, structure };
}
