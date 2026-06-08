import { NavLink } from "react-router";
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

export function Sidebar({ curriculum }: { curriculum: LevelNode[] }) {
  const completed = useAppStore((s) => s.completed);

  return (
    <nav className="sidebar">
      <h2>
        <NavLink to="/">System Design — Foundations</NavLink>
      </h2>
      {curriculum.map((level) =>
        level.modules.map((mod) => (
          <div key={`${level.level}/${mod.module}`}>
            <div className="module-title">
              {MODULE_LABELS[mod.module] ?? mod.module}
            </div>
            {mod.chapters.map((ch) => (
              <NavLink
                key={ch.slug}
                to={`/learn/${ch.slug}`}
                className={({ isActive }) =>
                  `chapter-link${isActive ? " active" : ""}`
                }
              >
                <span className="done">{completed[ch.slug] ? "✓" : "•"}</span>
                <span>{ch.title}</span>
              </NavLink>
            ))}
          </div>
        )),
      )}
    </nav>
  );
}
