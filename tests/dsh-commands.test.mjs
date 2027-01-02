import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const mod = await import("../dist/dsh-plugin.js");
const { loadThemeCatalog } = await import("../dist/dsh-theme-catalog.js");

const ROUTE_BASE = "/api/bytechain/colamd-themes";

function makeCtx({ withCommands = true, commandsShape = undefined, registerError = undefined } = {}) {
  const providers = [];
  const routes = [];
  const commands = [];
  const warnings = [];
  const disposed = [];
  const services = {};
  const ctx = {
    skills: {
      registerProvider(factory) {
        providers.push(factory({}));
        return () => {};
      },
    },
    webServer: {
      register(route) {
        routes.push(route);
        return () => {};
      },
    },
    get(name) {
      return services[name];
    },
    logger: {
      warn(message) {
        warnings.push(message);
      },
    },
  };
  if (withCommands) {
    services.commands = commandsShape ?? {
      register(definition) {
        if (registerError !== undefined) throw new Error(registerError);
        commands.push(definition);
        return () => {
          disposed.push(definition.name);
        };
      },
    };
  }
  // Mirror Cordis: reading a non-injected service property directly throws.
  Object.defineProperty(ctx, "commands", {
    get() {
      throw new Error('cannot get property "commands" without inject');
    },
  });
  return { ctx, providers, routes, commands, warnings, disposed };
}

function commandOf(commands, name) {
  const found = commands.find((command) => command.name === name);
  assert.ok(found, `expected command ${name} to be registered`);
  return found;
}

function withTempEnv(fn) {
  const dir = mkdtempSync(path.join(tmpdir(), "colamd-dsh-commands-"));
  const stateFile = path.join(dir, "dsh-ui.json");
  const exportDir = path.join(dir, "exports");
  const previousState = process.env.COLAMD_THEMES_DSH_STATE;
  const previousExport = process.env.COLAMD_THEMES_EXPORT_DIR;
  process.env.COLAMD_THEMES_DSH_STATE = stateFile;
  process.env.COLAMD_THEMES_EXPORT_DIR = exportDir;
  return Promise.resolve()
    .then(() => fn({ dir, stateFile, exportDir }))
    .finally(() => {
      if (previousState === undefined) delete process.env.COLAMD_THEMES_DSH_STATE;
      else process.env.COLAMD_THEMES_DSH_STATE = previousState;
      if (previousExport === undefined) delete process.env.COLAMD_THEMES_EXPORT_DIR;
      else process.env.COLAMD_THEMES_EXPORT_DIR = previousExport;
      rmSync(dir, { recursive: true, force: true });
    });
}

test("apply registers theme and export slash commands without changing inject or exports", async () => {
  const harness = makeCtx();
  const dispose = await mod.apply(harness.ctx);
  assert.deepEqual(harness.warnings, []);
  assert.deepEqual(Object.keys(mod).sort(), ["apply", "inject", "name"]);
  assert.deepEqual(mod.inject, ["skills", "webServer"]);
  assert.deepEqual(
    harness.commands.map((command) => command.name).sort(),
    ["export", "theme"]
  );
  for (const command of harness.commands) {
    assert.match(command.name, /^[a-z][a-z0-9_-]*$/);
    assert.ok(typeof command.description === "string" && command.description.length > 0);
    assert.ok(command.input && typeof command.input.hint === "string" && command.input.hint.length > 0);
    assert.equal(typeof command.handler, "function");
  }
  assert.equal(harness.providers.length, 1);
  assert.ok(harness.routes.length >= 10);
  assert.equal(typeof dispose, "function");
  dispose();
  assert.deepEqual(harness.disposed.sort(), ["export", "theme"]);
});

