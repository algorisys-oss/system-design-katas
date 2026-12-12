// Run with `npm test` in frontend/. Generates the static files from the real content
// into a temporary folder and checks what SkillzEngine will read.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { HOSTED_URL } from "./skillzengine-catalog.mjs";

const site = mkdtempSync(join(tmpdir(), "system-design-site-"));
after(() => rmSync(site, { recursive: true, force: true }));

const generate = (env = {}) =>
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./gen-static-api.mjs", import.meta.url)), join(site, "api")],
    { env: { ...process.env, KATA_APP_URL: "", ...env } },
  );
const read = (name) => JSON.parse(readFileSync(join(site, name), "utf8"));

generate();
const chapters = read("api/curriculum.json").flatMap((l) => l.modules.flatMap((m) => m.chapters));
const catalog = read("kata-catalog.json");
const path = read("learning-path-metadata.json");
const ids = catalog.katas.map((k) => k.id);

test("the catalog lists every chapter once, in curriculum order", () => {
  assert.ok(ids.length > 0);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids, chapters.map((c) => c.slug));
});

test("every entry has the fields SkillzEngine reads, with real names", () => {
  assert.equal(catalog.version, 1);
  assert.equal(catalog.capabilities.needs_token, false);
  const tracks = new Map(catalog.tracks.map((t) => [t.key, t.name]));
  for (const k of catalog.katas) {
    assert.ok(k.title, k.id);
    assert.equal(k.track_name, tracks.get(k.track));
    // A module missing from labels.json would show up as its raw slug.
    assert.match(k.section, /^\d+\. [A-Z]/);
    assert.equal(k.path, `/learn/${k.id}`);
  }
});

test("the path template covers every chapter once, one phase per module", () => {
  assert.deepEqual(path.phases.flatMap((p) => p.kata_ids), ids);
  assert.deepEqual(path.phases.map((p) => p.order), path.phases.map((_, i) => i + 1));
  assert.equal(new Set(path.phases.map((p) => p.id)).size, path.phases.length);
  assert.equal(new Set(path.phases.map((p) => p.name)).size, path.phases.length);
});

test("the path template points at the hosted site unless told otherwise", () => {
  assert.equal(path.kata_app_url, HOSTED_URL);
  generate({ KATA_APP_URL: "http://localhost:4176/system-design-katas/" });
  assert.equal(read("learning-path-metadata.json").kata_app_url, "http://localhost:4176/system-design-katas/");
});
