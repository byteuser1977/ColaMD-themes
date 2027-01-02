import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

test("build-themes-gallery emits bilingual cards, CSS assets and sitemap entries", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "colamd-gallery-"));
  try {
    const publicDir = path.join(dir, "public");
    mkdirSync(publicDir, { recursive: true });
    const themes = [
      {
        id: "elegant",
        name: "elegant",
        title: "Elegant",
        dark: false,
        colors: { bg: "#faf6ef", fg: "#2a241e", link: "#b0401f", border: "#ddd3c5" },
      },
      {
        id: "core-colamd-light",
        name: "colamd-light",
        title: "ColaMD Light",
        dark: false,
        colors: { bg: "#ffffff", fg: "#111111", link: "#333333", border: "#cccccc" },
      },
    ];
    writeFileSync(
      path.join(publicDir, "index.html"),
      `<!doctype html><script>\nconst THEMES = ${JSON.stringify(themes)};\n</script>\n`,
      "utf8"
    );
    writeFileSync(
      path.join(publicDir, "sitemap.xml"),
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>https://colamd-themes.traesite.cn/</loc></url>\n</urlset>\n',
      "utf8"
    );
    const result = spawnSync(
      process.execPath,
      ["scripts/build-themes-gallery.mjs", "--public", publicDir, "--themes", path.join(ROOT, "themes")],
      { cwd: ROOT, encoding: "utf8" }
    );
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /2 cards, 2 CSS files/);

    const zh = readFileSync(path.join(publicDir, "themes", "index.html"), "utf8");
    const en = readFileSync(path.join(publicDir, "en", "themes", "index.html"), "utf8");
    for (const html of [zh, en]) {
      assert.equal((html.match(/class="tcard live-card"/g) ?? []).length, 2);
      assert.equal((html.match(/class="preview-frame"/g) ?? []).length, 2);
      assert.match(html, /data-action="copy-css"/);
      assert.match(html, /data-action="copy-dsh"/);
      assert.match(html, /\/theme import https:\/\/colamd-themes\.traesite\.cn\/themes\/css\/elegant\.css/);
      assert.match(html, /width=/);
    }
    assert.match(zh, /在线试穿/);
    assert.match(zh, /复制 CSS/);
    assert.match(zh, /在 DSH 中导入/);
    assert.match(en, /Try every theme/);
    assert.match(en, /Copy CSS/);
    assert.match(en, /Import in DSH/);

    assert.equal(
      readFileSync(path.join(publicDir, "themes", "css", "elegant.css"), "utf8"),
      readFileSync(path.join(ROOT, "themes", "elegant.css"), "utf8")
    );
    assert.equal(
      readFileSync(path.join(publicDir, "themes", "css", "core-colamd-light.css"), "utf8"),
      readFileSync(path.join(ROOT, "themes", "core", "colamd-light.css"), "utf8")
    );
    const sitemap = readFileSync(path.join(publicDir, "sitemap.xml"), "utf8");
    assert.match(sitemap, /<loc>https:\/\/colamd-themes\.traesite\.cn\/themes\/<\/loc>/);
    assert.match(sitemap, /<loc>https:\/\/colamd-themes\.traesite\.cn\/en\/themes\/<\/loc>/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
