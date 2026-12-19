import index from "agentic-ds-kit/contracts/index.json";

/**
 * The landing page's numbers, counted from the kit's contracts/index.json when the page builds.
 * Never hard-code them: the catalog changes and the page has to match it.
 */

type Entry = { id: string; group: string; level?: string; kind?: string; status?: string };

export type HomeCounts = {
  atoms: number;
  molecules: number;
  organisms: number;
  blocks: number;
  patterns: number;
  screens: number;
  tokens: number;
  /** Atoms, molecules and organisms: the parts you import one by one. */
  components: number;
};

export function countEntries(entries: Entry[]): HomeCounts {
  const live = entries.filter((entry) => entry.status !== "deprecated");
  const level = (name: string) => live.filter((entry) => entry.group === "component" && entry.level === name).length;
  const atoms = level("atom");
  const molecules = level("molecule");
  const organisms = level("organism");
  return {
    atoms,
    molecules,
    organisms,
    blocks: level("block"),
    patterns: live.filter((entry) => entry.group === "pattern").length,
    screens: live.filter((entry) => entry.group === "screen").length,
    tokens: live.filter((entry) => entry.group === "foundation").length,
    components: atoms + molecules + organisms,
  };
}

export const HOME_COUNTS: HomeCounts = countEntries(index as Entry[]);
