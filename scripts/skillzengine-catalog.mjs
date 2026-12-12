// SkillzEngine integration files, built from the same curriculum and labels the app
// uses, so they can't drift from it. gen-static-api.mjs writes them to the site root:
//   kata-catalog.json             every chapter, for SkillzEngine's sidebar and admin picker
//   learning-path-metadata.json   a ready-made path (Admin > Manage Paths > Autofill)
// The contract is in meta/skillzengine-embedded-mode.md.

/** Where the site is hosted. KATA_APP_URL overrides it, e.g. for a local preview. */
export const HOSTED_URL = "https://algorisys-oss.github.io/system-design-katas/";

/** Modules in curriculum order, numbered across levels, with display names. */
function sections(curriculum, labels) {
  return curriculum
    .flatMap(({ level, modules }) =>
      modules.map(({ module, chapters }) => ({
        level,
        levelName: labels.levels[level] ?? level,
        module,
        name: labels.modules[module] ?? module,
        chapters,
      })),
    )
    .map((section, i) => ({ ...section, number: i + 1 }));
}

export function buildKataCatalog(curriculum, labels) {
  return {
    version: 1,
    app: "system-design-katas",
    // A static site: progress goes through postMessage only, so SkillzEngine should
    // not put the learner's token in the iframe URL.
    capabilities: { needs_token: false },
    tracks: curriculum.map(({ level }) => ({
      key: level,
      name: labels.levels[level] ?? level,
      prefix: "/learn",
    })),
    katas: sections(curriculum, labels).flatMap((s) =>
      s.chapters.map((c) => ({
        id: c.slug,
        title: c.title,
        track: s.level,
        track_name: s.levelName,
        section: `${s.number}. ${s.name}`,
        path: `/learn/${c.slug}`,
        description: c.concepts.join(", "),
      })),
    ),
  };
}

/** One phase per module. Admins can trim or merge phases after autofilling the form. */
export function buildLearningPathMetadata(curriculum, labels, kataAppUrl = HOSTED_URL) {
  return {
    name: "System Design Path",
    description:
      "System design through concrete use cases: computing, networking, storage and API foundations, then replication, caching, messaging and reliability, then consensus and global scale, with end-to-end design walkthroughs.",
    role: "software-engineer",
    tech_stack: ["System Design", "Distributed Systems", "Software Architecture"],
    kata_app_url: kataAppUrl,
    is_active: true,
    phases: sections(curriculum, labels).map((s) => ({
      id: `system-design-phase-${s.number}-${s.module}`,
      name: `Phase ${s.number}: ${s.name} (${s.levelName})`,
      description: `${s.chapters.length} chapters, from "${s.chapters[0].title}" to "${s.chapters.at(-1).title}".`,
      kata_ids: s.chapters.map((c) => c.slug),
      passing_score: 60,
      order: s.number,
    })),
  };
}
