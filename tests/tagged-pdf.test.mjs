import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PDFDocument, StandardFonts } from "pdf-lib";
import {
  collectMarkdownStructure,
  finalizeTaggedPdf,
  inspectPdfStructure,
} from "../dist/tagged-pdf.js";
import { checkTaggedPdfStructure } from "../dist/pdf-check.js";

const CLI = fileURLToPath(new URL("../dist/cli.js", import.meta.url));

async function blankPdf() {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText("Sample heading text for pdf-check.", { x: 40, y: 780, size: 12, font });
  return Buffer.from(await doc.save({ useObjectStreams: false }));
}

test("collectMarkdownStructure reads headings, lists, tables, links and skips fences/comments", () => {
  const md = `<!-- deck
title: Demo
-->
# 标题一

## 小节

段落含 [链接](https://example.com) 文本。

\`\`\`md
# 这是代码里的假标题
\`\`\`

- 条目一
- 条目二

| 列A | 列B |
| --- | --- |
| 1 | 2 |
`;
  const nodes = collectMarkdownStructure(md);
  const headings = nodes.filter((n) => n.kind === "heading").map((n) => n.level);
  assert.deepEqual(headings, [1, 2]);
  assert.ok(nodes.some((n) => n.kind === "list"));
  assert.ok(nodes.some((n) => n.kind === "table"));
  assert.ok(nodes.some((n) => n.kind === "link"));
});

test("inspectPdfStructure reports untagged PDFs as tagged: false", async () => {
  const info = await inspectPdfStructure(await blankPdf());
  assert.equal(info.tagged, false);
  assert.equal(info.hasMarkInfo, false);
  assert.equal(info.hasStructTreeRoot, false);
  assert.deepEqual(info.headingLevels, []);
});

test("finalizeTaggedPdf injects a fallback structure tree with heading levels and metadata", async () => {
  const md = "# 标题一\n\n## 小节\n\n段落 [链接](https://example.com)\n\n- 列表项\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n";
  const result = await finalizeTaggedPdf(await blankPdf(), { markdown: md });
  assert.equal(result.injectedStructure, true);
  assert.equal(result.structure.tagged, true);
  assert.equal(result.structure.hasMarkInfo, true);
  assert.equal(result.structure.marked, true);
  assert.equal(result.structure.hasStructTreeRoot, true);
  assert.deepEqual(result.structure.headingLevels, [1, 2]);
  assert.equal(result.structure.lang, "zh-CN");
  const raw = result.buffer.toString("latin1");
  for (const token of ["/MarkInfo", "/StructTreeRoot", "/StructElem", "/S /H1", "/S /H2", "/S /L", "/S /Table", "/S /Link"]) {
    assert.ok(raw.includes(token), `tagged PDF should contain ${token}`);
  }
  // 产物仍是合法可解析 PDF
  const reloaded = await PDFDocument.load(result.buffer);
  assert.equal(reloaded.getPageCount(), 1);
});

test("finalizeTaggedPdf keeps an existing structure tree and is idempotent", async () => {
  const first = await finalizeTaggedPdf(await blankPdf(), { markdown: "# A\n\n## B\n" });
  const second = await finalizeTaggedPdf(first.buffer, { markdown: "# A\n\n## B\n" });
  assert.equal(second.injectedStructure, false);
  assert.equal(second.structure.tagged, true);
  assert.deepEqual(second.structure.headingLevels, [1, 2]);
  assert.equal(second.structure.structElementCount, first.structure.structElementCount);
});

test("PDF-07: untagged PDF passes with no issue by default, fails MUST when tagged is expected", async () => {
  const plain = await blankPdf();
  const relaxed = await checkTaggedPdfStructure(plain, {});
  assert.equal(relaxed.tagged, false);
  assert.equal(relaxed.issues.length, 0);

  const strict = await checkTaggedPdfStructure(plain, { tagged: true });
  assert.equal(strict.issues.length, 1);
  assert.equal(strict.issues[0].ruleId, "PDF-07");
  assert.equal(strict.issues[0].level, "MUST");
  assert.match(strict.issues[0].message, /结构标签/);
});

test("PDF-07: tagged PDF passes; skipped heading levels produce a SHOULD warning", async () => {
  const goodMd = "# A\n\n## B\n\n### C\n";
  const good = await finalizeTaggedPdf(await blankPdf(), { markdown: goodMd });
  const passed = await checkTaggedPdfStructure(good.buffer, { tagged: true });
  assert.equal(passed.tagged, true);
  assert.deepEqual(passed.issues, []);

  const skipMd = "# A\n\n### C\n";
  const skip = await finalizeTaggedPdf(await blankPdf(), { markdown: skipMd });
  const warned = await checkTaggedPdfStructure(skip.buffer, { tagged: true });
  assert.equal(warned.issues.length, 1);
  assert.equal(warned.issues[0].ruleId, "PDF-07");
  assert.equal(warned.issues[0].level, "SHOULD");
  assert.match(warned.issues[0].message, /标题层级不连续/);
});

test("--tagged flag is exposed on export-pdf, export-slides, ppt and check-pdf", () => {
  for (const command of ["export-pdf", "export-slides", "ppt", "check-pdf"]) {
    const result = spawnSync(process.execPath, [CLI, command, "--help"], {
      encoding: "utf-8",
      env: { ...process.env, FORCE_COLOR: "0" },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.includes("--tagged"), `${command} --help should expose --tagged`);
  }
});
