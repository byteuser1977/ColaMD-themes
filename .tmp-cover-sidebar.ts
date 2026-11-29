import { readFileSync, writeFileSync } from "node:fs";
import { renderSlidesFragment, SLIDE_FIT_SCRIPT } from "./src/dsh-preview.ts";
import puppeteer from "puppeteer";

const css = readFileSync("d:/workspace/git/ColaMD-themes/themes/pink-script-dark.css", "utf8");
const md = readFileSync("d:/workspace/git/ColaMD-themes/themes-preview/demo-slides.md", "utf8");
const entry = { id: "pink-script-dark", title: "t", tone: "dark", file: "pink-script-dark.css" } as any;

async function main(): Promise<void> {
  const frag = renderSlidesFragment(entry, css, md, { title: "t" });
  const hostWidth = 520; // 侧边栏窄栏
  const pageHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
    body { margin: 0; background: #222; }
    #host { width: ${hostWidth}px; margin: 20px auto; }
  </style></head><body>
  <div id="host"></div>
  <script>
    const host = document.getElementById("host");
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = ${JSON.stringify(frag.css)};
    shadow.appendChild(style);
    const mount = document.createElement("div");
    mount.className = "ct-doc-mount";
    mount.innerHTML = ${JSON.stringify(frag.html)};
    shadow.appendChild(mount);
    function scaleDeck() {
      const stage = shadow.querySelector(".ct-stage");
      if (!stage) return;
      const width = host.clientWidth || window.innerWidth;
      let scale = width / 1920;
      stage.style.setProperty("--deck-scale", String(scale));
      const drawn = stage.getBoundingClientRect().width;
      if (drawn > width + 4) {
        scale = scale * (width / drawn);
        stage.style.setProperty("--deck-scale", String(scale));
      }
      host.style.height = stage.hasAttribute("data-flow") ? "" : Math.round(1080 * scale) + "px";
    }
    requestAnimationFrame(scaleDeck);
    window.addEventListener("resize", scaleDeck);
  <\/script>
  <script>${SLIDE_FIT_SCRIPT}<\/script>
  </body></html>`;
  const file = "C:/Users/Administrator/AppData/Local/Temp/ct-test/cover-sidebar.html";
  writeFileSync(file, pageHtml);

  const browser = await puppeteer.launch({ headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 600, height: 900 });
  await page.goto("file:///" + file.replace(/\\/g, "/"));
  await new Promise((r) => setTimeout(r, 1000));

  const info = await page.evaluate(() => {
    const host = document.getElementById("host");
    const shadow = host.shadowRoot;
    const stage = shadow.querySelector(".ct-stage");
    const coverPage = shadow.querySelector('.cm-page[data-slide-layout="cover"]');
    const title = coverPage?.querySelector(".cm-md-page-title");
    const content = coverPage?.querySelector(".cm-content");
    const cs = title ? getComputedStyle(title) : {};
    const ccs = content ? getComputedStyle(content) : {};
    const pr = coverPage?.getBoundingClientRect();
    const tr = title?.getBoundingClientRect();
    const cr = content?.getBoundingClientRect();
    return {
      deckScale: stage?.style.getPropertyValue("--deck-scale"),
      pageRect: pr && { x: Math.round(pr.x), w: Math.round(pr.width), h: Math.round(pr.height) },
      titleRect: tr && { x: Math.round(tr.x), y: Math.round(tr.y - (pr?.y ?? 0)), w: Math.round(tr.width), h: Math.round(tr.height) },
      contentRect: cr && { y: Math.round(cr.y - (pr?.y ?? 0)), h: Math.round(cr.height) },
      title: { font: (cs.fontFamily || "").slice(0, 50), size: cs.fontSize, align: cs.textAlign },
      content: { display: ccs.display, justify: ccs.justifyContent, align: ccs.textAlign, minH: ccs.minHeight, padTop: ccs.paddingTop },
      titleFontSizeShrunk: content?.style.fontSize || "(none)",
    };
  });
  console.log(JSON.stringify(info, null, 1));
  await page.screenshot({ path: "C:/Users/Administrator/AppData/Local/Temp/ct-test/cover-sidebar.png" });
  await browser.close();
}

void main();
