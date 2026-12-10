[English](Themes-and-Color-Systems) | [简体中文](Themes-and-Color-Systems-zh)

# Themes and Color Systems

The repository ships **57 gallery themes** plus **12 ColaMD built-in themes** and **15 color-system palettes**. The gallery is rendered from real exports, not mockups: <https://github.com/byteuser1977/ColaMD-themes#theme-gallery>.

## Bundled contract themes

The `themes/` directory contains 57 gallery themes:

```text
8-bit-orbit           academic-paper        academic-paper-pt     academic-style
biennale-yellow       block-frame           blue-professional     bold-poster
broadside             capsule               cartesian             cobalt-grid
colly                 coral                 creative-mode         daisy-days
editorial-forest      editorial-tri-tone    elegant               emerald-editorial
forest-ink            grove                 guizang               hermes-security
indigo-deck           indigo-porcelain-light linear-dark          long-table
mat                   meeting-minutes       monochrome            monotonomo
neo-grid-bold         peoples-platform      pin-and-paper         pink-script
pink-script-dark      pixso-design          playful               raw-grid
retro-windows         retro-zine            sakura-chroma         salvator-blog
scatterbrain          shimo-theme           signal                soft-editorial
stencil-tablet        stripe-fintech        studio                swiss-design
swiss-lemon-dark      swiss-lemon-light     trae-blue             vellum
word-contract
```

The directory also contains `template.css` (the authoring scaffold) and `dashi-theme01-replica.css` / `dashi-theme03-replica.css` (local replication studies not listed in the gallery).

The 57 gallery themes pass `cthemes validate` against the 2.8.3 contract. The scaffold and local replication studies listed above are outside the gallery and are not covered by that statement.

## ColaMD built-in themes

`themes/core/` mirrors the 12 themes shipped with ColaMD:

```text
bear      dark      dracula   elegant
gruvbox   light     midnight  nord
notion    sepia     solarized-dark  writer
```

These are available through the ColaMD app and the DSH theme picker. The CLI's own built-in names are `light`, `dark`, `elegant`, and `newsprint`.

## Color systems

Fifteen seed palettes are available. Each system defines a coherent set of seed colors that the generator expands into the 18 document variables and 9 Pele variables.

| Family | Schemes |
|---|---|
| Morandi | `morandi-pink`, `morandi-green`, `morandi-blue` |
| Macaron | `macaron-strawberry`, `macaron-mint`, `macaron-blueberry` |
| Nordic | `nordic-wood`, `nordic-minimal`, `nordic-gray` |
| Vintage | `vintage-brown`, `vintage-newspaper`, `vintage-wine` |
| Mint | `mint-fresh`, `mint-deep`, `mint-dew` |

Inspect them from the CLI:

```bash
cthemes color-systems
cthemes color-systems --json
```

Force a system during extraction:

```bash
cthemes from-url "https://example.com" --name my-theme --color-system morandi-green
```

Auto-match the closest system from the extracted palette:

```bash
cthemes from-url "https://example.com" --name my-theme --auto-match
```

## Theme resolution

`-t, --theme` accepts the following values, resolved in this order:

1. **Registered custom names**: created with `set-theme --css`
2. **Built-in CLI names**: `light`, `dark`, `elegant`, `newsprint`
3. **File paths**: any `.css` file on disk

```bash
# Built-in
cthemes export-pdf report.md -t elegant

# Registered custom theme
cthemes set-theme my-brand --css themes/swiss-design.css
cthemes export-pdf report.md -t my-brand

# Direct path
cthemes export-pdf report.md -t ./themes/vellum.css
```

The registry and default theme live in `~/.colamd-themes/config.json`.

## Listing themes

```bash
cthemes list
cthemes list -d ./themes
```

`list` prints the selected directory (default: `themes/`), each `.css` theme name, and the total theme count.

## Using themes in ColaMD and VS Code

### ColaMD desktop

1. Generate or validate the theme.
2. Open **Theme → Import Theme**.
3. Select the `.css` file.

Alternatively, place the file in `~/.colamd/themes/`. ColaMD already ships an `elegant` theme, so rename an imported theme (for example, `elegant-brick.css`) to avoid a name collision.

### VS Code

Use the **ColaView MD: Import Custom Theme...** command from the [vscode-colaview](https://github.com/byteuser1977/vscode-colaview) extension, or place the theme in the workspace `.themes/` directory.

### DSH

Install the plugin and choose the theme from the input-box theme capsule or the sidebar preview. Imported themes are stored in `themes/custom/` inside the package. See [DSH Plugin and MCP](DSH-Plugin-and-MCP).

---

**Related:** [Theme Extraction](Theme-Extraction) · [Theme Contract](Theme-Contract) · [Getting Started](Getting-Started)
