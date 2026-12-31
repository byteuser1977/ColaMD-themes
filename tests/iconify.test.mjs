import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  parseIconToken,
  parseIconTokens,
  replaceIconTokens,
} from "../dist/slides-markdown.js";
import {
  IconifyError,
  inlineIconTokensInMarkdown,
  resolveIconColorFromCss,
  resolveMarkdownIcons,
  sanitizeIconSvg,
} from "../dist/iconify.js";
import { renderInline, renderSlidesDocument, renderThemePreviewDocument } from "../dist/dsh-preview.js";
import { exportDocument } from "../dist/dsh-export.js";
import { parseThemeCss } from "../dist/dsh-theme-catalog.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CLI = join(ROOT, "dist", "cli.js");

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), "colamd-icon-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const sampleSvg = (color = "currentColor") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="${color}" d="M4 4h16v16H4z"/></svg>`;

function decodeDataUrl(tag) {
  const m = /src="data:image\/svg\+xml;base64,([^"]+)"/.exec(tag);
  assert.ok(m, `missing data url in ${tag.slice(0, 80)}`);
  return Buffer.from(m[1], "base64").toString("utf8");
}

// ── 1. Token syntax parsing ──

test("icon token parser recognizes collection/name tokens and rejects malformed names", () => {
  const md = [
    "Heading :icon-material-symbols:home: and :icon-mdi:rocket-launch: and :icon-lucide:circle-check:",
    "Bad: :icon-:home: :icon-mdi: :icon-mdi:Bad_Name: :icon-mdi:trailing-: :icon-mdi:double--dash: :icon-UPPER:home:",
    "Escaped: \\:icon-mdi:home:",
    "`inline :icon-mdi:home:`",
    "```text",
    "fence :icon-mdi:home:",
    "```",
    "<!-- :icon-mdi:home: -->",
  ].join("\n");

  const nodes = parseIconTokens(md);
  assert.deepEqual(
    nodes.map((n) => `${n.collection}:${n.name}`),
    ["material-symbols:home", "mdi:rocket-launch", "lucide:circle-check"]
  );
  for (const n of nodes) {
    assert.equal(n.kind, "icon");
    assert.equal(md.slice(n.from, n.to), n.raw);
  }
  assert.deepEqual(parseIconToken(":icon-mdi:rocket-launch:"), { collection: "mdi", name: "rocket-launch" });
  assert.equal(parseIconToken(":icon-mdi:Bad:"), null);

  const replaced = replaceIconTokens(md, () => "<ICON/>");
  assert.ok(replaced.includes("Heading <ICON/> and <ICON/> and <ICON/>"));
  assert.ok(replaced.includes(":icon-mdi:Bad_Name:"));
  assert.ok(replaced.includes("\\:icon-mdi:home:"));
  assert.ok(replaced.includes("`inline :icon-mdi:home:`"));
  assert.ok(replaced.includes("fence :icon-mdi:home:"));
});

test("icon token parser skips frontmatter and multi-line comments and CRLF offsets stay exact", () => {
  const md = "---\r\ntitle: :icon-mdi:skip:\r\n---\r\n<!-- multi\r\n:icon-mdi:skip2: -->\r\n正文 :icon-lucide:check: 尾";
  const nodes = parseIconTokens(md);
  assert.equal(nodes.length, 1);
  assert.equal(nodes[0].raw, ":icon-lucide:check:");
  assert.equal(md.slice(nodes[0].from, nodes[0].to), ":icon-lucide:check:");
});

// ── 2. Cache hit, offline resolution, theme color ──

test("Iconify fetch populates cache; offline and cache-hit runs do zero network calls and bake theme color", async (t) => {
  const cacheDir = tempDir(t);
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return { status: 200, body: sampleSvg() };
  };

  const first = await resolveMarkdownIcons(":icon-mdi:home: :icon-mdi:home:", {
    cacheDir,
    color: "#b91c1c",
    fetchImpl,
  });
  assert.equal(calls, 1, "duplicate icon tokens share one fetch");
  assert.ok(existsSync(join(cacheDir, "mdi--home.svg")));
  assert.equal(first.htmlByToken.size, 1);
  const baked = decodeDataUrl(first.htmlByToken.get(":icon-mdi:home:"));
  assert.ok(baked.includes('fill="#b91c1c"'), baked);
  assert.ok(!baked.includes("currentColor"));

  // Second call offline with a fetcher that must not run.
  const offline = await resolveMarkdownIcons("icon: :icon-mdi:home:", {
    cacheDir,
    offline: true,
    color: "#0ea5e9",
    fetchImpl: async () => {
      throw new Error("network must not be used in offline mode");
    },
  });
  assert.equal(offline.htmlByToken.size, 1);
  const recolored = decodeDataUrl(offline.htmlByToken.get(":icon-mdi:home:"));
  assert.ok(recolored.includes('fill="#0ea5e9"'), "raw cached SVG can be re-colored per theme");
  assert.ok(!recolored.includes("#b91c1c"));

  // Online call also prefers cache.
  const cachedOnline = await resolveMarkdownIcons(":icon-mdi:home:", { cacheDir, fetchImpl });
  assert.equal(calls, 1, "cache hit avoids network even when online");
  assert.equal(cachedOnline.degraded.length, 0);
});

