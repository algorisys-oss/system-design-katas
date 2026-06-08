import type { ComponentType } from "react";
import { Layers } from "./layers";
import { Ladder } from "./ladder";
import { Flow } from "./flow";
import { Sequence } from "./sequence";

// Registry mapping a fenced-block language to a diagram component. All diagrams
// are custom themed SVG/React (no Mermaid / external libs) — see plan.md §12.4.
// Add new diagram types here as chapters need them: ring…
export const DIAGRAMS: Record<string, ComponentType<any>> = {
  layers: Layers,
  ladder: Ladder,
  flow: Flow,
  sequence: Sequence,
};

export function isDiagram(lang: string | undefined): boolean {
  return !!lang && lang in DIAGRAMS;
}
