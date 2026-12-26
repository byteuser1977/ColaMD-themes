[English](Maintenance-and-Sync) | [简体中文](Maintenance-and-Sync-zh)

# Maintenance and Sync

This page defines how the project is built, released, and how the English and Chinese wiki versions are kept in sync.

## Sources of truth

| Document | Language | Role |
|---|---|---|
| `README.md` | English | Primary feature and usage reference |
| `README_CN.md` | Chinese | Chinese counterpart of the README |
| `skills/colamd-themes/SKILL.md` | English | Authoritative command, layout, and agent workflow reference |
| `CHANGELOG.md` | English only | Release-facing change history |
| `RELEASENOTE.md` | English only | Release notes |
| `docs/slide-theme-replication.md` | English | Full replication methodology |
| Wiki pages | Both | User-facing knowledge base derived from the sources above |

`CHANGELOG.md` and `RELEASENOTE.md` must stay entirely in English. Only literal proper nouns (CJK font names, quoted Chinese section titles) may remain Chinese.

## Build

```bash
npm install
npm run build
```

The build:

1. removes the root `dist/`;
2. compiles TypeScript;
3. writes `dist/build-info.json` with name, version, and build time;
4. copies `src/templates/` to `dist/templates/`;
5. verifies required runtime assets.

Build the MCP server separately or together:

```bash
npm run build:mcp
npm run build:all
```

`prepack` runs `build:all`, so `npm pack` and `npm publish` always ship a fresh `dist`.

### Stale artifact check

`dist/` is not committed. A stale `dist` is the most common release accident.

```bash
node -e "const p=require('./package.json'),b=require('./dist/build-info.json');console.log(p.version===b.version?'fresh':'STALE')"
```

Never publish source changes without rebuilding.

## Versioning and release

- Follow SemVer.
- Fold unreleased internal increments into a single released entry.
- Update `package.json`, `CHANGELOG.md`, and `RELEASENOTE.md`.
- Build and publish:

```bash
npm run build:all
npm publish
```

- Create the version tag and GitHub Release. Use the tag name `vX.Y.Z`.
- Write the release title and body in English.

## Wiki language model

Every wiki page has exactly two files:

- `<Page>.md` — English
- `<Page>-zh.md` — Simplified Chinese

The slug is never translated. Both versions share the same headings, table rows, code blocks, and link order.

### Page matrix

| English | 简体中文 |
|---|---|
| `Home` | `Home-zh` |
| `Getting-Started` | `Getting-Started-zh` |
| `CLI-Reference` | `CLI-Reference-zh` |
| `Theme-Extraction` | `Theme-Extraction-zh` |
| `Theme-Contract` | `Theme-Contract-zh` |
| `Themes-and-Color-Systems` | `Themes-and-Color-Systems-zh` |
| `Slides-and-PPT` | `Slides-and-PPT-zh` |
| `Exporting` | `Exporting-zh` |
| `DSH-Plugin-and-MCP` | `DSH-Plugin-and-MCP-zh` |
| `Theme-Development` | `Theme-Development-zh` |
| `Troubleshooting` | `Troubleshooting-zh` |
| `Maintenance-and-Sync` | `Maintenance-and-Sync-zh` |

### Language switching

Each page starts with a language bar:

```markdown
[English](Page) | **简体中文**
```

The English page uses:

```markdown
**English** | [简体中文](Page-zh)
```

The link points to the counterpart page, so switching keeps the reader on the same topic. Page names are the only translated element; section anchors are not shared.

## Sync protocol

When a source document changes:

1. Update the English page first.
2. Update the Chinese page in the same commit or pull request.
3. Keep all code fences, command lines, JSON, and CSS byte-identical.
4. Translate prose only; do not translate identifiers, flags, paths, rule IDs, or token names.
5. Confirm heading count and order match.
6. Confirm every internal link exists in both languages.
7. Run the parity checker.

### Parity checker

The wiki repository includes `_tools/check-wiki-sync.mjs`:

```bash
node _tools/check-wiki-sync.mjs .
```

It verifies:

- every root `.md` page has a `-zh` counterpart and vice versa;
- heading counts match;
- fenced code block counts and contents match exactly;
- both pages contain a language switch link;
- internal wiki links point to existing pages.

Exit code `0` means parity; `1` means at least one mismatch, printed with the file and reason.

### Update triggers

| Change | Pages to update |
|---|---|
| New CLI command or flag | `CLI-Reference`, `Getting-Started` if user-facing |
| New contract variable or rule | `Theme-Contract`, `Troubleshooting` if diagnostic |
| New layout or deck directive | `Slides-and-PPT` |
| New theme or color system | `Themes-and-Color-Systems`, `Home` counts |
| New DSH route or UI feature | `DSH-Plugin-and-MCP` |
| DESIGN.md token or validation rule change | `Theme-Extraction`, `CLI-Reference`, `Troubleshooting` if diagnostic |
| Export behavior or PDF rule | `Exporting`, `Slides-and-PPT` |
| Release process change | `Maintenance-and-Sync` |

### Review checklist

- [ ] English and Chinese headings match one-to-one.
- [ ] Code blocks are identical.
- [ ] Commands, flags, rule IDs, and token names are identical.
- [ ] Tables have the same number of rows and columns.
- [ ] Language switch links resolve both ways.
- [ ] Internal links resolve.
- [ ] Counts (themes, layouts, tokens) are current.
- [ ] Version references point to the current anchor.

## Wiki publishing

The GitHub wiki is a separate Git repository:

```bash
git clone git@github.com:byteuser1977/ColaMD-themes.wiki.git
```

If the wiki has never been initialized, create the first page through the GitHub web UI, then clone and push the remaining pages.

Commit both language versions together:

```bash
git add .
git commit -m "docs(wiki): update slides and export pages in EN and ZH"
git push
```

---

**Related:** [Home](Home) · [Troubleshooting](Troubleshooting) · [CLI Reference](CLI-Reference)
