import { Link } from "react-router";
import { Card, CardHeader, CardTitle, CardContent } from "@algorisys/zen-ui-react";
import type { LevelNode } from "../api/types";

export function Home({ curriculum }: { curriculum: LevelNode[] }) {
  const total = curriculum.reduce(
    (n, lvl) => n + lvl.modules.reduce((m, mod) => m + mod.chapters.length, 0),
    0,
  );
  const first = curriculum[0]?.modules[0]?.chapters[0];

  return (
    <div className="content">
      <h1>System Design — Foundations</h1>
      <p>
        A breadth-first, highly interactive path through the building blocks of
        system design — {total} chapters. Each chapter ends with something to
        <em> do</em>, not just read.
      </p>
      {first && (
        <p>
          <Link to={`/learn/${first.slug}`}>Start with “{first.title}” →</Link>
        </p>
      )}
      <div style={{ display: "grid", gap: "1rem", marginTop: "1.5rem" }}>
        {curriculum.map((lvl) =>
          lvl.modules.map((mod) => (
            <Card key={mod.module}>
              <CardHeader>
                <CardTitle>{mod.module.replace(/-/g, " ")}</CardTitle>
              </CardHeader>
              <CardContent>{mod.chapters.length} chapters</CardContent>
            </Card>
          )),
        )}
      </div>
    </div>
  );
}
