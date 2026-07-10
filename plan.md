# Curriculum Build Plan — System Design Learning Course

> **Status:** Draft v0.2
> **Scope:** Curriculum content **+ delivery app**. Content authored as logically-sequenced
> Markdown files (one per chapter, like our other katas). App = React frontend + Go/Fiber backend.
> **No database yet** — added later when users/sessions/accounts are designed.
> **Audience / goal:** Public-facing course/product
> **Driving principle:** The curriculum is **use-case-driven**. Concepts exist to serve real
> use cases the learner will recognize and reuse. Use cases will be supplied separately and
> slotted into the structure defined below.
> **Coverage strategy:** **Wide coverage** — favor breadth across many concepts so the course
> is a comprehensive map of the system-design landscape. Each concept earns a focused, complete
> chapter; use cases drive *ordering and emphasis*, not exclusion. (See §4.4.)

---

## 1. Vision & Goals

Build a public, structured system-design course that teaches concepts **through the lens of
concrete use cases** rather than as an abstract concept catalog. A learner should finish each
module able to say "I can reason about *this class of system* and justify my trade-offs."

**Success criteria for the content:**
- Every concept is introduced *because a use case needs it* — never concept-for-concept's-sake.
- A motivated beginner can start at zero and reach competent system-design reasoning.
- Each chapter is self-contained, skimmable, and testable (the reader can check their understanding).
- Content is accurate, current, and grounded in named real-world systems and numbers.
- The structure is portable: it can render on any future platform (plain Markdown + frontmatter).

**Non-goals (for now):**
- **Database / persistence** — no DB until we design users/sessions/accounts. Progress tracking
  is client-side (localStorage) until then.
- Auth / accounts / user profiles.
- Video production.
- Interview-question bank (may come later as a companion).

---

## 2. Target Audience & Outcomes

**Primary audience:** Self-directed engineers and learners studying system design publicly —
mixed experience levels, so the course spans beginner → advanced.

**Learning outcomes by level** (refined once use cases land):

| Level | Outcome statement |
|-------|-------------------|
| Foundations | Can explain the building blocks (compute, network, storage, data, caching) and reason about a single-server system's limits. |
| Intermediate | Can decompose a system into services, choose data/messaging/caching strategies, and justify scaling and reliability choices. |
| Advanced | Can reason about distributed correctness (consistency, consensus, failure domains), operate systems at scale, and defend deep trade-offs. |

---

## 3. Pedagogical Model (the chapter "recipe")

Every chapter follows a consistent, proven teaching structure. This consistency is the product.

1. **Hook / motivating use case** — open with a concrete scenario the reader cares about
   ("You're building X and it just fell over at Y scale. Why?").
2. **Mental model / analogy** — one strong, memorable analogy that anchors the concept.
3. **Build it up step by step** — progressive explanation, smallest correct version first,
   then add the complications real systems force on you.
4. **Show it in the wild** — name real systems and real numbers that use this idea.
5. **Common misconception** — explicitly name and dismantle the wrong mental model learners
   usually hold. (High-value section — keep it in every chapter.)
6. **Self-test** — 2–4 quick questions with progressive-reveal answers.
7. **Key takeaways** — 3–5 crisp bullets the reader should retain.
8. **Up next** — one-line bridge to the following chapter.

**Style rules:**
- Lead with *why*, then *how*. Concept always tied back to the opening use case.
- Prefer concrete numbers over hand-waving ("~1/N keys move", not "few keys move").
- One core idea per chapter. If a chapter needs two, split it.
- Diagrams where a diagram beats a paragraph (specify as described diagrams / image slots).
- Plain language; define jargon on first use.

---

## 4. Use-Case-Driven Design (the core differentiator)

This course is organized so concepts are **pulled in by use cases**, not pushed at the reader.

### 4.1 Use-case intake (TO BE FILLED with your supplied use cases)

For each use case you share, capture it in this template; the curriculum is then derived from the union of concepts these use cases demand.

```
### Use Case: <name>
- One-line description:
- Target domain / who needs it:
- Scale dimensions (users, RPS, data size, latency target):
- Core challenges it surfaces:
- Concepts it requires (fill as identified):
- Level it best fits (Foundations / Intermediate / Advanced):
- Reference material provided: <your references go here>
```

