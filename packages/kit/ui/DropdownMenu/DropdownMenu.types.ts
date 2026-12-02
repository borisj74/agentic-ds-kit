import type { KitIcon } from "../Button/lucideName";
import type { ComponentPropsWithoutRef, DragEventHandler, Ref } from "react";
import type { ButtonAppearance, ButtonMode, ButtonSize } from "../Button/Button.types";
import type { AvatarPresence, AvatarShape } from "../Avatar/Avatar.types";
import type { StatusDotTone } from "../shared/statusDot";
import type { TagAvatar } from "../Tag/Tag.types";

/** Tone of a leading status dot on an item or field trigger. Same values as Tag `dot`. */
export type DropdownMenuDotTone = StatusDotTone;

export type DropdownMenuAlign = "start" | "end";
export type DropdownMenuTriggerStyle = "button" | "field" | "nav" | "avatar" | "account";

/** A person or workspace shown with a kit Avatar: the menu header, or an avatar / account trigger. */
export interface DropdownMenuAvatar {
  src?: string;
  initials?: string;
  presence?: AvatarPresence;
  shape?: AvatarShape;
}

/** Account for triggerStyle="avatar" or "account". */
export interface DropdownMenuTriggerAccount extends DropdownMenuAvatar {
  name: string;
  secondary?: string;
}

/** Context at the top of the panel, outside the menu list: who or what the menu is for. */
export interface DropdownMenuHeader {
  name: string;
  secondary?: string;
  /** Kit Avatar (md) before the text. Leave out for a text-only header, e.g. a plan line. */
  avatar?: DropdownMenuAvatar;
  /** Kit Badge (neutral) after the name, e.g. Pro plan. */
  badge?: string;
}

/** Foot of the panel: a full-width action (a menu item) and / or a meta line. */
export interface DropdownMenuFooter {
  /** Full-width kit Button with role=menuitem. Selecting it calls onSelect(id). */
  action?: { id: string; label: string; icon?: KitIcon };
  /** One quiet line, e.g. a version. Not focusable. */
  meta?: string;
}

export interface DropdownMenuItem {
  id: string;
  label: string;
  icon?: KitIcon;
  /** Leading kit Avatar named by `label` (aria-hidden). Wins over `dot` and `icon`. */
  avatar?: DropdownMenuAvatar;
  /** Leading 8px status dot (aria-hidden). The label or description must say the state. Wins over `icon`. */
  dot?: DropdownMenuDotTone;
  shortcut?: string;
  disabled?: boolean;
  danger?: boolean;
  description?: string;
  href?: string;
  selected?: boolean;
  checkbox?: boolean;
  /** Kit Switch (inert) in the end slot; role=menuitemcheckbox with aria-checked from selected. */
  switch?: boolean;
  submenu?: DropdownMenuGroup[];
}

/** Removable kit Tag shown in a field trigger (Select valueDisplay="tags"). */
export interface DropdownMenuTriggerTag {
  id: string;
  label: string;
  /** Leading kit Avatar on the Tag. Wins over `dot`. aria-hidden; the label names the Tag. */
  avatar?: TagAvatar;
  /** Leading status dot on the Tag. aria-hidden; the label must say the state. */
  dot?: DropdownMenuDotTone;
}

/** Leading mark on a field trigger: set one of icon, avatar or dot. Avatar wins, then dot, then icon. */
export interface DropdownMenuTriggerLeading {
  icon?: KitIcon;
  avatar?: DropdownMenuAvatar;
  dot?: DropdownMenuDotTone;
}

/** Group selection: radio items, with `selected` on the one chosen. Checkbox items stay per item (`checkbox: true`). */
export type DropdownMenuGroupSelection = "radio";

export interface DropdownMenuGroup {
  heading?: string;
  /** radio: items are menuitemradio with aria-checked; `selected` marks the one chosen. */
  selection?: DropdownMenuGroupSelection;
  items: DropdownMenuItem[];
}

/** Native button attributes the kit sets itself on the trigger (or replaces with its own prop). */
type DropdownMenuOwnedKeys =
  | "children"
  | "className"
  | "type"
  | "onClick"
  | "onSelect"
  | "draggable"
  | "onDragStart"
  | "onDragEnd"
  | "aria-label"
  | "aria-disabled"
  | "aria-haspopup"
  | "aria-expanded"
  | "aria-controls"
  | "aria-invalid"
  | "aria-describedby";

/**
 * `ref` and other native attributes go to the trigger button (always mounted, the control users focus).
 * `className` goes to the root wrapper. The menu panel stays kit-owned.
 */
export interface DropdownMenuProps extends Omit<ComponentPropsWithoutRef<"button">, DropdownMenuOwnedKeys> {
  trigger?: string;
  triggerStyle?: DropdownMenuTriggerStyle;
  iconStart?: KitIcon;
  iconEnd?: KitIcon;
  id?: string;
  disabled?: boolean;
  error?: boolean;
  describedBy?: string;
  ariaLabel?: string;
  appearance?: ButtonAppearance;
  mode?: ButtonMode;
  size?: ButtonSize;
  align?: DropdownMenuAlign;
  columns?: 1 | 2;
  groups: DropdownMenuGroup[];
  header?: DropdownMenuHeader;
  footer?: DropdownMenuFooter;
  triggerAccount?: DropdownMenuTriggerAccount;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (id: string) => void;
  closeOnSelect?: boolean;
  triggerMuted?: boolean;
  triggerBadge?: string;
  triggerTags?: DropdownMenuTriggerTag[];
  /** Field trigger only (not with triggerTags): an icon, avatar or dot before the label. aria-hidden. */
  triggerLeading?: DropdownMenuTriggerLeading;
  onTriggerTagRemove?: (id: string) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  triggerDraggable?: boolean;
  onTriggerDragStart?: DragEventHandler<HTMLButtonElement>;
  onTriggerDragEnd?: DragEventHandler<HTMLButtonElement>;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
  /** @internal Select's pass-through: merged with `ref` on the trigger button. */
  triggerRef?: Ref<HTMLButtonElement>;
  /** @internal Select's pass-through: spread on the trigger button before `rest` and kit attributes. */
  triggerProps?: ComponentPropsWithoutRef<"button">;
}
