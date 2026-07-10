# CLAUDE.md — System Design Course Project Guide

This file is the contract for working in this repo: what we're building, how content is authored,
and the tech stack to use. Read [plan.md](plan.md) for the full curriculum strategy.

## Mission

A public, use-case-driven **system design course**. Content is taught **through concrete use
cases**, not as an abstract concept catalog. Coverage is **breadth-first** (a near-complete map of
system-design concepts); depth comes from end-to-end capstone walkthroughs. Use cases (supplied
separately) drive ordering, emphasis, and which capstones we build — not which concepts exist.

## Golden rules

- **Git commits/PRs: no AI attribution.** Never add `Co-Authored-By: Claude`, "Generated with
  Claude Code", or any AI hint to commit messages or PR bodies — in this repo **or** in zen-ui.
  Write plain, human-style messages.
- **Naming: all files and folders are `lowercase-hyphenated`** (kebab-case) — e.g.
  `content/00-foundations/`, `cache-hits-vs-misses.md`, `interaction-catalog/`. No spaces,
  underscores, camelCase, or capitals in paths. **Exceptions:** fixed/conventional filenames that
  tooling mandates keep their canonical form — `CLAUDE.md`, `README.md`, `go.mod`, `package.json`,
  and the like. React component *source files* also stay kebab-case (`quiz.tsx`), even though the
  exported component is PascalCase.
- **Content is the source of truth.** Chapters are plain Markdown files. The app is a thin reader
  over them — never put teaching content inside app code.
- **No database.** Persistence (users/sessions/accounts) is a deliberately deferred future phase.
  Reader state (progress, theme) is client-side via Zustand + localStorage.
- **Use the in-house UI library (zen-ui).** Do not add another component/UI library. If a zen-ui
  component is missing or wrong, **fix it directly in the zen-ui source** (see below).
- **Do not reference external course websites** anywhere in content or code. We use our own
  references (provided per use case).

## Content authoring

Content lives in `content/`, organized like our other katas: **one Markdown file per chapter,
numbered for logical sequence, each with a proper title.**

```
content/
├── 00-foundations/
│   ├── 00-how-computers-work.md
│   └── NN-<chapter-slug>.md
├── 01-intermediate/
└── 02-advanced/
```

- Two-digit prefix (`00-`, `01-`, …) = the chapter's order. The rest of the filename is its slug.
- Every chapter starts with frontmatter:

```yaml
---
title: <Chapter Title>
slug: <chapter-slug>
level: foundations | intermediate | advanced
module: <module-slug>
order: <int>
reading_time_min: <int>
concepts: [<concept-tags>]
use_cases: [<use-case-slugs this chapter serves>]
prerequisites: [<chapter-slugs>]
status: draft | review | published
---
```

### Chapter "recipe" (every chapter follows this structure)

1. **Hook / motivating use case** — a concrete scenario the reader cares about.
2. **Mental model / analogy** — one strong, memorable analogy.
3. **Build it up step by step** — smallest correct version first, then real-world complications.
4. **Show it in the wild** — named real systems + concrete numbers.
5. **Common misconception** — name and dismantle the usual wrong mental model. (Keep in every chapter.)
6. **Self-test** — 2–4 questions with progressive-reveal answers.
7. **Key takeaways** — 3–5 crisp bullets.
8. **Up next** — one-line bridge to the next chapter.

Style: lead with *why* then *how*; one core idea per chapter (split if it needs two); prefer
concrete numbers over hand-waving; define jargon on first use; describe diagrams as image slots.

### Quality bar (before `status: published`)
- Opens with a real use-case hook · exactly one core concept · prerequisites taught earlier ·
  has a "Common Misconception" section · real systems + verified numbers · self-test with answers ·
  3–5 key takeaways · accuracy reviewed against a cited reference · spell/grammar pass (watch
  slugs & headings) · maps to ≥1 use case in `meta/concept-map.md`.

## Tech stack

| Layer | Choice |
|-------|--------|
| Frontend | React + TypeScript, **Vite** |
| Routing | **React Router 7** |
| Global state | **Zustand** (progress/theme/nav; persisted to localStorage) |
| UI components | **`@algorisys/zen-ui-react`** (zen-ui), `main` branch, React components |
| Backend | **Go + Fiber** |
| Database | **None yet** (future phase) |

### Repo layout
```
system-design/
├── content/      # Markdown chapters (source of truth)
├── use-cases/    # end-to-end walkthroughs + use-case intake records
├── meta/         # concept-map.md, glossary.md, style-guide.md
├── assets/diagrams/
├── frontend/     # React + RR7 + Zustand + zen-ui
└── backend/      # Go + Fiber
```