> **Placeholder:** Use cases will be added here. Until then, the structure in §5 stands on a
> standard system-design concept spine; once use cases arrive we re-anchor each module to the
> most relevant use case and prune/add concepts to match.

### 4.2 Concept ↔ Use-case mapping (living table)

Maintained as a matrix: rows = concepts, columns = use cases, cells = "introduced / reinforced / applied". Ensures (a) no orphan concepts with no use case, and (b) no use case relying on an untaught concept.

| Concept | UC-1 | UC-2 | UC-3 | … |
|---------|------|------|------|---|
| _(filled once use cases land)_ | | | | |

### 4.3 Capstone use cases

Each level ends with 1–2 **end-to-end use-case walkthroughs** that compose the level's concepts
into a full design (requirements → estimation → high-level design → deep dives → trade-offs →
failure modes). These are the payoff chapters and the main thing that makes the course "relevant
to real use cases."

### 4.4 What "wide coverage" means for authoring

Decision: **breadth-first.** The course aims to be a near-complete map of system-design concepts.

- **Inclusion bias:** a concept gets its own chapter even if no current use case exercises it,
  as long as it's part of the standard system-design landscape. Use cases shape *sequence,
  emphasis, and which capstones we build* — they do not gate which concepts are taught.
- **Uniform chapter depth:** every chapter is complete (follows the full §3 recipe) but bounded
  to one core idea. Depth comes from the *capstone walkthroughs* (§4.3) that compose many
  concepts, not from any single chapter going exhaustively deep.
- **No orphan rule, relaxed:** the concept↔use-case matrix (§4.2) still flags concepts no use
  case touches, but those become standard chapters (optionally tagged "general background"),
  not cut material.
- **Implication:** total chapter count is large. Plan for a comprehensive spine across all three
  levels; prioritize *authoring order* by use-case relevance so the most relevant material ships
  first even though everything is eventually covered.

---

## 5. Curriculum Architecture

Three progressive levels. Each level = a set of modules; each module = a set of chapters.
Chapter lists below are a **starting spine** to be reshaped around your use cases.

### Level 1 — Foundations
- **Module: Compute & Memory** — how machines execute, memory hierarchy, the cost of work.
- **Module: Networking** — protocols, TCP/UDP, TLS, DNS, request lifecycle.
- **Module: Storage** — where data lives, memory vs disk, data temperature/tiering.
- **Module: APIs** — REST fundamentals, status codes, auth, pagination, versioning, gateways, rate limiting.
- **Module: Databases** — relational vs non-relational, ACID, keys, transactions, indexing, backups.
- **Module: Caching** — why/where to cache, hits vs misses, eviction, CDN, client/server caches.
- **Module: Design Foundations** — high vs low level design, back-of-envelope estimation, scaling axes, load balancing, single points of failure, latency vs throughput, CAP.
- **Capstone:** one beginner-appropriate end-to-end use case.

### Level 2 — Intermediate
- **Module: Architecture** — client-server, proxies, monolith vs microservices, stateful vs stateless.
- **Module: Data at Scale** — replication, sharding, consistent hashing, distributed databases.
- **Module: Caching Patterns** — cache-aside, read-through, write-through, write-behind, comparison.
- **Module: Messaging & Streaming** — sync vs async, pub/sub, queues, streaming platforms, RPC & serialization, real-time delivery, webhooks.
- **Module: Observability** — logging, metrics, healthchecks/heartbeats, key system metrics.
- **Module: Reliability via Testing** *(scope deliberately — keep tightly relevant to system behavior, not generic QA)* — integration, end-to-end, load/stress, chaos.
- **Capstone:** 1–2 intermediate end-to-end use cases.

### Level 3 — Advanced
- **Module: Distributed Correctness** — logical clocks, causal/sequential consistency, linearizability, consensus, MVCC, locking strategies.
- **Module: Replication & Anti-Entropy** — quorums, hinted handoff, read repair, Merkle trees, CRDTs.
- **Module: Distributed Transactions** — 2PC/3PC, sagas, transactional outbox/inbox.
- **Module: Storage Internals** — LSM trees & compaction, Bloom filters, time-series & high-cardinality data.
- **Module: Scale & Topology** — global load balancing, multi-region active-active, edge/CDN strategies, polyglot/federation.
- **Module: Failure at Scale** — blast radius isolation, cascading-failure & thundering-herd prevention, split-brain mitigation, hot-partition handling, zero-downtime migration.
- **Module: Operability** — SLIs/SLOs/error budgets, distributed tracing, sampling strategies, observability-driven development.
- **Capstone:** 1–2 advanced end-to-end use cases.

