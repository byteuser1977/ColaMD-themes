/**
 * Reverse the shipped DESIGN.md collection back into CSS and verify consistency
 * with the source theme CSS (the earlier export pipeline):
 *
 *   - all 27 live variables resolve to identical values
 *   - the reverse-generated CSS passes the 2.8.5 contract (validateThemeCss, 0 MUST / MUST_NOT)
 *
 *   npm run verify:design
 *   node scripts/verify-design-md.js [--out <dir>] [--verbose]
 *
 * `--out <dir>` additionally writes the reverse-generated CSS files to disk
 * (themes/<id>.css and builtin/<id>.css) for manual inspection.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  designMdToThemeStyle,
  resolveLiveTokens,
  validateDesignMd,
  LIVE_VARIABLES,
} from "../dist/design-md.js";
import { generateCss } from "../dist/generator.js";
import { validateThemeCss } from "../dist/validators.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const verbose = args.includes("--verbose");
const outIndex = args.indexOf("--out");
const outArg = outIndex >= 0 ? args[outIndex + 1] : undefined;
const outDir = outArg ? path.resolve(process.cwd(), outArg) : undefined;
if (outIndex >= 0 && (!outArg || outArg.startsWith("--"))) {
  console.error("--out requires a directory path");
  process.exit(1);
}
if (outDir) rmSync(outDir, { recursive: true, force: true });

const jobs = [
  { mdSubdir: "themes", cssSubdir: "themes", cssOf: (id) => `${id}.css` },
  { mdSubdir: "builtin", cssSubdir: "themes/core", cssOf: (id) => `colamd-${id}.css` },
];

let files = 0;
let tokenFailures = 0;
let contractFailures = 0;
let designFailures = 0;

for (const job of jobs) {
  const mdDir = path.join(ROOT, "design-md", job.mdSubdir);
  if (!existsSync(mdDir)) {
    console.error(`Missing DESIGN.md directory: ${path.relative(ROOT, mdDir)} (run npm run design:md)`);
    process.exit(1);
  }
  const mdFiles = readdirSync(mdDir).filter((f) => f.endsWith(".design.md")).sort();
  for (const file of mdFiles) {
    const id = file.replace(/\.design\.md$/, "");
    const mdPath = path.join(mdDir, file);
    const cssPath = path.join(ROOT, job.cssSubdir, job.cssOf(id));
    const markdown = readFileSync(mdPath, "utf-8");
    const sourceCss = readFileSync(cssPath, "utf-8");
    files += 1;

    const designMusts = validateDesignMd(markdown).filter((i) => i.level === "MUST" || i.level === "MUST_NOT");
    if (designMusts.length > 0) {
      designFailures += 1;
      console.error(`  ✘ ${id}: DESIGN.md invalid — ${designMusts.map((i) => i.ruleId).join(", ")}`);
      continue;
    }

    const style = designMdToThemeStyle(markdown, mdPath);
    const reverseCss = generateCss(style, { quiet: true });
    if (outDir) {
      const dir = path.join(outDir, job.mdSubdir);
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, `${id}.css`), reverseCss, "utf-8");
    }

    const expected = resolveLiveTokens(sourceCss);
    const actual = resolveLiveTokens(reverseCss);
    const diff = LIVE_VARIABLES.filter((v) => expected[v] !== actual[v]);
    if (diff.length > 0) {
      tokenFailures += 1;
      console.error(`  ✘ ${id}: ${diff.length} live variable(s) differ`);
      if (verbose) {
        for (const v of diff) console.error(`      ${v}: ${JSON.stringify(expected[v])} → ${JSON.stringify(actual[v])}`);
      }
    }

    const contractIssues = validateThemeCss(reverseCss).filter((i) => i.level === "MUST" || i.level === "MUST_NOT");
    if (contractIssues.length > 0) {
      contractFailures += 1;
      console.error(`  ✘ ${id}: CSS contract — ${contractIssues.map((i) => i.ruleId).join(", ")}`);
    } else if (verbose && diff.length === 0) {
      console.log(`  ✔ ${id}: 27/27 live variables matched · contract passed`);
    }
  }
}

const failed = designFailures + tokenFailures + contractFailures;
if (failed > 0) {
  console.error(`✘ DESIGN.md → CSS consistency failed: ${files} file(s), ${designFailures} invalid DESIGN.md, ${tokenFailures} token mismatch, ${contractFailures} contract failure(s)`);
  process.exit(1);
}
console.log(`✔ DESIGN.md → CSS consistency verified: ${files} file(s), 27/27 live tokens matched, 0 contract failures${outDir ? ` · CSS written to ${path.relative(process.cwd(), outDir) || "."}` : ""}`);