test("old hosts without commands service still activate cleanly and registration failures degrade", async () => {
  const legacy = makeCtx({ withCommands: false });
  const disposeLegacy = await mod.apply(legacy.ctx);
  assert.deepEqual(legacy.warnings, []);
  assert.equal(legacy.providers.length, 1);
  assert.ok(legacy.routes.length >= 10);
  assert.equal(typeof disposeLegacy, "function");

  const emptyService = makeCtx({ commandsShape: {} });
  const disposeEmpty = await mod.apply(emptyService.ctx);
  assert.deepEqual(emptyService.warnings, []);
  assert.ok(emptyService.routes.length >= 10);

  const broken = makeCtx({ registerError: "commands registry drifted" });
  const originalWarn = console.warn;
  console.warn = () => {};
  try {
    const disposeBroken = await mod.apply(broken.ctx);
    assert.equal(broken.warnings.length, 2);
    assert.ok(broken.warnings.every((message) => message.includes("/theme") || message.includes("/export")));
    assert.equal(broken.providers.length, 1);
    assert.ok(broken.routes.length >= 10);
    assert.equal(typeof disposeBroken, "function");
  } finally {
    console.warn = originalWarn;
  }
});

test("/theme list reports the live catalog and invalid arguments return readable errors", async () =>
  withTempEnv(async () => {
    const harness = makeCtx();
    await mod.apply(harness.ctx);
    const themeCommand = commandOf(harness.commands, "theme");

    const entries = await loadThemeCatalog(path.join(ROOT, "themes"));
    assert.ok(entries.length >= 69, `catalog should expose the shipped themes (got ${entries.length})`);
    const list = await themeCommand.handler({ rawInput: " list" });
    assert.equal(list.kind, "success");
    assert.ok(list.text.includes(`Themes (${entries.length})`));
    assert.match(list.text, /current: elegant/);
    assert.equal(list.text.split("\n").length, entries.length + 1);
    for (const entry of entries) {
      assert.ok(list.text.includes(entry.id), `list output should include ${entry.id}`);
    }

    const empty = await themeCommand.handler({ rawInput: "   " });
    assert.equal(empty.kind, "error");
    assert.match(empty.text, /\/theme <id>/);

    const unknown = await themeCommand.handler({ rawInput: " no-such-theme" });
    assert.equal(unknown.kind, "error");
    assert.match(unknown.text, /Unknown theme: no-such-theme/);
    assert.match(unknown.text, /\/theme list/);
  }));

test("/theme switches and persists the selection", async () =>
  withTempEnv(async ({ stateFile }) => {
    const harness = makeCtx();
    await mod.apply(harness.ctx);
    const themeCommand = commandOf(harness.commands, "theme");

    const first = await themeCommand.handler({ rawInput: " elegant" });
    assert.equal(first.kind, "success");
    assert.match(first.text, /elegant/);
    assert.equal(JSON.parse(readFileSync(stateFile, "utf-8")).theme, "elegant");

    const second = await themeCommand.handler({ rawInput: " colamd-light" });
    assert.equal(second.kind, "success");
    assert.match(second.text, /colamd-light/);
    assert.equal(JSON.parse(readFileSync(stateFile, "utf-8")).theme, "colamd-light");
  }));


