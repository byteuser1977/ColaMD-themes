/**
 * Documentation / implementation consistency guard.
 *
 * Checks:
 * - version sync across package.json, package-lock.json, MCP package + lock
 * - optional tag check when invoked with `--tag vX.Y.Z` (release workflow)
 * - MCP tool list/count/handlers match README and the CallToolRequest switch
 * - compat anchor matches the installed @bytechain.cn/colamd contract
 * - generated skill mirrors still contain the canonical SKILL.md body
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const fail = (message) => errors.push(message);
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf-8");
const readJson = (rel) => JSON.parse(read(rel));

// 1. Version consistency
const pkg = readJson("package.json");
const rootLock = readJson("package-lock.json");
const mcpPkg = readJson("mcp-server/package.json");
const mcpLock = readJson("mcp-server/package-lock.json");
if (rootLock.version !== pkg.version || rootLock.packages?.[""]?.version !== pkg.version) {
  fail(`package-lock.json version (${rootLock.version}/${rootLock.packages?.[""]?.version}) != package.json (${pkg.version})`);
}
if (mcpPkg.version !== pkg.version) {
  fail(`mcp-server/package.json version (${mcpPkg.version}) != package.json (${pkg.version})`);
}
if (mcpLock.version !== mcpPkg.version || mcpLock.packages?.[""]?.version !== mcpPkg.version) {
  fail(`mcp-server/package-lock.json version (${mcpLock.version}) != mcp-server/package.json (${mcpPkg.version})`);
}

const tagIdx = process.argv.indexOf("--tag");
const tag = tagIdx >= 0 ? process.argv[tagIdx + 1] : process.env.GITHUB_REF_NAME?.startsWith("v") ? process.env.GITHUB_REF_NAME : undefined;
if (tag !== undefined) {
  if (tag.replace(/^v/, "") !== pkg.version) {
    fail(`tag ${tag} does not match package.json version ${pkg.version}`);
  }
}

// 2. MCP tools: definitions vs switch handlers vs README
const mcpSrc = read("mcp-server/src/index.ts");
const listStart = mcpSrc.indexOf("ListToolsRequestSchema");
const callStart = mcpSrc.indexOf("CallToolRequestSchema", listStart + 1);
if (listStart < 0 || callStart < 0 || callStart <= listStart) {
  fail("cannot locate MCP tool registration / call handler blocks");
} else {
  const listBlock = mcpSrc.slice(listStart, callStart);
  const toolNames = [...new Set([...listBlock.matchAll(/name:\s*"([a-z0-9_]+)"/g)].map((m) => m[1]))];
  const callBlock = mcpSrc.slice(callStart);
  const handled = [...new Set([...callBlock.matchAll(/case\s+"([a-z0-9_]+)":/g)].map((m) => m[1]))];
  for (const tool of toolNames) {
    if (!handled.includes(tool)) fail(`MCP tool "${tool}" has no CallToolRequest handler`);
  }
  for (const tool of handled) {
    if (!toolNames.includes(tool)) fail(`MCP handler "${tool}" is not declared in the tool list`);
  }
  const readme = read("README.md");
  const countMatch = /\*\*(\d+)\s+MCP tools\*\*/.exec(readme);
  if (!countMatch) {
    fail("README.md is missing the '**N MCP tools**' statement");
  } else if (Number(countMatch[1]) !== toolNames.length) {
    fail(`README.md says ${countMatch[1]} MCP tools, but mcp-server/src/index.ts registers ${toolNames.length}`);
  }
  for (const tool of toolNames) {
    if (!readme.includes(`\`${tool}\``)) fail(`README.md does not document MCP tool "${tool}"`);
  }
  console.log(`  MCP tools: ${toolNames.length} (${toolNames.join(", ")})`);
}

// 3. Compat contract anchor vs installed colamd package
const compatSrc = read("src/compat.ts");
const anchorMatch = /export const SUPPORTED_CONTRACT\s*=\s*"([^"]+)"/.exec(compatSrc);
if (!anchorMatch) {
  fail("cannot read SUPPORTED_CONTRACT from src/compat.ts");
} else {
  const anchor = anchorMatch[1];
  const installedContract = path.join(ROOT, "node_modules", "@bytechain.cn", "colamd", "themes", "contract.json");
  if (existsSync(installedContract)) {
    const version = JSON.parse(readFileSync(installedContract, "utf-8")).contractVersion;
    if (version !== anchor) {
      fail(`SUPPORTED_CONTRACT ${anchor} != installed @bytechain.cn/colamd contract ${version}`);
    }
  }
  const skill = read("skills/colamd-themes/SKILL.md");
  if (!skill.includes(`${anchor} anchor`)) {
    fail(`skills/colamd-themes/SKILL.md does not mention "${anchor} anchor"`);
  }
  console.log(`  Contract anchor: ${anchor}`);
}

// 4. Skill mirrors contain the canonical body
const normalize = (text) => text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const skillNorm = normalize(read("skills/colamd-themes/SKILL.md"));
const lines = skillNorm.split("\n");
const blankAt = lines.findIndex((line) => line.trim() === "");
if (blankAt < 0) {
  fail("skills/colamd-themes/SKILL.md has no body after heading");
} else {
  const body = lines.slice(blankAt).filter((line) => !line.startsWith("# ColaMD")).join("\n").trim();
  const mirrors = [
    ".claude/skills/colamd-themes.skill.md",
    ".opencode/skills/colamd-themes/SKILL.md",
    ".openclaw/skills/colamd-themes/SKILL.md",
    ".hermes/skills/tools/colamd-themes/SKILL.md",
    ".dsh/skills/colamd-themes/SKILL.md",
    ".trae/rules/colamd-themes.md",
    ".trae/skills/colamd-themes/SKILL.md",
  ];
  for (const mirror of mirrors) {
    if (!existsSync(path.join(ROOT, mirror))) {
      fail(`skill mirror missing: ${mirror}`);
      continue;
    }
    const mirrorNorm = normalize(read(mirror)).trimEnd();
    if (!mirrorNorm.endsWith(body)) {
      fail(`skill mirror out of date: ${mirror} — run node skills/build-skills.js`);
    }
  }
}

if (errors.length > 0) {
  console.error(`\n✘ ${errors.length} consistency issue(s):`);
  for (const message of errors) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`✔ consistency checks passed (version ${pkg.version})`);
