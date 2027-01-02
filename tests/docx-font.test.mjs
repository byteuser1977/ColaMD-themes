import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildDocx } from "../dist/dsh-office.js";
import { resolveDocxTheme, defaultDocxTheme, inlineRuns } from "../dist/docx-theme.js";
import { exportDocument } from "../dist/dsh-export.js";
import {
  concreteDocxFontFamilies,
  crossPlatformFontAltName,
  isCjkFontFamily,
  resolveDocxFont,
  symbolFontFamily,
} from "../dist/docx-font.js";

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

function docxOf(input) {
  return zipEntries(buildDocx(input));
}

// ── 统一字体映射优先级：拉丁/中文槽分离、平台回退、mono 兜底 ──

test("Latin-only stack uses platform CJK fallback for eastAsia, never a Latin-only font", () => {
  const win = resolveDocxFont('"Georgia", serif', { ascii: "Calibri", eastAsia: "SimSun" }, { platform: "win32" });
  assert.deepEqual(win, { ascii: "Georgia", eastAsia: "Microsoft YaHei" });
  const mac = resolveDocxFont('"Georgia", serif', { ascii: "Calibri", eastAsia: "SimSun" }, { platform: "darwin" });
  assert.equal(mac.eastAsia, "PingFang SC");
  const linux = resolveDocxFont('"Georgia", serif', { ascii: "Calibri", eastAsia: "SimSun" }, { platform: "linux" });
  assert.equal(linux.eastAsia, "Noto Sans CJK SC");
});

test("unquoted fangsong maps to FangSong while quoted Fangsong keeps its name", () => {
  const bare = resolveDocxFont('fangsong, "Inter", "Noto Serif SC", serif', { ascii: "Calibri", eastAsia: "SimSun" }, { platform: "win32" });
  assert.equal(bare.ascii, "Inter");
  assert.equal(bare.eastAsia, "FangSong");
  const quoted = resolveDocxFont('"Fangsong", serif', { ascii: "Calibri", eastAsia: "SimSun" }, { platform: "win32" });
  assert.equal(quoted.eastAsia, "Fangsong");
});

test("mono stacks resolve platform-native monospace with CJK fallback, not SFMono-Regular or proportional body font", () => {
  const fallback = { ascii: "Segoe UI", eastAsia: "Microsoft YaHei" };
  const stack = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  assert.deepEqual(resolveDocxFont(stack, fallback, { mono: true, platform: "win32" }), { ascii: "Consolas", eastAsia: "Microsoft YaHei" });
  assert.deepEqual(resolveDocxFont(stack, fallback, { mono: true, platform: "darwin" }), { ascii: "Menlo", eastAsia: "PingFang SC" });
  assert.deepEqual(resolveDocxFont(stack, fallback, { mono: true, platform: "linux" }), { ascii: "DejaVu Sans Mono", eastAsia: "Noto Sans CJK SC" });
  assert.equal(resolveDocxFont(undefined, fallback, { mono: true }).ascii !== "", true);
});

test("default BASE_CSS code fonts resolve to native platform monospace, and inline code inherits code font", () => {
  const winTheme = resolveDocxTheme("");
  assert.notEqual(winTheme.codeBlock.run.font.ascii, "SFMono-Regular");
  assert.notEqual(winTheme.inline.code.font.ascii, winTheme.paragraph.run.font.ascii);
  assert.equal(winTheme.inline.code.font.ascii, winTheme.codeBlock.run.font.ascii);
});

test("pure local() @font-face aliases expand to real OS font names; url() faces stay intact", () => {
  const css = `
    @font-face { font-family: "Alias CJK"; src: local("Source Han Serif SC"), local("SimSun"); }
    @font-face { font-family: "Web Font"; src: url("https://example.com/f.woff2") format("woff2"); }
    .colamd-document { font-family: "Alias CJK", "Web Font", serif; }
  `;
  const theme = resolveDocxTheme(css);
  assert.equal(theme.font.eastAsia, "Source Han Serif SC");
  assert.equal(theme.font.ascii, "Web Font", "url() @font-face family is a real webfont name, kept verbatim");
});

test("CSS hyphenated Source Han family names normalize to space-separated Word names", () => {
  const font = resolveDocxFont("source-han-sans-sc, sans-serif", { ascii: "Segoe UI", eastAsia: "Microsoft YaHei" }, { platform: "win32" });
  assert.equal(font.eastAsia.toLowerCase(), "source han sans sc");
});

