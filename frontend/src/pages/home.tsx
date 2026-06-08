import { Link } from "react-router";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
} from "@algorisys/zen-ui-react";
import type { LevelNode } from "../api/types";
import { useAppStore } from "../store/use-app-store";

const MODULE_LABELS: Record<string, string> = {
  "computing-fundamentals": "Computing Fundamentals",
  "networking-fundamentals": "Networking Fundamentals",
  "storage-fundamentals": "Storage Fundamentals",
  "apis-and-the-web": "APIs & the Web",
  "database-fundamentals": "Database Fundamentals",
  "caching-fundamentals": "Caching Fundamentals",
  "foundations-of-system-design": "Foundations of System Design",
};

export function Home({ curriculum }: { curriculum: LevelNode[] }) {
  const completed = useAppStore((s) => s.completed);
  const flat = useAppStore((s) => s.flatChapters);

  const total = flat.length;
  const done = flat.filter((c) => completed[c.slug]).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  // Continue where you left off: first incomplete chapter, else the first.
  const nextUp = flat.find((c) => !completed[c.slug]) ?? flat[0];
  const started = done > 0;

  return (
    <div className="content">
      <h1>System Design — Foundations</h1>
      <p>
        A breadth-first, highly interactive path through the building blocks of
        system design — <strong>{total} chapters</strong> across compute,
        networking, storage, APIs, databases, caching, and design thinking. Every
        chapter ends with something to <em>do</em>, not just read.
      </p>

      {nextUp && (
        <div className="home-cta">
          <Link to={`/learn/${nextUp.slug}`}>
            <Button color="primary" size="lg">
              {started ? "Continue" : "Start"} → {nextUp.title}
            </Button>
          </Link>
          <div className="home-progress">
            <div className="home-progress-bar">
              <span style={{ width: `${pct}%` }} />
            </div>
            <span className="home-progress-label">
              {done} / {total} complete ({pct}%)
            </span>
          </div>
        </div>
      )}

      <div className="home-modules">
        {curriculum.flatMap((lvl) =>
          lvl.modules.map((mod) => {
            const mDone = mod.chapters.filter((c) => completed[c.slug]).length;
            const first = mod.chapters[0];
            return (
              <Card key={mod.module} className="home-module-card">
                <CardHeader>
                  <CardTitle>{MODULE_LABELS[mod.module] ?? mod.module}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="home-module-meta">
                    {mDone}/{mod.chapters.length} chapters
                  </div>
                  {first && (
                    <Link to={`/learn/${first.slug}`} className="home-module-link">
                      Open module →
                    </Link>
                  )}
                </CardContent>
              </Card>
            );
          }),
        )}
      </div>
    </div>
  );
}
