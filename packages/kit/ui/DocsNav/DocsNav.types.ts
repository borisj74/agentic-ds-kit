import type { ComponentPropsWithoutRef, Ref } from "react";
import type { KitIcon } from "../Button/lucideName";

export interface DocsNavLeaf {
  href: string;
  label: string;
  active?: boolean;
}

/** A nav link, optionally with one nested subgroup of leaves. */
export interface DocsNavItem extends DocsNavLeaf {
  items?: DocsNavLeaf[];
  /** Decorative icon left of a subgroup header (only used when `items` is set). Lucide name or component; aria-hidden. */
  icon?: KitIcon;
  /** Muted count after a subgroup header label (only used when `items` is set). */
  count?: number;
}

export interface DocsNavGroup {
  label: string;
  defaultOpen?: boolean;
  /** Decorative icon left of the group label. Lucide name or component; aria-hidden. */
  icon?: KitIcon;
  items: DocsNavItem[];
}

/** A link in the optional footer. `external` opens it in a new tab with the kit Link external icon. */
export interface DocsNavFooterLink {
  href: string;
  label: string;
  external?: boolean;
}

/** Native nav attributes the kit sets itself (or replaces with its own prop). */
type DocsNavOwnedKeys = "children" | "title";

/** `ref`, `className` and other native attributes go to the `<nav>`. `aria-label` defaults to "Application". */
export interface DocsNavProps extends Omit<ComponentPropsWithoutRef<"nav">, DocsNavOwnedKeys> {
  title?: string;
  /** Flat list for simple shells (e.g. list-detail). Ignored when `groups` is provided. */
  items?: DocsNavItem[];
  /** Grouped catalog nav for docs/playground shells. Takes precedence over `items`. */
  groups?: DocsNavGroup[];
  /**
   * Controlled open groups, by label. Any number can be open at once. When set, the nav never
   * opens or closes a group itself; pair it with `onOpenGroupsChange`. Leave it out to keep the
   * accordion (one group open, the one with the active page).
   */
  openGroups?: string[];
  /** Called with the next open labels, in nav order, when a group header is pressed. Used with `openGroups`. */
  onOpenGroupsChange?: (openGroups: string[]) => void;
  /** Optional links at the bottom of the nav (repo, package, changes). Left out, nothing renders. */
  footerLinks?: DocsNavFooterLink[];
  ref?: Ref<HTMLElement>;
}

/** @deprecated Use DocsNavLeaf. */
export type AppNavLeaf = DocsNavLeaf;
/** @deprecated Use DocsNavItem. */
export type AppNavItem = DocsNavItem;
/** @deprecated Use DocsNavGroup. */
export type AppNavGroup = DocsNavGroup;
/** @deprecated Use DocsNavProps. */
export type AppNavProps = DocsNavProps;
