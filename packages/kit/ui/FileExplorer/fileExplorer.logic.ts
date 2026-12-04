import { File, FileCode, FileImage, FileJson, FileText } from "lucide-react";
import type { KitIcon } from "../Button/lucideName";
import type { TreeViewItem } from "../TreeView/TreeView.types";
import type { FileExplorerNode, FileExplorerStatus } from "./FileExplorer.types";

export const STATUS_LETTER: Record<FileExplorerStatus, string> = { modified: "M", added: "A", deleted: "D" };

const CODE = new Set(["ts", "tsx", "js", "jsx", "mjs", "cjs", "css", "scss", "html", "vue", "svelte", "py", "rb", "go", "rs", "java", "kt", "swift", "c", "h", "cpp", "sh", "sql"]);
const DATA = new Set(["json", "yaml", "yml", "toml", "lock"]);
const TEXT = new Set(["md", "mdx", "txt", "rst"]);
const IMAGE = new Set(["png", "jpg", "jpeg", "gif", "svg", "webp", "ico", "avif"]);

/** A Lucide file icon picked from the extension: code, data, text, image, or a plain file. */
export function fileIconFor(name: string): KitIcon {
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
  if (CODE.has(ext)) return FileCode;
  if (DATA.has(ext)) return FileJson;
  if (TEXT.has(ext)) return FileText;
  if (IMAGE.has(ext)) return FileImage;
  return File;
}

export function joinPath(parent: string, name: string): string {
  return parent ? `${parent}/${name}` : name;
}

export interface TreeIndex {
  /** Status of each touched file, by path. */
  status: Map<string, FileExplorerStatus>;
  /** Folders that hold a touched file somewhere below. */
  dirty: Set<string>;
  /** Every folder path. */
  folders: Set<string>;
  /** How many files the agent touched. */
  changed: number;
}

/** Statuses by path, the folders that contain changes, and the changed-file count. */
export function indexTree(tree: FileExplorerNode[]): TreeIndex {
  const index: TreeIndex = { status: new Map(), dirty: new Set(), folders: new Set(), changed: 0 };
  const visit = (nodes: FileExplorerNode[], parent: string, ancestors: string[]) => {
    for (const node of nodes) {
      const path = joinPath(parent, node.name);
      if (node.children) {
        index.folders.add(path);
        visit(node.children, path, [...ancestors, path]);
      } else if (node.status) {
        index.status.set(path, node.status);
        index.changed += 1;
        for (const folder of ancestors) index.dirty.add(folder);
      }
    }
  };
  visit(tree, "", []);
  return index;
}

export interface ShownTree {
  items: TreeViewItem[];
  /** Folders the filter or Only changed opens so their files show. */
  opened: Set<string>;
  /** Files left after the filter and Only changed. */
  files: number;
}

/**
 * The tree after the filter (case-insensitive name match; a matching folder keeps what's inside) and
 * Only changed (files with a status, and the folders that lead to them). Folders that lead to a kept
 * file open. Ids are paths.
 */
export function shownTree(
  tree: FileExplorerNode[],
  filter: string,
  onlyChanged: boolean,
  iconFor: (name: string) => KitIcon,
): ShownTree {
  const query = filter.trim().toLowerCase();
  const opened = new Set<string>();
  let files = 0;
  // `lead` says a kept node below matched by its own name (or, with no filter, that Only changed kept
  // a file below), so this folder opens. A folder kept only because its parent matched stays closed.
  const visit = (
    nodes: FileExplorerNode[],
    parent: string,
    inherited: boolean,
  ): { items: TreeViewItem[]; lead: boolean } => {
    const out: TreeViewItem[] = [];
    let lead = false;
    for (const node of nodes) {
      const path = joinPath(parent, node.name);
      const own = query !== "" && node.name.toLowerCase().includes(query);
      const hit = inherited || own;
      if (node.children) {
        const below = visit(node.children, path, hit);
        const keep = below.items.length > 0 || (!onlyChanged && (query === "" || hit));
        if (!keep) continue;
        const opens = query !== "" ? below.lead : onlyChanged && below.items.length > 0;
        if (opens) opened.add(path);
        if (own || opens) lead = true;
        out.push({ id: path, label: node.name, children: below.items });
      } else {
        if (onlyChanged && !node.status) continue;
        if (query !== "" && !hit) continue;
        files += 1;
        if (own || query === "") lead = true;
        out.push({ id: path, label: node.name, icon: iconFor(node.name) });
      }
    }
    return { items: out, lead };
  };
  const { items } = visit(tree, "", false);
  return { items, opened, files };
}