// ── 特殊字符与东亚标点适配 ──

test("task checkbox and math/arrow symbols split into platform symbol font runs", () => {
  const sym = symbolFontFamily();
  const xml = docxOf({
    blocks: [
      { kind: "list", ordered: false, items: ["done"], checked: [true] },
      { kind: "code", text: "a → b ≠ c" },
    ],
    theme: defaultDocxTheme(),
  }).get("word/document.xml");
  assert.ok(xml.includes(`w:ascii="${sym}"`), `symbol font ${sym} used in rFonts`);
  const arrowRun = xml.match(/<w:r><w:rPr>(?:(?!<\/w:r>).)*?→(?:(?!<\/w:r>).)*?<\/w:r>/)?.[0] ?? "";
  assert.ok(arrowRun.includes(`w:ascii="${sym}"`), "arrow glyph assigned symbol font");
  assert.ok(arrowRun.includes('w:eastAsia="' + sym + '"'), "symbol run sets eastAsia slot too");
  assert.ok(xml.includes("a →") || xml.includes(">a <"), "non-symbol code text kept in mono runs");
});

test("CJK ambiguous punctuation gets w:hint=eastAsia while plain Latin/CJK runs omit hint", () => {
  const xml = docxOf({
    blocks: [{ kind: "paragraph", text: "你好，世界" }, { kind: "paragraph", text: "hello world" }],
    theme: defaultDocxTheme(),
  }).get("word/document.xml");
  const cjkPara = xml.match(/<w:p>(?:(?!<\/w:p>).)*你好，世界(?:(?!<\/w:p>).)*<\/w:p>/)?.[0] ?? "";
  const enPara = xml.match(/<w:p>(?:(?!<\/w:p>).)*hello world(?:(?!<\/w:p>).)*<\/w:p>/)?.[0] ?? "";
  assert.ok(cjkPara.includes('w:hint="eastAsia"'), "fullwidth comma / CJK run uses eastAsia hint");
  assert.ok(!enPara.includes('w:hint="eastAsia"'), "pure ASCII run does not need eastAsia hint");
});

// ── 编号字体、fontTable 与 meta 字体覆盖 ──

test("numbering cycles bullet marks, uses theme font for decimals, and stays free of hardcoded Arial", () => {
  const theme = resolveDocxTheme(".colamd-document { font-family: Georgia, serif; }");
  const numbering = docxOf({ blocks: [{ kind: "list", ordered: true, items: ["a", "b"] }], theme }).get("word/numbering.xml");
  assert.ok(numbering.includes('<w:lvlText w:val="○"/>'), "level 1 bullet uses hollow circle");
  assert.ok(numbering.includes('<w:lvlText w:val="■"/>'), "level 2 bullet uses square");
  assert.ok(!numbering.includes('w:ascii="Arial"'), "decimal/bullet fonts come from theme or symbol font, not hardcoded Arial");
  assert.ok(numbering.includes(`w:ascii="${theme.listItem.run.font.ascii}"`), "decimal numbering uses theme list font");
});

test("fontTable.xml is packaged, related, and provides cross-platform altName mappings", () => {
  const files = docxOf({
    blocks: [
      { kind: "image", data: new Uint8Array([1, 2, 3]), mime: "image/png", ext: "png", width: 10, height: 10 },
      { kind: "paragraph", text: "see [x](https://example.com)" },
    ],
    theme: defaultDocxTheme(),
  });
  const fontTable = files.get("word/fontTable.xml") ?? "";
  assert.ok(fontTable.startsWith("<?xml"), "fontTable.xml emitted");
  assert.ok(files.get("[Content_Types].xml").includes("/word/fontTable.xml"), "fontTable content type registered");
  assert.ok(files.get("word/_rels/document.xml.rels").includes('Target="fontTable.xml"'), "fontTable relationship registered");
  assert.ok(fontTable.includes('<w:font w:name="PingFang SC"><w:altName w:val="Microsoft YaHei"/>'), "Mac CJK font has Windows altName");

  const rels = files.get("word/_rels/document.xml.rels");
  const doc = files.get("word/document.xml");
  for (const m of doc.matchAll(/r:id="(rId\d+)"/g)) {
    assert.ok(rels.includes(`Id="${m[1]}"`), `relationship ${m[1]} exists in rels (no rId collision with fontTable)`);
  }
});