test("/theme import downloads CSS, stores it under themes/custom and applies it", async () =>
  withTempEnv(async ({ stateFile }) => {
    const css = ":root {\n  --bg-color: #ffffff;\n  --text-color: #111111;\n  --link-color: #aa3300;\n}\n";
    const server = createServer((req, res) => {
      if (req.url === "/themes/gallery-test.css") {
        res.writeHead(200, { "content-type": "text/css; charset=utf-8" });
        res.end(css);
      } else {
        res.writeHead(404, { "content-type": "text/plain" });
        res.end("not found");
      }
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    const target = path.join(ROOT, "themes", "custom", "gallery-import-test.css");
    rmSync(target, { force: true });
    try {
      const harness = makeCtx();
      await mod.apply(harness.ctx);
      const themeCommand = commandOf(harness.commands, "theme");

      const missing = await themeCommand.handler({ rawInput: " import" });
      assert.equal(missing.kind, "error");
      assert.match(missing.text, /\/theme import <url> \[name\]/);

      const badUrl = await themeCommand.handler({ rawInput: " import not-a-url" });
      assert.equal(badUrl.kind, "error");
      assert.match(badUrl.text, /invalid URL/);

      const badScheme = await themeCommand.handler({ rawInput: " import file:///tmp/theme.css" });
      assert.equal(badScheme.kind, "error");
      assert.match(badScheme.text, /only http\(s\) URLs/);

      const notFound = await themeCommand.handler({ rawInput: ` import ${base}/themes/missing.css` });
      assert.equal(notFound.kind, "error");
      assert.match(notFound.text, /HTTP 404/);

      const conflict = await themeCommand.handler({
        rawInput: ` import ${base}/themes/gallery-test.css elegant`,
      });
      assert.equal(conflict.kind, "error");
      assert.match(conflict.text, /theme-exists/);

      const imported = await themeCommand.handler({
        rawInput: ` import ${base}/themes/gallery-test.css gallery-import-test`,
      });
      assert.equal(imported.kind, "success");
      assert.match(imported.text, /Imported and applied theme: gallery-import-test/);
      assert.equal(readFileSync(target, "utf-8"), css);
      assert.equal(JSON.parse(readFileSync(stateFile, "utf-8")).theme, "gallery-import-test");
    } finally {
      await new Promise((resolve) => server.close(resolve));
      rmSync(target, { force: true });
    }
  }));

test("/export validates arguments and explains when no document has been loaded", async () =>
  withTempEnv(async () => {
    const harness = makeCtx();
    await mod.apply(harness.ctx);
    const exportCommand = commandOf(harness.commands, "export");

    const empty = await exportCommand.handler({ rawInput: "" });
    assert.equal(empty.kind, "error");
    assert.match(empty.text, /\/export <pdf\|docx\|pptx\|slides>/);

    const unknown = await exportCommand.handler({ rawInput: " html" });
    assert.equal(unknown.kind, "error");
    assert.match(unknown.text, /Unknown export format: html/);

    const missing = await exportCommand.handler({ rawInput: " docx" });
    assert.equal(missing.kind, "error");
    assert.match(missing.text, /No document loaded yet|没有可导出的文档/);
  }));

test("/export reuses the export pipeline for docx and pptx from the cached preview document", async () =>
  withTempEnv(async ({ exportDir }) => {
    const harness = makeCtx();
    await mod.apply(harness.ctx);
    const exportCommand = commandOf(harness.commands, "export");

    // Seed the host-side document cache through the same /render route the client uses.
    const renderRoute = harness.routes.find((route) => route.path === `${ROUTE_BASE}/render`);
    assert.ok(renderRoute, "expected /render route");
    const payload = {
      markdown: "# Export Demo\n\nHello from the slash command export test.\n",
    };
    const request = Readable.from([Buffer.from(JSON.stringify(payload), "utf8")]);
    request.method = "POST";
    request.url = `${ROUTE_BASE}/render`;
    request.headers = { "content-type": "application/json", "sec-fetch-site": "same-origin", host: "localhost" };
    let status = 0;
    let responseBody = "";
    const response = {
      headersSent: false,
      writeHead(code, headers) {
        status = code;
        this.statusCode = code;
        this.headers = headers ?? {};
        this.headersSent = true;
      },
      end(chunk) {
        if (chunk !== undefined) {
          responseBody += Buffer.isBuffer(chunk) ? chunk.toString("utf8") : String(chunk);
        }
      },
    };
    await renderRoute.handler(request, response);
    assert.equal(status, 200);
    assert.equal(JSON.parse(responseBody).ok, true);

    const docx = await exportCommand.handler({ rawInput: " docx" });
    assert.equal(docx.kind, "success", docx.text);
    assert.match(docx.text, /Exported DOCX/);
    assert.ok(docx.text.includes(path.resolve(exportDir)));
    const docxFiles = readdirSync(exportDir).filter((name) => name.endsWith(".docx"));
    assert.equal(docxFiles.length, 1);
    assert.ok(existsSync(path.join(exportDir, docxFiles[0])));
    assert.equal(readFileSync(path.join(exportDir, docxFiles[0])).subarray(0, 2).toString("latin1"), "PK");

    const pptx = await exportCommand.handler({ rawInput: " pptx" });
    assert.equal(pptx.kind, "success", pptx.text);
    assert.match(pptx.text, /Exported PPTX/);
    const pptxFiles = readdirSync(exportDir).filter((name) => name.endsWith(".pptx"));
    assert.equal(pptxFiles.length, 1);
    assert.ok(existsSync(path.join(exportDir, pptxFiles[0])));
    assert.equal(readFileSync(path.join(exportDir, pptxFiles[0])).subarray(0, 2).toString("latin1"), "PK");
  }));
