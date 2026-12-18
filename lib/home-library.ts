import { readFileSync } from "node:fs";
import { join } from "node:path";
import { blockDoc } from "@/lib/blocks";
import { screenDoc } from "@/lib/screens";
import { PATTERN_ITEMS } from "@/lib/playground-nav";
import { PATTERN_ADD, PATTERN_BLURBS, PATTERN_VIEWS, type ScreenSlug } from "@/lib/pattern-screens";

/**
 * The landing page's library section: a few of each kind, read from the docs' own data so names,
 * lines and add commands match the docs pages. Built on the server; the cards render the frames.
 */

/** One card: its docs page, its preview frame (no mode; the page adds it) and, for a pattern, its add command. */
export type LibraryCard = {
  id: string;
  title: string;
  description: string;
  href: string;
  frame: string;
  copy?: string;
  /** "New" when the latest release in CHANGELOG.md added it. */
  tag?: string;
};

/**
 * The parts the latest release added, lower-cased: each `### Added` bullet of the newest
 * `## [x.y.z]` section that opens "**Name.** A new …" or "**Name block…". Unreleased is skipped,
 * so a card says New only once the part has shipped.
 */
export function newInLatestRelease(changelog: string): Set<string> {
  const names = new Set<string>();
  const start = changelog.search(/^## \[\d/m);
  if (start < 0) return names;
  const rest = changelog.slice(start + 3);
  const next = rest.search(/^## \[/m);
  const release = next < 0 ? rest : rest.slice(0, next);
  const added = release.match(/^### Added\n([\s\S]*?)(?=^### |(?![\s\S]))/m)?.[1] ?? "";
  for (const line of added.split("\n")) {
    const match = line.match(/^- \*\*([A-Z][A-Za-z0-9]+)(?:\.\*\* A new\b| block\b)/);
    if (match) names.add(match[1].toLowerCase());
  }
  return names;
}

const NEW = newInLatestRelease(readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8"));
const newTag = (name: string | undefined) => (name && NEW.has(name.toLowerCase()) ? "New" : undefined);
/** A screen's component name, from its contract's import line. */
const importName = (line: unknown) => (typeof line === "string" ? line.match(/\{\s*(\w+)\s*\}/)?.[1] : undefined);

const BLOCKS = ["kpi-board", "agent-overview", "activity-feed", "agent-spend", "plan-review", "usage-billing"];
const SCREENS = [
  "agent-chat-workspace",
  "agents-list",
  "review-queue",
  "billing-ops-command-center",
  "incident-timeline",
  "settings-preferences",
];
const PATTERNS: ScreenSlug[] = ["dashboard", "integrations", "team-members", "onboarding", "assistant-start", "agent-permissions"];

function present<T>(value: T | null | undefined): value is T {
  return value != null;
}

export const LIBRARY_BLOCKS: LibraryCard[] = BLOCKS.map((slug) => {
  const doc = blockDoc(slug);
  return doc
    ? { id: slug, title: doc.label, description: doc.contract.summary, href: `/blocks/${slug}`, frame: `/frame/blocks/${slug}`, tag: newTag(doc.contract.id) }
    : null;
}).filter(present);

export const LIBRARY_SCREENS: LibraryCard[] = SCREENS.map((slug) => {
  const doc = screenDoc(slug);
  return doc
    ? {
        id: slug,
        title: doc.label,
        description: doc.contract.summary,
        href: `/screens/${slug}`,
        frame: `/frame/screens/${slug}`,
        tag: newTag(importName((doc.contract as { import?: unknown }).import)),
      }
    : null;
}).filter(present);

export const LIBRARY_PATTERNS: LibraryCard[] = PATTERNS.map((slug) => ({
  id: slug,
  title: PATTERN_ITEMS.find((item) => item.slug === slug)?.label ?? slug,
  description: PATTERN_BLURBS[slug],
  href: `/patterns/${slug}`,
  frame: `/frame/patterns/${slug}?view=${encodeURIComponent(PATTERN_VIEWS[slug][0].id)}`,
  copy: PATTERN_ADD[slug],
}));