test("buildDocx honors meta.fontBody / meta.fontMono without mutating cached default theme", () => {
  const cachedBefore = defaultDocxTheme().paragraph.run.font.ascii;
  const xml = docxOf({
    blocks: [
      { kind: "paragraph", text: "正文 body" },
      { kind: "code", text: "code();" },
    ],
    meta: { fontBody: '"Georgia", "Kaiti SC", serif', fontMono: '"JetBrains Mono", Consolas, monospace' },
  }).get("word/document.xml");
  assert.ok(xml.includes('w:ascii="Georgia"') && xml.includes('w:eastAsia="Kaiti SC"'), "meta.fontBody applied to body runs");
  assert.ok(xml.includes('w:ascii="JetBrains Mono"'), "meta.fontMono applied to code runs");
  assert.equal(defaultDocxTheme().paragraph.run.font.ascii, cachedBefore, "cached default theme not mutated");

  // inlineRuns 不受 meta 污染
  const runs = inlineRuns("plain", defaultDocxTheme().paragraph.run, defaultDocxTheme());
  assert.equal(runs[0].run.font.ascii, cachedBefore);
});

// ── TC 后缀字体的跨平台回退与双系统导出兼容 ──

const TC_THEMES = ["meeting-minutes", "soft-editorial", "broadside", "pink-script-dark", "emerald-editorial", "editorial-forest"];
const NON_NATIVE_TC_RE = /(?:^|[\s_-])tc$/i;

function themeCssByName(name) {
  return readFileSync(new URL(`../themes/${name}.css`, import.meta.url), "utf8");
}

function collectWordFonts(files) {
  const names = new Set();
  for (const part of ["word/document.xml", "word/styles.xml", "word/numbering.xml", "word/fontTable.xml"]) {
    const xml = files.get(part) ?? "";
    for (const m of xml.matchAll(/<w:rFonts\b[^>]*>/g)) {
      for (const attr of ["w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"]) {
        const v = m[0].match(new RegExp(`${attr}="([^"]+)"`))?.[1];
        if (v) names.add(v);
      }
    }
    for (const m of xml.matchAll(/<w:font\s+w:name="([^"]+)"/g)) names.add(m[1]);
  }
  return [...names];
}

test("TC-suffixed non-native fonts resolve to target-OS native CJK fonts, never verbatim TC names", () => {
  const fallback = { ascii: "Segoe UI", eastAsia: "Microsoft YaHei" };

  const winHeiti = resolveDocxFont('"Heiti TC", "Heiti", "Noto Sans SC", "Microsoft YaHei", sans-serif', fallback, { platform: "win32" });
  assert.deepEqual(winHeiti, { ascii: "Microsoft YaHei", eastAsia: "Microsoft YaHei" });
  const winPingFang = resolveDocxFont('"PingFang TC", "Noto Sans TC", sans-serif', fallback, { platform: "win32" });
  assert.deepEqual(winPingFang, { ascii: "Microsoft YaHei", eastAsia: "Microsoft YaHei" });
  const winWebfont = resolveDocxFont('"LXGW WenKai TC", serif', fallback, { platform: "win32" });
  assert.equal(winWebfont.eastAsia, "Microsoft YaHei");
  assert.equal(NON_NATIVE_TC_RE.test(winWebfont.eastAsia), false);

  // canonical hyphenated names (noto-serif-tc) must also be caught after normalization
  const hyphenated = concreteDocxFontFamilies("noto-serif-tc, sans-serif", new Map(), "win32");
  assert.deepEqual(hyphenated, ["Microsoft YaHei"]);

  // Latin slot from original stack stays intact when present; only CJK TC font is replaced
  const latinKept = resolveDocxFont('"Georgia", "Source Han Serif TC", serif', fallback, { platform: "win32" });
  assert.deepEqual(latinKept, { ascii: "Georgia", eastAsia: "Microsoft YaHei" });

  // macOS natively ships PingFang TC (keep it), while legacy Heiti TC / Google TC / LXGW TC are not guaranteed
  const macPingFang = resolveDocxFont('"PingFang TC", sans-serif', { ascii: "Helvetica Neue", eastAsia: "PingFang SC" }, { platform: "darwin" });
  assert.deepEqual(macPingFang, { ascii: "PingFang TC", eastAsia: "PingFang TC" });
  for (const family of ['"Heiti TC"', '"Noto Sans TC"', '"Noto Serif TC"', '"LXGW WenKai TC"']) {
    const mac = resolveDocxFont(`${family}, sans-serif`, { ascii: "Helvetica Neue", eastAsia: "PingFang SC" }, { platform: "darwin" });
    assert.equal(mac.eastAsia, "PingFang SC", `${family} falls back to native PingFang SC on macOS`);
    assert.equal(NON_NATIVE_TC_RE.test(mac.eastAsia), false);
  }
});

