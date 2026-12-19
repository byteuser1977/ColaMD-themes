/**
 * Release artifact integrity check.
 *
 * Runs `npm pack --dry-run --json --ignore-scripts` (after a build) and verifies
 * that the tarball contains every runtime entry point, templates, themes, skill,
 * locale assets and the MCP build, and excludes source/tests/secrets.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf-8"));
const errors = [];
const fail = (message) => errors.push(message);

const buildInfo = path.join(ROOT, "dist", "build-info.json");
if (!existsSync(buildInfo)) {
  fail("dist/build-info.json missing — run `npm run build:all` before packaging.");
} else {
  const info = JSON.parse(readFileSync(buildInfo, "utf-8"));
  if (info.version !== pkg.version) {
    fail(`dist/build-info.json version ${info.version} != package.json ${pkg.version}`);
  }
}

const npmCmd = process.platform === "win32" ? "npm" : "npm";
const result = spawnSync(npmCmd, ["pack", "--dry-run", "--json", "--ignore-scripts"], {
  cwd: ROOT,
  encoding: "utf-8",
  shell: process.platform === "win32",
  maxBuffer: 64 * 1024 * 1024,
});

if (result.error) fail(`failed to run npm pack: ${result.error.message}`);
if (result.status !== 0) {
  fail(`npm pack --dry-run exited ${result.status}: ${(result.stderr || result.stdout || "").trim().slice(0, 600)}`);
}

let packed = [];
if (result.status === 0 && result.stdout) {
  const start = result.stdout.indexOf("[");
  if (start < 0) {
    fail("npm pack --json returned no JSON payload");
  } else {
    try {
      const data = JSON.parse(result.stdout.slice(start));
      packed = (data[0]?.files ?? []).map((f) => f.path.replace(/\\/g, "/"));
    } catch (err) {
      fail(`cannot parse npm pack JSON: ${err.message}`);
    }
  }
}

const has = (p) => packed.includes(p);
const requireFiles = [
  "package.json",
  "README.md",
  "LICENSE",
  "dist/cli.js",
  "dist/index.js",
  "dist/build-info.json",
  "dist/dsh-plugin.js",
  "dist/dsh-export.js",
  "dist/dsh-office.js",
  "dist/preview-cli.js",
  "dist/templates/slides.css",
  "mcp-server/dist/index.js",
  "client/client.js",
  "themes/elegant.css",
  "skills/colamd-themes/SKILL.md",
  "cordis.patch.yml",
  "assets/icon.png",
];
for (const file of requireFiles) {
  if (packed.length > 0 && !has(file)) fail(`tarball is missing required file: ${file}`);
}
for (const bin of Object.values(pkg.bin ?? {})) {
  const normalized = String(bin).replace(/^\.\//, "");
  if (packed.length > 0 && !has(normalized)) fail(`tarball is missing bin target: ${normalized}`);
}
const forbidden = packed.filter(
  (p) => p.startsWith("src/") || p.startsWith("tests/") || p.startsWith("scripts/") || p.startsWith(".github/") || p.startsWith("node_modules/") || /(^|\/)\.env(\.|$)/.test(p)
);
for (const file of forbidden) fail(`tarball must not include: ${file}`);

const locale = packed.filter((p) => p.startsWith("locale/") && p.endsWith(".json"));
if (packed.length > 0 && locale.length === 0) fail("tarball is missing locale/*.json");
if (packed.length > 0 && !packed.some((p) => p.startsWith("dist/") && p.endsWith(".js"))) fail("tarball has no dist JS files");

if (errors.length > 0) {
  console.error(`\n✘ package integrity check failed:`);
  for (const message of errors) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`✔ package integrity check passed: ${packed.length} files packed (v${pkg.version})`);
