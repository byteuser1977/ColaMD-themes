[English](Getting-Started) | [简体中文](Getting-Started-zh)

# Getting Started

This page takes you from a clean machine to a themed export and a slide deck.

## 1. Prerequisites

- **Node.js 18+**
- **npm** (bundled with Node.js)
- Network access for the first Puppeteer Chromium download
- Optional: a ColaMD installation if you want to use the generated theme in the editor

Check the runtime:

```bash
node --version
npm --version
```

## 2. Install

### Global CLI (recommended for everyday use)

```bash
npm i -g @bytechain.cn/colamd-themes
```

Two equivalent commands are installed:

```bash
colamd-themes --help
cthemes --help
```

`colamd-themes` is the full name; `cthemes` is the short alias used throughout this wiki.

### From source

```bash
git clone git@github.com:byteuser1977/ColaMD-themes.git
cd ColaMD-themes
npm install
npm run build
```

Run without building:

```bash
npx tsx src/cli.ts <command>
```

`npm run build` also verifies the runtime assets (`dist/dsh-plugin.js`, `dist/dsh-preview.js`, `dist/templates/slides.css`). Rebuild after pulling changes instead of copying `dist` by hand.

### DSH plugin

```bash
dsh plugin --profile <name> add @bytechain.cn/colamd-themes
```

The plugin bundles the same CLI plus an agent skill and UI previews. See [DSH Plugin and MCP](DSH-Plugin-and-MCP).

## 3. Verify the installation

```bash
cthemes list
cthemes color-systems
cthemes check-fonts
```

`list` prints the themes available in the selected directory (default: `themes/`); `color-systems` prints the 15 built-in palettes; `check-fonts` reports whether the required fonts are installed.

## 4. Create your first theme

### From a web page

```bash
cthemes from-url "https://example.com" --name my-theme
```

The theme is written to `themes/my-theme.css`. Use `-o` to choose another path and `-A` to auto-match a color system.

### From a Word document or PDF

```bash
# mammoth is a development dependency; install the package's dependencies first
npm install
cthemes from-docx report.docx --name corporate
cthemes from-pdf paper.pdf --name academic
```

### From a local HTML template

```bash
cthemes from-html templates/vellum/template.html --name vellum --ppt -o themes/vellum.css
```

A sibling `template.json` supplies authoritative name, tagline, fonts, and slide design hints. See [Theme Extraction](Theme-Extraction).

### From a DESIGN.md file

```bash
cthemes from-design-md design.md --name my-theme
cthemes extract design.md --name my-theme
```

`from-url` / `from-html` / `from-docx` / `from-pdf` write a sibling `<name>.design.md` first, validate it with `validateDesignMd` (`DESIGN-01`…`DESIGN-05`), and only then generate the CSS from those DESIGN.md tokens. A `MUST` / `MUST_NOT` failure stops extraction before any CSS is written. `export-design-md` produces a DESIGN.md from any theme (built-in, registered custom, or `.css` path).

## 5. Validate the theme

```bash
cthemes validate themes/my-theme.css
cthemes validate themes/my-theme.design.md
```

The command checks the 2.8.5 CSS contract, design-paradigm rules, slide token rules, and prints a platform compatibility line. `.md` inputs are validated as DESIGN.md (`DESIGN-01`…`DESIGN-05`) or as slides deck Markdown depending on their content. A non-zero exit code means at least one MUST/MUST_NOT rule failed. See [Theme Contract](Theme-Contract).

## 6. Export a document

```bash
# Standalone HTML
cthemes export-html report.md -t my-theme -o report.html

# A4 PDF
cthemes export-pdf report.md -t my-theme -o report.pdf

# Batch export
cthemes export docs/ --format html,pdf -t elegant -d output/
```

Theme names resolve in this order: registered custom name → built-in (`light`, `dark`, `elegant`, `newsprint`) → `.css` path.

## 7. Build a slide deck

```bash
# One command: deck Markdown → validation → 16:9 PDF → PDF checks
cthemes ppt report.md -t elegant -d output/

# Keep the intermediate deck only
cthemes ppt report.md --md-only

# Step by step
cthemes to-slides report.md -o report.slides.md
cthemes export-slides report.slides.md -t elegant -o report.slides.pdf
```

The PDF uses a 1920×1080 design space (1440×810pt). Overflow is scaled back to one sheet by the platform, so the PDF page count always equals the deck page count. See [Slides and PPT](Slides-and-PPT).

## 8. Where files live

| Path | Contents |
|---|---|
| `themes/` | Generated contract themes (default output directory) |
| `<name>.design.md` | DESIGN.md written and validated by every extraction (sibling of the generated CSS) |
| `~/.colamd-themes/config.json` | Default export theme and custom theme registrations |
| `./output/` | Any directory passed with `-d` |
| `<input>.slides.md` | Deck Markdown produced by `to-slides` / `ppt --md-only` |

## Next steps

- [CLI Reference](CLI-Reference) — every command and flag
- [Themes and Color Systems](Themes-and-Color-Systems) — pick a bundled theme or palette
- [Exporting](Exporting) — export modes, PDF checks, and token optimization
- [Troubleshooting](Troubleshooting) — exit codes and common failures

---

**Related:** [Home](Home) · [CLI Reference](CLI-Reference)
