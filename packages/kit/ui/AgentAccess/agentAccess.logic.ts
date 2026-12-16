import type { AgentAccessField, AgentAccessScope, AgentAccessSystem, AgentAccessText } from "./AgentAccess.types";

export const SCOPES: { value: AgentAccessScope; label: string }[] = [
  { value: "read", label: "Read" },
  { value: "draft", label: "Draft" },
  { value: "act", label: "Act" },
];

export function scopeLabel(scope: AgentAccessScope): string {
  return SCOPES.find((item) => item.value === scope)?.label ?? scope;
}

/** Two letters for a tile: the given initials, else the first letters of the first two words, else the first two letters. */
export function initialsOf(name: string, initials?: string): string {
  if (initials) return initials.slice(0, 2);
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  const word = words[0] ?? "";
  return word.slice(0, 1).toUpperCase() + word.slice(1, 2).toLowerCase();
}

/** The fields in a system's rules. */
export function fieldsOf(system: AgentAccessSystem): AgentAccessField[] {
  return (system.rules ?? []).flat().filter((part): part is AgentAccessField => typeof part !== "string");
}

/** Fields marked changed in one system. */
export function changedCount(system: AgentAccessSystem): number {
  return fieldsOf(system).filter((field) => field.changed).length;
}

/** Fields marked changed across all systems. */
export function totalChanged(systems: AgentAccessSystem[]): number {
  return systems.reduce((sum, system) => sum + changedCount(system), 0);
}

/** "1 unsaved change" / "2 unsaved changes". */
export function unsavedLine(count: number): string {
  return count === 1 ? "1 unsaved change" : `${count} unsaved changes`;
}

/** Systems whose name or account contains the query, case ignored. */
export function filterSystems(systems: AgentAccessSystem[], query: string): AgentAccessSystem[] {
  const q = query.trim().toLowerCase();
  if (!q) return systems;
  return systems.filter((system) => `${system.name} ${system.account ?? ""}`.toLowerCase().includes(q));
}

/** Plain string of a text, for accessible names. */
export function plainText(text: AgentAccessText): string {
  return typeof text === "string" ? text : text.map((part) => (typeof part === "string" ? part : part.mono)).join("");
}
