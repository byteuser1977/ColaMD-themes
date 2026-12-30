import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const mod = await import("../dist/dsh-plugin.js");

function makeCtx({ withTools = true, toolsShape = undefined, toolRegisterError = undefined } = {}) {
  const providers = [];
  const routes = [];
  const tools = [];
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
  if (withTools) {
    services.tools = toolsShape ?? {
      register(definition) {
        if (toolRegisterError !== undefined) throw new Error(toolRegisterError);
        tools.push(definition);
        return () => {
          disposed.push(definition.name);
        };
      },
    };
  }
  // Mirror Cordis: reading a non-injected service property directly throws.
  Object.defineProperty(ctx, "tools", {
    get() {
      throw new Error('cannot get property "tools" without inject');
    },
  });
  return { ctx, providers, routes, tools, warnings, disposed };
}

function toolOf(tools, name) {
  const found = tools.find((tool) => tool.name === name);
  assert.ok(found, `expected tool ${name} to be registered`);
  return found;
}

function withTempEnv(fn) {
  const dir = mkdtempSync(path.join(tmpdir(), "colamd-dsh-tools-"));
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

test("apply registers three native tools with stable schemas and no hard inject change", async () => {
  const harness = makeCtx();
  const dispose = await mod.apply(harness.ctx);
  assert.deepEqual(harness.warnings, []);
  assert.deepEqual(Object.keys(mod).sort(), ["apply", "inject", "name"]);
  assert.deepEqual(mod.inject, ["skills", "webServer"]);
  assert.deepEqual(harness.tools.map((tool) => tool.name).sort(), [
    "apply_theme",
    "export_document",
    "list_themes",
  ]);
  for (const tool of harness.tools) {
    assert.ok(typeof tool.description === "string" && tool.description.length > 0);
    assert.equal(tool.parameters.type, "object");
    assert.equal(typeof tool.parameters.properties, "object");
    assert.equal(typeof tool.output.render, "function");
    assert.equal(tool.output.schema.type, "object");
    assert.equal(tool.output.schema.additionalProperties, false);
    assert.equal(typeof tool.execute, "function");
  }

  const listTool = toolOf(harness.tools, "list_themes");
  assert.equal(listTool.parameters.properties.themesDir.type, "string");

  const applyTool = toolOf(harness.tools, "apply_theme");
  assert.deepEqual(applyTool.parameters.required, ["id"]);
  assert.equal(applyTool.parameters.properties.id.type, "string");

  const exportTool = toolOf(harness.tools, "export_document");
  assert.deepEqual([...exportTool.parameters.required].sort(), ["format", "markdown"]);
  assert.deepEqual(exportTool.parameters.properties.format.enum, ["pdf", "docx", "pptx"]);
  assert.deepEqual(exportTool.parameters.properties.mode.enum, ["document", "slides"]);
  assert.equal(exportTool.parameters.properties.markdown.type, "string");
  assert.equal(exportTool.parameters.properties.title.type, "string");
  assert.equal(exportTool.parameters.properties.tagged.type, "boolean");

  assert.equal(harness.providers.length, 1);
  assert.ok(harness.routes.length >= 10);
  dispose();
  assert.deepEqual(harness.disposed.sort(), ["apply_theme", "export_document", "list_themes"]);
});

test("old hosts without tools service still activate cleanly and registration failures degrade", async () => {
  const legacy = makeCtx({ withTools: false });
  const disposeLegacy = await mod.apply(legacy.ctx);
  assert.deepEqual(legacy.warnings, []);
  assert.equal(legacy.providers.length, 1);
  assert.ok(legacy.routes.length >= 10);
  assert.equal(typeof disposeLegacy, "function");

  const emptyService = makeCtx({ toolsShape: {} });
  const disposeEmpty = await mod.apply(emptyService.ctx);
  assert.deepEqual(emptyService.warnings, []);
  assert.ok(emptyService.routes.length >= 10);
  assert.equal(typeof disposeEmpty, "function");

  const broken = makeCtx({ toolRegisterError: "tools registry drifted" });
  const originalWarn = console.warn;
  console.warn = () => {};
  try {
    const disposeBroken = await mod.apply(broken.ctx);
    assert.equal(broken.warnings.length, 3);
    assert.ok(broken.warnings.some((message) => message.includes("list_themes")));
    assert.ok(broken.warnings.some((message) => message.includes("apply_theme")));
    assert.ok(broken.warnings.some((message) => message.includes("export_document")));
    assert.equal(broken.providers.length, 1);
    assert.ok(broken.routes.length >= 10);
    assert.equal(typeof disposeBroken, "function");
  } finally {
    console.warn = originalWarn;
  }
});

test("native tools list themes, persist apply_theme, and export DOCX/PPTX", async () =>
  withTempEnv(async ({ stateFile, exportDir }) => {
    const harness = makeCtx();
    await mod.apply(harness.ctx);
    const listTool = toolOf(harness.tools, "list_themes");
    const applyTool = toolOf(harness.tools, "apply_theme");
    const exportTool = toolOf(harness.tools, "export_document");

    const listed = await listTool.execute({}, {});
    assert.equal(listed.ok, true);
    assert.ok(listed.count >= 69, `catalog should expose shipped themes (got ${listed.count})`);
    assert.equal(listed.selected, "elegant");
    assert.equal(listed.themes.length, listed.count);
    const elegant = listed.themes.find((theme) => theme.id === "elegant");
    assert.ok(elegant);
    assert.equal(typeof elegant.title, "string");
    assert.equal(typeof elegant.tone, "string");
    assert.equal(typeof elegant.group, "string");
    assert.ok(listed.message.includes(`Themes (${listed.count})`));
    assert.deepEqual(listTool.output.render({}, listed), [{ type: "text", text: listed.message }]);

    const applied = await applyTool.execute({ id: "elegant" }, {});
    assert.equal(applied.ok, true);
    assert.equal(applied.id, "elegant");
    assert.equal(JSON.parse(readFileSync(stateFile, "utf-8")).theme, "elegant");
    const unknown = await applyTool.execute({ id: "definitely-not-a-theme" }, {});
    assert.equal(unknown.ok, false);
    assert.match(unknown.message, /Unknown theme/);
    await assert.rejects(() => applyTool.execute({}, {}), /invalid tool arguments|required/i);

    const docx = await exportTool.execute(
      { format: "docx", mode: "document", markdown: "# Tool Export\n\nShared exporter.", title: "Tool Export" },
      {}
    );
    assert.equal(docx.ok, true, docx.message);
    assert.ok(docx.path.startsWith(path.resolve(exportDir)));
    assert.ok(existsSync(docx.path));
    assert.equal(readFileSync(docx.path).subarray(0, 2).toString("latin1"), "PK");
    assert.match(docx.message, /Exported DOCX/);
    assert.deepEqual(exportTool.output.render({}, docx), [{ type: "text", text: docx.message }]);

    const pptx = await exportTool.execute(
      { format: "pptx", markdown: "# Slide Tool\n\nShared exporter.", title: "Slide Tool" },
      {}
    );
    assert.equal(pptx.ok, true, pptx.message);
    assert.equal(pptx.mode, "slides");
    assert.ok(existsSync(pptx.path));
    assert.equal(readFileSync(pptx.path).subarray(0, 2).toString("latin1"), "PK");

    const badMode = await exportTool.execute(
      { format: "docx", mode: "slides", markdown: "# Bad" },
      {}
    );
    assert.equal(badMode.ok, false);
    assert.match(badMode.message, /document/);
    const emptyMarkdown = await exportTool.execute({ format: "docx", markdown: "   " }, {});
    assert.equal(emptyMarkdown.ok, false);
    assert.match(emptyMarkdown.message, /empty/i);
    await assert.rejects(() => exportTool.execute({ format: "html", markdown: "# x" }, {}), /one of/i);
  }));

test("MCP server exposes the shared list_themes/apply_theme/export_document tools", async (t) => {
  const mcpEntry = path.join(ROOT, "mcp-server", "dist", "index.js");
  if (!existsSync(mcpEntry)) {
    t.skip("mcp-server/dist not built; run npm run build:mcp first");
    return;
  }
  await withTempEnv(async ({ stateFile, exportDir }) => {
    const child = spawn(process.execPath, [mcpEntry], {
      stdio: ["pipe", "pipe", "pipe"],
      env: {
        ...process.env,
        COLAMD_THEMES_DSH_STATE: stateFile,
        COLAMD_THEMES_EXPORT_DIR: exportDir,
      },
    });
    let buffer = "";
    const pending = new Map();
    const waiters = new Map();
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      buffer += chunk;
      let index;
      while ((index = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, index).trim();
        buffer = buffer.slice(index + 1);
        if (line === "") continue;
        let message;
        try {
          message = JSON.parse(line);
        } catch {
          continue;
        }
        if (message.id !== undefined && pending.has(message.id)) {
          pending.get(message.id)(message);
          pending.delete(message.id);
        } else if (message.method !== undefined && waiters.has(message.method)) {
          waiters.get(message.method)(message);
          waiters.delete(message.method);
        }
      }
    });
    let nextId = 1;
    const request = (method, params) =>
      new Promise((resolve, reject) => {
        const id = nextId++;
        const timer = setTimeout(() => reject(new Error(`MCP timeout: ${method}`)), 15000);
        pending.set(id, (message) => {
          clearTimeout(timer);
          resolve(message);
        });
        child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
      });
    try {
      const init = await request("initialize", {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "colamd-test", version: "1.0.0" },
      });
      assert.ok(init.result);
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);

      const listed = await request("tools/list", {});
      const names = listed.result.tools.map((tool) => tool.name);
      assert.equal(names.length, 22);
      for (const name of ["list_themes", "apply_theme", "export_document"]) {
        assert.ok(names.includes(name), `MCP tools should include ${name}`);
      }

      const themes = await request("tools/call", {
        name: "list_themes",
        arguments: { themesDir: "themes" },
      });
      const themesText = themes.result.content[0].text;
      assert.match(themesText, /Themes \(/);
      assert.match(themesText, /elegant/);
      assert.equal(themes.result.isError, false);

      const applied = await request("tools/call", {
        name: "apply_theme",
        arguments: { id: "elegant", themesDir: "themes" },
      });
      assert.equal(applied.result.isError, false);
      assert.match(applied.result.content[0].text, /Theme switched/);
      assert.equal(JSON.parse(readFileSync(stateFile, "utf-8")).theme, "elegant");

      const exported = await request("tools/call", {
        name: "export_document",
        arguments: { format: "docx", markdown: "# MCP Export\n\nShared implementation.", title: "MCP Export" },
      });
      assert.equal(exported.result.isError, false, exported.result.content[0].text);
      assert.match(exported.result.content[0].text, /Exported DOCX/);
      const files = readdirSync(exportDir).filter((name) => name.endsWith(".docx"));
      assert.equal(files.length, 1);
      assert.equal(readFileSync(path.join(exportDir, files[0])).subarray(0, 2).toString("latin1"), "PK");
    } finally {
      child.kill();
    }
  });
});
