import type { KitIcon } from "../Button/lucideName";
import type {
  ComponentPropsWithoutRef,
  HTMLAttributes,
  MouseEventHandler,
  ReactElement,
  ReactNode,
  Ref,
} from "react";

export type SideNavSide = "left" | "right";

export type SideNavRadius = "md" | "lg" | "none";

/** What the brand mark sits on. brand: the filled brand tile (default). none: the rail surface, for a logo in brand colour. */
export type SideNavMarkSurface = "brand" | "none";

/**
 * `single`: one column that can close to an icon rail. `rail-subnav`: a fixed icon rail plus a
 * second column (`SideNav.SubNav`) with the picked parent's rows. Inside a kit Drawer it is always `single`.
 */
export type SideNavVariant = "single" | "rail-subnav";

/** Presence word on the account avatar, as on kit Avatar. */
export type SideNavPresence = "online" | "away" | "offline";

/** One preset row (the data shape of `groups` / `items` / `footer`). The component is `SideNavItem`. */
export interface SideNavItemData {
  id: string;
  label: string;
  href?: string;
  /** In-app select. When set, the leaf is a button and href is not used. */
  onClick?: () => void;
  /** Lucide name (curated renders instantly, others load on demand) or a Lucide component. */
  icon?: KitIcon;
  active?: boolean;
  disabled?: boolean;
  /** Digits render as a kit Count (e.g. "3"); other text renders as a kit Badge (soft, neutral, sm). */
  badge?: string;
  /** One nested submenu level. */
  items?: SideNavItemData[];
}

export interface SideNavGroup {
  label: string;
  items: SideNavItemData[];
}

/**
 * Customise one row. `defaultNode` is the kit row control (link or button) with its
 * a11y attributes (`aria-current`, `aria-expanded`/`aria-controls` on disclosures).
 * Return it wrapped, beside other content, or cloned with new children — keep it in the
 * tree so the row stays accessible. Nested submenus still render below parent rows.
 */
export type SideNavRenderItem = (item: SideNavItemData, defaultNode: ReactElement) => ReactNode;

/** Native aside attributes the kit sets itself (or replaces with its own prop). */
type SideNavOwnedKeys = "children" | "title";

/** `ref`, `className` and other native attributes go to the root `<aside>`. `aria-label` defaults to `title`. */
export interface SideNavProps extends Omit<ComponentPropsWithoutRef<"aside">, SideNavOwnedKeys> {
  title: string;
  /** Brand letter; default first char of title. */
  mark?: string;
  /** Icon mark instead of the letter: a Lucide name (e.g. "Receipt"), a Lucide component, or an element. */
  markIcon?: KitIcon;
  /** What the brand mark sits on. Default brand (the filled tile; pass an onBrand logo). none: the bare logo on the rail surface (pass a logo in brand colour). Goes to SideNav.Brand. */
  markSurface?: SideNavMarkSurface;
  /** Brand header and close. Default true. Set false when AppHeader already provides brand. */
  showHeader?: boolean;
  /** Rail corners. Default md. lg matches a radius-surface-lg panel beside it (layout-shell--inset). Use none when SideNav is flush in an app shell. */
  radius?: SideNavRadius;
  /** Default single. rail-subnav: icon rail plus a sub-nav column; open, defaultOpen and the Toggle are ignored. */
  variant?: SideNavVariant;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: SideNavSide;
  groups?: SideNavGroup[];
  /** Flat list if no groups. */
  items?: SideNavItemData[];
  /** Footer rows (one or many items), or any ReactNode (e.g. an account card). */
  footer?: SideNavItemData | SideNavItemData[] | ReactNode;
  /** Account part at the very bottom, below the footer rows: `SideNavAccount` props (avatar, name, secondary line, action). */
  account?: SideNavAccountProps;
  /**
   * Slot: replaces the brand (mark + title) in the header. The Close button stays.
   * The mark is what reopens a closed rail, so with a custom header control `open` yourself.
   */
  header?: ReactNode;
  /** Slot: pinned above the scrolling groups (e.g. a workspace switcher). Hidden on the closed rail. */
  beforeGroups?: ReactNode;
  /** Slot: pinned below the scrolling groups, above the footer (e.g. a promo card). Hidden on the closed rail. */
  afterGroups?: ReactNode;
  /** Customise individual rows; see SideNavRenderItem. */
  renderItem?: SideNavRenderItem;
  ref?: Ref<HTMLElement>;
}

