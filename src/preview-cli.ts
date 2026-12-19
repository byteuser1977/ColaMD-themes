/**
 * Local live preview for themes / Markdown.
 *
 * `colamd-themes preview <input.md>` starts a loopback HTTP server, renders the
 * document through the same ColaMD renderer as `export-html`, and reloads the
 * iframe whenever the source file changes or a different theme is picked.
 */
import { Command } from "commander";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import chalk from "chalk";
import { BUILTIN_THEMES, getConfig, resolveTheme } from "./theme-store.js";
import { ColamdRenderer } from "./renderer.js";
import { stripFrontmatter } from "./slides-markdown.js";
import { resolveInputPath, CLIError, ErrorCode } from "./utils/cli-utils.js";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function listThemeNames(cwd: string, extraPath?: string): string[] {
  const names = new Set<string>(BUILTIN_THEMES);
  const roots = [join(cwd, "themes"), join(dirname(fileURLToPath(import.meta.url)), "..", "themes")];
  for (const dir of roots) {
    try {
      for (const file of readdirSync(dir)) {
        if (file.endsWith(".css")) names.add(file.replace(/\.css$/, ""));
      }
      break;
    } catch {
      // try next root
    }
  }
  if (extraPath) names.add(extraPath);
  return [...names].sort();
}

function wrapperHtml(theme: string, themes: string[], title: string): string {
  const options = themes
    .map((t) => `<option value="${escapeHtml(t)}"${t === theme ? " selected" : ""}>${escapeHtml(t)}</option>`)
    .join("");
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>Preview · ${escapeHtml(title)}</title>
<style>
  html,body{height:100%;margin:0;font-family:system-ui,sans-serif;background:#15171c;color:#e5e7eb}
  .bar{display:flex;align-items:center;gap:12px;padding:8px 14px;background:#1f232b;border-bottom:1px solid #30363d;font-size:13px}
  .bar strong{font-weight:600}
  select{background:#12151a;color:#e5e7eb;border:1px solid #30363d;border-radius:6px;padding:4px 8px}
  iframe{width:100%;height:calc(100% - 42px);border:0;background:#fff}
  .hint{opacity:.65;margin-left:auto}
</style></head>
<body>
  <div class="bar">
    <strong>${escapeHtml(title)}</strong>
    <label>主题 <select id="theme">${options}</select></label>
    <span class="hint">修改 Markdown 文件会自动刷新 · Ctrl+C 退出</span>
  </div>
  <iframe id="frame" src="/view?theme=${encodeURIComponent(theme)}"></iframe>
  <script>
    const frame = document.getElementById("frame");
    const select = document.getElementById("theme");
    let lastStamp = "";
    function load(reload) {
      const theme = encodeURIComponent(select.value);
      const v = reload ? "&v=" + Date.now() : "";
      frame.src = "/view?theme=" + theme + v;
    }
    select.addEventListener("change", () => load(false));
    async function poll() {
      try {
        const r = await fetch("/api/state", { cache: "no-store" });
        const state = await r.json();
        if (state.stamp !== lastStamp) {
          const first = lastStamp === "";
          lastStamp = state.stamp;
          if (!first) load(true);
        }
      } catch {}
      setTimeout(poll, 1000);
    }
    poll();
  </script>
</body></html>`;
}

export function registerPreviewCommand(program: Command): void {
  program
    .command("preview")
    .description("Start a local live preview server for a Markdown file with switchable themes")
    .argument("<input>", "Path to .md file")
    .option("-t, --theme <name>", "Theme name (built-in, custom, or CSS file path)")
    .option("-p, --port <port>", "Port to listen on", "4173")
    .option("--host <host>", "Host to bind (default: 127.0.0.1)", "127.0.0.1")
    .action(async (input: string, options: { theme?: string; port?: string; host?: string }) => {
      try {
        const inputPath = resolveInputPath(input);
        const title = inputPath.split(/[\\/]/).pop()?.replace(/\.md$/i, "") || "preview";
        const port = Number.parseInt(options.port ?? "4173", 10);
        if (!Number.isFinite(port) || port <= 0 || port > 65535) {
          throw new CLIError(`Invalid port: ${options.port}`, ErrorCode.INVALID_INPUT);
        }
        const config = await getConfig();
        const selected = options.theme ?? config.defaultTheme;
        const themes = listThemeNames(process.cwd(), options.theme && options.theme.endsWith(".css") ? resolve(options.theme) : undefined);

        const renderer = new ColamdRenderer();
        await renderer.init();

        // Serialize renders: one shared browser/editor page cannot render concurrently.
        let queue: Promise<unknown> = Promise.resolve();
        const renderChain = <T>(fn: () => Promise<T>): Promise<T> => {
          const next = queue.then(fn, fn);
          queue = next.catch(() => undefined);
          return next;
        };

        const readStamp = (): string => {
          const st = statSync(inputPath);
          return `${st.mtimeMs}:${st.size}`;
        };

        const server = createServer((req: IncomingMessage, res: ServerResponse) => {
          const url = new URL(req.url ?? "/", `http://${options.host ?? "127.0.0.1"}:${port}`);
          const send = (status: number, type: string, body: string) => {
            res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
            res.end(body);
          };
          if (url.pathname === "/api/state") {
            try {
              send(200, "application/json; charset=utf-8", JSON.stringify({ stamp: readStamp() }));
            } catch (err) {
              send(500, "application/json; charset=utf-8", JSON.stringify({ error: (err as Error).message }));
            }
            return;
          }
          if (url.pathname === "/view") {
            const requested = url.searchParams.get("theme") || selected;
            renderChain(async () => {
              const theme = await resolveTheme(requested);
              const md = stripFrontmatter(readFileSync(inputPath, "utf-8").replace(/^\uFEFF/, ""));
              const result = await renderer.render({
                markdown: md,
                themeName: theme.themeName,
                customCSS: theme.customCSS,
                title,
                optimize: true,
              });
              return result.html;
            }).then(
              (html) => send(200, "text/html; charset=utf-8", html),
              (err) => {
                const message = escapeHtml((err as Error).message);
                send(500, "text/html; charset=utf-8", `<!doctype html><meta charset="utf-8"><body style="font-family:system-ui;padding:24px"><h2>渲染失败</h2><pre style="white-space:pre-wrap">${message}</pre></body>`);
              }
            );
            return;
          }
          if (url.pathname === "/") {
            send(200, "text/html; charset=utf-8", wrapperHtml(selected, themes, title));
            return;
          }
          send(404, "text/plain; charset=utf-8", "Not found");
        });

        await new Promise<void>((resolveListen, rejectListen) => {
          server.once("error", rejectListen);
          server.listen(port, options.host ?? "127.0.0.1", () => resolveListen());
        });

        const shownHost = options.host === "0.0.0.0" ? "127.0.0.1" : (options.host ?? "127.0.0.1");
        console.log(chalk.green(`Preview: http://${shownHost}:${port}/`));
        console.log(chalk.dim(`  File: ${inputPath} · Theme: ${selected}`));
        console.log(chalk.dim("  Press Ctrl+C to stop."));

        await new Promise<void>((resolveStop) => {
          const stop = () => resolveStop();
          process.once("SIGINT", stop);
          process.once("SIGTERM", stop);
        });
        await new Promise<void>((done) => server.close(() => done()));
        await renderer.close();
      } catch (err) {
        if (err instanceof CLIError) {
          console.error(chalk.red(err.message));
          process.exit(err.code);
        }
        console.error(chalk.red(`Preview failed: ${(err as Error).message}`));
        process.exit(ErrorCode.UNKNOWN);
      }
    });
}
