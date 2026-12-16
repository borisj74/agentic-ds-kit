import { BLOCK_DOCS } from "./blocks";
import { contractIntent } from "./component-contract";
import { contractFor } from "./component-guidance";
import { PATTERN_CONTRACTS } from "./pattern-contracts";
import { PATTERN_BLURBS } from "./pattern-screens";
import { PATTERN_ITEMS, componentLabel, componentNavLinks } from "./playground-nav";
import { SCREEN_DOCS } from "./screens";

export type RelatedKind = "component" | "block" | "screen" | "pattern";

export interface RelatedLink {
  /** `kind:id`, unique across the site. */
  key: string;
  kind: RelatedKind;
  name: string;
  /** Component, Block, Screen or Pattern. */
  typeLabel: string;
  description: string;
  href: string;
}

interface Piece extends RelatedLink {
  /** Contract id (components, blocks), docs slug (screens, patterns). */
  id: string;
  level: string | null;
  /** Kit pieces it is built from: contract `contains` / `composes`, as contract ids. */
  parts: string[];
  /** The contract's doNotUseWhen lines: where it names what to use instead. */
  avoid: string[];
}

/** At most this many cards. */
export const RELATED_LIMIT = 4;
/** A piece used in more places than this is a general part: listing where it is used would be noise. */
const USED_IN_LIMIT = 6;

const TYPE_LABEL: Record<RelatedKind, string> = {
  component: "Component",
  block: "Block",
  screen: "Screen",
  pattern: "Pattern",
};

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

/** The first sentence: the card's one line. */
function firstSentence(text: string): string {
  return text.trim().split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/)[0] ?? "";
}

function partsOf(contract: Record<string, unknown> | null | undefined): string[] {
  if (!contract) return [];
  return [...strings(contract.contains), ...strings(contract.composes)].map((id) => id.toLowerCase());
}

function buildPieces(): Piece[] {
  const components: Piece[] = componentNavLinks().map(({ id, href }) => {
    const contract = contractFor(id);
    return {
      key: `component:${id}`,
      kind: "component",
      id,
      name: componentLabel(id),
      typeLabel: TYPE_LABEL.component,
      description: firstSentence(contractIntent(id)),
      href,
      level: typeof contract?.level === "string" ? contract.level : null,
      parts: partsOf(contract),
      avoid: strings(contract?.doNotUseWhen),
    };
  });
  const blocks: Piece[] = BLOCK_DOCS.map((doc) => ({
    key: `block:${doc.contract.id}`,
    kind: "block",
    id: doc.contract.id,
    name: doc.label,
    typeLabel: TYPE_LABEL.block,
    description: firstSentence(doc.lead),
    href: `/blocks/${doc.slug}`,
    level: "block",
    parts: partsOf(doc.contract as unknown as Record<string, unknown>),
    avoid: strings(doc.contract.doNotUseWhen),
  }));
  const screens: Piece[] = SCREEN_DOCS.map((doc) => ({
    key: `screen:${doc.slug}`,
    kind: "screen",
    id: doc.slug,
    name: doc.label,
    typeLabel: TYPE_LABEL.screen,
    description: firstSentence(doc.lead),
    href: `/screens/${doc.slug}`,
    level: "screen",
    parts: partsOf(doc.contract as unknown as Record<string, unknown>),
    avoid: strings(doc.contract.doNotUseWhen),
  }));
  const patterns: Piece[] = PATTERN_ITEMS.map((item) => {
    const contract = item.slug === "layouts" ? undefined : PATTERN_CONTRACTS[item.slug];
    return {
      key: `pattern:${item.slug}`,
      kind: "pattern",
      id: item.slug,
      name: item.label,
      typeLabel: TYPE_LABEL.pattern,
      description: firstSentence(PATTERN_BLURBS[item.slug]),
      href: `/patterns/${item.slug}`,
      level: "pattern",
      parts: partsOf(contract as unknown as Record<string, unknown> | undefined),
      avoid: strings(contract?.doNotUseWhen),
    };
  });
  return [...components, ...blocks, ...screens, ...patterns];
}

let cache: { pieces: Piece[]; byKey: Map<string, Piece>; byName: Map<string, Piece>; byPart: Map<string, Piece> } | null =
  null;

function index() {
  if (cache) return cache;
  const pieces = buildPieces();
  const byKey = new Map(pieces.map((piece) => [piece.key, piece]));
  // Contract ids and export names, lowercased, so "use RunDetail" or "— Select" finds the piece.
  const byName = new Map<string, Piece>();
  const byPart = new Map<string, Piece>();
  for (const piece of pieces) {
    if (piece.kind === "component" || piece.kind === "block") {
      byPart.set(piece.id, piece);
      byName.set(piece.id, piece);
      byName.set(piece.name.toLowerCase().replace(/[^a-z0-9]/g, ""), piece);
    }
  }
  for (const doc of SCREEN_DOCS) {
    const piece = byKey.get(`screen:${doc.slug}`);
    if (piece) byName.set(doc.name.toLowerCase(), piece);
  }
  cache = { pieces, byKey, byName, byPart };
  return cache;
}

/** Pieces a doNotUseWhen line points to instead: kit names ("use Select", "— AgentOverview") and "the x pattern". */
function alternatives(piece: Piece): Piece[] {
  const { byName, byKey } = index();
  const found: Piece[] = [];
  for (const line of piece.avoid) {
    for (const [word] of line.matchAll(/\b[A-Z][A-Za-z0-9]+\b/g)) {
      const hit = byName.get(word.toLowerCase());
      if (hit) found.push(hit);
    }
    for (const match of line.matchAll(/\b([a-z0-9]+(?:-[a-z0-9]+)*) pattern\b/g)) {
      const hit = byKey.get(`pattern:${match[1]}`);
      if (hit) found.push(hit);
    }
  }
  return found;
}

/** What it is built from, leaving out atoms (Button, Badge): every larger piece has those. */
function builtFrom(piece: Piece): Piece[] {
  const { byPart } = index();
  return piece.parts.flatMap((id) => {
    const hit = byPart.get(id);
    return hit && hit.level !== "atom" ? [hit] : [];
  });
}

/** Where it is used. Skipped for atoms and for general parts used in many places. */
function usedIn(piece: Piece): Piece[] {
  if (piece.kind !== "component" && piece.kind !== "block") return [];
  if (piece.level === "atom") return [];
  const users = index().pieces.filter((other) => other.parts.includes(piece.id));
  return users.length > USED_IN_LIMIT ? [] : users;
}

/**
 * Up to four related pages for a component, block, screen or pattern page, from its contract:
 * first what to use instead (doNotUseWhen), then the larger pieces it is built from, then where it
 * is used. An empty list means the page shows no Related section.
 */
export function relatedFor(kind: RelatedKind, id: string): RelatedLink[] {
  const piece = index().byKey.get(`${kind}:${id}`);
  if (!piece) return [];
  const seen = new Set<string>([piece.key]);
  const out: RelatedLink[] = [];
  for (const candidate of [...alternatives(piece), ...builtFrom(piece), ...usedIn(piece)]) {
    if (seen.has(candidate.key)) continue;
    seen.add(candidate.key);
    const { key, kind: candidateKind, name, typeLabel, description, href } = candidate;
    out.push({ key, kind: candidateKind, name, typeLabel, description, href });
    if (out.length === RELATED_LIMIT) break;
  }
  return out;
}

/** Every page Related can link to, for tests. */
export function relatedTargets(): RelatedLink[] {
  return index().pieces.map(({ key, kind, name, typeLabel, description, href }) => ({ key, kind, name, typeLabel, description, href }));
}
