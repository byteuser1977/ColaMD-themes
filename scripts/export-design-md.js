/**
 * Export every shipped theme CSS (contract themes + built-in themes/core)
 * as a DESIGN.md document under design-md/:
 *
 *   design-md/themes/<name>.design.md   60 contract themes from themes/*.css
 *   design-md/builtin/<name>.design.md  12 built-in themes from themes/core/colamd-*.css
 *
 * Run after `npm run build` (imports dist/design-md.js):
 *   npm run design:md
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { themeCssToDesignMd } from "../dist/design-md.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "design-md");

const jobs = [
  {
    srcDir: path.join(ROOT, "themes"),
    outDir: path.join(OUT, "themes"),
    idOf: (file) => file.replace(/\.css$/i, ""),
  },
  {
    srcDir: path.join(ROOT, "themes", "core"),
    outDir: path.join(OUT, "builtin"),
    idOf: (file) => file.replace(/\.css$/i, "").replace(/^colamd-/, ""),
  },
];

let total = 0;
for (const job of jobs) {
  rmSync(job.outDir, { recursive: true, force: true });
  mkdirSync(job.outDir, { recursive: true });
  const cssFiles = readdirSync(job.srcDir).filter((f) => f.toLowerCase().endsWith(".css")).sort();
  for (const file of cssFiles) {
    const css = readFileSync(path.join(job.srcDir, file), "utf-8");
    const id = job.idOf(file);
    const markdown = themeCssToDesignMd({ id, css });
    writeFileSync(path.join(job.outDir, `${id}.design.md`), markdown, "utf-8");
    total += 1;
  }
  console.log(`  ${path.relative(ROOT, job.outDir).replace(/\\/g, "/")}: ${cssFiles.length} DESIGN.md`);
}
console.log(`✔ exported ${total} DESIGN.md files to design-md/`);
