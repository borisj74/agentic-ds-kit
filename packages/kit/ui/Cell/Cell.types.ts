import type { KitIcon } from "../Button/lucideName";
import type { ComponentPropsWithoutRef, Ref } from "react";
import type { AvatarTone } from "../Avatar/Avatar.types";
import type { BadgeTone } from "../Badge/Badge.types";
import type { ButtonAppearance, ButtonMode } from "../Button/Button.types";
import type { KitLinkComponent } from "../shared/link";

export type { KitLinkComponent } from "../shared/link";

export type CellType =
  | "text"
  | "link"
  | "avatar"
  | "file"
  | "payment"
  | "badge"
  | "badges"
  | "trendPositive"
  | "trendNegative"
  | "avatarGroup"
  | "select"
  | "progress"
  | "change"
  | "rating"
  | "actions"
  | "actionIcons"
  | "actionMenu";

export type CellSize = "sm" | "md";

export interface CellPerson {
  name: string;
  src?: string;
  initials?: string;
}

export interface CellBadgeItem {
  label: string;
  tone?: BadgeTone;
}

export interface CellOption {
  value: string;
  label: string;
}

export interface CellAction {
  label?: string;
  icon?: KitIcon;
  ariaLabel?: string;
  appearance?: ButtonAppearance;
  mode?: ButtonMode;
  onClick?: () => void;
}

/** Root attributes the kit sets itself. `id` is the kit's prop for the row checkbox. */
type CellOwnedKeys = "children" | "id" | "aria-label";

/** `ref`, `className` and other attributes land on the root `<span>`; `id` goes to the checkbox. */
export interface CellProps extends Omit<ComponentPropsWithoutRef<"span">, CellOwnedKeys> {
  type?: CellType;
  size?: CellSize;
  text?: boolean;
  checkbox?: boolean;
  label?: string;
  /** type text: a second, muted line under the label, like "Enterprise · +18%". */
  meta?: string;
  name?: string;
  src?: string;
  initials?: string;
  /** type avatar: the Avatar fallback tint. Default: picked from the name. */
  avatarTone?: AvatarTone;
  people?: CellPerson[];
  icon?: KitIcon;
  tone?: BadgeTone;
  badges?: CellBadgeItem[];
  /**
   * type progress: percent 0–100. type change: the bar, a signed share −100 to 100 of the column's
   * largest change; its sign picks Up (brand bar, success text) or Down (danger), and `label` is the
   * signed text shown, like "+$1,501".
   */
  value?: string | number;
  options?: CellOption[];
  actions?: CellAction[];
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  id?: string;
  /** type=link: destination. The link text is `label`. */
  href?: string;
  /** type=link: router link to render instead of `<a>`, e.g. Next.js `Link`. */
  linkAs?: KitLinkComponent;
  ref?: Ref<HTMLSpanElement>;
}

export type CellValue = CellProps;
