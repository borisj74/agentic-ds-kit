/** A row on screen: a live source, or one that left `sources` and is folding away in its old place. */
export interface SourceRow<T extends { id: string }> {
  id: string;
  source: T;
  leaving: boolean;
}

/**
 * The rows to render after `sources` changes. Live sources keep the new order. A source that left
 * stays as a leaving row right after the live row it followed before (or first, when it led), so it
 * folds where it was even if other rows were added, removed or reordered in the same update. A
 * leaving id that comes back is live again.
 */
export function reconcileRows<T extends { id: string }>(previous: readonly SourceRow<T>[], next: readonly T[]): SourceRow<T>[] {
  const nextIds = new Set(next.map((source) => source.id));
  const anchored = new Map<string | null, SourceRow<T>[]>();
  let anchor: string | null = null;
  for (const row of previous) {
    if (nextIds.has(row.id)) {
      anchor = row.id;
      continue;
    }
    const list = anchored.get(anchor) ?? [];
    list.push(row.leaving ? row : { ...row, leaving: true });
    anchored.set(anchor, list);
  }
  const rows: SourceRow<T>[] = [...(anchored.get(null) ?? [])];
  for (const source of next) {
    rows.push({ id: source.id, source, leaving: false });
    const after = anchored.get(source.id);
    if (after) rows.push(...after);
  }
  return rows;
}

/** The live row to focus after `removedId` folds: the next live row, else none (focus goes to Add). */
export function focusAfterRemove<T extends { id: string }>(rows: readonly SourceRow<T>[], removedId: string): string | null {
  const at = rows.findIndex((row) => row.id === removedId);
  if (at === -1) return null;
  for (let i = at + 1; i < rows.length; i += 1) if (!rows[i].leaving) return rows[i].id;
  return null;
}

/**
 * A website address from what the person typed: trimmed, https:// added when there is no scheme.
 * Null when it does not parse as http(s) with a dotted host. The check is basic on purpose.
 */
export function normalizeUrl(input: string): string | null {
  const text = input.trim();
  if (!text || /\s/.test(text)) return null;
  const withScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname;
  if (!host.includes(".") || host.startsWith(".") || host.endsWith(".")) return null;
  return url.href;
}

/** The address as a short name and for duplicate checks: no scheme, no www., no trailing slash. */
export function siteKey(address: string): string {
  return address
    .trim()
    .toLowerCase()
    .replace(/^[a-z][a-z\d+.-]*:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
}

/** Bytes as B / KB / MB, matching FileUpload. */
export function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
