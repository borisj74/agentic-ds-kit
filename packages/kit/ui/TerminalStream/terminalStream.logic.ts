import type { TerminalCommand } from "./TerminalStream.types";

/** Lines a folded output renders: only the newest ones, so a long log stays light until Show all. */
export const FOLDED_RENDER_CAP = 200;

/** Whether output with this many lines folds. */
export function folds(lineCount: number, foldAfter: number): boolean {
  return foldAfter > 0 && lineCount > foldAfter;
}

/** The slice of lines to render: all when open (or short), else the newest FOLDED_RENDER_CAP. */
export function visibleLines(lines: readonly string[], open: boolean): { start: number; lines: readonly string[] } {
  if (open || lines.length <= FOLDED_RENDER_CAP) return { start: 0, lines };
  const start = lines.length - FOLDED_RENDER_CAP;
  return { start, lines: lines.slice(start) };
}

/** Whole output as one string for the clipboard. */
export function outputText(command: TerminalCommand): string {
  return (command.output ?? []).join("\n");
}

/** Live elapsed time, same shape as the kit's other run timers ("12.3s"). */
export function elapsed(now: number, startedAt: number): string {
  return `${(Math.max(0, now - startedAt) / 1000).toFixed(1)}s`;
}

/**
 * A scroll box counts as at its foot within `slack` px (at least 2, for sub-pixel rounding). Pass about one
 * line height: a line can land while a wheel scroll to the foot is still gliding, and that scroll should
 * still follow.
 */
export function atFoot(el: { scrollHeight: number; scrollTop: number; clientHeight: number }, slack = 2): boolean {
  return el.scrollHeight - el.scrollTop - el.clientHeight <= Math.max(2, slack);
}

/** maxHeight prop to CSS: numbers are px. */
export function cssLength(value: string | number | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}
