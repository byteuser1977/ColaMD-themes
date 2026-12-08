#!/usr/bin/env node
/**
 * Render assets/social-preview.png — the Open Graph image GitHub attaches to
 * every shared link (repo Settings → Social preview, 1280×640).
 *
 * It is the single highest-leverage promotion asset: the same URL gets very
 * different click-through on Hacker News, Reddit and V2EX depending on the
 * thumbnail, and GitHub does not generate one for you.
 *
 * Reuses the thumbnails already produced by render-gallery.mjs, so re-run that
 * first if the themes changed.
 *
 *   node scripts/render-social-preview.mjs
 */
import { readFile, mkdir, writeFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const galleryDir = join(root, "assets", "gallery");
const outPath = join(root, "assets", "social-preview.png");

/** 实际可选主题数：themes/*.css（去掉 template.css）+ themes/core/*.css。 */
async function countThemes() {
  const top = (await readdir(join(root, "themes"))).filter(
    (f) => f.endsWith(".css") && f !== "template.css"
  );
  const core = (await readdir(join(root, "themes", "core"))).filter((f) => f.endsWith(".css"));
  return top.length + core.length;
}
const themeCount = await countThemes();

const W = 1280;
const H = 640;

// Four styles that differ most from each other, so the thumbnail reads as
// "there is range here" at 1/4 size rather than as four copies of one theme.
const PICKS = [
  { file: "elegant.png", label: "elegant" },
  { file: "swiss-design.png", label: "swiss-design" },
  { file: "retro-zine.png", label: "retro-zine" },
  { file: "pink-script-dark.png", label: "pink-script-dark" },
];

for (const { file } of PICKS) {
  if (!existsSync(join(galleryDir, file))) {
    throw new Error(`missing assets/gallery/${file} — run scripts/render-gallery.mjs first`);
  }
}

const cards = PICKS.map(
  ({ file, label }) => `
    <figure class="card">
      <img src="file:///${join(galleryDir, file).replace(/\\/g, "/")}" alt="${label}">
      <figcaption>${label}</figcaption>
    </figure>`
).join("");

const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: ${W}px; height: ${H}px; overflow: hidden; }
  body {
    font-family: -apple-system, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
    background: #0b0d12;
    color: #f5f7fa;
    display: flex; flex-direction: column;
    padding: 44px 48px 40px;
  }
  header { display: flex; align-items: flex-start; justify-content: space-between; }
  h1 { font-size: 52px; font-weight: 700; letter-spacing: -1.4px; line-height: 1.05; }
  .tag {
    margin-top: 14px; font-size: 21px; color: #98a2b3; line-height: 1.45;
    max-width: 760px;
  }
  .tag b { color: #e6edf3; font-weight: 600; }
  .count {
    flex: none; margin-left: 32px;
    border: 1px solid #2d333b; border-radius: 999px;
    padding: 10px 20px; font-size: 19px; font-weight: 600;
    background: #161b22; color: #e6edf3; white-space: nowrap;
  }
  .grid {
    flex: 1; display: grid; gap: 16px; margin-top: 30px;
    grid-template-columns: repeat(4, 1fr); min-height: 0;
  }
  .card {
    position: relative; overflow: hidden; border-radius: 10px;
    border: 1px solid #21262d; background: #fff;
    box-shadow: 0 10px 30px rgba(0,0,0,.45);
  }
  .card img {
    width: 100%; height: 100%; object-fit: cover;
    /* Anchor left, not centre: "cover" scales the 760×620 thumbnail up to fill
       the portrait card, which crops ~170px horizontally. Centre-anchoring
       slices the H1 off ("Design Notes" -> "n Notes"); left-anchoring keeps
       the heading and shows the top-left of the document, which is the part
       that actually advertises the theme. */
    object-position: left top;
    display: block;
  }
  .card figcaption {
    position: absolute; left: 0; right: 0; bottom: 0;
    padding: 46px 12px 12px; font-size: 15px; font-weight: 600;
    color: #fff; text-align: center; letter-spacing: .2px;
    background: linear-gradient(to top,
      rgba(0,0,0,.96) 0%, rgba(0,0,0,.88) 40%, rgba(0,0,0,0) 100%);
  }
</style></head>
<body>
  <header>
    <div>
      <h1>ColaMD Themes</h1>
      <p class="tag"><b>${themeCount} themes</b> for Markdown — export to HTML, PDF,
        16:9 slides, DOCX and PPTX. Extract a theme from any URL, DOCX or PDF.</p>
    </div>
    <div class="count">4.8k+ downloads / month</div>
  </header>
  <div class="grid">${cards}</div>
</body></html>`;

await mkdir(dirname(outPath), { recursive: true });
const tmpHtml = join(root, ".tmp-dsh", "social-preview.html");
await mkdir(dirname(tmpHtml), { recursive: true });
await writeFile(tmpHtml, html, "utf8");

const browser = await puppeteer.launch({
  headless: "shell",
  args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.goto(`file:///${tmpHtml.replace(/\\/g, "/")}`, { waitUntil: "networkidle0" });
  await page.screenshot({ path: outPath, type: "png", clip: { x: 0, y: 0, width: W, height: H } });
} finally {
  await browser.close().catch(() => {});
}

const { size } = await import("node:fs/promises").then((fs) => fs.stat(outPath));
console.log(`[social] ${outPath} — ${W}×${H}, ${(size / 1024).toFixed(0)} KB`);
