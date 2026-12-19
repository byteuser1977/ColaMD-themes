import test from "node:test";
import assert from "node:assert/strict";
import {
  validateThemeCss,
  validateThemeSecurity,
  validateSeedPalette,
  parseIssueWaivers,
} from "../dist/validators.js";

const minimal = ":root { --bg-color: #ffffff; --text-color: #111111; }";

test("minimal :root theme passes contract checks", () => {
  const issues = validateThemeCss(minimal);
  const errors = issues.filter((i) => i.level === "MUST" || i.level === "MUST_NOT");
  assert.deepEqual(errors, []);
});

test("dead variables and dead selectors are reported", () => {
  const css = ":root { --surface-color: #fff; } body.theme-custom { color: red; }";
  const rules = validateThemeCss(css).map((i) => i.ruleId);
  assert.ok(rules.includes("CSS-01"));
  assert.ok(rules.includes("CSS-02"));
});

test("quote / code block vertical padding, pt units and missing :root are reported", () => {
  const css = [
    ".cm-md-blockquote { padding: 12px 16px; }",
    ".cm-md-codeblock { margin-top: 4pt; }",
  ].join("\n");
  const rules = validateThemeCss(css).map((i) => i.ruleId);
  assert.ok(rules.includes("CSS-03"));
  assert.ok(rules.includes("CSS-04"));
  assert.ok(rules.includes("CSS-05"));
});

test("security policy rejects @import, dangerous urls and remote resources outside @font-face", () => {
  const css = [
    '@import url("https://evil.example/x.css");',
    ":root { --bg-color: #fff; }",
    ".x { background-image: url(https://tracker.example/pixel.png); }",
    ".y { background: url(javascript:alert(1)); }",
  ].join("\n");
  const rules = validateThemeSecurity(css).map((i) => i.ruleId);
  assert.ok(rules.includes("CSS-07"));
  assert.ok(rules.includes("CSS-08"));
  assert.ok(rules.includes("CSS-09"));
});

test("font-face http(s) font sources remain allowed", () => {
  const css = `@font-face { font-family: "Demo"; src: url("https://fonts.gstatic.com/demo.woff2") format("woff2"); }
:root { --bg-color: #fff; }`;
  assert.deepEqual(validateThemeSecurity(css), []);
});

test("seed palette contrast violation is flagged", () => {
  const white = {
    accent: "#ffffff", accentLight: "#ffffff", accentDark: "#ffffff",
    surface: "#ffffff", panel: "#ffffff", panelAlt: "#ffffff",
    ink: "#ffffff", inkMuted: "#ffffff", inkDim: "#ffffff",
    border: "#ffffff", borderStrong: "#ffffff",
  };
  const rules = validateSeedPalette(white).map((i) => i.ruleId);
  assert.ok(rules.includes("CR-01"));
  assert.ok(rules.includes("CR-02"));
});

test("waivers only count file-header colamd-allow declarations", () => {
  const header = "/* colamd-allow: SL-01, CR-04 */\n:root { --bg-color: #fff; }";
  assert.deepEqual([...parseIssueWaivers(header)].sort(), ["CR-04", "SL-01"]);
  const bodyOnly = ":root { --bg-color: #fff; }\n/* colamd-allow: SL-01 */";
  assert.equal(parseIssueWaivers(bodyOnly).size, 0);
});
