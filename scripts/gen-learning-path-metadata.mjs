#!/usr/bin/env node
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const CONTENT = resolve(ROOT, "content");
const USE_CASES_DIR = resolve(ROOT, "use-cases");
const PUBLIC_DIR = resolve(ROOT, "frontend/public");

const LEVEL_DIRS = ["00-foundations", "01-intermediate", "02-advanced"];

function parseFrontmatter(raw, file) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) throw new Error(`${file}: missing frontmatter`);
  const body = raw.slice(m[0].length);
  const fm = {};
  for (const line of m[1].split("\n")) {
    const mm = line.match(/^([a-zA-Z_]+):\s*(.*)$/);
    if (!mm) continue;
    const [, key, rawVal] = mm;
    let val = rawVal.trim();
    if (val.startsWith("[") && val.endsWith("]")) {
      val = val
        .slice(1, -1)
        .split(",")
        .map((s) => s.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    } else {
      val = val.replace(/^["']|["']$/g, "");
    }
    fm[key] = val;
  }
  return { fm, body };
}

function getSlug(file, dir) {
  const raw = readFileSync(join(dir, file), "utf8");
  const { fm } = parseFrontmatter(raw, file);
  return fm.slug;
}

try {
  const foundationsSlugs = readdirSync(join(CONTENT, "00-foundations"))
    .filter(f => f.endsWith(".md") && f.toLowerCase() !== "readme.md")
    .map(f => getSlug(f, join(CONTENT, "00-foundations")));

  const intermediateSlugs = readdirSync(join(CONTENT, "01-intermediate"))
    .filter(f => f.endsWith(".md") && f.toLowerCase() !== "readme.md")
    .map(f => getSlug(f, join(CONTENT, "01-intermediate")));

  const advancedSlugs = readdirSync(join(CONTENT, "02-advanced"))
    .filter(f => f.endsWith(".md") && f.toLowerCase() !== "readme.md")
    .map(f => getSlug(f, join(CONTENT, "02-advanced")));

  const useCaseSlugs = readdirSync(USE_CASES_DIR)
    .filter(f => f.endsWith(".md") && !["readme.md", "catalog.md"].includes(f.toLowerCase()))
    .map(f => getSlug(f, USE_CASES_DIR));

  const metadata = {
    name: "System Design Path",
    description: "Curated learning roadmap to master System Design concepts from Foundations to Advanced Distributed Systems and real-world Use Cases.",
    role: "system-design",
    tech_stack: [
      "System Design",
      "Distributed Systems",
      "Architecture"
    ],
    kata_app_url: "http://localhost:5173",
    is_active: true,
    phases: [
      {
        id: "phase-foundations",
        name: "Phase 1: Foundations",
        description: "Master foundational concepts: hardware basics, networking, databases, API gateways, and CAP theorem.",
        kata_ids: foundationsSlugs,
        passing_score: 60,
        order: 1
      },
      {
        id: "phase-intermediate",
        name: "Phase 2: Intermediate Distributed Systems",
        description: "Learn microservices, database replication, sharding, caching patterns, and message queues.",
        kata_ids: intermediateSlugs,
        passing_score: 60,
        order: 2
      },
      {
        id: "phase-advanced",
        name: "Phase 3: Advanced Distributed Systems",
        description: "Master consensus protocols, transactions, saga pattern, LSM trees, and zero-downtime migrations.",
        kata_ids: advancedSlugs,
        passing_score: 60,
        order: 3
      },
      {
        id: "phase-use-cases",
        name: "Phase 4: Real-world System Design Use Cases",
        description: "Practice designing actual systems: rate limiters, unique ID generators, video streaming, and proximity services.",
        kata_ids: useCaseSlugs,
        passing_score: 60,
        order: 4
      }
    ]
  };

  mkdirSync(PUBLIC_DIR, { recursive: true });
  writeFileSync(
    join(PUBLIC_DIR, "learning-path-metadata.json"),
    JSON.stringify(metadata, null, 2)
  );
  console.log("✓ Successfully generated learning-path-metadata.json inside frontend/public/");
} catch (e) {
  console.error("Failed to generate learning path metadata:", e);
  process.exit(1);
}