> Module/chapter selection will be **pruned and reordered to prioritize the concepts your shared
> use cases actually exercise.** Concepts no use case touches become optional/appendix material.

---

## 6. Content Format & Repository Structure

Content is the source of truth: **plain Markdown, one file per chapter, numbered for logical
sequence, each with a proper title** — exactly like our other katas. The app reads these files;
the content never depends on the app.

```
system-design/
├── plan.md
├── CLAUDE.md
├── content/                       # ← source of truth; logically sequenced Markdown
│   ├── 00-foundations/
│   │   ├── 00-how-computers-work.md
│   │   ├── 01-...
│   ├── 01-intermediate/
│   │   └── NN-<chapter-slug>.md
│   └── 02-advanced/
│       └── NN-<chapter-slug>.md
├── use-cases/                     # full end-to-end walkthroughs + intake records (§4.1)
│   └── <use-case-slug>.md
├── meta/
│   ├── concept-map.md             # the concept ↔ use-case matrix (§4.2)
│   ├── glossary.md
│   └── style-guide.md             # the §3 recipe + style rules, expanded
├── assets/diagrams/               # source + exported images, named per chapter
├── frontend/                      # React + React Router 7 + Zustand + zen-ui (see §11)
└── backend/                       # Go + Fiber (see §11)
```

**Numbering:** two-digit prefixes give a stable logical order (`00-`, `01-`, …). The numeric
prefix is the chapter's order; the rest of the filename is its slug.

**Chapter frontmatter (Markdown):**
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

Every chapter body follows the §3 recipe headings so structure is uniform and machine-renderable.

---

## 7. Quality Bar & Review Process

Each chapter passes a checklist before `status: published`:

- [ ] Opens with a real, relatable use-case hook.
- [ ] Exactly one core concept; prerequisites declared and actually taught earlier.
- [ ] Includes a "Common Misconception" section.
- [ ] Includes real systems + concrete numbers (verified, with reference).
- [ ] Self-test questions present, with answers.
- [ ] Key takeaways (3–5).
- [ ] Technical accuracy reviewed against a cited reference.
- [ ] Spelling/grammar pass (watch slugs and headings).
- [ ] Maps to ≥1 use case in the concept matrix; no orphan concepts.

**Review flow:** author (draft) → technical accuracy review → editorial/style review → publish.

---

## 8. Production Roadmap

**Phase 0 — Setup (this plan)**
- Approve curriculum philosophy, levels, and chapter recipe.
- Stand up `/content`, `/use-cases`, `/meta` structure and the style guide.

**Phase 1 — Use-case intake**
- Ingest your supplied use cases + references into `/use-cases` using the §4.1 template.
- Build the concept ↔ use-case matrix (§4.2); finalize which concepts are in-scope.
- Re-anchor module ordering to the highest-value use cases.

**Phase 2 — Foundations prototype (current focus)**
- Lock the Foundations chapter list (§12.1 + adopted gap chapters §12.2).
- Scaffold `content/00-foundations/` (numbered chapter files + frontmatter), `frontend/`
  (React + RR7 + Zustand + zen-ui), and `backend/` (Go + Fiber content API).
- Build the **interaction-component catalog** (§12.3) and wire one interactive per chapter.
- Author Foundations chapters following the recipe; write the beginner capstone (G11).
- Full review pass; ship the prototype.

**Phase 3 — Intermediate level**
- Write Intermediate modules + 1–2 capstones. Review; publish.

**Phase 4 — Advanced level**
- Write Advanced modules + 1–2 capstones. Review; publish.

**Phase 5 — Polish & cohesion**
- Cross-link chapters, complete glossary, verify every use case is fully buildable from taught concepts, add diagrams, final accuracy sweep.

*(Milestone dates and per-chapter effort to be estimated once the use-case set fixes total chapter count.)*

---

## 9. Open Questions (resolve with you)