test("meta.fontBody / meta.fontMono with TC names also fall back per target platform", () => {
  const theme = resolveDocxTheme("", { platform: "win32" });
  const xml = docxOf({
    platform: "win32",
    blocks: [{ kind: "paragraph", text: "正文 body" }, { kind: "code", text: "let a = 1;" }],
    meta: { fontBody: '"PingFang TC", "Heiti TC", sans-serif', fontMono: '"Heiti TC", monospace' },
    theme,
  }).get("word/document.xml");
  assert.ok(!/(?:^|[\s_-])TC"/i.test(xml), "no TC font names in generated runs");
  assert.ok(xml.includes('w:eastAsia="Microsoft YaHei"'), "meta TC override degrades to native Microsoft YaHei on Windows");
});

test("PingFang TC provides Microsoft YaHei altName for cross-platform fontTable", () => {
  assert.equal(crossPlatformFontAltName("PingFang TC"), "Microsoft YaHei");
});

test("end-to-end DOCX export of all TC-containing themes stays free of non-native TC fonts on Windows and macOS", async () => {
  const markdown = "# 标题 Heading\n\n正文 body **粗体 bold**\n\n- 列表 item\n\n```js\nconst x = 1;\n```\n";
  const nativeWinCjk = new Set(["Microsoft YaHei", "SimSun", "SimHei", "KaiTi", "FangSong", "DengXian", "Microsoft JhengHei", "PMingLiU"]);

  for (const name of TC_THEMES) {
    const css = themeCssByName(name);
    const themeEntry = { id: name, tokens: { accent: "#2563eb" } };

    for (const platform of ["win32", "darwin"]) {
      const file = await exportDocument({
        format: "docx",
        mode: "document",
        markdown,
        theme: themeEntry,
        css,
        title: `tc-${name}-${platform}`,
        platform,
      });
      assert.ok(file.filename.endsWith(".docx"), `${name} ${platform} exported as .docx`);
      const entries = zipEntries(file.bytes);
      const documentXml = entries.get("word/document.xml") ?? "";
      const stylesXml = entries.get("word/styles.xml") ?? "";
      assert.ok(documentXml.includes("标题") && documentXml.includes("正文"), `${name} ${platform} text preserved`);
      assert.ok(documentXml.length > 0 && stylesXml.length > 0);

      const fontNames = collectWordFonts(entries);
      const badTc = fontNames.filter((f) =>
        platform === "darwin" ? NON_NATIVE_TC_RE.test(f) && f.toLowerCase() !== "pingfang tc" : NON_NATIVE_TC_RE.test(f)
      );
      assert.deepEqual(badTc, [], `${name} ${platform} must not reference non-native TC fonts: ${badTc.join(", ")}`);
      assert.ok(!fontNames.includes("Heiti"), `${name} ${platform} must not select non-standard bare Heiti`);

      // eastAsia slots in rFonts must never point to Latin-only fonts
      for (const rFonts of (documentXml + stylesXml).matchAll(/<w:rFonts\b[^>]*>/g)) {
        for (const m of rFonts[0].matchAll(/w:eastAsia="([^"]+)"/g)) {
          assert.ok(isCjkFontFamily(m[1]) || m[1] === symbolFontFamily(platform), `eastAsia font ${m[1]} supports CJK`);
        }
      }

      if (name === "meeting-minutes") {
        const expected = platform === "win32" ? "Microsoft YaHei" : "PingFang SC";
        assert.ok(documentXml.includes(`w:eastAsia="${expected}"`), `${name} ${platform} heading uses native ${expected}`);
        if (platform === "win32") assert.ok(nativeWinCjk.has(expected));
      }
    }
  }
});

// ── OS 原生字体替代映射与平台无关的符号字体 ──

