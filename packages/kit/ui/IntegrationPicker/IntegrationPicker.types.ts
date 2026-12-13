import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import type { KitIcon } from "../Button/lucideName";
import type { DropdownMenuGroup } from "../DropdownMenu";

/** "attention": connected, but the last sync failed or access needs a look. It counts as connected. */
export type IntegrationStatus = "available" | "connected" | "attention" | "comingSoon";

export interface IntegrationItem {
  id: string;
  /** Provider name; label example providers as such. */
  name: string;
  description: string;
  /** e.g. "Accounting". Drives the category filter. */
  category?: string;
  status: IntegrationStatus;
  /** Lucide name or element for the tile, e.g. "Landmark". Default "Plug". */
  icon?: KitIcon;
  /**
   * The app's own mark (an inline SVG, image or element) on the tile's 32px neutral logo tile, in its own
   * colours. Wins over icon. Decorative (aria-hidden); name stays the tile's name.
   */
  logo?: ReactNode;
  /** connectFlow "detail": who makes it, e.g. "Example Inc." Shown under the name in the drawer. */
  publisher?: string;
  /** connectFlow "detail": longer copy for the drawer. Default: `description`. */
  about?: string;
  /** connectFlow "detail": what it can see or do once connected, e.g. "Read invoices". */
  permissions?: string[];
  /** connectFlow "detail": for a connected item, e.g. "Connected by Maya Chen · 3 Nov". */
  connectedNote?: string;
  /** Short muted text after the status word, e.g. "Synced 4m ago" or "Used by 1.4k teams". */
  meta?: string;
  /** One neutral Badge at the end of the tile head, e.g. "Popular". Not a status. */
  tag?: string;
  /** With onPausedChange: sync is paused. The Switch reads off and the status word is Paused. */
  paused?: boolean;
}

/** "direct": the tile's Connect calls onConnect. "detail": Connect and Manage open a Drawer that connects or disconnects. */
export type IntegrationConnectFlow = "direct" | "detail";

export type IntegrationTileSize = "default" | "compact";

/** "auto" fills the row with tiles 224 wide or more. 3: three columns, then two under 64rem and one under 40rem of picker width (--grid-width-md / -sm). */
export type IntegrationColumns = "auto" | 3;

/** "stacked": the title row, then search and categories. "inline": title, search and categories share one row and wrap when narrow. */
export type IntegrationHeaderLayout = "stacked" | "inline";

/** "grid": tiles at every width. "list": under 40rem of picker width, one divided list and a category Select. */
export type IntegrationNarrowLayout = "grid" | "list";

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type IntegrationPickerOwnedKeys = "children" | "title" | "aria-labelledby";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface IntegrationPickerProps extends Omit<ComponentPropsWithoutRef<"section">, IntegrationPickerOwnedKeys> {
  items: IntegrationItem[];
  /** Default "Integrations". */
  title?: string;
  /** Muted note after the title, e.g. "example providers". */
  note?: string;
  /** Search text (controlled when set). */
  query?: string;
  onQueryChange?: (query: string) => void;
  /** Category filter: "all", "connected" (with showConnected) or a category name. Controlled when set. */
  category?: string;
  onCategoryChange?: (category: string) => void;
  /** Category order for the filter. Default: in order of appearance. */
  categories?: string[];
  /** Adds a "Connected n" segment after All. Its value is "connected". Default false. */
  showConnected?: boolean;
  /** Default "direct". "detail" opens a Drawer with the item's detail, what it can access, and Connect or Disconnect. */
  connectFlow?: IntegrationConnectFlow;
  /** "compact" puts name, description and action on one row. Default "default". */
  tileSize?: IntegrationTileSize;
  /** Default "auto". 3 keeps three columns on a wide page, then two, then one. */
  columns?: IntegrationColumns;
  /** No card of its own: no border, padding, background or shadow, for a picker inside a Section or a page. Tiles keep their borders. Default false. */
  flush?: boolean;
  /** Default "stacked". "inline" puts the title and note, search and categories on one row (a page section heading). */
  headerLayout?: IntegrationHeaderLayout;
  /**
   * Default "grid". "list": under 40rem (--grid-breakpoint-sm) of picker width the tiles become one divided
   * list (logo, name, category, then the word or action) and the category filter becomes a kit Select.
   */
  narrowLayout?: IntegrationNarrowLayout;
  /** With narrowLayout "list": rows shown in the narrow list before a "Show n more" button. Default: all. */
  narrowLimit?: number;
  /** Hides the title and the connected note visually (still the section's name), for a page whose PageHeader says it. Default false. */
  hideHeader?: boolean;
  /**
   * A connected tile's Switch in place of Manage: on syncs, off pauses. Named "Sync {name}".
   * (id, paused) => void. Applies at once, so it is a Switch, not a Checkbox.
   */
  onPausedChange?: (id: string, paused: boolean) => void;
  /** Overflow menu on a tile (connected or not): kit DropdownMenu groups, or undefined for none. Named "{name} actions". */
  tileMenu?: (item: IntegrationItem) => DropdownMenuGroup[] | undefined;
  /** (id, actionId) => void. A tileMenu item was picked. */
  onTileAction?: (id: string, actionId: string) => void;
  /** Direct: the tile's Connect. Detail: the drawer's Connect. */
  onConnect: (id: string) => void;
  /** Direct: the tile's Manage on a connected item. Detail: Manage opens the drawer instead. */
  onManage?: (id: string) => void;
  /** Detail: Disconnect in a connected item's drawer. */
  onDisconnect?: (id: string) => void;
  /** Detail, controlled: the item whose drawer is open, or null. */
  selectedId?: string | null;
  /** Detail, uncontrolled: the drawer open at first. Default none. */
  defaultSelectedId?: string | null;
  onSelectedChange?: (id: string | null) => void;
  /** The item whose connection is in progress: its tile reads Connecting…, with no button. */
  connectingId?: string;
  /** Search found nothing: "Request an integration". */
  onRequest?: () => void;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  ref?: Ref<HTMLElement>;
}
