# HANDOFF — system-design-katas

> Last updated: 2026-06-08 15:30 · branch: `main` · pushed to `origin` (git@github.com:rajeshpillai/system-design-katas.git, HEAD `3adc4a0`)

## Current goal
Build a public, highly-interactive **system design course**. **All content is DONE** — Foundations
(52), Intermediate (40), Advanced (50) = **142 chapters**, plus **23 "Design X" use-case
walkthroughs** (`use-cases/`, a 4th "Use Cases" section). Everything authored, validated,
accuracy-reviewed, and pushed. Remaining optional work: **deploy**, and a public OSS mirror (see
`scripts/publish-oss.sh` — LLM-free clean copy to github.com/algorisys-oss/system-design-katas).

## Status / where we stopped
- **Foundations (52):** complete, accuracy-reviewed, UX-polished, pushed.
- **Intermediate (40):** complete + **accuracy-reviewed** (7 parallel agents; fixes pushed). `ring`
  diagram added.
- **Advanced (50):** complete + **accuracy-reviewed** (8 parallel agents; all ~100 quiz answers + calc
  math verified correct; minor LOW/MEDIUM wording fixes applied & pushed). 8 modules
  (`content/02-advanced/`), all 50 validate, build clean.
- **Use Cases (23):** standalone "Design X" walkthroughs in `use-cases/` (rate limiter → AI-era LLM
  serving/RAG/recsys/feature-store), authored via workflow + 5-agent accuracy review (all quiz/calc
  verified; minor fixes applied). Surfaced as a 4th **Use Cases** section.
- **App integration:** `backend/main.go` loads + watches `content/` AND `use-cases/`; `levelRank` adds
  `use-cases` (rank 3). `scripts/gen-static-api.mjs` + `scripts/check-prereqs.mjs` include `use-cases/`.
  Frontend `LEVEL_LABELS`/`MODULE_LABELS` (sidebar + home) updated. Interaction catalog now includes
  `tradeoff` + `flashcards` (seeded across all chapters).
- **Sidebar/home:** levels are **collapsible** (caret + per-level progress; active auto-expands);
  order **Foundations → Intermediate → Advanced → Use Cases** via `levelRank`.
- No work mid-edit. `.claude/` + `HANDOFF.md` are tracked in git.

## In progress (resume here)
- **Task:** Nothing mid-edit. The whole curriculum is **authored AND accuracy-reviewed** across all
  three levels. Decide next.
- **Likely next:** (a) **deploy** (single Go binary serves SPA + content API); or (b) UX extras / build
  the specced-but-unbuilt interaction types (`tradeoff`, `flashcards`); or (c) higher-level passes
  (cross-level link-checking, a glossary, or the use-case-driven capstones from plan.md).
- **Per-chapter flow (reuse for any new content):** write full content (recipe + interactives/
  diagrams) → `node scripts/validate-chapter.mjs <file>` → `git add <file> && git commit` (plain msg,
  **no AI attribution**) → push.

## Advanced module map (content/02-advanced/, all published)
- A Correctness & Consensus 00–07 · B Replication & Anti-Entropy 08–13 · C Distributed Transactions &
  Eventing 14–20 · D Storage Internals & Data Architecture 21–27 · E Global Scale & Topology 28–33 ·
  F Resilience & Failure at Scale 34–40 · G Operability & Architecture Patterns 41–47 · H Capstones
  48 (distributed KV store) + 49 (payment system).

## Content catalog (for new chapters)
- Interactions (`frontend/src/interactions/`): `quiz, reveal, stepper, match, compare, calc`.
- Diagrams (`frontend/src/diagrams/`, all custom SVG): `layers, ladder, flow, sequence, ring`.
- Advanced chapters reused the existing catalog only (no new diagram types needed). Not yet built
  (specced): interactions `tradeoff`, `flashcards`. Build new ones the way `ring` was added (component +
  register in the index + rebuild).

## Next steps
1. (Recommended) **Accuracy-review the 50 Advanced chapters** (per-module agents → fix → push) — verify
   quiz answer indices, the `calc` math in capstones 48/49, and technical claims.
2. Or **deploy** (single Go binary serves SPA + content API).
3. Optional/anytime: build remaining specced interactions; commit `.claude/` + HANDOFF.md.

