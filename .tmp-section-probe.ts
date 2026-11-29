import { readFileSync } from "node:fs";
import { renderSlidesFragment } from "./src/dsh-preview.ts";

const css = readFileSync("d:/workspace/git/ColaMD-themes/themes/pink-script-dark.css", "utf8");
const md = readFileSync("d:/workspace/git/ColaMD-themes/themes-preview/demo-slides.md", "utf8");
const entry = { id: "pink-script-dark", title: "t", tone: "dark", file: "pink-script-dark.css" } as any;

const frag = renderSlidesFragment(entry, css, md, { title: "t" });

const section = frag.html.match(/<section class="cm-page"[^>]*data-slide-layout="section"[\s\S]*?<\/section>/);
console.log("SECTION HTML:");
console.log(section ? section[0].slice(0, 900) : "(not found)");

const rules = frag.css.match(/[^{}]+\{[^}]*\}/g) ?? [];
console.log("\n--- adapted rules for section layout ---");
for (const r of rules) {
  const sel = r.split("{")[0].replace(/\s+/g, " ").trim();
  if (!/section/i.test(sel) || /cover|closing|agenda/.test(sel)) continue;
  const body = r.slice(r.indexOf("{") + 1, r.lastIndexOf("}")).replace(/\s+/g, " ").trim();
  if (/display\s*:\s*flex|justify|align-items|min-height|text-align|padding-top/.test(body)) {
    console.log("SEL:", sel.slice(0, 200));
    console.log("   ", body.slice(0, 300));
  }
}
