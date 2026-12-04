import type { ComponentPropsWithoutRef, Ref } from "react";
import type { KitIcon } from "../Button/lucideName";

/** What the agent did to a file. Shown as M, A or D in the status column, read as the word. */
export type FileExplorerStatus = "modified" | "added" | "deleted";

/** One file or folder. A node with `children` (even []) is a folder; omit `children` on a file. */
export interface FileExplorerNode {
  name: string;
  children?: FileExplorerNode[];
  /** Set on files the agent touched. Folders work out their own dot from their files. */
  status?: FileExplorerStatus;
}

type FileExplorerOwnedKeys = "children" | "title";

/**
 * `ref`, `className` and other native attributes land on the root article (the kit Card).
 * Paths are folder names joined with "/", e.g. "src/app/page.tsx".
 */
export interface FileExplorerProps extends Omit<ComponentPropsWithoutRef<"article">, FileExplorerOwnedKeys> {
  tree: FileExplorerNode[];
  /** Card heading and tree name. Default KitLabels files ("Files"). */
  title?: string;
  /** Controlled open folder paths (the ones the person opened; the filter opens more on top). */
  open?: string[];
  defaultOpen?: string[];
  /** (open: string[]) => void with the folder paths the person opened or closed. */
  onOpenChange?: (open: string[]) => void;
  /** Controlled selected file path. */
  selected?: string;
  defaultSelected?: string;
  /** (path: string) => void when a file is clicked or picked with Enter or Space. */
  onSelectedChange?: (path: string) => void;
  /** Controlled Only changed toggle: hides every file the agent did not touch. */
  onlyChanged?: boolean;
  defaultOnlyChanged?: boolean;
  onOnlyChangedChange?: (onlyChanged: boolean) => void;
  /** Controlled filter text: keeps matching names and the folders that lead to them. */
  filter?: string;
  defaultFilter?: string;
  onFilterChange?: (filter: string) => void;
  /** (name) => icon for a file. Return undefined to keep the icon picked from the extension. */
  fileIcon?: (name: string) => KitIcon | undefined;
  ref?: Ref<HTMLElement>;
}
