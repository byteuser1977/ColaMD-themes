import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  stripFrontmatter,
  validateSlidesMarkdown,
  markdownToSlides,
  countDeckPages,
} from "../dist/slides-markdown.js";

const demo = readFileSync(new URL("./fixtures/demo.slides.md", import.meta.url), "utf-8");

test("fixture deck passes the slide directive contract", () => {
  const issues = validateSlidesMarkdown(demo);
  const errors = issues.filter((i) => i.level === "MUST" || i.level === "MUST_NOT");
  assert.deepEqual(errors, []);
});

test("stripFrontmatter removes YAML frontmatter and leaves body", () => {
  const md = "---\ntitle: Test\n---\n\n# Heading\n\nBody";
  assert.equal(stripFrontmatter(md).trimStart(), "# Heading\n\nBody");
});

test("markdownToSlides produces a countable deck with directives", () => {
  const md = "# Intro\n\nHello.\n\n## Details\n\n- **One** first\n- **Two** second\n";
  const deck = markdownToSlides(md, { deckTitle: "Test" });
  assert.ok(deck.includes("<!-- deck"));
  assert.ok(deck.includes("<!-- slide:"));
  assert.ok(countDeckPages(deck) >= 1);
});

test("page header after content triggers SLIDES-01", () => {
  const bad = "# Title\n\nBody text\n\n<!-- slide: kpi -->\n\n- **1** x\n- **2** y";
  const rules = validateSlidesMarkdown(bad).map((i) => i.ruleId);
  assert.ok(rules.includes("SLIDES-01"));
});

test("unsafe slide-css triggers SLIDES-06", () => {
  const bad = "<!-- slide: cover -->\n<!-- slide-css .x { position: absolute; } -->\n# T\n## S\n\nLead";
  const rules = validateSlidesMarkdown(bad).map((i) => i.ruleId);
  assert.ok(rules.includes("SLIDES-06"));
});
