import type { Chapter, LevelNode } from "./types";

const BASE = "/api";

export async function fetchCurriculum(): Promise<LevelNode[]> {
  const res = await fetch(`${BASE}/curriculum`);
  if (!res.ok) throw new Error(`curriculum: ${res.status}`);
  return res.json();
}

export async function fetchChapter(slug: string): Promise<Chapter> {
  const res = await fetch(`${BASE}/chapters/${slug}`);
  if (!res.ok) throw new Error(`chapter ${slug}: ${res.status}`);
  return res.json();
}