/* ---------- Compose parts (SideNav.Root, .Header, .Brand, .Nav, .Section, .Item, .Slot, .Footer, .Toggle) ---------- */

/** Native aside attributes the kit sets itself on `SideNav.Root`. */
type SideNavRootOwnedKeys = "data-side";

/** `SideNav.Root`: the `<aside>` and its panel. Holds open/closed state for every part inside. */
export interface SideNavRootProps extends Omit<ComponentPropsWithoutRef<"aside">, SideNavRootOwnedKeys> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: SideNavSide;
  /** Rail corners. Default md. lg matches a radius-surface-lg panel beside it (layout-shell--inset). Use none when flush in an app shell. */
  radius?: SideNavRadius;
  /** Default single. rail-subnav: the rail stays icons only and parents fill `SideNav.SubNav`. */
  variant?: SideNavVariant;
  /** Header, Slot, Nav, Footer, SubNav. */
  children?: ReactNode;
  ref?: Ref<HTMLElement>;
}

/** `SideNav.Header`: the top bar. Put `SideNav.Brand` (or a switcher) and `SideNav.Toggle` (as direct children) in it. */
export interface SideNavHeaderProps extends ComponentPropsWithoutRef<"header"> {
  ref?: Ref<HTMLElement>;
}

/** `SideNav.Nav`: the scrolling `<nav>` landmark. `aria-label` defaults to the root's `aria-label`. */
export interface SideNavNavProps extends ComponentPropsWithoutRef<"nav"> {
  ref?: Ref<HTMLElement>;
}

