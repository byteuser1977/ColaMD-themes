import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CLI = join(ROOT, "dist", "cli.js");

function run(args) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd: ROOT,
    encoding: "utf-8",
    env: { ...process.env, FORCE_COLOR: "0" },
  });
}

test("--help exposes doctor, preview and office export commands", () => {
  const result = run(["--help"]);
  assert.equal(result.status, 0);
  for (const command of ["doctor", "preview", "export-docx", "export-pptx"]) {
    assert.ok(result.stdout.includes(command), `missing command ${command}`);
  }
});

test("color-systems --json returns the 15 built-in schemes", () => {
  const result = run(["color-systems", "-j"]);
  assert.equal(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.length, 15);
});

test("validate --json emits one-line JSON and honors --json contract", () => {
  const dir = mkdtempSync(join(tmpdir(), "colamd-test-"));
  try {
    const cssPath = join(dir, "ok.css");
    writeFileSync(cssPath, ":root { --bg-color: #ffffff; --text-color: #111111; }\n", "utf-8");
    const result = run(["validate", cssPath, "--json"]);
    assert.equal(result.status, 0, result.stderr);
    const lines = result.stdout.trim().split(/\r?\n/);
    assert.equal(lines.length, 1);
    const parsed = JSON.parse(lines[0]);
    assert.equal(parsed.ok, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("demo deck fixture validates via CLI --json", () => {
  const result = run(["validate", "tests/fixtures/demo.slides.md", "--json"]);
  assert.equal(result.status, 0, result.stderr + result.stdout);
  const parsed = JSON.parse(result.stdout.trim().split(/\r?\n/)[0]);
  assert.equal(parsed.ok, true);
});

test("doctor --json returns structured checks", () => {
  const result = run(["doctor", "--json"]);
  const parsed = JSON.parse(result.stdout.trim());
  assert.equal(typeof parsed.ok, "boolean");
  assert.ok(Array.isArray(parsed.checks));
  const ids = parsed.checks.map((c) => c.id);
  for (const id of ["node", "colamd", "chromium", "fonts", "config"]) {
    assert.ok(ids.includes(id), `missing doctor check ${id}`);
  }
});
