[English](Theme-Development) | [简体中文](Theme-Development-zh)

# Theme Development

This page covers hand-authoring a 2.8.3 contract theme and replicating a multi-page PPT template with strict fidelity.

## Design principles

| Principle | Meaning |
|---|---|
| Variables first | Define colors, fonts, sizes, and spacing as custom properties; avoid raw values in selectors |
| Modular | A theme is variables plus a few selector adjustments; the renderer supplies the rest |
| Semantic names | `--link-color`, not `--color-blue`; `--font-body`, not `--font-sans` |
| Derivable | Eleven seed tokens and three font stacks are enough to generate a complete theme |
| Print fidelity | Export prints the current view; `@media print` only adds `print-color-adjust` |
| No dead rules | CodeMirror 6 has no `#write`, `.ProseMirror`, `<h1>`, or `<blockquote>` |

## CSS file layout

A generated or hand-written theme has four main sections, plus an optional slide-token section:

| Section | Contents |
|---|---|
| 1 | Design tokens: seed palette, 14 semantic colors, fonts and metrics, 9 `--pele-*` variables |
| 1.5 | Optional slide tokens (`--slide-*`, 31 in 2.8.3) |
| 2 | Editor DOM: `#editor .cm-content` and `.cm-md-*` rules |
| 3 | Export DOM: `.colamd-document` semantic tags |
| 4 | `@media print`: print-only fidelity |

Keep the file at or below 300 lines.

## Authoring workflow

1. Start from `themes/template.css` or an existing theme.
2. Define the 18 document variables and 9 Pele variables in `:root`.
3. Add only the editor rules you need; inherit the rest.
4. Mirror the necessary visual rules on `.colamd-document` for export.
5. Add `@media print` only for color adjustment.
6. Validate:

```bash
npx tsx src/cli.ts validate themes/my-theme.css
```

7. Fix MUST / MUST_NOT findings. For deliberate identity deviations, declare them in the header:

```css
/* colamd-allow: SL-01, CR-04 */
```

## Replicating a reference template

Use this workflow to reproduce a multi-page PPT template (`beautiful-html-templates/templates/<slug>/template.html`) as a slide theme. Full methodology: [`docs/slide-theme-replication.md`](https://github.com/byteuser1977/ColaMD-themes/blob/main/docs/slide-theme-replication.md).

### Step 1 — Read the template

- Record `:root` palette and fonts.
- For every page, record background, title, subtitle, body, and object-box geometry (padding, radius, shadow).

### Step 2 — Map pages to layouts

Map each template page to one of the 15 layouts. A user-supplied mapping always wins. Record the mapping in the file header and in section 1.5.

### Step 3 — Convert units

The presenting base is `clamp(17px, 1.35vw, 26px)`. At 1920×1080 the landing value is **26px per em**.

- Divide template pixels by 26.
- Use `clamp()` landing points at 1920.
- For inline children, fix the `li` base size first, then divide by that scale.

Example:

```css
/* 76px at 1920 -> 2.92em */
--slide-page-pad-x: 4vw;
```

### Step 4 — Write the theme

Write in this order:

1. Section 1.5 `--slide-*` tokens, with the conversion formula in every comment.
2. Section 1.6 scoped per-layout rules. Use composite selectors and `body.presenting` / `body.slides-printing` scopes.
3. Sections 2 and 3 mirrored editor and export rules.
4. Section 4 print rules.

### Step 5 — Validate

```bash
npx tsx src/cli.ts validate themes/<slug>.css
```

The command must report:

- contract pass;
- slide layout support;
- zero `SLIDE-*`, `SLIDES-*`, and `CSS-03` findings.

`SL-*`, `CR-*`, and `NT-*` deviations are allowed only for identity items documented in the header and declared with `colamd-allow`. Never waive a real contrast problem; darken the text instead.

## Fidelity checklist

Walk every page and compare:

| Area | Check |
|---|---|
| Background | Swapped-background pages need the full 5-layer chain; ordinary pages must not paint a page background |
| Title | Family, weight, size, line-height, tracking, color, alignment, max-width |
| Subtitle / kicker | Size, tracking, transform, opacity |
| Body | `li` base scale, `.cm-md-strong` row title, `.cm-md-listmark` number/date; redraw card borders instead of capsule defaults |
| Position | Vertical centering, page padding, border-box object width, inter-row gaps |

If a decorative or motion layer is absent from the template, write "not replicated" in the header. Never invent one.

## Key pitfalls

1. **Root block** — declare on `:root`, never `body.theme-custom`.
2. **First-line indent** — `#write p` matches nothing; use `#editor .cm-content .cm-line` and reset `text-indent` on headings, quotes, code, lists, rules, and Mermaid.
3. **Indent exclusion** — enumerate every `.cm-md-*` line class in the reset block.
4. **List indentation** — style `.cm-md-li-0` … `.cm-md-li-6`, never `li::before`.
5. **Quote / code padding** — only horizontal padding; vertical padding is applied once per line.
6. **Pele colors** — override `--pele-*`; never write Mermaid `themeVariables` or `classDef`.
7. **Compound line roles** — use `.cm-md-slide-quote.cm-md-blockquote`, not the descendant form.
8. **Vertical centering** — single-column layouts use flex column with `justify-content: safe center`; card grids keep inline-block flow with `flex-wrap: wrap`.
9. **Per-item colors** — target N with `:nth-child(2 of .cm-md-slide-kpi.cm-md-li) .cm-md-strong`.
10. **No commas in `:nth-child(... of ...)`** — one selector per rule, or the validator flags the second selector as unscoped.
11. **Border-box widths** — keep the template's outer width and subtract padding from content width; never add.
12. **`.cm-md-li` margins** — zero `margin-block` before adding gaps; detect first/last rows with `:has(~ .cm-md-slide-x.cm-md-li)`.
13. **Verify before inventing** — search the whole template for decorative layers; if absent, say so.

## Batch refinement

- One theme per file.
- Up to five parallel sub-agents.
- After each batch, verify file size and mtime changed. An unchanged file means a lost run; re-dispatch it.
- Run `validate` once over all themes at the end.

## Multi-agent skills

`skills/colamd-themes/SKILL.md` is the single source of truth. Regenerate host-specific copies with:

```bash
npm run build:skills
```

Targets: Claude Code, OpenCode, OpenClaw, Hermes, Trae rules, Trae skill, and DSH.

---

**Related:** [Theme Contract](Theme-Contract) · [Slides and PPT](Slides-and-PPT) · [Themes and Color Systems](Themes-and-Color-Systems)
