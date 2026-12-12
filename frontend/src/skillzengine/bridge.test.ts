// Run with `npm test` in frontend/ (Node's built-in runner; no browser or extra packages).
import { test } from "node:test";
import assert from "node:assert/strict";

const SE = "http://skillzengine.test:3000";
type Bridge = typeof import("./bridge.ts");
let copy = 0;

/** Loads a fresh copy of the bridge, as if the page had just opened with this URL. */
async function load(search: string, { framed = true, storage = new Map<string, string>() } = {}) {
  const sent: [Record<string, unknown>, string][] = [];
  const handlers = new Set<(e: unknown) => void>();
  const parent = { postMessage: (m: Record<string, unknown>, target: string) => sent.push([m, target]) };
  const win: Record<string, unknown> = {
    location: { search },
    addEventListener: (_: string, h: (e: unknown) => void) => handlers.add(h),
    removeEventListener: (_: string, h: (e: unknown) => void) => handlers.delete(h),
  };
  win.parent = framed ? parent : win;
  Object.assign(globalThis, {
    window: win,
    sessionStorage: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => void storage.set(k, v),
    },
  });
  const bridge: Bridge = await import(`./bridge.ts?copy=${++copy}`);
  const receive = (data: unknown, origin = SE, source: unknown = parent) =>
    handlers.forEach((h) => h({ data, origin, source }));
  return { bridge, sent, receive, storage };
}

const query = (kata = "") => `?se_api=${encodeURIComponent(SE)}&se_path=p1${kata && `&se_kata=${kata}`}`;

test("stays off without se_* parameters", async () => {
  const { bridge, sent } = await load("");
  assert.equal(bridge.isEmbedded, false);
  bridge.startBridge(() => assert.fail("must not navigate"));
  bridge.reportOpened("strategy");
  bridge.reportCompleted("strategy");
  assert.deepEqual(sent, []);
  assert.equal(bridge.getCompleted().size, 0);
});

test("stays off in a normal tab, even with the parameters", async () => {
  const { bridge, storage } = await load(query(), { framed: false });
  assert.equal(bridge.isEmbedded, false);
  assert.equal(storage.size, 0);
});

test("rejects an se_api that is not http(s)", async () => {
  assert.equal((await load(`?se_api=${encodeURIComponent("javascript:alert(1)")}&se_path=p1`)).bridge.isEmbedded, false);
  assert.equal((await load("?se_api=not-a-url&se_path=p1")).bridge.isEmbedded, false);
});

test("stays embedded after a reload that lost the query", async () => {
  const first = await load(query());
  const again = await load("", { storage: first.storage });
  assert.deepEqual(again.bridge.embed, { origin: SE, pathId: "p1" });
});

test("reads the requested kata", async () => {
  assert.equal((await load(query("strategy"))).bridge.requestedKata(), "strategy");
  assert.equal((await load(query())).bridge.requestedKata(), null);
});

test("asks for progress and posts only to the SkillzEngine origin", async () => {
  const { bridge, sent } = await load(`?se_api=${encodeURIComponent(SE + "/some/path")}&se_path=p1`);
  bridge.startBridge(() => {});
  bridge.reportOpened("strategy");
  bridge.reportOpened(null);
  assert.deepEqual(sent, [
    [{ type: "GET_KATA_PROGRESS", pathId: "p1" }, SE],
    [{ type: "KATA_OPENED", kataId: "strategy", pathId: "p1" }, SE],
    [{ type: "KATA_OPENED", kataId: null, pathId: "p1" }, SE],
  ]);
});

test("accepts messages only from the SkillzEngine origin and parent window", async () => {
  const { bridge, receive } = await load(query());
  const opened: string[] = [];
  const stop = bridge.startBridge((id) => opened.push(id));

  receive({ type: "KATA_PROGRESS_DATA", completed_katas: ["x"] }, "https://evil.test");
  receive({ type: "KATA_PROGRESS_DATA", completed_katas: ["x"] }, SE, {});
  receive({ type: "NAVIGATE_TO_KATA", kataId: "x" }, "https://evil.test");
  receive(null);
  receive("text");
  receive({ type: "NAVIGATE_TO_KATA", kataId: 7 });
  assert.equal(bridge.getCompleted().size, 0);
  assert.deepEqual(opened, []);

  receive({ type: "KATA_PROGRESS_DATA", completed_katas: ["strategy", 42] });
  receive({ type: "NAVIGATE_TO_KATA", kataId: "observer" });
  assert.deepEqual([...bridge.getCompleted()], ["strategy"]);
  assert.deepEqual(opened, ["observer"]);

  stop();
  receive({ type: "NAVIGATE_TO_KATA", kataId: "state" });
  assert.deepEqual(opened, ["observer"]);
});

test("reports a completion once and shows it straight away", async () => {
  const { bridge, sent } = await load(query());
  let updates = 0;
  bridge.subscribeCompleted(() => updates++);
  bridge.reportCompleted("strategy");
  bridge.reportCompleted("strategy");
  assert.deepEqual(sent, [[{ type: "KATA_COMPLETED", kataId: "strategy", pathId: "p1" }, SE]]);
  assert.deepEqual([...bridge.getCompleted()], ["strategy"]);
  assert.equal(updates, 1);
});
