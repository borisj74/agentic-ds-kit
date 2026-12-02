import type { ComponentPropsWithoutRef, Ref } from "react";

export interface AppNavLeaf {
  href: string;
  label: string;
  active?: boolean;
}

/** A nav link, optionally with one nested subgroup of leaves. */
export interface AppNavItem extends AppNavLeaf {
  items?: AppNavLeaf[];
}

export interface AppNavGroup {
  label: string;
  defaultOpen?: boolean;
  items: AppNavItem[];
}

/** Native nav attributes the kit sets itself (or replaces with its own prop). */
type AppNavOwnedKeys = "children" | "title";

/** `ref`, `className` and other native attributes go to the `<nav>`. `aria-label` defaults to "Application". */
export interface AppNavProps extends Omit<ComponentPropsWithoutRef<"nav">, AppNavOwnedKeys> {
  title?: string;
  /** Flat list for simple shells (e.g. list-detail). Ignored when `groups` is provided. */
  items?: AppNavItem[];
  /** Grouped catalog nav for docs/playground shells. Takes precedence over `items`. */
  groups?: AppNavGroup[];
  /**
   * Controlled open groups, by label. Any number can be open at once. When set, the nav never
   * opens or closes a group itself; pair it with `onOpenGroupsChange`. Leave it out to keep the
   * accordion (one group open, the one with the active page).
   */
  openGroups?: string[];
  /** Called with the next open labels, in nav order, when a group header is pressed. Used with `openGroups`. */
  onOpenGroupsChange?: (openGroups: string[]) => void;
  ref?: Ref<HTMLElement>;
}
