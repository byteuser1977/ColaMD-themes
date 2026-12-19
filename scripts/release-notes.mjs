/**
 * Print the RELEASENOTE section for the current package version (or --version).
 * Used by the release workflow to build the GitHub Release body from the
 * English release notes without shell-quoting issues.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf-8"));
const idx = process.argv.indexOf("--version");
const version = idx >= 0 ? process.argv[idx + 1] : pkg.version;

const note = readFileSync(path.join(ROOT, "RELEASENOTE.md"), "utf-8").replace(/\r\n/g, "\n");
const start = note.indexOf(`## Version ${version}`);
if (start < 0) {
  console.error(`RELEASENOTE.md has no section for version ${version}`);
  process.exit(1);
}
const rest = note.slice(start);
const next = rest.indexOf("\n## Version ", 1);
const section = (next >= 0 ? rest.slice(0, next) : rest).split("\n").slice(1).join("\n").trim();
if (section === "") {
  console.error(`RELEASENOTE.md section for version ${version} is empty`);
  process.exit(1);
}
process.stdout.write(section + "\n");