test("resolveIconColorFromCss honors --slide-icon-color over --link-color and resolves var()", () => {
  const css = ":root { --link-color: #112233; --slide-icon-color: var(--link-color); }\nbody.theme-x { --link-color: #445566; }";
  assert.equal(resolveIconColorFromCss(css), "#445566");
  assert.equal(resolveIconColorFromCss(":root { --slide-icon-color: #abcdef; --link-color: #112233; }"), "#abcdef");
  assert.equal(resolveIconColorFromCss(":root {}", "#123456"), "#123456");
});

// ── 3. Invalid icon degradation & sanitization ──

test("HTTP 404 and malformed icon names degrade to literal text without failing export", async (t) => {
  const cacheDir = tempDir(t);
  const md = "valid :icon-mdi:known: missing :icon-mdi:not-there: invalid :icon-mdi:BAD:";
  const icons = await resolveMarkdownIcons(md, {
    cacheDir,
    fetchImpl: async (url) => (url.includes("not-there") ? { status: 404, body: "Not found" } : { status: 200, body: sampleSvg() }),
  });
  assert.ok(icons.htmlByToken.has(":icon-mdi:known:"));
  assert.deepEqual(icons.degraded, [":icon-mdi:not-there:"]);

  const rewritten = replaceIconTokens(md, (n) => icons.htmlByToken.get(n.raw));
  assert.ok(rewritten.includes('class="colamd-icon"'));
  assert.ok(rewritten.includes("missing :icon-mdi:not-there: invalid :icon-mdi:BAD:"));

  const inlineHtml = renderInline(md, icons.htmlByToken);
  assert.ok(inlineHtml.includes('src="data:image/svg+xml;base64,'), inlineHtml);
  assert.ok(inlineHtml.includes("missing :icon-mdi:not-there: invalid :icon-mdi:BAD:"));
});

test("sanitizeIconSvg strips event handlers and rejects script/foreignObject/non-svg payloads", () => {
  const cleaned = sanitizeIconSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" onload="evil()"><path d="M0 0h24v24H0z"/></svg>');
  assert.ok(cleaned !== null);
  assert.ok(!cleaned.includes("onload"));
  assert.equal(sanitizeIconSvg('<svg viewBox="0 0 24 24"><script>alert(1)</script><path d="M0 0h1v1H0z"/></svg>'), null);
  assert.equal(sanitizeIconSvg("<html>not svg</html>"), null);
  assert.equal(sanitizeIconSvg('<svg viewBox="0 0 1 1"><foreignObject><div>hi</div></foreignObject><rect width="1" height="1"/></svg>'), null);
});

// ── 4. Offline cache miss / network outage produces readable error and no partial artifact ──

test("offline cache miss throws IconifyError with a readable message before rendering", async (t) => {
  const cacheDir = tempDir(t);
  await assert.rejects(
    resolveMarkdownIcons(":icon-lucide:wifi-off:", {
      cacheDir,
      offline: true,
      fetchImpl: async () => ({ status: 200, body: sampleSvg() }),
    }),
    (err) => err instanceof IconifyError && /离线模式|offline mode/i.test(err.message) && err.message.includes("lucide:wifi-off")
  );

  await assert.rejects(
    resolveMarkdownIcons(":icon-lucide:wifi-off:", {
      cacheDir,
      fetchImpl: async () => ({ status: 503, body: "Service Unavailable" }),
    }),
    (err) => err instanceof IconifyError && err.message.includes("lucide:wifi-off")
  );
});

test("CLI export-slides --offline with cold icon cache fails non-zero and writes no PDF", async (t) => {
  const dir = tempDir(t);
  const deckPath = join(dir, "icon-deck.slides.md");
  const outPdf = join(dir, "out.pdf");
  const cacheDir = join(dir, "cold-icons");
  const deck = "<!-- deck\ntitle: Icon Offline Test\n-->\n\n<!-- slide: kpi -->\n\n## Icons\n\n- **99%** :icon-mdi:rocket-launch: uptime\n";
  const { writeFileSync } = await import("node:fs");
  writeFileSync(deckPath, deck, "utf8");

  const res = spawnSync(
    process.execPath,
    [CLI, "export-slides", deckPath, "--offline", "--icon-cache", cacheDir, "-o", outPdf, "--json"],
    { cwd: ROOT, encoding: "utf8", env: { ...process.env, FORCE_COLOR: "0" } }
  );
  assert.ok(res.status !== 0, res.stdout + res.stderr);
  const json = JSON.parse(res.stdout.trim().split(/\r?\n/)[0]);
  assert.equal(json.ok, false);
  assert.ok(!existsSync(outPdf), "no PDF must be written when icon resolution fails");
  assert.match(res.stdout + res.stderr, /lucide|mdi:rocket-launch|离线/i);
});

// ── 5. Shared inline path across preview / HTML / PDF surfaces ──

