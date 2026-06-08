import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

// We consume the in-house zen-ui library from its GitHub **main** branch, via a
// dedicated git worktree pinned to main (zen-ui-main), aliased straight to its
// built `dist/`. The lib bundles everything except React, so its workspace-only
// deps don't matter here. We never edit this copy: zen-ui changes go dev branch
// -> test -> merge main -> push, then `git pull` + `bun run build:lib` in the
// worktree. See plan.md §11.4.
const ZEN_DIST = resolve(
  import.meta.dirname,
  "../../../../work/algo/zen-ui-main/packages/react/dist",
);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Most specific first.
      "@algorisys/zen-ui-react/styles": resolve(ZEN_DIST, "style.css"),
      "@algorisys/zen-ui-react": resolve(ZEN_DIST, "index.js"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:8080",
    },
  },
});