1. **Use cases:** what are they, and what reference material accompanies each? *(blocking for Phase 1)*
2. ~~**Breadth vs depth:**~~ **Resolved → wide coverage (breadth-first).** See §4.4. Depth is delivered via the capstone walkthroughs rather than per-chapter.
3. **Capstone domains:** which specific systems should the end-to-end walkthroughs build?
4. **Tone/brand:** voice, naming, and any house style to bake into the style guide.
5. **Diagram production:** who/what produces diagrams, and in what format?
6. ~~**Tech stack:**~~ **Resolved.** React + React Router 7 + Zustand + zen-ui (frontend), Go + Fiber (backend), no DB yet. See §11.
7. ~~**zen-ui consumption:**~~ **Resolved → Vite alias + tsconfig path to the built `dist/`** (not file-link/registry; `workspace:*` deps break a normal install). See §11.4.

---

## 10. Next Action

**Share your use cases and their reference material.** I'll record them in `/use-cases` using the
§4.1 template, build the concept ↔ use-case matrix, and turn this spine into a concrete,
use-case-prioritized chapter list ready to start authoring.

---

## 11. Technical Architecture

The app is a thin reader over the Markdown content. Content stays portable; the app can be
rebuilt or replaced without touching a single chapter.

### 11.1 Frontend
- **React + TypeScript**, built with **Vite**.
- **React Router 7** for routing (level → module → chapter URLs, e.g.
  `/learn/:level/:chapter`).
- **Zustand** for global state (reading progress, active theme, sidebar/nav state, current
  chapter). Progress is persisted to **localStorage** (no backend persistence yet).
- **UI: in-house `@algorisys/zen-ui-react`** (zen-ui), `main` branch, React components only.
  Theme via zen-ui's `--zen-*` tokens + `useTheme`. Apply `applyTheme(getInitialTheme())` in
  `main.tsx` before render for flash-free theming.
- **Markdown rendering:** a Markdown renderer with GFM (tables, code blocks) that maps fenced
  directive blocks to interaction components (`quiz`/`reveal`/`stepper`/`match`/`compare`) and to
  custom SVG/React **diagram** components (§12.4) via the same registry. Must not leak styles that
  fight zen-ui tokens.

### 11.2 Backend
- **Go + Fiber.** Responsibilities while there's no DB:
  - Serve the built frontend (static assets).
  - **Content API** over the `content/` tree: list levels/modules/chapters (from frontmatter)
    and return a chapter's parsed Markdown/HTML + metadata.
  - Content is read from disk and cached in memory at startup; no database.
- Endpoints (indicative):
  - `GET /api/curriculum` → full tree (levels → modules → chapters) from frontmatter.
  - `GET /api/chapters/:slug` → one chapter (metadata + body).
  - `GET /healthz` → liveness.
- CORS configured for the Vite dev server in development.

### 11.3 Data / persistence
- **None yet.** No database. All reader state is client-side (localStorage via Zustand).
- A DB (and auth/sessions/accounts) is a **separate future phase** — see §1 non-goals. When that
  lands we revisit progress sync, user profiles, and content authoring storage.

### 11.4 zen-ui consumption & change workflow
- zen-ui is the in-house UI library. **Source of truth: GitHub `main` branch —
  https://github.com/Algorisys-Technologies/zen-ui.**
- **Consumption (decided & working): alias to a git submodule's built `dist/`.**
  - zen-ui is vendored as a git submodule at `vendor/zen-ui`, tracking the GitHub `main` branch
    (URL recorded in `.gitmodules` — no machine-specific path). We consume its
    `packages/react/dist`. Building inside the submodule (`bun install`) also gives it the sibling
    `node_modules` that lets the consumer's `tsc` resolve the library's type-only deps (cva, radix)
    — a bare vendored `dist` copy can't, which is why we alias the submodule rather than copy it.
  - `frontend/vite.config.ts` aliases `@algorisys/zen-ui-react` →
    `../vendor/zen-ui/packages/react/dist/index.js` and `…/styles` → `…/dist/style.css` (override
    the base path with `ZEN_UI_DIST` to point at a local dev clone); `frontend/tsconfig.json` maps
    the same `dist/*.d.ts`.
  - **`resolve.dedupe: ["react","react-dom"]`** in vite.config is required — without it the
    production bundle hits `Cannot read properties of null (reading 'useRef')` (two React copies).
  - We do **not** npm-install the package — its manifest uses `workspace:*` deps that break a
    normal install, the repo ships no committed `dist/`, and a `github:` dep can't address the
    `packages/react` subdirectory. The lib externalizes only React and bundles the rest into
    `dist/index.js`.
  - `dist/` is gitignored upstream, so build it once after checkout:
    `git submodule update --init vendor/zen-ui && cd vendor/zen-ui && bun install && bun run build:lib`.
