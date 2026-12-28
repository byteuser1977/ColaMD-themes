import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative as pathRelative } from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import {
  LIVE_VARIABLES,
  DESIGN_TOKEN_DEFS,
  themeCssToDesignMd,
  resolveLiveTokens,
  parseDesignMd,
  validateDesignMd,
  isDesignMd,
  designMdToThemeStyle,
  deriveSeedFromTokens,
  loadThemeCssForDesign,
} from "../dist/design-md.js";
import { generateCss } from "../dist/generator.js";
import { validateThemeCss, validateSeedPalette } from "../dist/validators.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CLI = join(ROOT, "dist", "cli.js");

function runCli(args) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd: ROOT,
    encoding: "utf-8",
    env: { ...process.env, FORCE_COLOR: "0" },
  });
}

function frontmatter(markdown) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown);
  assert.ok(match, "expected YAML frontmatter");
  return yaml.load(match[1]);
}

/** Map DESIGN.md sections back to CSS variable → value for comparison. */
function tokenPairs(data) {
  const out = {};
  for (const def of DESIGN_TOKEN_DEFS) {
    out[def.variable] = data[def.section]?.[def.key];
  }
  return out;
}

const DESIGN_FIXTURES = [
  "tests/fixtures/design-paper.design.md",
  "tests/fixtures/design-midnight.design.md",
  "tests/fixtures/design-swiss.design.md",
];

test("every shipped theme exports to DESIGN.md with all 27 live variables", () => {
  const dirs = ["themes", "themes/core"];
  let exported = 0;
  for (const dir of dirs) {
    for (const file of readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(".css"))) {
      const id = file.replace(/\.css$/, "").replace(/^colamd-/, "");
      const css = readFileSync(join(ROOT, dir, file), "utf-8");
      const md = themeCssToDesignMd({ id, css });
      const data = frontmatter(md);
      assert.equal(data.spec, "colamd-design");
      assert.equal(data.specVersion, "2026-04");
      const pairs = tokenPairs(data);
      assert.equal(Object.keys(pairs).length, 27, `${file}: expected 27 tokens`);
      for (const variable of LIVE_VARIABLES) {
        assert.equal(typeof pairs[variable], "string", `${file}: missing ${variable}`);
        assert.ok(pairs[variable].length > 0, `${file}: empty ${variable}`);
      }
      exported += 1;
    }
  }
  assert.ok(exported >= 72, `expected 60 shipped + 12 built-in themes, got ${exported}`);
});

