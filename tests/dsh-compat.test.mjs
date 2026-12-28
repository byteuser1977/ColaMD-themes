import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf-8"));

/** Minimal semver parsing used to assert DSH compatibility ranges without extra deps. */
function parseSemver(version) {
  const clean = version.replace(/^v/, "");
  const [core, pre = ""] = clean.split("-");
  const parts = core.split(".").map(Number);
  return {
    core: parts,
    pre: pre ? pre.split(".").map((p) => (/^\d+$/.test(p) ? Number(p) : p)) : [],
  };
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  for (let i = 0; i < 3; i += 1) {
    if (pa.core[i] !== pb.core[i]) return pa.core[i] - pb.core[i];
  }
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0;
  if (pa.pre.length === 0) return 1;
  if (pb.pre.length === 0) return -1;
  const len = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < len; i += 1) {
    const x = pa.pre[i];
    const y = pb.pre[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    if (typeof x === "number" && typeof y === "number") return x - y;
    if (typeof x === "number") return -1;
    if (typeof y === "number") return 1;
    return x < y ? -1 : 1;
  }
  return 0;
}

function satisfiesClause(version, clause) {
  return clause
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => {
      if (token.startsWith(">=")) return compareSemver(version, token.slice(2)) >= 0;
      if (token.startsWith("<=")) return compareSemver(version, token.slice(2)) <= 0;
      if (token.startsWith("<")) return compareSemver(version, token.slice(1)) < 0;
      if (token.startsWith(">")) return compareSemver(version, token.slice(1)) > 0;
      throw new Error(`unsupported comparator in test helper: ${token}`);
    });
}

function satisfies(version, range) {
  return range.split("||").some((clause) => satisfiesClause(version, clause));
}

test("engines.dsh covers the supported DSH 0.3.0-rc.1+ window", () => {
  const range = pkg.engines?.dsh;
  assert.equal(typeof range, "string", "package.json must declare engines.dsh");
  assert.equal(range, ">=0.3.0-rc.1 <0.4.0-0");
  // Native tools and slash commands rely on ctx.tools / ctx.commands. The
  // dsh-commands, dsh-tools, dsh-skill and dsh-host-webserver host packages
  // are byte-identical from 0.3.0-rc.1 through 0.3.0-rc.4, and dsh-base loads
  // dsh-commands / dsh-tools from 0.3.0-rc.1 onward; older 0.2.x and 0.3.0
  // alpha prereleases are not accepted by the DSH install gate.
  for (const version of [
    "0.3.0-rc.1",
    "0.3.0-rc.2",
    "0.3.0-rc.3",
    "0.3.0-rc.4",
    "0.3.0-rc.5",
    "0.3.0",
    "0.3.9",
  ]) {
    assert.equal(satisfies(version, range), true, `engines.dsh should accept ${version}`);
  }
  // 0.4.0-alpha.1 (npm alpha, 2026-12-23) intentionally stays out: it carries
  // Cordis / Agent breaking changes and has not stabilized to a stable gate.
  // The plugin's fault-tolerance (warn + degrade) covers runtime drift until
  // the 0.4.0 line is ready to be officially adopted.
  for (const version of [
    "0.1.9",
    "0.2.0-rc.1",
    "0.2.9-rc.1",
    "0.3.0-alpha.1",
    "0.4.0-alpha.1",
    "0.4.0-0",
    "0.4.0",
    "1.0.0",
  ]) {
    assert.equal(satisfies(version, range), false, `engines.dsh should reject ${version}`);
  }
});

test("legacy peer fallback still advertises the 0.3 line and stays optional", () => {
  const peer = pkg.peerDependencies?.["@deepseek-ai/dsh-skill"] ?? "";
  assert.ok(peer.includes("^0.3.0-alpha"), "peer range should keep the 0.3.0 alpha/rc line for older gates");
  assert.ok(peer.includes(">=0.2.0 <0.4.0-0"), "peer range should keep the stable 0.2.x-0.3.x fallback");
  assert.equal(pkg.peerDependenciesMeta?.["@deepseek-ai/dsh-skill"]?.optional, true);
});

test("bundle and client manifest declarations stay valid for DSH 0.3", () => {
  assert.equal(typeof pkg.dsh?.bundle?.patch, "string");
  assert.ok(existsSync(join(ROOT, pkg.dsh.bundle.patch)), "bundle patch file must exist");
  assert.equal(pkg.dsh?.client?.platform, "web");
  assert.ok(Array.isArray(pkg.dsh?.client?.inject) && pkg.dsh.client.inject.length > 0);
});

test("host entry apply registers skill provider and HTTP routes on a DSH-shaped context", async () => {
  const mod = await import("../dist/dsh-plugin.js");
  assert.deepEqual(Object.keys(mod).sort(), ["apply", "inject", "name"]);
  const providers = [];
  const routes = [];
  const warnings = [];
  const ctx = {
    skills: { registerProvider(factory) { providers.push(factory({})); return () => {}; } },
    webServer: { register(route) { routes.push(route); return () => {}; } },
    logger: { warn(message) { warnings.push(message); } },
  };
  const dispose = await mod.apply(ctx);
  assert.deepEqual(warnings, []);
  assert.equal(providers.length, 1);
  assert.ok(routes.length >= 10);
  assert.ok(routes.every((r) => r.kind === "exact" && r.path.startsWith("/api/bytechain/colamd-themes/")));
  const list = await providers[0].list();
  assert.equal(list.length, 1);
  assert.equal(list[0].name, "colamd-themes");
  const loaded = await providers[0].get({ name: "colamd-themes" });
  assert.ok(loaded && loaded.content.length > 1000);
  assert.equal(typeof dispose, "function");
  dispose();
});
