/**
 * Single-process theme contract validation for CI.
 *
 * Validates every themes/*.css against the ColaMD 2.8.5 contract plus the
 * seed-palette paradigm, honors machine-readable colamd-allow waivers, and
 * checks that dist/build-info.json matches package.json.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  validateThemeCss,
  validateSeedPalette,
  parseIssueWaivers,
} from "../dist/validators.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const THEMES_DIR = path.join(ROOT, "themes");

function extractSeed(css) {
  const get = (name) => {
    const m = css.match(new RegExp(`${name}:\\s*([^;]+);`));
    return m ? m[1].trim() : "";
  };
  return {
    accent: get("--seed-accent"),
    accentLight: get("--seed-accent-light"),
    accentDark: get("--seed-accent-dark"),
    surface: get("--seed-surface"),
    panel: get("--seed-panel"),
    panelAlt: get("--seed-panel-alt"),
    ink: get("--seed-ink"),
    inkMuted: get("--seed-ink-muted"),
    inkDim: get("--seed-ink-dim"),
    border: get("--seed-border"),
    borderStrong: get("--seed-border-strong"),
  };
}

function validateTheme(file) {
  const css = readFileSync(file, "utf-8");
  const issues = [...validateThemeCss(css)];
  const seed = extractSeed(css);
  if (seed.accent) {
    try {
      issues.push(...validateSeedPalette(seed));
    } catch (err) {
      issues.push({
        ruleId: "CSS-06",
        level: "MUST",
        message: `种子色板无法解析：${err.message}`,
      });
    }
  }
  const waivers = parseIssueWaivers(css);
  return issues.filter((i) => !waivers.has(i.ruleId));
}

let failed = 0;
let total = 0;

if (!existsSync(THEMES_DIR)) {
  console.error(`Themes directory not found: ${THEMES_DIR}`);
  process.exit(1);
}

for (const name of readdirSync(THEMES_DIR).filter((f) => f.endsWith(".css")).sort()) {
  total += 1;
  const issues = validateTheme(path.join(THEMES_DIR, name));
  const errors = issues.filter((i) => i.level === "MUST" || i.level === "MUST_NOT");
  if (errors.length > 0) {
    failed += 1;
    console.error(`FAIL themes/${name}`);
    for (const issue of errors) {
      const fix = issue.fix ? ` — ${issue.fix}` : "";
      console.error(`  [${issue.ruleId}] ${issue.message}${fix}`);
    }
  }
}

// Build stamp must match package.json whenever dist exists (CI always builds first).
const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf-8"));
const buildInfoPath = path.join(ROOT, "dist", "build-info.json");
if (!existsSync(buildInfoPath)) {
  failed += 1;
  console.error("FAIL dist/build-info.json missing — run `npm run build` first.");
} else {
  const info = JSON.parse(readFileSync(buildInfoPath, "utf-8"));
  if (info.version !== pkg.version) {
    failed += 1;
    console.error(
      `FAIL dist/build-info.json version ${info.version} != package.json ${pkg.version} — rebuild dist.`
    );
  }
}

if (failed > 0) {
  console.error(`\n${failed}/${total} theme(s) failed; build stamp check also runs above.`);
  process.exit(1);
}

console.log(`✔ ${total} themes passed the 2.8.5 contract (0 MUST/MUST_NOT failures) · dist ${pkg.version}`);