- **Changing a zen-ui component (the workflow):** implement on a **`dev`** branch in a local dev
  clone → test → **merge `main`** → **push**. Then bump the consumed submodule
  (`git submodule update --remote vendor/zen-ui`), rebuild (`cd vendor/zen-ui && bun run build:lib`),
  restart Vite, and commit the bumped submodule pointer here. **Always fix both React and Solid
  bindings** (build:lib + build:lib:solid).
- The backend serves the built SPA when `FRONTEND_DIST` is set (with an index.html fallback for
  client-side routes), so `go run .` alone can serve the whole app in one binary.
- zen-ui peer-deps React 18/19; we use React 19. Import styles once:
  `import "@algorisys/zen-ui-react/styles";` (alias resolves it to `style.css`).

### 11.5 Repo/runtime conventions
- `frontend/` and `backend/` are independent build units under the project root (§6).
- Dev: Vite dev server proxies `/api` to the Fiber server. Prod: Fiber serves the built
  frontend + the content API from one binary.

---

## 12. Prototype Scope — Foundations Path (highly interactive)

The first deliverable is the **Foundations (beginner) path** as a prototype, target **~42
chapters**, built to be **highly interactive**. This path is largely use-case-agnostic, so we can
start it before the use cases land. Once they arrive, we re-anchor hooks/emphasis (§4).

### 12.1 Baseline Foundations chapters (~42)

Organized into modules with our `NN-` ordering (§6). This is the breadth-first beginner spine.

**A. Computing Fundamentals**
1. How Computers Work
2. Binary & Data Representation
3. Memory Hierarchy (registers → cache → RAM → disk)
4. CPU Basics (fetch–decode–execute)

**B. Networking Fundamentals**
5. How the Internet Works / Protocol Layers (OSI & TCP-IP)
6. IP Addressing
7. TCP (Transmission Control Protocol)
8. UDP (User Datagram Protocol)
9. TCP vs UDP
10. DNS (Domain Name System)
11. TLS / HTTPS

**C. Storage Fundamentals**
12. Where Your Data Lives
13. Memory vs Disk (volatile vs persistent)
14. Hot / Warm / Cold Data Tiering

**D. APIs & the Web**
15. REST API Fundamentals
16. HTTP Status Codes
17. API Authentication
18. API Path & Query Parameters
19. API Pagination
20. API Versioning
21. API Gateway
22. Rate Limiting

**E. Database Fundamentals**
23. SQL vs NoSQL
24. CRUD Operations
25. ACID Properties
26. Primary & Foreign Keys
27. Database Transactions
28. Database Indexing
29. Database Reads vs Writes
30. Database Backups

**F. Caching Fundamentals**
31. Caching Fundamentals (why & where)
32. Cache Hits vs Misses
33. Cache Eviction Policies
34. CDN (Content Delivery Network)
35. Browser Cache vs Server Cache

**G. Foundations of System Design**
36. HLD vs LLD
37. Back-of-the-Envelope Estimation
38. Vertical vs Horizontal Scaling
39. Load Balancing
40. Single Point of Failure
41. Latency vs Throughput
42. CAP Theorem

### 12.2 Gap analysis — proposed additional chapters

These fill genuine holes in the beginner foundation. Recommended to add; flagged so you can prune.
(Insert into the relevant module; renumbering follows.)

| # | Proposed chapter | Module | Why it's missing / needed |
|---|------------------|--------|---------------------------|
| G1 | **Processes, Threads & Concurrency vs Parallelism** | A | You can't reason about how one server handles many requests without it. Core mental model. |
| G2 | **Latency Numbers Every Engineer Should Know** | A | The quantitative intuition behind every later trade-off; also a perfect interactive drill. |
| G3 | **HTTP Fundamentals (methods, headers, request/response)** | B/D | Status codes are covered but the HTTP request/response model itself isn't — foundational. |
| G4 | **Client–Server Model & Anatomy of a Web Request** | D | The glue chapter: trace DNS → LB → server → DB → response end-to-end. High-value, very visual. |
| G5 | **Data Serialization Formats (JSON / XML / Protobuf)** | C/D | How data crosses the wire; prerequisite for APIs and messaging. |
| G6 | **Authentication vs Authorization (sessions, tokens, JWT, OAuth at a glance)** | D | Expands the single "API Authentication" chapter into the real authn-vs-authz distinction. |
| G7 | **Idempotency & Safe Methods** | D | Central API-correctness concept (retries, payments) absent from the baseline. |
| G8 | **Schema Design & Normalization basics** | E | Keys/ACID/indexing are covered but not how to actually shape tables. |
| G9 | **Proxies & Reverse Proxies (intro)** | G | Pairs with load balancing; reverse proxy is assumed knowledge later. |
| G10 | **Availability, Reliability & the "Nines" (SLA/SLO intro)** | G | SPOF and CAP appear, but not how we *measure* availability — the vocabulary of reliability. |
| G11 | **Capstone: Design a URL Shortener** (or similar) | G | A beginner end-to-end walkthrough that composes the whole path — the payoff (§4.3). |

