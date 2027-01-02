#!/usr/bin/env node
/**
 * Build the static /themes live-preview gallery for the ColaMD Themes website.
 *
 * Reads the theme catalog embedded in public/index.html (const THEMES = [...]),
 * copies every theme CSS into public/themes/css/<id>.css, writes bilingual
 * public/themes/index.html + public/en/themes/index.html, and updates sitemap.xml.
 *
 * Usage:
 *   node scripts/build-themes-gallery.mjs --public <site/public> [--themes <themes dir>]
 *
 * The gallery reuses the DSH preview route when a base URL is provided through
 * ?api=<base> (for example ?api=/api/bytechain/colamd-themes) and falls back to
 * the existing static demo/<id>.html pages otherwise, so the static site works
 * without any server-side storage.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--public" || arg === "-p") out.public = argv[++i];
    else if (arg === "--themes" || arg === "-t") out.themes = argv[++i];
    else if (arg === "--help" || arg === "-h") out.help = true;
  }
  return out;
}

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const escapeAttr = escapeHtml;

function readThemes(publicDir) {
  const indexPath = path.join(publicDir, "index.html");
  if (!existsSync(indexPath)) throw new Error(`missing ${indexPath}`);
  const html = readFileSync(indexPath, "utf8");
  const match = /const THEMES = (\[[\s\S]*?\]);\s*\r?\n/.exec(html);
  if (!match) throw new Error("cannot find `const THEMES = [...]` in public/index.html");
  const themes = JSON.parse(match[1]);
  if (!Array.isArray(themes) || themes.length === 0) throw new Error("THEMES array is empty");
  return themes;
}

function resolveCssSource(themesDir, id) {
  if (id.startsWith("core-")) {
    return path.join(themesDir, "core", `${id.slice("core-".length)}.css`);
  }
  return path.join(themesDir, `${id}.css`);
}

function writeThemeCss(publicDir, themesDir, themes) {
  const cssOutDir = path.join(publicDir, "themes", "css");
  mkdirSync(cssOutDir, { recursive: true });
  for (const theme of themes) {
    const source = resolveCssSource(themesDir, theme.id);
    if (!existsSync(source)) throw new Error(`missing theme CSS for ${theme.id}: ${source}`);
    writeFileSync(path.join(cssOutDir, `${theme.id}.css`), readFileSync(source));
  }
  return cssOutDir;
}

const EMBED_CSS = [
  ".topbar,.footnav{display:none!important}",
  "html,body{background:transparent!important}",
  ".paper{padding:10px!important;min-height:0!important;display:block!important}",
  ".article{width:100%!important;max-width:none!important;border-radius:10px!important;box-shadow:none!important;overflow:hidden!important}",
  ".hero{padding:16px 18px 0!important}",
  ".hero .eyebrow{font-size:9px!important}",
  ".hero h1{font-size:16px!important;line-height:1.25!important;margin-top:5px!important}",
  ".hero .desc{font-size:10.5px!important;line-height:1.5!important;margin-top:5px!important}",
  ".article-body{padding:10px 18px 18px!important;font-size:11px!important;line-height:1.65!important}",
  ".article-body h1{font-size:16px!important;margin:4px 0 8px!important}",
  ".article-body h2{font-size:12.5px!important;margin:12px 0 5px!important}",
  ".article-body p{margin:7px 0!important}",
  ".article-body ul,.article-body ol{margin:7px 0 7px 1.4em!important}",
  ".article-body li{margin:.2em 0!important}",
  ".article-body blockquote{margin:9px 0!important;padding-left:10px!important}",
  ".article-body pre{padding:10px 12px!important;margin:8px 0!important;font-size:10px!important;border-radius:6px!important}",
  ".article-body table{font-size:10px!important;margin:8px 0!important}",
  ".article-body th,.article-body td{padding:5px 8px!important}",
  ".article-body hr{margin:14px 0 10px!important}",
  ".article-body .end{font-size:9.5px!important}",
].join("\n");

const LOCALES = {
  zh: {
    lang: "zh-CN",
    home: "../",
    demoBase: "/demo/",
    langHref: "../en/themes/",
    langLabel: "EN",
    title: "在线试穿主题 — ColaMD Themes",
    description:
      "在线试穿 ColaMD Themes 全部主题：每张卡片用 iframe 实时预览真实成稿，一键复制主题 CSS 或在 DSH 中导入。",
    canonical: "https://colamd-themes.traesite.cn/themes/",
    altEn: "https://colamd-themes.traesite.cn/en/themes/",
    altZh: "https://colamd-themes.traesite.cn/themes/",
    nav: [
      ["../#demo", "在线演示"],
      ["../#slides", "幻灯片"],
      ["../#themes", "主题墙"],
      ["../#features", "功能"],
      ["../#dsh", "DSH"],
      ["../#start", "上手"],
    ],
    navActive: "在线试穿",
    eyebrow: "Live theme gallery",
    headline: "在线试穿，<em>全部主题。</em>",
    lede: (n) =>
      `${n} 套主题卡片用 iframe 实时预览真实文档：点开任意一套，复制 CSS 或在 DSH 中一键导入，无需安装。`,
    searchPlaceholder: "搜索主题名或标题…",
    filterAll: "全部",
    filterLight: "浅色",
    filterDark: "深色",
    badgeDark: "深色",
    badgeLight: "浅色",
    copyCss: "复制 CSS",
    copyDsh: "在 DSH 中导入",
    demoLink: "完整演示页 ↗",
    previewTitle: (name) => `${name} 主题实时预览`,
    dshTitle: "DSH 导入命令",
    empty: "没有匹配的主题。",
    statusStatic: (n) => `本地演示预览已就绪 · ${n} 套主题`,
    statusApi: (n) => `已连接 DSH 预览服务 · ${n} 套主题`,
    toastCss: (id) => `已复制 ${id}.css`,
    toastDsh: (id) => `已复制 DSH 导入命令：${id}`,
    toastFail: "复制失败，请检查浏览器剪贴板权限",
    footerNote:
      "邮箱不需要、账号不需要：主题就是一份契约 CSS。导出与 DSH 导入共用同一份样式表。",
    footerLinks: [
      ["../", "返回官网"],
      ["https://github.com/byteuser1977/ColaMD-themes", "GitHub"],
      ["https://www.npmjs.com/package/@bytechain.cn/colamd-themes", "npm"],
    ],
  },
  en: {
    lang: "en",
    home: "../../en/",
    demoBase: "/en/demo/",
    langHref: "../../themes/",
    langLabel: "中文",
    title: "Try Themes Online — ColaMD Themes",
    description:
      "Try every ColaMD Themes theme online: each card renders a live iframe preview with copy CSS and import into DSH commands.",
    canonical: "https://colamd-themes.traesite.cn/en/themes/",
    altEn: "https://colamd-themes.traesite.cn/en/themes/",
    altZh: "https://colamd-themes.traesite.cn/themes/",
    nav: [
      ["../../en/#demo", "Demo"],
      ["../../en/#slides", "Slides"],
      ["../../en/#themes", "Themes"],
      ["../../en/#features", "Features"],
      ["../../en/#dsh", "DSH"],
      ["../../en/#start", "Get started"],
    ],
    navActive: "Try online",
    eyebrow: "Live theme gallery",
    headline: "Try every theme, <em>live.</em>",
    lede: (n) =>
      `${n} theme cards render a live iframe preview of a real document: copy the theme CSS or import it into DSH in one command, with nothing to install.`,
    searchPlaceholder: "Search theme name or title…",
    filterAll: "All",
    filterLight: "Light",
    filterDark: "Dark",
    badgeDark: "Dark",
    badgeLight: "Light",
    copyCss: "Copy CSS",
    copyDsh: "Import in DSH",
    demoLink: "Full demo page ↗",
    previewTitle: (name) => `${name} live theme preview`,
    dshTitle: "DSH import command",
    empty: "No matching themes.",
    statusStatic: (n) => `Static demo previews ready · ${n} themes`,
    statusApi: (n) => `Connected to the DSH preview service · ${n} themes`,
    toastCss: (id) => `Copied ${id}.css`,
    toastDsh: (id) => `Copied DSH import command: ${id}`,
    toastFail: "Copy failed — check your browser clipboard permission",
    footerNote:
      "No account, no backend: a theme is a contract CSS file shared by exports and DSH imports.",
    footerLinks: [
      ["../../en/", "Home"],
      ["https://github.com/byteuser1977/ColaMD-themes", "GitHub"],
      ["https://www.npmjs.com/package/@bytechain.cn/colamd-themes", "npm"],
    ],
  },
};

function renderCard(theme, locale, demoBase) {
  const id = escapeAttr(theme.id);
  const name = escapeHtml(theme.name ?? theme.id);
  const title = escapeHtml(theme.title ?? theme.id);
  const dark = Boolean(theme.dark);
  const colors = theme.colors ?? {};
  const dots = [colors.bg, colors.fg, colors.link, colors.border]
    .filter(Boolean)
    .map((color) => `<i style="background:${escapeAttr(color)}"></i>`)
    .join("");
  const demoHref = `${demoBase}${encodeURIComponent(theme.id)}.html`;
  const dshCommand = `/theme import https://colamd-themes.traesite.cn/themes/css/${encodeURIComponent(theme.id)}.css`;
  const styleVars = [
    colors.bg ? `--p-bg:${escapeAttr(colors.bg)}` : "",
    colors.fg ? `--p-fg:${escapeAttr(colors.fg)}` : "",
    colors.link ? `--p-link:${escapeAttr(colors.link)}` : "",
  ]
    .filter(Boolean)
    .join(";");
  return `<article class="tcard live-card" data-theme="${id}" data-name="${escapeAttr(theme.name ?? theme.id)}" data-title="${escapeAttr(theme.title ?? theme.id)}" data-dark="${dark}" style="${styleVars}">
  <div class="card-head">
    <div class="card-meta">
      <h2 class="card-name">${name}</h2>
      <div class="card-title" title="${title}">${title}</div>
    </div>
    <span class="badge ${dark ? "dark" : "light"}">${dark ? locale.badgeDark : locale.badgeLight}</span>
  </div>
  <div class="preview-shell">
    <iframe class="preview-frame" data-theme="${id}" loading="lazy" title="${escapeAttr(locale.previewTitle(theme.name ?? theme.id))}" src="about:blank"></iframe>
  </div>
  <div class="card-actions">
    <button type="button" class="act primary" data-action="copy-css" data-theme="${id}">${escapeHtml(locale.copyCss)}</button>
    <button type="button" class="act" data-action="copy-dsh" data-theme="${id}">${escapeHtml(locale.copyDsh)}</button>
    <a class="demo-link" href="${demoHref}" target="_blank" rel="noopener">${escapeHtml(locale.demoLink)}</a>
  </div>
  <div class="snippet-row"><code class="snippet" title="${escapeAttr(locale.dshTitle)}">${escapeHtml(dshCommand)}</code></div>
  <div class="card-foot"><span class="dots">${dots}</span><span class="card-path">themes/css/${escapeHtml(theme.id)}.css</span></div>
</article>`;
}

function renderPage(localeKey, themes) {
  const locale = LOCALES[localeKey];
  const lightCount = themes.filter((theme) => !theme.dark).length;
  const darkCount = themes.length - lightCount;
  const cards = themes.map((theme) => renderCard(theme, locale, locale.demoBase)).join("\n");
  const nav = locale.nav
    .map(([href, label]) => `<a href="${escapeAttr(href)}">${escapeHtml(label)}</a>`)
    .join("");
  const footerLinks = locale.footerLinks
    .map(([href, label]) => `<a href="${escapeAttr(href)}">${escapeHtml(label)}</a>`)
    .join("");
  const runtime = JSON.stringify({
    locale: localeKey,
    labels: {
      empty: locale.empty,
      copyCss: locale.copyCss,
      copyDsh: locale.copyDsh,
      toastCss: locale.toastCss("{id}"),
      toastDsh: locale.toastDsh("{id}"),
      toastFail: locale.toastFail,
      statusStatic: locale.statusStatic(themes.length),
      statusApi: locale.statusApi(themes.length),
    },
  }).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="${locale.lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="icon" href="data:,">
<title>${escapeHtml(locale.title)}</title>
<meta name="description" content="${escapeAttr(locale.description)}">
<meta name="keywords" content="ColaMD 主题,在线预览,主题试穿,Markdown 主题,DSH 主题,CSS 主题">
<link rel="canonical" href="${locale.canonical}">
<link rel="alternate" hreflang="zh" href="${locale.altZh}">
<link rel="alternate" hreflang="en" href="${locale.altEn}">
<link rel="alternate" hreflang="x-default" href="${locale.altZh}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ColaMD Themes">
<meta property="og:title" content="${escapeAttr(locale.title)}">
<meta property="og:description" content="${escapeAttr(locale.description)}">
<meta property="og:url" content="${locale.canonical}">
<style>
:root{--ink:#1b1b18;--muted:#6b6b64;--line:#e6e5df;--bg:#faf9f5;--accent:#b0401f;--card:#ffffff}
*{margin:0;padding:0;box-sizing:border-box}
html{scroll-behavior:smooth}
body{font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:var(--bg);color:var(--ink);line-height:1.7}
a{color:inherit}
.wrap{max-width:1280px;margin:0 auto;padding:0 28px}
.topbar{position:sticky;top:0;z-index:20;background:rgba(250,249,245,.92);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.topbar .wrap{display:flex;align-items:center;justify-content:space-between;gap:18px;min-height:60px}
.brand{font-weight:800;font-size:17px;text-decoration:none;letter-spacing:-.01em;white-space:nowrap}
.brand span{color:var(--accent)}
.nav{display:flex;gap:18px;font-size:14px;align-items:center;flex-wrap:wrap}
.nav a{text-decoration:none;color:var(--muted)}
.nav a:hover,.nav a.active{color:var(--ink)}
.nav a.active{font-weight:600}
.nav a.lang{border:1px solid var(--line);padding:3px 13px;border-radius:999px;font-size:12.5px}
.gallery-hero{padding:66px 0 30px;text-align:center}
.eyebrow{font-size:12.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--muted)}
.gallery-hero h1{font-family:Georgia,"Songti SC","Noto Serif SC",serif;font-size:clamp(32px,5vw,52px);line-height:1.22;margin:16px auto 18px;max-width:760px;letter-spacing:-.01em}
.gallery-hero h1 em{font-style:italic;color:var(--accent)}
.gallery-hero .lede{max-width:680px;margin:0 auto;color:var(--muted);font-size:16px}
.toolbar{display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;margin-top:28px}
.search{font:inherit;font-size:14px;padding:10px 18px;border-radius:999px;border:1px solid var(--line);background:#fff;min-width:280px;max-width:100%;outline:none}
.search:focus{border-color:var(--ink)}
.filters{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.filter{font:inherit;font-size:13.5px;padding:8px 16px;border-radius:999px;border:1px solid var(--line);background:#fff;cursor:pointer;color:var(--muted)}
.filter:hover{border-color:var(--ink);color:var(--ink)}
.filter.on{border-color:var(--ink);color:var(--ink);font-weight:600}
.status{font-size:12.5px;color:var(--muted);margin-top:16px}
.gallery-wrap{padding:16px 0 90px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:22px}
.tcard{display:flex;flex-direction:column;border-radius:14px;overflow:hidden;border:1px solid var(--line);background:var(--card);min-width:0}
.card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:15px 18px 12px}
.card-meta{min-width:0}
.card-name{font-family:ui-monospace,Consolas,monospace;font-size:14px;letter-spacing:.02em;line-height:1.4}
.card-title{font-size:12.5px;color:var(--muted);margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.badge{flex:0 0 auto;font-size:11px;padding:3px 9px;border-radius:999px;border:1px solid var(--line);color:var(--muted)}
.badge.dark{background:#1f1f1c;color:#f3f1ea;border-color:#1f1f1c}
.preview-shell{position:relative;background:var(--p-bg,#f5f5f2);height:236px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);overflow:hidden}
.preview-frame{width:100%;height:100%;border:0;display:block;background:transparent}
.card-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:12px 16px 8px}
.act{font:inherit;font-size:12.5px;line-height:1.4;padding:6px 12px;border-radius:8px;border:1px solid var(--line);background:#fff;cursor:pointer;color:var(--ink)}
.act:hover{border-color:var(--ink)}
.act.primary{border-color:var(--ink);background:var(--ink);color:#fff}
.act[disabled]{opacity:.55;cursor:default}
.demo-link{font-size:12.5px;color:var(--accent);text-decoration:none;margin-left:auto;white-space:nowrap}
.demo-link:hover{text-decoration:underline}
.snippet-row{padding:0 16px 8px}
.snippet{display:block;font-family:ui-monospace,Consolas,monospace;font-size:11px;line-height:1.5;color:var(--muted);background:#f4f2ec;border:1px solid var(--line);border-radius:6px;padding:6px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.card-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 16px 12px}
.dots{display:flex;gap:5px}
.dots i{width:13px;height:13px;border-radius:4px;border:1px solid rgba(0,0,0,.12);display:inline-block}
.card-path{font-family:ui-monospace,Consolas,monospace;font-size:10.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.empty{text-align:center;color:var(--muted);padding:42px 0;font-size:15px}
footer{border-top:1px solid var(--line);padding:44px 0 56px;text-align:center;color:var(--muted);font-size:13.5px}
footer .links{display:flex;gap:20px;justify-content:center;margin:12px 0;flex-wrap:wrap}
footer a{color:var(--ink);text-decoration:none;border-bottom:1px solid var(--line)}
footer a:hover{border-color:var(--accent);color:var(--accent)}
.toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,16px);opacity:0;pointer-events:none;background:#1b1b18;color:#fff;font-size:13px;padding:10px 18px;border-radius:999px;box-shadow:0 10px 30px rgba(0,0,0,.2);transition:opacity .2s,transform .2s;z-index:50;max-width:calc(100vw - 32px);text-align:center}
.toast.show{opacity:1;transform:translate(-50%,0)}
[hidden]{display:none!important}
@media(max-width:760px){
  .wrap{padding:0 18px}
  .topbar .wrap{align-items:flex-start;flex-direction:column;padding-top:10px;padding-bottom:10px;gap:8px}
  .nav{gap:12px;font-size:13px}
  .gallery-hero{padding:42px 0 22px}
  .gallery-hero .lede{font-size:14.5px}
  .search{min-width:0;width:100%}
  .grid{grid-template-columns:1fr;gap:18px}
  .preview-shell{height:228px}
  .demo-link{margin-left:0}
}
</style>
</head>
<body>
<header class="topbar"><div class="wrap">
  <a class="brand" href="${locale.home}">ColaMD <span>Themes</span></a>
  <nav class="nav" aria-label="Primary">${nav}<a class="active" href="./">${escapeHtml(locale.navActive)}</a><a href="https://github.com/byteuser1977/ColaMD-themes" target="_blank" rel="noopener">GitHub</a><a class="lang" href="${locale.langHref}" onclick="try{localStorage.setItem('ct-lang','${localeKey === "zh" ? "en" : "zh"}')}catch(e){}" aria-label="Switch language">${escapeHtml(locale.langLabel)}</a></nav>
</div></header>
<main>
<section class="gallery-hero">
  <div class="wrap">
    <span class="eyebrow">${escapeHtml(locale.eyebrow)}</span>
    <h1>${locale.headline}</h1>
    <p class="lede">${escapeHtml(locale.lede(themes.length))}</p>
    <div class="toolbar">
      <input id="theme-search" class="search" type="search" placeholder="${escapeAttr(locale.searchPlaceholder)}" aria-label="${escapeAttr(locale.searchPlaceholder)}" autocomplete="off">
      <div class="filters" role="group" aria-label="Filter themes">
        <button type="button" class="filter on" data-filter="all">${escapeHtml(locale.filterAll)} ${themes.length}</button>
        <button type="button" class="filter" data-filter="light">${escapeHtml(locale.filterLight)} ${lightCount}</button>
        <button type="button" class="filter" data-filter="dark">${escapeHtml(locale.filterDark)} ${darkCount}</button>
      </div>
    </div>
    <div id="preview-status" class="status" role="status" aria-live="polite">${escapeHtml(locale.statusStatic(themes.length))}</div>
  </div>
</section>
<section class="gallery-wrap">
  <div class="wrap">
    <div id="theme-grid" class="grid" data-total="${themes.length}">
${cards}
    </div>
    <p id="empty" class="empty" hidden>${escapeHtml(locale.empty)}</p>
  </div>
</section>
</main>
<footer>
  <div class="wrap">
    <div>${escapeHtml(locale.footerNote)}</div>
    <div class="links">${footerLinks}</div>
    <div>ColaMD Themes — MIT License</div>
  </div>
</footer>
<div id="toast" class="toast" role="status" aria-live="polite"></div>
<script>
(function () {
  var CONFIG = ${runtime};
  var LABELS = CONFIG.labels;
  var EMBED_CSS = ${JSON.stringify(EMBED_CSS)};
  var SITE_ORIGIN = "https://colamd-themes.traesite.cn";

  function normalizePreviewBase(raw) {
    var value = String(raw || "").trim().replace(/\\/+$/, "");
    if (!value) return "";
    try {
      var absolute = new URL(value, location.href).href.replace(/\\/+$/, "");
      return /\\/preview$/i.test(absolute) ? absolute : absolute + "/preview";
    } catch (e) {
      return "";
    }
  }

  var params = new URLSearchParams(location.search);
  var apiBase = normalizePreviewBase(params.get("api") || window.COLAMD_PREVIEW_API || "");
  var grid = document.getElementById("theme-grid");
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".live-card"));
  var frames = Array.prototype.slice.call(grid.querySelectorAll(".preview-frame"));
  var search = document.getElementById("theme-search");
  var filters = Array.prototype.slice.call(document.querySelectorAll(".filter"));
  var statusEl = document.getElementById("preview-status");
  var emptyEl = document.getElementById("empty");
  var toastEl = document.getElementById("toast");
  var toastTimer = 0;
  var currentFilter = "all";
  var cssCache = Object.create(null);
  var labelsById = Object.create(null);
  cards.forEach(function (card) { labelsById[card.getAttribute("data-theme")] = card; });

  function showToast(message) {
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.add("show");
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  function targetWidth(card) {
    var shell = card.querySelector(".preview-shell");
    var width = shell ? shell.getBoundingClientRect().width : 0;
    return Math.max(320, Math.min(1600, Math.round(width || 360)));
  }

  function demoHref(id) {
    return "../demo/" + encodeURIComponent(id) + ".html";
  }

  function previewUrl(id, width) {
    if (apiBase) {
      return apiBase + "?theme=" + encodeURIComponent(id) + "&mode=document&width=" + width;
    }
    return demoHref(id) + "?embed=1&width=" + width;
  }

  function cssUrl(id) {
    return new URL("/themes/css/" + encodeURIComponent(id) + ".css", location.href).href;
  }

  function dshSnippet(id) {
    return "/theme import " + SITE_ORIGIN + "/themes/css/" + encodeURIComponent(id) + ".css";
  }

  function decorateStaticFrame(frame) {
    if (apiBase) return;
    var doc;
    try { doc = frame.contentDocument; } catch (e) { return; }
    if (!doc || !doc.documentElement) return;
    if (doc.documentElement.getAttribute("data-ct-embed") === "1") return;
    if (!doc.querySelector(".article")) return;
    var style = doc.createElement("style");
    style.setAttribute("data-ct-embed", "");
    style.textContent = EMBED_CSS;
    (doc.head || doc.documentElement).appendChild(style);
    doc.documentElement.setAttribute("data-ct-embed", "1");
  }

  frames.forEach(function (frame) {
    frame.addEventListener("load", function () { decorateStaticFrame(frame); });
    try {
      if (frame.contentDocument && frame.contentDocument.readyState === "complete") decorateStaticFrame(frame);
    } catch (e) { /* cross-origin previews are already self-styled */ }
  });

  function setFrameSrc(frame, width) {
    var next = previewUrl(frame.getAttribute("data-theme"), width);
    if (frame.getAttribute("data-ct-src") === next) return;
    frame.setAttribute("data-ct-src", next);
    frame.setAttribute("src", next);
  }

  function syncApiFrames(force) {
    if (!apiBase) return;
    frames.forEach(function (frame) {
      var card = frame.closest(".live-card");
      if (!card || card.hidden) return;
      var rect = frame.closest(".preview-shell").getBoundingClientRect();
      if (!force && (rect.bottom < -240 || rect.top > window.innerHeight + 240)) return;
      setFrameSrc(frame, targetWidth(card));
    });
  }

  if (apiBase) {
    statusEl.textContent = LABELS.statusApi;
    frames.forEach(function (frame) {
      var card = frame.closest(".live-card");
      if (card) setFrameSrc(frame, targetWidth(card));
    });
  } else {
    statusEl.textContent = LABELS.statusStatic;
    frames.forEach(function (frame) {
      var card = frame.closest(".live-card");
      if (card) setFrameSrc(frame, targetWidth(card));
    });
  }

  function refreshVisibility() {
    var query = search.value.trim().toLowerCase();
    var visible = 0;
    cards.forEach(function (card) {
      var dark = card.getAttribute("data-dark") === "true";
      var matchesFilter = currentFilter === "all" || (currentFilter === "dark" ? dark : !dark);
      var haystack = (card.getAttribute("data-theme") + " " + card.getAttribute("data-name") + " " + card.getAttribute("data-title")).toLowerCase();
      var show = matchesFilter && (query === "" || haystack.indexOf(query) !== -1);
      card.hidden = !show;
      if (show) visible += 1;
    });
    emptyEl.hidden = visible !== 0;
  }

  search.addEventListener("input", refreshVisibility);
  filters.forEach(function (button) {
    button.addEventListener("click", function () {
      filters.forEach(function (item) { item.classList.toggle("on", item === button); });
      currentFilter = button.getAttribute("data-filter") || "all";
      refreshVisibility();
    });
  });

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve().then(function () { return fallbackCopy(text); });
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-9999px";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(area);
    if (!ok) throw new Error("copy failed");
  }

  function loadCss(id) {
    if (cssCache[id]) return Promise.resolve(cssCache[id]);
    return fetch(cssUrl(id)).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.text();
    }).then(function (text) {
      cssCache[id] = text;
      return text;
    });
  }

  grid.addEventListener("click", function (event) {
    var button = event.target.closest ? event.target.closest("button[data-action]") : null;
    if (!button) return;
    var action = button.getAttribute("data-action");
    var id = button.getAttribute("data-theme");
    var card = labelsById[id];
    if (!card) return;
    var original = button.textContent;
    button.disabled = true;
    var task = action === "copy-dsh"
      ? copyText(dshSnippet(id)).then(function () { showToast(LABELS.toastDsh.replace("{id}", id)); })
      : loadCss(id).then(function (css) { return copyText(css); }).then(function () { showToast(LABELS.toastCss.replace("{id}", id)); });
    task.then(function () {
      button.textContent = CONFIG.locale === "zh" ? "已复制" : "Copied";
    }).catch(function () {
      showToast(LABELS.toastFail);
    }).then(function () {
      setTimeout(function () {
        button.textContent = original;
        button.disabled = false;
      }, 1400);
    });
  });

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    if (!apiBase) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { syncApiFrames(false); }, 180);
  });

  refreshVisibility();
})();
</script>
</body>
</html>
`;
}

function updateSitemap(publicDir) {
  const sitemapPath = path.join(publicDir, "sitemap.xml");
  if (!existsSync(sitemapPath)) return false;
  let xml = readFileSync(sitemapPath, "utf8");
  const entries = [
    `<url><loc>https://colamd-themes.traesite.cn/themes/</loc>
