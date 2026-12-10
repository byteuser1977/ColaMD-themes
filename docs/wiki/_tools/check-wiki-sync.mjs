#!/usr/bin/env node
/**
 * Wiki bilingual parity checker.
 *
 * Usage: node _tools/check-wiki-sync.mjs <wiki-root>
 *
 * Rules:
 * - every root .md page has a `<page>-zh.md` counterpart, and vice versa;
 * - heading counts match;
 * - fenced code blocks match exactly (opening fence + body);
 * - both pages contain a language switch link;
 * - internal wiki links resolve to existing pages.
 */

import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] || ".";
const errors = [];

function parsePage(file) {
  const text = readFileSync(join(root, file), "utf8");
  const lines = text.split(/\r?\n/);
  const headings = [];
  const codeBlocks = [];
  const prose = [];
  let fence = null;
  let block = [];

  for (const line of lines) {
    const match = line.match(/^(\s*)(```+|~~~+)/);
    if (!fence) {
      if (match) {
        fence = match[2][0];
        block = [line];
      } else {
        prose.push(line);
        if (/^#{1,6}\s/.test(line)) headings.push(line.trim());
      }
    } else {
      block.push(line);
      if (match && match[2][0] === fence && match[2].length >= 3) {
        codeBlocks.push(block.join("\n"));
        fence = null;
        block = [];
      }
    }
  }

  return { text: prose.join("\n"), headings, codeBlocks };
}

function internalLinks(text) {
  const links = [];
  const re = /(?<!!)\[[^\]]*\]\(([^)\s]+)\)/g;
  let match;
  while ((match = re.exec(text))) {
    let target = match[1].split("#")[0];
    if (!target || /^(?:https?:|mailto:|file:|#)/i.test(target)) continue;
    if (target.startsWith("assets/")) continue;
    links.push(target);
  }
  return links;
}

function resolvePage(target) {
  const clean = target.replace(/^\.\//, "");
  if (clean.endsWith(".md")) return clean;
  return `${clean}.md`;
}

const files = readdirSync(root).filter(
  (name) => name.endsWith(".md") && !name.startsWith("_"),
);

const pages = new Map();
for (const file of files) {
  const base = file.endsWith("-zh.md") ? file.slice(0, -6) : file.replace(/\.md$/, "");
  if (!pages.has(base)) pages.set(base, {});
  pages.get(base)[file.endsWith("-zh.md") ? "zh" : "en"] = file;
}

for (const [base, pair] of [...pages.entries()].sort()) {
  if (!pair.en) {
    errors.push(`[PAIR] ${base}-zh.md has no English counterpart ${base}.md`);
    continue;
  }
  if (!pair.zh) {
    errors.push(`[PAIR] ${base}.md has no Chinese counterpart ${base}-zh.md`);
    continue;
  }

  const en = parsePage(pair.en);
  const zh = parsePage(pair.zh);

  if (!en.text.includes(`](${base}-zh)`) || !en.text.includes("简体中文")) {
    errors.push(`[SWITCH] ${pair.en} is missing a link to ${base}-zh`);
  }
  if (!zh.text.includes(`](${base})`) || !zh.text.includes("English")) {
    errors.push(`[SWITCH] ${pair.zh} is missing a link to ${base}`);
  }

  if (en.headings.length !== zh.headings.length) {
    errors.push(
      `[HEADINGS] ${base}: EN has ${en.headings.length}, ZH has ${zh.headings.length}`,
    );
  }

  if (en.codeBlocks.length !== zh.codeBlocks.length) {
    errors.push(
      `[CODE] ${base}: EN has ${en.codeBlocks.length} blocks, ZH has ${zh.codeBlocks.length}`,
    );
  } else {
    en.codeBlocks.forEach((block, index) => {
      if (block !== zh.codeBlocks[index]) {
        errors.push(`[CODE] ${base}: code block #${index + 1} differs`);
      }
    });
  }

  for (const [file, page] of [
    [pair.en, en],
    [pair.zh, zh],
  ]) {
    for (const target of internalLinks(page.text)) {
      const resolved = resolvePage(target);
      if (!existsSync(join(root, resolved))) {
        errors.push(`[LINK] ${file}: ${target} does not resolve to ${resolved}`);
      }
    }
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  console.error(`\n${errors.length} parity issue(s).`);
  process.exit(1);
}

console.log(`OK: ${pages.size} bilingual page pairs are in sync.`);