> Recommendation: **adopt G1–G7, G10, G11** (strongest foundational gaps + the capstone); treat
> G8–G9 as optional. That lands the path at roughly **50 chapters** including the capstone.

### 12.3 What "highly interactive" means (the differentiator)

Each chapter ships with **at least one interactive element**, built from zen-ui components — not
just prose + a quiz. A small, reusable **interaction-component catalog** in `frontend/` powers
these so authors compose them from Markdown (e.g. custom MDX-style directives).

| Interaction | Built with (zen-ui) | Example use |
|-------------|---------------------|-------------|
| **Progressive-reveal self-test** | Accordion / Card | Every chapter's §6 self-test |
| **Multiple-choice quiz w/ instant feedback** | RadioGroup / SelectableCard | "Which component does X?" with correct/incorrect states |
| **Step-through walkthrough** | Stepper | Anatomy of a request; fetch–decode–execute; data journey |
| **Trade-off slider** | Slider + live readout | RAM vs swap; cache size → hit rate; replicas → availability |
| **Compare-options tabs** | Tabs | SQL vs NoSQL; TCP vs UDP; cache write strategies |
| **Drag-to-match exercise** | @dnd-kit (bundled) | Match component → role; order the request pipeline |
| **Back-of-envelope calculator** | NumberField / Input | Estimate QPS, storage, bandwidth from inputs |
| **Toggle simulation** | Switch / Button + state | "Add/remove a server" → show cache-miss impact |
| **Latency flashcards / drill** | Card + Button | Memorize latency numbers (G2) |

Design rules for interactives:
- Each is **self-contained, keyboard-accessible, themed via `--zen-*` tokens**, and works without
  a backend (pure client state via Zustand/local component state).
- An interactive must *teach*, not decorate — it should let the reader **change an input and see
  the consequence**, reinforcing the chapter's one core idea.
- Reusable: authored once as a component, parameterized from chapter content. New chapters get
  interactivity by composition, not bespoke code.

### 12.4 Diagrams

**Decision: all diagrams are custom, themed SVG/React components — no Mermaid, no external diagram
libraries (no React Flow, etc.).**

- **Why:** full control of the hacker aesthetic, smallest bundle (no heavy diagram deps),
  interactive by default (same React state model as our interactions), and SVG drawn with
  `currentColor` / `var(--zen-*)` re-themes for free.
- **Trade-off:** higher authoring effort per diagram — mitigated by a **reusable diagram catalog**
  in `frontend/src/diagrams/` so common shapes are written once and parameterized from content.
- **Authoring:** same fenced-directive pattern as interactions — e.g. ```` ```diagram ```` (or typed
  variants like `flow`, `sequence`, `layers`, `ring`, `ladder`) with a JSON body describing
  nodes/edges/steps. The renderer maps the fence to a diagram component via the same registry
  mechanism as `INTERACTIONS`.
- **Rules:** SVG uses `currentColor` + `--zen-*` tokens (never hard-coded colors); interactive
  where it teaches (hover/step/toggle/drag), static when a still suffices; provide `<title>`/`<desc>`
  and keyboard support for interactive ones; all client-side (no build-time rendering).
- **Catalog seed (build as chapters need them):** `flow` (boxes + arrows, e.g. request path),
  `sequence` (lifelines + messages), `layers` (OSI / memory hierarchy), `ring` (consistent
  hashing), `ladder` (latency numbers), `pipeline`.
- A diagram primitive that becomes broadly reusable can graduate into zen-ui via the dev→main flow.