<xhtml:link rel="alternate" hreflang="zh" href="https://colamd-themes.traesite.cn/themes/"/>
<xhtml:link rel="alternate" hreflang="en" href="https://colamd-themes.traesite.cn/en/themes/"/>
<xhtml:link rel="alternate" hreflang="x-default" href="https://colamd-themes.traesite.cn/themes/"/>
<changefreq>weekly</changefreq><priority>0.9</priority></url>`,
    `<url><loc>https://colamd-themes.traesite.cn/en/themes/</loc>
<xhtml:link rel="alternate" hreflang="zh" href="https://colamd-themes.traesite.cn/themes/"/>
<xhtml:link rel="alternate" hreflang="en" href="https://colamd-themes.traesite.cn/en/themes/"/>
<xhtml:link rel="alternate" hreflang="x-default" href="https://colamd-themes.traesite.cn/themes/"/>
<changefreq>weekly</changefreq><priority>0.8</priority></url>`,
  ];
  let changed = false;
  for (const entry of entries) {
    const locMatch = /<loc>([^<]+)<\/loc>/.exec(entry);
    const loc = locMatch ? locMatch[1] : "";
    if (loc && !xml.includes(`<loc>${loc}</loc>`)) {
      xml = xml.replace(/<\/urlset>\s*$/, `${entry}\n</urlset>\n`);
      changed = true;
    }
  }
  if (changed) writeFileSync(sitemapPath, xml, "utf8");
  return changed;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.public) {
    console.log("Usage: node scripts/build-themes-gallery.mjs --public <site/public> [--themes <themes dir>]");
    process.exit(args.help ? 0 : 1);
  }
  const publicDir = path.resolve(args.public);
  const themesDir = path.resolve(args.themes ?? path.join(process.cwd(), "themes"));
  const themes = readThemes(publicDir);
  const cssOutDir = writeThemeCss(publicDir, themesDir, themes);

  const zhDir = path.join(publicDir, "themes");
  const enDir = path.join(publicDir, "en", "themes");
  mkdirSync(zhDir, { recursive: true });
  mkdirSync(enDir, { recursive: true });
  writeFileSync(path.join(zhDir, "index.html"), renderPage("zh", themes), "utf8");
  writeFileSync(path.join(enDir, "index.html"), renderPage("en", themes), "utf8");
  const sitemapChanged = updateSitemap(publicDir);
  console.log(
    `Built theme gallery: ${themes.length} cards, ${themes.length} CSS files -> ${cssOutDir}` +
      (sitemapChanged ? " (sitemap updated)" : "")
  );
}

main();
