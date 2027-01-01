import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { buildDocx } from "../dist/dsh-office.js";
import { resolveDocxTheme, defaultDocxTheme, inlineRuns, paragraphLineTwips, pdfLineHeightCss } from "../dist/docx-theme.js";
import { parseBlocks, renderThemePreviewDocument } from "../dist/dsh-preview.js";
import { toDocBlocks } from "../dist/dsh-export.js";

function crc32(buf) {
  let crc = 0xffffffff;
  for (const b of buf) {
    crc ^= b;
    for (let i = 0; i < 8; i += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function makePngDataUrl(width, height) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${png.toString("base64")}`;
}

/** 读取 STORE zip 的条目（zipStore 不压缩、无 data descriptor，可直接扫本地文件头）。 */
function zipEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entries = new Map();
  let at = 0;
  while (at + 30 <= bytes.length && view.getUint32(at, true) === 0x04034b50) {
    const size = view.getUint32(at + 18, true);
    const nameLen = view.getUint16(at + 26, true);
    const extraLen = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 30, at + 30 + nameLen));
    const start = at + 30 + nameLen + extraLen;
    entries.set(name, new TextDecoder().decode(bytes.subarray(start, start + size)));
    at = start + size;
  }
  return entries;
}

function docxOf(blocks, theme) {
  return zipEntries(buildDocx({ blocks, theme }));
}

const tableBlock = { kind: "table", header: ["A", "B"], rows: [["1", "2"], ["3", "4"]] };

// ── F1: 页面背景必须位于 w:document 下、w:body 之前 ──

test("dark theme places w:background before w:body (not inside)", () => {
  const theme = resolveDocxTheme(":root { --bg-color: #1e1e2e; }");
  assert.equal(theme.pageBackground, "1E1E2E");
  const xml = docxOf([{ kind: "paragraph", text: "hi" }], theme).get("word/document.xml");
  assert.equal(xml.split("<w:background").length - 1, 1, "exactly one w:background");
  const atBackground = xml.indexOf("<w:background");
  const atBody = xml.indexOf("<w:body>");
  const atDocClose = xml.indexOf("</w:body>");
  assert.ok(atBackground >= 0 && atBody > atBackground && atDocClose > atBody, "background before body");
  // background 必须是 w:document 的直接子元素：夹在 <w:document …> 与 <w:body> 之间
  const atDocumentEnd = xml.indexOf(">", xml.indexOf("<w:document"));
  assert.ok(atBackground > atDocumentEnd, "background is a child of w:document");
});

test("white theme omits w:background", () => {
  const xml = docxOf([{ kind: "paragraph", text: "hi" }], resolveDocxTheme(":root { --bg-color: #ffffff; }")).get(
    "word/document.xml"
  );
  assert.ok(!xml.includes("<w:background"));
});

// ── F2: 表头下边框（th border-bottom）必须出现在 DOCX ──

test("header bottom border from theme is emitted on header cells", () => {
  // 主题要压过 BASE_CSS 的 `.colamd-document thead th`（spec 12，后加载胜出），
  // 需更高特异性：`.colamd-document table thead th`（spec 13），与浏览器层叠一致。
  const theme = resolveDocxTheme(".colamd-document table thead th { border-bottom: 2px solid #ff0000; }");
  assert.ok(theme.table.headerBorderBottom !== undefined, "theme resolves headerBorderBottom");
  assert.equal(theme.table.headerBorderBottom.color, "FF0000");
  const xml = docxOf([tableBlock], theme).get("word/document.xml");
  assert.ok(xml.includes("<w:tcBorders>"), "header cell carries tcBorders");
  assert.ok(xml.includes('<w:tcBorders><w:bottom w:val="single" w:sz="12" w:space="0" w:color="FF0000"/></w:tcBorders>'));
});

test("BASE_CSS default header bottom border is emitted when theme does not override", () => {
  const theme = defaultDocxTheme();
  assert.ok(theme.table.headerBorderBottom !== undefined, "BASE_CSS supplies header line");
  const xml = docxOf([tableBlock], theme).get("word/document.xml");
  assert.ok(xml.includes("<w:tcBorders>"), "header boundary line present");
});

test("borderColor dead field is removed from theme table", () => {
  const theme = defaultDocxTheme();
  assert.ok(!("borderColor" in theme.table), "table.borderColor is gone");
});

// ── F3: 网格主题竖向分隔线（insideV）必须恢复 ──

test("grid theme td borders restore insideV and outer vertical edges", () => {
  const theme = resolveDocxTheme(".colamd-document td { border: 1px solid #336699; }");
  assert.ok(theme.table.cellBorderLeft !== undefined, "cellBorderLeft resolved");
  const xml = docxOf([tableBlock], theme).get("word/document.xml");
  assert.ok(xml.includes('<w:insideV w:val="single"'), "vertical separators visible");
  assert.ok(xml.includes('w:color="336699"'), "vertical separators use theme color");
});

test("horizontal-line theme keeps insideV none (booktabs fidelity)", () => {
  const xml = docxOf([tableBlock], defaultDocxTheme()).get("word/document.xml");
  assert.ok(xml.includes('<w:insideV w:val="none"'), "no vertical separators by default");
  assert.ok(xml.includes('<w:insideH w:val="single"'), "horizontal separators kept");
});

// ── F5: 链接输出 w:hyperlink 并注册关系 ──

test("links become clickable w:hyperlink with registered relationship", () => {
  const theme = defaultDocxTheme();
  const docx = docxOf([{ kind: "paragraph", text: "see [docs](https://example.com/x) and [more](https://example.com/y)" }], theme);
  const xml = docx.get("word/document.xml");
  const rels = docx.get("word/_rels/document.xml.rels");
  assert.ok(xml.includes("<w:hyperlink r:id="), "hyperlink elements present");
  assert.ok(rels.includes('Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink"'));
  assert.ok(rels.includes('Target="https://example.com/x"'), "first link target registered");
  assert.ok(rels.includes('Target="https://example.com/y"'), "second link target registered");
  assert.ok(rels.includes('TargetMode="External"'), "external target mode");
  // hyperlink 引用的 rId 必须在 rels 中存在
  const usedRids = [...xml.matchAll(/<w:hyperlink r:id="(rId\d+)"/g)].map((m) => m[1]);
  assert.ok(usedRids.length >= 2);
  for (const rid of usedRids) assert.ok(rels.includes(`Id="${rid}"`), `rels contains ${rid}`);
  // 与图片关系编号不冲突：hyperlink rId 唯一
  assert.equal(new Set(usedRids).size, usedRids.length);
});

test("hyperlink keeps link styling (underline + theme link color)", () => {
  const theme = defaultDocxTheme();
  const xml = docxOf([{ kind: "paragraph", text: "[l](https://a.b)" }], theme).get("word/document.xml");
  const linkColor = theme.inline.link.color;
  assert.ok(xml.includes("<w:hyperlink r:id="));
  assert.ok(linkColor === undefined || xml.includes(`<w:color w:val="${linkColor}"/>`));
});

// ── F6: 任务列表勾选态透传 ──

test("task list checkbox state reaches DOCX as ☑/☐ prefixes", () => {
  const xml = docxOf(
    [{ kind: "list", ordered: false, items: ["done", "todo", "plain"], checked: [true, false, null] }],
    defaultDocxTheme()
  ).get("word/document.xml");
  // ☑/☐ 字形单独走平台符号字体 run，故按段落拼接 w:t 文本核对可见内容。
  const visibleParagraphs = (xml.match(/<w:p\b[\s\S]*?<\/w:p>/g) ?? []).map((p) =>
    [...p.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map((m) => m[1]).join("")
  );
  assert.ok(visibleParagraphs.some((t) => t === "☑ done"), "checked item marked");
  assert.ok(visibleParagraphs.some((t) => t === "☐ todo"), "unchecked item marked");
  assert.ok(!visibleParagraphs.some((t) => t.includes("☐") && t.includes("plain")) && !visibleParagraphs.some((t) => t.includes("☑") && t.includes("plain")), "plain item unmarked");
});

test("list without tasks has no checkbox prefixes", () => {
  const xml = docxOf([{ kind: "list", ordered: false, items: ["a", "b"] }], defaultDocxTheme()).get(
    "word/document.xml"
  );
  assert.ok(!xml.includes("☐") && !xml.includes("☑"));
});

// ── 级联模拟回归（本次 commit 的 var() 修复 + 祖先白名单）──

test("var() resolution handles nesting and fallback chains", () => {
  const theme = resolveDocxTheme(
    ":root { --x: #ff0000; } .colamd-document { color: var(--missing, var(--x)); }"
  );
  assert.equal(theme.paragraph.run.color, "FF0000");
  const direct = resolveDocxTheme(":root { --y: #00aa00; } .colamd-document { color: var(--y); }");
  assert.equal(direct.paragraph.run.color, "00AA00");
});

test("scoped blockquote p rule does not leak into body paragraphs", () => {
  const leaked = resolveDocxTheme(".colamd-document blockquote p { text-indent: 2em; }");
  assert.equal(leaked.paragraph.firstLineIndentTwips, 0, "paragraph indent untouched");
  const scoped = resolveDocxTheme(".colamd-document blockquote { text-indent: 2em; }");
  assert.ok(scoped.quote.firstLineIndentTwips > 0, "blockquote indent applied");
});

// ── inlineRuns 行内映射 ──

test("inlineRuns maps bold/code/link to themed runs with href", () => {
  const theme = defaultDocxTheme();
  const runs = inlineRuns("**bold** mid [l](https://a.b) `c`", theme.paragraph.run, theme);
  const texts = runs.map((r) => r.text);
  assert.ok(texts.some((t) => t.includes("bold")));
  const boldRun = runs.find((r) => r.text === "bold");
  assert.ok(boldRun.run.bold, "bold run");
  const linkRun = runs.find((r) => r.text === "l");
  assert.ok(linkRun, "link run exists");
  assert.equal(linkRun.href, "https://a.b");
  assert.ok(linkRun.run.underline, "link underlined");
  const codeRun = runs.find((r) => r.text === "c");
  assert.ok(codeRun, "code run exists");
  assert.equal(codeRun.run.font.ascii, theme.inline.code.font.ascii);
});

// ── 字体槽映射：w:ascii（拉丁）与 w:eastAsia（中文）分别取主题字族栈 ──

function themeCss(name) {
  return readFileSync(new URL(`../themes/${name}.css`, import.meta.url), "utf8");
}

test("DOCX maps Latin and CJK font slots separately (meeting-minutes)", () => {
  const theme = resolveDocxTheme(themeCss("meeting-minutes"));
  assert.equal(theme.font.ascii, "Inter");
  assert.equal(theme.font.eastAsia, "Fangsong");
  assert.equal(theme.paragraph.run.font.ascii, "Inter");
  assert.equal(theme.paragraph.run.font.eastAsia, "Fangsong");
  const winPlatform = process.platform === "darwin" ? "PingFang SC" : "Microsoft YaHei";
  assert.equal(theme.headings[1].run.font.ascii, winPlatform);
  assert.equal(theme.headings[1].run.font.eastAsia, winPlatform);
  const xml = docxOf(
    [
      { kind: "heading", level: 1, text: "标题 title" },
      { kind: "paragraph", text: "正文 body" },
    ],
    theme
  ).get("word/document.xml");
  assert.ok(xml.includes('<w:rFonts w:ascii="Inter" w:hAnsi="Inter" w:eastAsia="Fangsong" w:cs="Inter"/>'));
  assert.ok(!xml.includes("Heiti TC"), "legacy Heiti TC never written to Word rFonts");
  assert.ok(
    xml.includes(`<w:rFonts w:ascii="${winPlatform}" w:hAnsi="${winPlatform}" w:eastAsia="${winPlatform}" w:cs="${winPlatform}"/>`)
  );
});

test("CJK font detection ignores Latin names containing sc/tc substrings", () => {
  const orbit = resolveDocxTheme(themeCss("8-bit-orbit"));
  assert.equal(orbit.font.ascii, "Chakra Petch");
  assert.equal(orbit.font.eastAsia, "Noto Sans SC");
  const pink = resolveDocxTheme(themeCss("pink-script-dark"));
  assert.equal(pink.font.ascii, "Inter");
  assert.equal(pink.font.eastAsia, "Noto Sans SC");
});

test("A4 page margins use 20mm left/right and 15mm top/bottom", () => {
  const theme = defaultDocxTheme();
  assert.deepEqual(theme.page, { topTwips: 850, rightTwips: 1134, bottomTwips: 850, leftTwips: 1134 });
  assert.equal(theme.contentWidthTwips, 9638);
  const xml = docxOf([{ kind: "paragraph", text: "hi" }], theme).get("word/document.xml");
  assert.ok(xml.includes('<w:pgSz w:w="11906" w:h="16838"/>'));
  assert.ok(
    xml.includes(
      '<w:pgMar w:top="850" w:right="1134" w:bottom="850" w:left="1134" w:header="720" w:footer="720" w:gutter="0"/>'
    )
  );
});

test("linked badges embed real clickable drawings, soft breaks and atLeast CSS line height", async () => {
  const png = makePngDataUrl(100, 20);
  const md = [
    "# First Heading",
    "",
    `[![Star on GitHub](${png})](https://example.com/star)`,
    "",
    `[![VS Code](${png})](https://code.visualstudio.com/) <br>`,
    `[![TypeScript](${png})](https://www.typescriptlang.org/)`,
  ].join("\n");
  const theme = defaultDocxTheme();
  const blocks = await toDocBlocks(parseBlocks(md));
  const xml = docxOf(blocks, theme).get("word/document.xml");

  assert.equal(xml.split("<w:drawing>").length - 1, 3, "all three linked badges render as images, not alt text");
  const hyperlinkChunks = xml.split("<w:hyperlink").slice(1);
  assert.equal(
    hyperlinkChunks.filter((chunk) => chunk.split("</w:hyperlink>")[0].includes("<w:drawing>")).length,
    3,
    "badge images are clickable w:hyperlink"
  );
  assert.ok(!xml.includes(">Star on GitHub<") && !xml.includes(">VS Code<"), "no alt-only text fallback");

  const paras = xml.match(/<w:p>[\s\S]*?<\/w:p>/g) ?? [];
  const twoBadgePara = paras.find((p) => p.split("<w:drawing>").length - 1 === 2);
  assert.ok(twoBadgePara?.includes("<w:br/>"), "soft newline between two badges becomes <w:br/>");

  const firstH1 = paras.find((p) => p.includes("First Heading"));
  assert.ok(firstH1 && /<w:spacing[^>]*w:before="0"/.test(firstH1), "first heading before=0 (flush top)");
  assert.ok(
    theme.paragraph.lineHeightTwips !== undefined &&
      xml.includes(`w:line="${theme.paragraph.lineHeightTwips}" w:lineRule="atLeast"`),
    "body uses exact CSS lineHeightTwips with atLeast"
  );
  // 代码行高取 max(pre strut, code 行高)，按默认 BASE_CSS（16px×1.62 = 25.92px）为 389 twips
  assert.equal(theme.codeBlock.lineHeightTwips, Math.round(16 * 1.62 * 15));
});

test("images scale to page/cell container width, fixed table layout and HTML width respected", async () => {
  const wide = makePngDataUrl(1200, 600);
  const md = [
    `![wide](${wide})`,
    "",
    "| A | B | C | D |",
    "| --- | --- | --- | --- |",
    `| ![t](${wide}) | ![t](${wide}) | ![t](${wide}) | ![t](${wide}) |`,
    "",
    `<img src="${wide}" width="120" alt="sized" />`,
  ].join("\n");
  const theme = defaultDocxTheme();
  const blocks = await toDocBlocks(parseBlocks(md));
  const xml = docxOf(blocks, theme).get("word/document.xml");

  assert.ok(xml.includes('<w:tblLayout w:type="fixed"/>'), "table uses fixed layout");
  const tableXml = xml.slice(xml.indexOf("<w:tbl>"), xml.indexOf("</w:tbl>"));
  const cellExtents = [...tableXml.matchAll(/<wp:extent cx="(\d+)" cy="(\d+)"/g)];
  assert.equal(cellExtents.length, 4, "four cell images rendered");
  const colTwips = Math.floor(theme.contentWidthTwips / 4);
  const maxInnerEmu =
    colTwips * 635 - (theme.table.cellPadding.left + theme.table.cellPadding.right) * 635 - 8 * 9525;
  for (const m of cellExtents) {
    const w = Number(m[1]);
    const h = Number(m[2]);
    assert.ok(w <= maxInnerEmu, `cell image width ${w} fits inner cell width ${maxInnerEmu}`);
    assert.ok(Math.abs(w / h - 2) < 0.02, "cell image aspect ratio preserved");
  }
  assert.ok(xml.includes('cx="1143000"'), "explicit HTML img width=120 respected");
});

test("PDF line-height CSS uses the exact same twips as Word paragraph line spacing", () => {
  const themeCss = readFileSync(new URL("../themes/meeting-minutes.css", import.meta.url), "utf8");
  const theme = resolveDocxTheme(themeCss);
  const css = pdfLineHeightCss(theme);

  const expected = [
    [".colamd-document, .colamd-document p", paragraphLineTwips(theme.paragraph)],
    ...[1, 2, 3, 4, 5, 6].map((l) => [`.colamd-document h${l}`, paragraphLineTwips(theme.headings[l])]),
    [".colamd-document ul, .colamd-document ol, .colamd-document li, .colamd-document li p", paragraphLineTwips(theme.listItem)],
    [".colamd-document blockquote, .colamd-document blockquote p", paragraphLineTwips(theme.quote)],
    [".colamd-document pre, .colamd-document pre code", paragraphLineTwips(theme.codeBlock)],
    [".colamd-document th, .colamd-document thead th", paragraphLineTwips(theme.table.header)],
    [".colamd-document td, .colamd-document tbody td", paragraphLineTwips(theme.table.cell)],
  ];
  for (const [selector, twips] of expected) {
    const rule = css.split("\n").find((line) => line.startsWith(`${selector} {`));
    assert.ok(rule, `rule emitted for ${selector}`);
    const m = /line-height:\s*([\d.]+)pt/.exec(rule);
    assert.ok(m, `pt line-height emitted for ${selector}`);
    assert.equal(Math.round(Number(m[1]) * 20), twips, `${selector} twips match Word`);
  }

  // Word 段落与 PDF 行距取自同一 paragraphLineTwips 函数（w:line 配 atLeast）。
  const xml = docxOf([{ kind: "paragraph", text: "hi" }], theme).get("word/document.xml");
  assert.ok(xml.includes(`w:line="${paragraphLineTwips(theme.paragraph)}" w:lineRule="atLeast"`));

  // extraPrintCss 排在 DOCUMENT_PRINT_CSS 之后且转义 </style>，确保层叠覆盖生效。
  const html = renderThemePreviewDocument(
    { id: "t", title: "t", tone: "light" },
    themeCss,
    "正文",
    { print: true, extraPrintCss: css }
  );
  assert.ok(html.indexOf("data-colamd-print") < html.indexOf("data-colamd-leading"));
  assert.ok(html.includes("data-colamd-leading"), "leading style block included");
});

