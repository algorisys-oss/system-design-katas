// SkillzEngine embedded mode: the postMessage bridge.
//
// SkillzEngine loads this app in an iframe as
//   <kata_app_url>?se_api=<SkillzEngine origin>&se_path=<path id>&se_kata=<kata id>
// The app then hides its own navigation, opens the kata, and talks to the parent page:
//
//   app -> SkillzEngine   GET_KATA_PROGRESS { pathId }
//                         KATA_OPENED       { kataId | null, pathId }
//                         KATA_COMPLETED    { kataId, pathId }
//   SkillzEngine -> app   KATA_PROGRESS_DATA { completed_katas }
//                         NAVIGATE_TO_KATA   { kataId }
//
// Messages go only to the se_api origin, and are accepted only from that origin and
// from window.parent. Opened directly, none of this runs and the site is unchanged.
//
// No app or framework imports here: the same file works in any kata app (only
// STORAGE_KEY differs) and runs under `node --test`. See meta/skillzengine-embedded-mode.md.

const STORAGE_KEY = "system-design-katas-skillzengine";

export interface EmbedContext {
  /** SkillzEngine origin: the only target and the only accepted source of messages. */
  origin: string;
  pathId: string;
}

function parseContext(api: unknown, pathId: unknown): EmbedContext | null {
  if (typeof api !== "string" || typeof pathId !== "string" || !api || !pathId) return null;
  try {
    const url = new URL(api);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return { origin: url.origin, pathId };
  } catch {
    return null;
  }
}

function readContext(): EmbedContext | null {
  if (typeof window === "undefined") return null;
  // Only inside a frame: the same link opened in a tab is the normal site.
  if (window.parent === window) return null;

  const params = new URLSearchParams(window.location.search);
  const api = params.get("se_api");
  const pathId = params.get("se_path");
  if (api && pathId) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ api, pathId }));
    } catch {
      /* storage blocked: the URL alone still works */
    }
    return parseContext(api, pathId);
  }
  // A reload after in-app navigation may have lost the query: stay embedded.
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
    return parseContext(saved?.api, saved?.pathId);
  } catch {
    return null;
  }
}

/** Decided once, before the first render, so the full site never flashes. */
export const embed: EmbedContext | null = readContext();
export const isEmbedded = embed !== null;

/** The kata SkillzEngine asked for in the URL, if any. */
export function requestedKata(): string | null {
  return new URLSearchParams(window.location.search).get("se_kata");
}

// ---- completed katas, as SkillzEngine reports them (a tiny external store) ----

// The set's identity changes only on an update, as useSyncExternalStore requires.
let completed: ReadonlySet<string> = new Set<string>();
const listeners = new Set<() => void>();

function setCompleted(next: ReadonlySet<string>): void {
  completed = next;
  for (const l of listeners) l();
}

export const getCompleted = (): ReadonlySet<string> => completed;

export function subscribeCompleted(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// ---- messages ----

function send(message: { type: string; kataId?: string | null }): void {
  if (!embed) return;
  window.parent.postMessage({ ...message, pathId: embed.pathId }, embed.origin);
}

/** A kata is showing (null: some other page). SkillzEngine may send the iframe back. */
export function reportOpened(kataId: string | null): void {
  send({ type: "KATA_OPENED", kataId });
}

/** One-way: SkillzEngine has no "un-complete". Shown at once, before it answers. */
export function reportCompleted(kataId: string): void {
  if (!embed || completed.has(kataId)) return;
  setCompleted(new Set(completed).add(kataId));
  send({ type: "KATA_COMPLETED", kataId });
}

/**
 * Listens to SkillzEngine and asks it for progress. `onNavigate` gets the kata id the
 * learner picked in SkillzEngine; the app checks that it exists. Returns a stop function.
 */
export function startBridge(onNavigate: (kataId: string) => void): () => void {
  if (!embed) return () => {};
  const { origin } = embed;
  const onMessage = (event: MessageEvent) => {
    if (event.origin !== origin || event.source !== window.parent) return;
    const data = event.data as { type?: unknown; completed_katas?: unknown; kataId?: unknown } | null;
    if (!data || typeof data !== "object") return;
    if (data.type === "KATA_PROGRESS_DATA" && Array.isArray(data.completed_katas)) {
      setCompleted(new Set(data.completed_katas.filter((id): id is string => typeof id === "string")));
    } else if (data.type === "NAVIGATE_TO_KATA" && typeof data.kataId === "string") {
      onNavigate(data.kataId);
    }
  };
  window.addEventListener("message", onMessage);
  send({ type: "GET_KATA_PROGRESS" });
  return () => window.removeEventListener("message", onMessage);
}