test("DSH preview and document renderers share the inline icon map and --slide-icon-color sizing CSS", (t) => {
  const cacheDir = tempDir(t);
  return resolveMarkdownIcons(":icon-mdi:home: `:icon-mdi:home:`", {
    cacheDir,
    color: "#123456",
    fetchImpl: async () => ({ status: 200, body: sampleSvg() }),
  }).then((icons) => {
    const entry = parseThemeCss("elegant-test", ":root { --link-color: #123456; }", 60, "custom", "elegant-test.css");
    const css = ":root { --bg-color: #fff; --text-color: #111; --link-color: #123456; }";
    const html = renderSlidesDocument(entry, css, "<!-- slide: cover -->\n\n# :icon-mdi:home: Title\n\nLead :icon-mdi:home:\n\n- `:icon-mdi:home:` code\n", {
      icons: icons.htmlByToken,
      print: true,
    });
    assert.ok(html.includes('class="colamd-icon"'), "slide heading/lead icons inline");
    assert.ok(html.includes("--slide-icon-color"), "slides.css exposes --slide-icon-color token");
    assert.ok(html.includes(":icon-mdi:home:</span>") || html.includes(":icon-mdi:home:"), "code span icon stays literal");

    const doc = renderThemePreviewDocument(entry, css, "# Hi :icon-mdi:home:\n\nText :icon-mdi:home:", {
      icons: icons.htmlByToken,
    });
    assert.ok(doc.includes('class="colamd-icon"'));
  });
});

test("inlineIconTokensInMarkdown replaces tokens for CM6 export while keeping code examples literal", async (t) => {
  const cacheDir = tempDir(t);
  const md = "## Icon :icon-lucide:star:\n\nUse `:icon-lucide:star:` syntax.\n\n- item :icon-lucide:star:";
  const { markdown } = await inlineIconTokensInMarkdown(md, {
    cacheDir,
    fetchImpl: async () => ({ status: 200, body: sampleSvg() }),
  });
  assert.equal((markdown.match(/<img class="colamd-icon"/g) || []).length, 2);
  assert.ok(markdown.includes("`:icon-lucide:star:`"));
});

test("exportDocument PPTX in offline cold cache fails before producing any file", async (t) => {
  const cacheDir = tempDir(t);
  const entry = parseThemeCss("test-theme", ":root { --link-color: #112233; }", 40, "custom", "test-theme.css");
  await assert.rejects(
    exportDocument({
      format: "pptx",
      mode: "slides",
      markdown: "<!-- slide: cover -->\n\n# Deck\n\n:icon-mdi:home:\n",
      theme: entry,
      css: ":root { --link-color: #112233; }",
      title: "Offline PPTX",
      iconOptions: { cacheDir, offline: true },
    }),
    (err) => err instanceof IconifyError
  );
});

test("exportDocument PPTX embeds cached icons as PNG media (or text fallback when Chrome is absent)", async (t) => {
  const cacheDir = tempDir(t);
  const { mkdirSync, writeFileSync } = await import("node:fs");
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(join(cacheDir, "lucide--zap.svg"), sampleSvg(), "utf8");
  writeFileSync(join(cacheDir, "mdi--check.svg"), sampleSvg(), "utf8");
  const entry = parseThemeCss("test-theme", ":root { --link-color: #0f766e; }", 40, "custom", "test-theme.css");
  const css = ":root { --link-color: #0f766e; }";
  const file = await exportDocument({
    format: "pptx",
    mode: "slides",
    markdown: "<!-- slide: matrix -->\n\n# Matrix\n\n- **Fast** :icon-lucide:zap: 秒开\n\n:icon-mdi:check:\n",
    theme: entry,
    css,
    title: "Icon PPTX",
    iconOptions: { cacheDir, offline: true },
  });
  assert.ok(file.bytes.length > 1000);
  const zipMod = await import("jszip").catch(() => null);
  assert.ok(zipMod, "jszip available for PPTX inspection");
  const zip = await zipMod.default.loadAsync(file.bytes);
  const hasPng = Object.keys(zip.files).some((k) => k.startsWith("ppt/media/") && k.endsWith(".png"));
  const puppeteerMod = await import("puppeteer");
  const chromeInstalled = existsSync(puppeteerMod.default.executablePath());
  if (chromeInstalled) {
    assert.ok(hasPng, "standalone icon rasterized to embedded PNG media");
  } else {
    assert.equal(hasPng, false, "no PNG media when Chromium is not installed");
  }
  // Either way, raw icon tokens never leak into PPTX slide XML.
  for (const key of Object.keys(zip.files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))) {
    const xml = await zip.files[key].async("string");
    assert.ok(!xml.includes(":icon-"), `raw icon token leaked in ${key}`);
  }
});

test("export CLI commands and ppt expose --icon-cache and --offline flags", () => {
  for (const cmd of ["export-slides", "export-html", "export-pdf", "export-pptx", "ppt"]) {
    const res = spawnSync(process.execPath, [CLI, cmd, "--help"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(res.status, 0, `${cmd} --help failed`);
    assert.ok(res.stdout.includes("--icon-cache"), `${cmd} missing --icon-cache`);
    assert.ok(res.stdout.includes("--offline"), `${cmd} missing --offline`);
  }
});
