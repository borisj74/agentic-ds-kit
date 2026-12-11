import type { InvoiceLine } from "../InvoiceDocument/InvoiceDocument.types";

/**
 * How many lines the markup changes. A removed line and the added line that replaces it are one
 * change, so this is the larger of the removed and added counts.
 */
export function changedLineCount(lines: InvoiceLine[]): number {
  let removed = 0;
  let added = 0;
  for (const line of lines) {
    if (line.change === "removed") removed += 1;
    else if (line.change === "added") added += 1;
  }
  return Math.max(removed, added);
}

/** "Credit note drafter marked up INV-2026-0117 · 1 line changed · 10:42". */
export function markupLine(agent: string, number: string, lines: InvoiceLine[], time?: string): string {
  const count = changedLineCount(lines);
  const parts = [`${agent} marked up ${number}`];
  if (count > 0) parts.push(`${count} ${count === 1 ? "line" : "lines"} changed`);
  if (time) parts.push(time);
  return parts.join(" · ");
}
