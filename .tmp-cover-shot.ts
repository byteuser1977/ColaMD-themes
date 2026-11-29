import { readFileSync, writeFileSync } from "node:fs";
import { renderPresentDocument } from "./src/dsh-preview.ts";
import puppeteer from "puppeteer";

const css = readFileSync("d:/workspace/git/ColaMD-themes/themes/pink-script-dark.css", "utf8");
const md = readFileSync("d:/workspace/git/ColaMD-themes/themes-preview/demo-slides.md", "utf8");
const entry = { id: "pink-script-dark", title: "Pink Script Dark", tone: "dark", file: "pink-script-dark.css" } as any;

async function main(): Promise<void> {
  const html = renderPresentDocument(entry, css, md, { title: "t", mode: "slides" });
  const file = "C:/Users/Administrator/AppData/Local/Temp/ct-test/cover-flow.html";
  writeFileSync(file, html);

  const browser = await puppeteer.launch({ headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  await page.goto("file:///" + file.replace(/\\/g, "/"));
  await new Promise((r) => setTimeout(r, 800));

  const info = await page.evaluate(() => {
    const stage = document.querySelector(".ct-stage");
    const coverPage = document.querySelector('.cm-page[data-slide-layout="cover"]');
    const title = coverPage?.querySelector(".cm-md-page-title");
    const content = coverPage?.querySelector(".cm-content");
    const cs = title ? getComputedStyle(title) : null;
    const ccs = content ? getComputedStyle(content) : null;
    const pageRect = coverPage?.getBoundingClientRect();
    const titleRect = title?.getBoundingClientRect();
    return {
      stageClass: stage?.className,
      pageRect: pageRect && { w: Math.round(pageRect.width), h: Math.round(pageRect.height), x: Math.round(pageRect.x) },
      titleRect: titleRect && { x: Math.round(titleRect.x), y: Math.round(titleRect.y), w: Math.round(titleRect.width), h: Math.round(titleRect.height) },
      title: cs && {
        font: cs.fontFamily.slice(0, 80),
        size: cs.fontSize,
        align: cs.textAlign,
        weight: cs.fontWeight,
        color: cs.color,
      },
      content: ccs && {
        display: ccs.display,
        justify: ccs.justifyContent,
        align: ccs.textAlign,
        height: ccs.height,
        minH: ccs.minHeight,
        padTop: ccs.paddingTop,
        padBottom: ccs.paddingBottom,
      },
    };
  });
  console.log(JSON.stringify(info, null, 1));
  await page.screenshot({ path: "C:/Users/Administrator/AppData/Local/Temp/ct-test/cover-flow.png" });
  await browser.close();
}

void main();