/** `SideNav.Section`: optional label plus the list of `SideNav.Item` rows. */
export interface SideNavSectionProps extends Omit<ComponentPropsWithoutRef<"div">, "title"> {
  /** Small caption above the rows. Fades on the closed rail. */
  label?: ReactNode;
  /** `SideNav.Item` rows only. */
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/** Row attributes the kit sets itself (or replaces with its own prop). */
type SideNavItemOwnedKeys =
  | "children"
  | "onClick"
  | "aria-current"
  | "aria-expanded"
  | "aria-controls"
  | "aria-describedby";

/**
 * `SideNav.Item`: one row. `ref`, `className` and other attributes go to the row control
 * (`<a>` when `href` is set, otherwise `<button>`); the `<li>` around it is structural.
 */
export interface SideNavItemProps extends Omit<HTMLAttributes<HTMLElement>, SideNavItemOwnedKeys> {
  label: string;
  /** Lucide name (e.g. "House"), a Lucide component, or your own icon node. */
  icon?: KitIcon | ReactNode;
  /** A number (or a string of digits) renders as a kit Count and joins the closed-rail tooltip; other text renders as a kit Badge (soft, neutral, sm); other nodes render as given. */
  badge?: ReactNode;
  /** Current page: `aria-current="page"` and the active fill. Parent rows (with nested items) take no fill. */
  active?: boolean;
  disabled?: boolean;
  /** Link row. Ignored when `onClick` is set or the row has nested items. */
  href?: string;
  /** In-app select. The row is a button. */
  onClick?: MouseEventHandler<HTMLElement>;
  /** Nested `SideNav.Item` rows: the row becomes a disclosure (aria-expanded/controls). One level. */
  children?: ReactNode;
  /** Disclosure starts open. Default true. */
  defaultExpanded?: boolean;
  /** Controlled disclosure state of a parent row. Pair with `onExpandedChange`. */
  expanded?: boolean;
  /** (expanded: boolean) => void when the parent row opens or closes its nested rows (click, Right or Left). */
  onExpandedChange?: (expanded: boolean) => void;
  /**
   * Wrap the row control (the link or button, with the closed-rail Tooltip when closed) inside the
   * `li`, e.g. to anchor a kit Popover on it. Compose twin of the preset's `renderItem`. Keep `control` in the tree.
   */
  renderControl?: (control: ReactElement) => ReactNode;
  ref?: Ref<HTMLElement>;
}

/** `SideNav.Slot`: pinned content above or below the scrolling nav (switcher, promo, pinned items). */
export interface SideNavSlotProps extends ComponentPropsWithoutRef<"div"> {
  /** Spacing for above (`before`, default) or below (`after`) the nav. */
  placement?: "before" | "after";
  /** Keep the slot visible and focusable on the closed rail (e.g. pinned `SideNav.Item` rows). Default false: faded and inert. */
  keepOnRail?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/**
 * `SideNav.SubNav`: the second column of a `rail-subnav` nav, a direct child of `SideNav.Root`.
 * Shows the nested rows of the picked parent under a caption with its label (the column's name).
 * Hidden while no parent is picked. Ignored (renders nothing) in a `single` nav or inside a Drawer.
 */
export interface SideNavSubNavProps extends Omit<ComponentPropsWithoutRef<"nav">, "children"> {
  ref?: Ref<HTMLElement>;
}

/** `SideNav.Footer`: bottom bar. Put a `SideNav.Section` of rows or any node (account card) in it. */
export interface SideNavFooterProps extends ComponentPropsWithoutRef<"div"> {
  ref?: Ref<HTMLDivElement>;
}

/** Native button attributes the kit sets itself on the `SideNav.Brand` mark. */
type SideNavBrandOwnedKeys =
  | "children"
  | "type"
  | "title"
  | "aria-label"
  | "aria-hidden"
  | "tabIndex"
  | "disabled"
  | "draggable";

/**
 * `SideNav.Brand`: mark + title, inside `SideNav.Header`. On the closed rail the title fades,
 * the mark stays and becomes the button that reopens the rail (a `SideNav.Toggle` in the same
 * header then hides instead of moving). `ref`, `className` and attributes go to the mark button.
 */
export interface SideNavBrandProps extends Omit<ComponentPropsWithoutRef<"button">, SideNavBrandOwnedKeys> {
  /** Product name beside the mark. */
  title: ReactNode;
  /** Brand letter or your own node (logo). Defaults to the first character of a string `title`. */
  mark?: ReactNode;
  /** Icon mark: a Lucide name (e.g. "Receipt"), a Lucide component, or an element, on the brand fill. Wins over `mark`. */
  markIcon?: KitIcon;
  /** What the mark sits on. Default brand: the filled brand tile (pass an onBrand logo). none: the bare logo on the rail surface, no tile (pass a logo in brand colour). */
  markSurface?: SideNavMarkSurface;
  /** Accessible name of the mark on the closed rail, where it reopens the nav. Default "Open". */
  openLabel?: string;
  ref?: Ref<HTMLButtonElement>;
}

/** Native button attributes the kit sets itself on `SideNav.Toggle`. */
type SideNavToggleOwnedKeys = "children" | "type" | "aria-label" | "draggable";

/**
 * `SideNav.Toggle`: kit Button that closes the open rail and reopens the closed one.
 * Stays at the rail's start edge when closed; beside a `SideNav.Brand` it hides there instead
 * (the mark reopens). `ref` and attributes go to the button.
 */
export interface SideNavToggleProps extends Omit<ComponentPropsWithoutRef<"button">, SideNavToggleOwnedKeys> {
  /** Accessible name while open. Default "Close". */
  closeLabel?: string;
  /** Accessible name while closed. Default "Open". */
  openLabel?: string;
  ref?: Ref<HTMLButtonElement>;
}

/** Trailing control of `SideNavAccount`: a tertiary icon Button (e.g. Log out). */
export interface SideNavAccountAction {
  /** Accessible name and hover title, e.g. "Log out". */
  label: string;
  /** Lucide name, component, or element. Default "LogOut". */
  icon?: KitIcon;
  onClick?: MouseEventHandler<HTMLButtonElement>;
}

/**
 * `SideNav.Account` / `SideNavAccount`: the signed-in user, usually last in `SideNav.Footer`.
 * Kit Avatar, name, optional secondary line (email), optional trailing action. Long text
 * truncates; the full text stays readable (in the DOM and as the hover title). On the closed
 * rail only the avatar shows (centered on the icon axis) with the name as its tooltip; the action
 * returns when the rail opens. Attributes go to the root `<div>`.
 */
export interface SideNavAccountProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Person's name: primary line, avatar initials and alt text. */
  name: string;
  /** Second line, e.g. an email or role. */
  secondary?: string;
  /** Avatar photo URL. */
  src?: string;
  /** Avatar initials override (default from name). */
  initials?: string;
  /** Avatar corner mark. The word (KitLabels online, away, offline) joins the name for screen readers and the rail tooltip. */
  presence?: SideNavPresence;
  action?: SideNavAccountAction;
  ref?: Ref<HTMLDivElement>;
}