test("cross-OS font substitution maps platform-specific families to closest native equivalents", () => {
  const fallback = { ascii: "Segoe UI", eastAsia: "Microsoft YaHei" };

  assert.equal(resolveDocxFont('"Segoe UI", sans-serif', fallback, { platform: "win32" }).ascii, "Segoe UI");
  assert.equal(resolveDocxFont('"Segoe UI", sans-serif', fallback, { platform: "darwin" }).ascii, "Helvetica Neue");
  assert.equal(resolveDocxFont('"Segoe UI", sans-serif', fallback, { platform: "linux" }).ascii, "Noto Sans");
  assert.equal(resolveDocxFont('"Helvetica Neue", sans-serif', fallback, { platform: "win32" }).ascii, "Arial");
  assert.equal(resolveDocxFont('"Helvetica Neue", sans-serif', fallback, { platform: "linux" }).ascii, "Liberation Sans");
  assert.equal(resolveDocxFont('"Consolas", monospace', fallback, { platform: "darwin", mono: true }).ascii, "Menlo");
  assert.equal(resolveDocxFont('"Consolas", monospace', fallback, { platform: "linux", mono: true }).ascii, "DejaVu Sans Mono");
  assert.equal(resolveDocxFont('"Menlo", monospace', fallback, { platform: "win32", mono: true }).ascii, "Consolas");

  // CJK cross-platform families resolve to each OS's installed standard font
  assert.equal(resolveDocxFont('"Microsoft YaHei", sans-serif', fallback, { platform: "darwin" }).eastAsia, "PingFang SC");
  assert.equal(resolveDocxFont('"Microsoft YaHei", sans-serif', fallback, { platform: "linux" }).eastAsia, "Noto Sans CJK SC");
  assert.equal(resolveDocxFont('"SimSun", serif', fallback, { platform: "darwin" }).eastAsia, "Songti SC");
  assert.equal(resolveDocxFont('"SimSun", serif', fallback, { platform: "linux" }).eastAsia, "Noto Serif CJK SC");
  assert.equal(resolveDocxFont('"Heiti", sans-serif', fallback, { platform: "win32" }).eastAsia, "Microsoft YaHei");
  assert.equal(resolveDocxFont('"Heiti", sans-serif', fallback, { platform: "darwin" }).eastAsia, "PingFang SC");
  assert.equal(resolveDocxFont("fangsong, serif", fallback, { platform: "darwin" }).eastAsia, "STFangsong");

  // Theme webfonts stay verbatim (Word resolves them or uses fontTable altName)
  assert.equal(resolveDocxFont('"Inter", "Noto Sans SC", sans-serif', fallback, { platform: "win32" }).ascii, "Inter");
});

test("docx symbol runs, numbering bullets and fontTable follow target platform instead of host platform", () => {
  const blocks = [
    { kind: "paragraph", text: "完成 ☑ a → b" },
    { kind: "list", ordered: false, items: ["item"] },
  ];
  for (const [platform, symbol] of [
    ["win32", "Segoe UI Symbol"],
    ["darwin", "Apple Symbols"],
    ["linux", "DejaVu Sans"],
  ]) {
    const files = zipEntries(buildDocx({ blocks, theme: defaultDocxTheme(platform), platform }));
    const documentXml = files.get("word/document.xml") ?? "";
    const numberingXml = files.get("word/numbering.xml") ?? "";
    const fontTableXml = files.get("word/fontTable.xml") ?? "";
    assert.ok(documentXml.includes(`w:ascii="${symbol}"`), `${platform} symbol runs use ${symbol}`);
    assert.ok(numberingXml.includes(`w:ascii="${symbol}"`), `${platform} bullet numbering uses ${symbol}`);
    assert.ok(fontTableXml.includes(`w:font w:name="${symbol}"`), `${platform} fontTable lists ${symbol}`);
  }
});

test("font substitution keeps size, weight, italic and color attributes intact", () => {
  const css = `
    .colamd-document { font-family: "Segoe UI", sans-serif; }
    .colamd-document h1 { font-family: "Segoe UI", sans-serif; font-size: 32px; font-weight: 800; font-style: italic; color: #123456; }
  `;
  const win = resolveDocxTheme(css, { platform: "win32" }).headings[1].run;
  const mac = resolveDocxTheme(css, { platform: "darwin" }).headings[1].run;
  assert.equal(win.font.ascii, "Segoe UI");
  assert.equal(mac.font.ascii, "Helvetica Neue");
  assert.equal(mac.size, win.size);
  assert.equal(mac.bold, win.bold);
  assert.equal(mac.italic, win.italic);
  assert.equal(mac.color, win.color);
});