### Frontend notes
- Routes mirror the curriculum: e.g. `/learn/:level/:chapter`.
- **Base theme = `hacker`** (terminal/matrix: neon green + cyan on near-black, monospace, glow +
  scanlines). It re-binds zen-ui's `--zen-*` tokens under `:root[data-theme="hacker"]` in
  `frontend/src/index.css`; `main.tsx` sets `<html data-theme="hacker">` before paint. Root
  `font-size` is bumped to 18px so zen-ui's rem-based components scale up. The theme switcher is
  removed for now (single fixed base theme).
- Import zen-ui styles once: `import "@algorisys/zen-ui-react/styles";`.
- Render Markdown with GFM + code highlighting; map recipe headings + progressive-reveal self-test
  to components. Don't let the Markdown renderer's CSS fight zen-ui's `--zen-*` tokens.

### Backend notes (no DB)
- Fiber serves the built frontend and a **content API** read from the `content/` tree:
  - `GET /api/curriculum` → levels → modules → chapters (from frontmatter)
  - `GET /api/chapters/:slug` → one chapter (metadata + body)
  - `GET /healthz`
- Read content from disk, cache in memory at startup. No persistence layer.
- Enable CORS for the Vite dev server in development.

## Working with zen-ui (in-house UI library)

- **Source of truth:** GitHub `main` branch — https://github.com/Algorisys-Technologies/zen-ui.
  We always consume `main`.
- **Vendored as a git submodule:** `vendor/zen-ui` tracks the GitHub `main` branch (URL in
  `.gitmodules`, no machine-specific path). Init/refresh with
  `git submodule update --init --remote vendor/zen-ui`, then build its `dist/` from inside it:
  `cd vendor/zen-ui && bun install && bun run build:lib`. The React binding is
  `packages/react` → `@algorisys/zen-ui-react` (shadcn-style primitives on Radix, themed via
  `--zen-*` CSS variables). ~21 primitives + higher-level `Form` (RHF+Zod), `DataTable`
  (TanStack), `Combobox` (cmdk), `Stepper`, `Tabs`, `Card`, `Dialog`, etc.
- **Use `main` branch, React components only** (the repo also ships a Solid binding — ignore it).
- **Consumption:** the frontend aliases `@algorisys/zen-ui-react` directly to the submodule's
  built `dist/` (Vite alias + tsconfig path, both under `../vendor/zen-ui/packages/react/dist`;
  overridable via `ZEN_UI_DIST` to point at a local dev clone). We do **not** install it as an
  npm dep — its `workspace:*` deps break a normal install, the repo ships no committed `dist/`,
  and `github:` can't address the `packages/react` subdirectory. See plan.md §11.4.
- **Fixing components (workflow):** make the change on a `dev` branch in a local dev clone, test,
  **merge to `main`, push**. Then update the consumed submodule:
  `git submodule update --remote vendor/zen-ui && cd vendor/zen-ui && bun run build:lib`, restart
  Vite. Commit the bumped submodule pointer in this repo.
- **Always fix BOTH bindings:** zen-ui ships React *and* Solid (`packages/react` + `packages/solid`,
  same cva variants). Any component fix must be applied to both for parity, and built/tested with
  `bun run build:lib` **and** `bun run build:lib:solid`, so Solid consumers aren't left broken.
- Prefer fixing the gap in zen-ui (e.g. a `Button` `multiline` variant) over app-side CSS hacks.
- Don't fork components into this repo or add a competing UI library.

## Prototype focus — Foundations path

The first build is the **Foundations (beginner) path** (~42 baseline chapters + adopted gap
chapters), built **highly interactive**. Full chapter list, gap analysis, and the interactivity
spec are in **plan.md §12**. Key points:

- Every chapter ships **≥1 interactive element** built from zen-ui (quiz, stepper, trade-off
  slider, compare-tabs, drag-to-match, back-of-envelope calculator, toggle simulation). Build a
  **reusable interaction-component catalog** in `frontend/`; authors compose interactives from
  content rather than writing bespoke code per chapter.
- An interactive must *teach* (change an input → see the consequence), not decorate.
- **Diagrams: all custom themed SVG/React — no Mermaid, no external diagram libs.** Same fenced-
  directive pattern, mapped to components in `frontend/src/diagrams/`. SVG uses `currentColor` +
  `--zen-*` tokens (never hard-coded colors) so it re-themes for free; interactive where it teaches,
  with `<title>`/`<desc>` + keyboard support. Build the catalog incrementally. See plan.md §12.4.
- Foundations is use-case-agnostic, so it can start before the use cases land; re-anchor hooks
  later (plan.md §4).

## Current status

- `plan.md` and this file exist. **No content, frontend, or backend code yet.**
- **Next:** confirm the Foundations chapter list (baseline + which gap chapters to adopt), then
  scaffold `content/00-foundations/`, `frontend/`, `backend/`, build the interaction catalog, and
  author the path.
- Use cases (for higher levels) are still pending and drive Phases 1/3/4 — see plan.md §10.
