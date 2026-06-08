# System Design — Interactive Course

A breadth-first, highly interactive system design course. Content is plain Markdown
(`content/`), served by a Go/Fiber backend and rendered by a React frontend. No database yet —
reader progress lives in the browser.

See [plan.md](plan.md) for the curriculum strategy and [CLAUDE.md](CLAUDE.md) for working
conventions.

## Layout

```
content/00-foundations/   # 52 chapters (lowercase-hyphenated, NN-ordered Markdown)
use-cases/                # use-case intake + end-to-end walkthroughs (pending)
meta/                     # style-guide.md (incl. interactive directive spec), concept-map, glossary
assets/diagrams/          # diagram sources/exports
backend/                  # Go + Fiber content API (no DB)
frontend/                 # React + React Router 7 + Zustand + zen-ui
```

## Run it

**Backend** (serves the content API from `../content`):

```bash
cd backend
go mod tidy        # fetches Fiber + yaml (first run, needs network)
go run .           # listens on :8080; auto-reloads content on change
```

The backend watches `content/` and hot-reloads on any `.md` change (no restart needed). Disable
with `SD_WATCH=0`; tune the poll interval with `SD_WATCH_MS` (default 1000).

**Frontend** (Vite dev server, proxies `/api` → :8080):

```bash
cd frontend
bun install        # or npm install
bun run dev        # http://localhost:5173
```

> The frontend consumes the in-house **zen-ui** library
> ([github.com/Algorisys-Technologies/zen-ui](https://github.com/Algorisys-Technologies/zen-ui),
> branch `main`) by aliasing it (Vite + tsconfig) straight to its built `dist/` in the local
> clone — no install/link. Build zen-ui's lib
> first if its `dist/` is stale: in the zen-ui repo run `bun run build:lib`. To fix a component,
> edit it in the zen-ui source and rebuild — the fix flows here. See plan.md §11.4.
>
> Note: if port 5173 is taken, set a free one — `bun run dev --port 5180 --strictPort`.

## Authoring

Add a chapter as a Markdown file under `content/00-foundations/` with the frontmatter and recipe
in [meta/style-guide.md](meta/style-guide.md). Add interactivity inline with fenced blocks
(```` ```quiz ````, ```` ```reveal ````, ```` ```stepper ````). The fully-authored sample is
[content/00-foundations/00-how-computers-work.md](content/00-foundations/00-how-computers-work.md).

## Status

Prototype scaffold: backend + frontend + interaction catalog (quiz / reveal / stepper) + one
fully-authored interactive chapter. The other 51 chapters are stubs to be authored.