test("export-design-md CLI resolves built-in, CSS path and default themes", async () => {
  const dir = mkdtempSync(join(tmpdir(), "colamd-design-export-"));
  try {
    const builtinOut = join(dir, "elegant.design.md");
    const builtin = runCli(["export-design-md", "-t", "elegant", "-o", builtinOut, "--json"]);
    assert.equal(builtin.status, 0, builtin.stderr + builtin.stdout);
    const payload = JSON.parse(builtin.stdout.trim().split(/\r?\n/)[0]);
    assert.equal(payload.ok, true);
    assert.equal(payload.tokens, 27);
    assert.equal(payload.theme, "elegant");
    assert.ok(existsSync(builtinOut));

    const pathOut = join(dir, "swiss.design.md");
    const fromPath = runCli(["export-design-md", "themes/swiss-design.css", "-o", pathOut, "--spec-version", "2027-01", "--json"]);
    assert.equal(fromPath.status, 0, fromPath.stderr + fromPath.stdout);
    const fromPathPayload = JSON.parse(fromPath.stdout.trim().split(/\r?\n/)[0]);
    assert.equal(fromPathPayload.theme, "swiss-design");
    assert.equal(fromPathPayload.specVersion, "2027-01");
    const data = frontmatter(readFileSync(pathOut, "utf-8"));
    assert.equal(data.specVersion, "2027-01");
    assert.equal(Object.keys(tokenPairs(data)).length, 27);

    const light = await loadThemeCssForDesign("light");
    assert.equal(light.id, "light");
    assert.ok(light.css.includes(":root"));

    const unknown = runCli(["export-design-md", "definitely-not-a-theme", "--json"]);
    assert.equal(unknown.status, 1);
    assert.equal(JSON.parse(unknown.stdout.trim().split(/\r?\n/)[0]).ok, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("three Chinese-font DESIGN.md fixtures import and validate with 0 MUST/MUST_NOT", () => {
  for (const fixture of DESIGN_FIXTURES) {
    const markdown = readFileSync(join(ROOT, fixture), "utf-8");
    const style = designMdToThemeStyle(markdown, fixture);
    const css = generateCss(style);
    const musts = [...validateThemeCss(css), ...validateSeedPalette(style.seed)]
      .filter((i) => i.level === "MUST" || i.level === "MUST_NOT");
    assert.deepEqual(musts, [], `${fixture}: ${musts.map((i) => `${i.ruleId} ${i.message}`).join("; ")}`);
    assert.match(css, /Noto Serif SC|PingFang SC|Noto Sans SC/, `${fixture}: Chinese font stack lost`);

    const parsed = parseDesignMd(markdown);
    assert.equal(parsed.warnings.length, 0, `${fixture}: unexpected warnings ${parsed.warnings.join("; ")}`);
  }

  const dir = mkdtempSync(join(tmpdir(), "colamd-design-import-"));
  try {
    const out = join(dir, "paper.css");
    const imported = runCli(["from-design-md", "tests/fixtures/design-paper.design.md", "-o", out]);
    assert.equal(imported.status, 0, imported.stderr + imported.stdout);
    const validated = runCli(["validate", out, "--json"]);
    assert.equal(validated.status, 0, validated.stderr + validated.stdout);
    const payload = JSON.parse(validated.stdout.trim().split(/\r?\n/)[0]);
    assert.equal(payload.ok, true);
    assert.deepEqual(payload.issues.filter((i) => i.level === "MUST" || i.level === "MUST_NOT"), []);

    const autoOut = join(dir, "auto.css");
    const auto = runCli(["extract", "tests/fixtures/design-midnight.design.md", "-o", autoOut]);
    assert.equal(auto.status, 0, auto.stderr + auto.stdout);
    assert.ok(existsSync(autoOut));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CSS → DESIGN.md → CSS → DESIGN.md round-trip is idempotent", () => {
  const sources = [
    ...DESIGN_FIXTURES.map((f) => ({ id: f.split("/").pop().replace(/\.md$/, ""), css: generateCss(designMdToThemeStyle(readFileSync(join(ROOT, f), "utf-8"), f)) })),
    ...["elegant.css", "swiss-design.css", "linear-dark.css"].map((f) => ({
      id: f.replace(/\.css$/, ""),
      css: readFileSync(join(ROOT, "themes", f), "utf-8"),
    })),
  ];
  for (const { id, css } of sources) {
    const design1 = themeCssToDesignMd({ id, css });
    const style = designMdToThemeStyle(design1, `${id}.design.md`);
    const css2 = generateCss(style);
    const design2 = themeCssToDesignMd({ id, css: css2 });
    assert.deepEqual(tokenPairs(frontmatter(design2)), tokenPairs(frontmatter(design1)), `${id}: round-trip drifted`);
    assert.deepEqual(resolveLiveTokens(css2), resolveLiveTokens(css), `${id}: live variables changed`);
  }

  for (const fixture of DESIGN_FIXTURES) {
    const markdown = readFileSync(join(ROOT, fixture), "utf-8");
    const original = tokenPairs(frontmatter(markdown));
    const css = generateCss(designMdToThemeStyle(markdown, fixture));
    const round = tokenPairs(frontmatter(themeCssToDesignMd({ id: "round", css })));
    assert.deepEqual(round, original, `${fixture}: import/export tokens drifted`);
  }
});

test("missing DESIGN.md tokens fall back to ColaMD defaults with warnings", () => {
  const partial = "---\nspec: colamd-design\ncolors:\n  background: \"#ffffff\"\n  text: \"#111111\"\n---\n\n# Partial\n";
  const parsed = parseDesignMd(partial);
  assert.equal(parsed.tokens["--bg-color"], "#ffffff");
  assert.equal(parsed.tokens["--font-mono"], undefined);
  assert.ok(parsed.warnings.some((w) => w.includes("Missing 25 DESIGN.md token")));

  const style = designMdToThemeStyle(partial, "partial.design.md");
  const css = generateCss(style);
  const resolved = resolveLiveTokens(css);
  for (const variable of LIVE_VARIABLES) {
    assert.equal(typeof resolved[variable], "string", `fallback missing ${variable}`);
    assert.ok(resolved[variable].length > 0, `fallback empty ${variable}`);
  }
  assert.equal(resolved["--bg-color"], "#ffffff");
  assert.equal(resolved["--editor-font-size"], "16px");
  assert.equal(resolved["--editor-column-width"], "780px");
  assert.ok(style.warnings.some((w) => w.includes("Missing")));

  const lowContrast = "---\ncolors:\n  background: \"#ffffff\"\n  text: \"#111111\"\n  link: \"#f4f4f4\"\n---\n";
  const lowStyle = designMdToThemeStyle(lowContrast, "low.design.md");
  assert.ok(lowStyle.warnings.some((w) => w.includes("Contrast warning") && w.includes("CR-04")));
  const seed = deriveSeedFromTokens({ "--bg-color": "#ffffff", "--text-color": "#111111", "--link-color": "#f4f4f4" });
  assert.equal(seed.surface, "#ffffff");
});

test("invalid DESIGN.md inputs and unknown themes fail with readable errors", () => {
  assert.throws(() => parseDesignMd("# no frontmatter\n"), /Invalid DESIGN\.md/);
  assert.throws(() => parseDesignMd("---\ncolors: [unclosed\n---\n"), /YAML parse failed/);
  assert.throws(() => parseDesignMd("---\nfoo: bar\n---\n"), /expected at least one/);
  assert.throws(() => parseDesignMd("---\ncolors:\n  border: \"#cccccc\"\n---\n"), /required/);
  assert.throws(() => designMdToThemeStyle("no yaml", "bad.md"), /Invalid DESIGN\.md/);

  const dir = mkdtempSync(join(tmpdir(), "colamd-design-invalid-"));
  try {
    const bad = join(dir, "bad.md");
    writeFileSync(bad, "# not a design file\n", "utf-8");
    const result = runCli(["from-design-md", bad, "-o", join(dir, "bad.css")]);
    assert.equal(result.status, 1);
    assert.match(result.stdout + result.stderr, /Invalid DESIGN\.md/);
    assert.equal(existsSync(join(dir, "bad.css")), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("validateDesignMd enforces compliance rules", () => {
  const paper = readFileSync(join(ROOT, "tests/fixtures/design-paper.design.md"), "utf-8");
  assert.equal(isDesignMd(paper), true);
  assert.equal(isDesignMd(readFileSync(join(ROOT, "tests/fixtures/demo.slides.md"), "utf-8")), false);
  assert.deepEqual(validateDesignMd(paper), []);

  const pt = paper.replace('font-size: "16px"', 'font-size: "12pt"');
  const ptIssues = validateDesignMd(pt);
  assert.ok(ptIssues.some((i) => i.ruleId === "DESIGN-04" && i.level === "MUST_NOT"));

  const unsafe = paper.replace('link: "#1a73e8"', 'link: "#1a73e8 !important; position: relative"');
  const unsafeIssues = validateDesignMd(unsafe);
  assert.ok(unsafeIssues.some((i) => i.ruleId === "DESIGN-02" && i.level === "MUST_NOT"));

  const missing = "---\nspec: colamd-design\ncolors:\n  background: \"#ffffff\"\n  text: \"#222222\"\n---\n";
  const missingIssues = validateDesignMd(missing);
  assert.ok(missingIssues.some((i) => i.ruleId === "DESIGN-03" && i.level === "SHOULD"));
  assert.equal(missingIssues.some((i) => i.level === "MUST" || i.level === "MUST_NOT"), false);

  const badFont = paper.replace(/  font-mono: .*/g, '  font-mono: "Inter, sans-serif"');
  const fontIssues = validateDesignMd(badFont);
  assert.ok(fontIssues.some((i) => i.ruleId === "DESIGN-05" && i.level === "SHOULD"));

  const structural = validateDesignMd("---\nfoo: bar\n---\n");
  assert.ok(structural.some((i) => i.ruleId === "DESIGN-01" && i.level === "MUST"));

  const cliOk = runCli(["validate", "tests/fixtures/design-paper.design.md", "--json"]);
  assert.equal(cliOk.status, 0, cliOk.stderr + cliOk.stdout);
  const payload = JSON.parse(cliOk.stdout.trim().split(/\r?\n/)[0]);
  assert.equal(payload.ok, true);
  assert.equal(payload.kind, "design-md");
  assert.deepEqual(payload.issues, []);
});

test("external HTML extraction generates and validates DESIGN.md before CSS", () => {
  const dir = mkdtempSync(join(tmpdir(), "colamd-design-html-"));
  try {
    const htmlPath = join(dir, "sample.html");
    writeFileSync(htmlPath, `<!doctype html>
<html><head><title>Sample Paper</title><style>
:root { --bg: #ffffff; --text: #222222; --accent: #1a73e8; --border: #cccccc; --muted: #666666; }
body { background: #ffffff; color: #222222; font-family: "Noto Serif SC", "Songti SC", Georgia, serif; font-size: 16px; line-height: 1.75; max-width: 820px; }
h1 { color: #222222; font-family: "Noto Serif SC", Georgia, serif; }
a { color: #1a73e8; }
</style></head><body><h1>Sample</h1><p>Hello</p></body></html>`, "utf-8");
    const cssPath = join(dir, "sample-extracted.css");
    const designPath = join(dir, "sample-extracted.design.md");

    const res = runCli(["from-html", htmlPath, "-n", "sample-extracted", "-o", cssPath]);
    assert.equal(res.status, 0, res.stderr + res.stdout);
    assert.ok(existsSync(designPath), "sibling DESIGN.md was not written");
    assert.ok(existsSync(cssPath), "final CSS was not written");

    const designMd = readFileSync(designPath, "utf-8");
    assert.equal(isDesignMd(designMd), true);
    const designIssues = validateDesignMd(designMd);
    assert.deepEqual(designIssues.filter((i) => i.level === "MUST" || i.level === "MUST_NOT"), []);
    const parsed = parseDesignMd(designMd);
    assert.ok(parsed.tokens["--bg-color"]);
    assert.equal(Object.keys(parsed.tokens).length, 27);

    // final CSS carries the DESIGN.md tokens verbatim
    const css = readFileSync(cssPath, "utf-8");
    const resolved = resolveLiveTokens(css);
    for (const variable of LIVE_VARIABLES) {
      assert.equal(resolved[variable], parsed.tokens[variable], `${variable} not sourced from DESIGN.md`);
    }

    const validatedDesign = runCli(["validate", designPath, "--json"]);
    assert.equal(validatedDesign.status, 0, validatedDesign.stderr + validatedDesign.stdout);
    assert.equal(JSON.parse(validatedDesign.stdout.trim().split(/\r?\n/)[0]).ok, true);

    const validatedCss = runCli(["validate", cssPath, "--json"]);
    assert.equal(validatedCss.status, 0, validatedCss.stderr + validatedCss.stdout);
    const cssPayload = JSON.parse(validatedCss.stdout.trim().split(/\r?\n/)[0]);
    assert.deepEqual(cssPayload.issues.filter((i) => i.level === "MUST" || i.level === "MUST_NOT"), []);

    // DESIGN.md input does not regenerate a sibling file (it is already the canonical source)
    const importedCss = join(dir, "imported.css");
    const imported = runCli(["from-design-md", designPath, "-o", importedCss]);
    assert.equal(imported.status, 0, imported.stderr + imported.stdout);
    assert.equal(existsSync(join(dir, "imported.design.md")), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("generated design-md collection covers every theme and passes validation", () => {
  const themeDir = join(ROOT, "design-md", "themes");
  const builtinDir = join(ROOT, "design-md", "builtin");
  const themeFiles = readdirSync(themeDir).filter((f) => f.endsWith(".design.md")).sort();
  const builtinFiles = readdirSync(builtinDir).filter((f) => f.endsWith(".design.md")).sort();
  assert.equal(themeFiles.length, 60, "design-md/themes should contain 60 contract theme DESIGN.md files");
  assert.equal(builtinFiles.length, 12, "design-md/builtin should contain 12 built-in theme DESIGN.md files");

  const checkOne = (mdPath, cssPath, id, subtlety) => {
    const markdown = readFileSync(mdPath, "utf-8");
    const css = readFileSync(cssPath, "utf-8");
    assert.equal(markdown, themeCssToDesignMd({ id, css }), `${subtlety}: ${pathRelative(ROOT, mdPath)} is stale (run npm run design:md)`);
    const issues = validateDesignMd(markdown);
    assert.deepEqual(issues.filter((i) => i.level === "MUST" || i.level === "MUST_NOT"), [], `${subtlety}: ${pathRelative(ROOT, mdPath)} failed validation`);
    assert.equal(Object.keys(parseDesignMd(markdown).tokens).length, 27, `${subtlety}: ${pathRelative(ROOT, mdPath)} missing live variables`);
  };
  for (const file of themeFiles) {
    const id = file.replace(/\.design\.md$/, "");
    checkOne(join(themeDir, file), join(ROOT, "themes", `${id}.css`), id, "contract theme");
  }
  for (const file of builtinFiles) {
    const id = file.replace(/\.design\.md$/, "");
    checkOne(join(builtinDir, file), join(ROOT, "themes", "core", `colamd-${id}.css`), id, "built-in theme");
  }

  const cli = runCli(["validate", "design-md/themes/elegant.design.md", "--json"]);
  assert.equal(cli.status, 0, cli.stderr + cli.stdout);
  const payload = JSON.parse(cli.stdout.trim().split(/\r?\n/)[0]);
  assert.equal(payload.ok, true);
  assert.equal(payload.kind, "design-md");

  const script = spawnSync(process.execPath, [join(ROOT, "scripts", "validate-design-md.js")], {
    cwd: ROOT,
    encoding: "utf-8",
    env: { ...process.env, FORCE_COLOR: "0" },
  });
  assert.equal(script.status, 0, script.stderr + script.stdout);
  assert.match(script.stdout, /DESIGN\.md validation passed: 72 file\(s\), 0 MUST\/MUST_NOT failures/);

  // Reverse every generated DESIGN.md back into CSS and verify consistency with the source theme CSS.
  const reverseDir = mkdtempSync(join(tmpdir(), "colamd-design-reverse-"));
  try {
    const verify = spawnSync(process.execPath, [join(ROOT, "scripts", "verify-design-md.js"), "--out", reverseDir], {
      cwd: ROOT,
      encoding: "utf-8",
      env: { ...process.env, FORCE_COLOR: "0" },
    });
    assert.equal(verify.status, 0, verify.stderr + verify.stdout);
    assert.match(verify.stdout, /DESIGN\.md → CSS consistency verified: 72 file\(s\), 27\/27 live tokens matched, 0 contract failures/);
    assert.equal(readdirSync(join(reverseDir, "themes")).filter((f) => f.endsWith(".css")).length, 60);
    assert.equal(readdirSync(join(reverseDir, "builtin")).filter((f) => f.endsWith(".css")).length, 12);
  } finally {
    rmSync(reverseDir, { recursive: true, force: true });
  }
});

test("MCP server registers export_design_md and extract_from_design_md", () => {
  const source = readFileSync(join(ROOT, "mcp-server", "src", "index.ts"), "utf-8");
  const listStart = source.indexOf("ListToolsRequestSchema");
  const callStart = source.indexOf("CallToolRequestSchema", listStart + 1);
  const listBlock = source.slice(listStart, callStart);
  const callBlock = source.slice(callStart);
  for (const tool of ["export_design_md", "extract_from_design_md"]) {
    assert.ok(listBlock.includes(`name: "${tool}"`), `tool ${tool} missing from ListTools`);
    assert.ok(callBlock.includes(`case "${tool}":`), `handler ${tool} missing from CallToolRequest`);
  }
  assert.ok(source.includes('ToolSchemas.export_design_md.parse(args)'));
  assert.ok(source.includes('ToolSchemas.extract_from_design_md.parse(args)'));

  const readme = readFileSync(join(ROOT, "README.md"), "utf-8");
  assert.match(readme, /\*\*22 MCP tools\*\*/);
  assert.ok(readme.includes("`export_design_md`"));
  assert.ok(readme.includes("`extract_from_design_md`"));
  assert.ok(readme.includes("`apply_theme`"));
  assert.ok(readme.includes("`export_document`"));
});
