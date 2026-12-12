# SkillzEngine embedded mode

SkillzEngine shows this course in an iframe as one of its learning paths. Opened directly, the
site is unchanged.

## What changes inside SkillzEngine

SkillzEngine loads `<site>?se_api=<its origin>&se_path=<path id>&se_kata=<chapter slug>`.
Embedded mode turns on when the page is in a frame and `se_api` and `se_path` are valid. Chapter
navigation drops the query, so both are kept in `sessionStorage`.

- **Opens** the chapter named in `se_kata` before the first render.
- **Hides** the sidebar, app bar, and previous/next links, and turns off arrow-key navigation.
  SkillzEngine's sidebar is the navigation.
- **Completes by click only.** Scrolling doesn't complete a chapter there, because completion
  counts towards a tracked path. It's also one-way: SkillzEngine has no "un-complete".
- **Takes progress from SkillzEngine.** `localStorage` isn't read or written.

## Messages

Sent only to the `se_api` origin, and accepted only from that origin and the parent window.

| Direction | Message |
|---|---|
| site to SkillzEngine | `GET_KATA_PROGRESS`, `KATA_OPENED { kataId or null }`, `KATA_COMPLETED { kataId }`, each with `pathId` |
| SkillzEngine to site | `KATA_PROGRESS_DATA { completed_katas }`, `NAVIGATE_TO_KATA { kataId }` |

## Generated files

`scripts/gen-static-api.mjs` writes two files to the site root, from the curriculum and
`frontend/src/api/labels.json`:

- `kata-catalog.json`: every chapter, in curriculum order.
- `learning-path-metadata.json`: a ready-made path with one phase per module. In SkillzEngine,
  paste its URL into Admin > Manage Paths > Autofill.

A chapter's `slug` is what SkillzEngine stores as progress. **Renaming a slug loses learners'
progress for that chapter.** A new module needs a name in `labels.json`; the tests fail without one.

## Code

- `frontend/src/skillzengine/bridge.ts`: the messages. No app imports, so design-patterns-katas
  uses the same file.
- `frontend/src/store/use-app-store.ts`: switches the progress source.
- `frontend/src/app.tsx`: `EmbeddedApp`.
- `scripts/skillzengine-catalog.mjs`: the two generated files.
- `npm test` in `frontend/` covers the bridge and the catalog.

## Building with the zen-ui submodule

`scripts/gh-deploy.sh` looks for zen-ui in a sibling clone by default. To use the submodule:

```sh
git submodule update --init vendor/zen-ui
(cd vendor/zen-ui && bun install && bun run build:lib)
ZEN_UI_DIST="$PWD/vendor/zen-ui/packages/react/dist" scripts/gh-deploy.sh --build
```