## How to run / test / build
```bash
# Backend (serves content API; hot-reloads content on change)
cd backend && go run .                 # :8080  (env: SD_WATCH=0 disables reload; SD_WATCH_MS=, PORT=, FRONTEND_DIST=)

# Frontend (Vite dev; proxies /api -> :8080). NOTE: port 5173 is taken on this machine.
cd frontend && bun run dev --port 5180 --strictPort      # http://localhost:5180

# Production-style: build SPA, serve everything from the Go binary on one port
cd frontend && bun run build
cd backend && CONTENT_DIR=$PWD/../content FRONTEND_DIST=$PWD/../frontend/dist PORT=8080 go run .

# Validate a chapter before commit (frontmatter + interactive JSON + implemented types)
node scripts/validate-chapter.mjs content/00-foundations/NN-slug.md
```
Stop any server you start (user prefers to launch servers themselves). A root-owned `/app` vite holds
**:5173** — leave it; use a different port.

## Key files & layout
- `content/00-foundations/` — 52 published chapters (`NN-slug.md`), the source of truth.
- `frontend/src/interactions/` — interaction components + `index.tsx` registry: `quiz, reveal,
  stepper, match, compare, calc`.
- `frontend/src/diagrams/` — custom SVG diagram components + `index.tsx` registry: `layers, ladder,
  flow, sequence`.
- `frontend/src/components/markdown.tsx` — renders chapters; maps fenced ```lang blocks → components.
- `frontend/src/store/use-app-store.ts` — Zustand (progress, sidebar, flat chapter list); persists to
  localStorage.
- `frontend/src/pages/` — `home.tsx` (landing), `chapter.tsx` (reader: prev/next, progress, auto-complete).
- `backend/main.go` — Fiber: `/api/curriculum`, `/api/chapters/:slug`, `/healthz`, SPA fallback, content watcher.
- `scripts/validate-chapter.mjs` — per-chapter validator.
- `plan.md` — full curriculum + architecture plan. `CLAUDE.md` — working conventions. `meta/style-guide.md`
  — chapter recipe + the fenced-directive spec for interactions/diagrams.
- `.repograph/` — committed repo map (refreshed by `.githooks/pre-commit`).

## Decisions & rationale
- **No AI attribution in commits/PRs** (this repo AND zen-ui) — user rule. Write plain messages.
- **Commit locally per chapter; user pushes.** (User has pushed; `origin` is set.)
- **All file/folder names lowercase-hyphenated** (except fixed names like `CLAUDE.md`, `go.mod`).
- **Diagrams are all custom themed SVG/React** — no Mermaid / external diagram libs (plan.md §12.4).
- **Base theme = `hacker`** (neon-on-black, monospace), set via `<html data-theme="hacker">` in
  `main.tsx`, tokens in `index.css`. Theme switcher removed.
- **No database yet** — reader progress is client-side (localStorage). DB/auth is a deferred phase.
- **zen-ui consumption:** alias to the local clone's built `dist` at
  `/home/rajesh/work/algo/zen-ui/packages/react/dist` (Vite `resolve.dedupe:['react','react-dom']`
  is REQUIRED or prod build hits "Cannot read properties of null (useRef)"). zen-ui source of truth =
  GitHub `main` (`Algorisys-Technologies/zen-ui`); fix on dev→test→merge main→push, build **both**
  React and Solid bindings, then `bun run build:lib` in the clone.
- **Coverage = breadth-first**; depth via the capstone walkthrough.

## Open questions / blockers
- **BLOCKER for Phase 2:** the use cases + reference material (drive Intermediate/Advanced ordering).
- Commit the `.claude/` project handoff skill? (currently untracked)
- A few LOW review nits were intentionally left as acceptable beginner simplifications (RSA-vs-ECDHE in
  TLS, "DNS mostly over UDP", 304 under 3xx) — revisit only if desired.

## Gotchas / environment notes
- **:5173 is occupied** by a root-owned `/app` vite — can't kill it; always run our dev server on
  another port (`--port 5180 --strictPort`).
- **Stale-backend trap:** the Go backend caches content at startup but now **auto-reloads**; if a
  *leftover* old binary is still bound to :8080 it serves stale content — kill stray `sd-backend`/`backend`
  procs first.
- **Production build only works with the React dedupe** in `frontend/vite.config.ts` (see Decisions).
- zen-ui's prebuilt `dist` `.d.ts` references type-only deps (cva, radix) resolved via the clone's
  `node_modules` — that's why we alias the clone rather than vendoring the dist.
- `bun run dev` flakiness earlier was just pkill racing restarts; build is the reliable check.
