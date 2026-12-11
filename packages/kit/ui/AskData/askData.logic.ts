import type { AskDataRow } from "./AskData.types";

/** A run of method text: plain, or inline code (written in `backticks`). */
export interface TextRun {
  text: string;
  code: boolean;
}

/** Splits text on `backticks` into plain and code runs. An unmatched backtick stays plain text. */
export function splitCode(text: string): TextRun[] {
  const runs: TextRun[] = [];
  const parts = text.split("`");
  // An even count of parts means one backtick has no partner: keep the last one as text.
  const closed = parts.length % 2 === 1 ? parts.length : parts.length - 1;
  for (let index = 0; index < parts.length; index += 1) {
    const isCode = index % 2 === 1 && index < closed;
    const value = index >= closed ? "`" + parts[index] : parts[index];
    if (value) runs.push({ text: value, code: isCode });
  }
  return runs;
}

/** Sum of the row values, rounded to cents so float noise never fails the check. */
export function sumRows(rows: AskDataRow[]): number {
  return Math.round(rows.reduce((sum, row) => sum + row.value, 0) * 100) / 100;
}

/** True when the rows add up to the total (to the cent). */
export function rowsMatchTotal(rows: AskDataRow[], total: number): boolean {
  return Math.abs(sumRows(rows) - total) < 0.005;
}
