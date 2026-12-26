/**
 * Validate DESIGN.md compliance across the generated design-md/ collection
 * (or a single DESIGN.md file).
 *
 *   npm run check:design
 *   node scripts/validate-design-md.js [file-or-dir] [--verbose]
 *
 * Fails (exit code 1) when any MUST / MUST_NOT rule is violated; SHOULD
 * warnings (missing tokens, font stack hints) are reported but do not fail.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateDesignMd } from "../dist/design-md.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const verbose = args.includes("--verbose");
const targetArg = args.find((a) => !a.startsWith("--"));
const target = targetArg ? path.resolve(process.cwd(), targetArg) : path.join(ROOT, "design-md");

if (!existsSync(target)) {
  console.error(`DESIGN.md path not found: ${target}`);
  process.exit(1);
}

function collectMarkdownFiles(entry) {
  if (statSync(entry).isFile()) return [entry];
  const out = [];
  for (const name of readdirSync(entry).sort()) {
    const full = path.join(entry, name);
    if (statSync(full).isDirectory()) out.push(...collectMarkdownFiles(full));
    else if (name.toLowerCase().endsWith(".md")) out.push(full);
  }
  return out;
}

const files = collectMarkdownFiles(target);
if (files.length === 0) {
  console.error(`No DESIGN.md files found under: ${target}`);
  process.exit(1);
}

const failures = [];
const warnings = [];
const ruleCounts = new Map();
for (const file of files) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  const issues = validateDesignMd(readFileSync(file, "utf-8"));
  for (const issue of issues) {
    ruleCounts.set(`${issue.ruleId}:${issue.level}`, (ruleCounts.get(`${issue.ruleId}:${issue.level}`) ?? 0) + 1);
    if (issue.level === "MUST" || issue.level === "MUST_NOT") {
      failures.push(`${rel} · [${issue.ruleId}] ${issue.message}`);
    } else {
      warnings.push(`${rel} · [${issue.ruleId}] ${issue.message}`);
    }
  }
}

if (verbose) {
  for (const line of warnings) console.log(`  ⚠ ${line}`);
}
if (failures.length > 0) {
  for (const line of failures) console.error(`  ✘ ${line}`);
}

const ruleSummary = [...ruleCounts.entries()].map(([k, n]) => `${k}×${n}`).join(", ") || "none";
if (failures.length > 0) {
  console.error(`✘ DESIGN.md validation failed: ${failures.length} MUST/MUST_NOT issue(s) across ${files.length} file(s) · rules: ${ruleSummary}`);
  process.exit(1);
}
console.log(`✔ DESIGN.md validation passed: ${files.length} file(s), 0 MUST/MUST_NOT failures, ${warnings.length} SHOULD warning(s) · rules: ${ruleSummary}`);
