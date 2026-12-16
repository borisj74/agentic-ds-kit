"use client";

import { useMemo, useRef, useState } from "react";
import { DropdownMenu } from "../DropdownMenu";
import type {
  NavigationMenuDropdownItem,
  NavigationMenuItem,
  NavigationMenuProps,
} from "./NavigationMenu.types";
import { cx } from "../shared/cx";
import styles from "./NavigationMenu.module.css";
import glideStyles from "../shared/glide.module.css";
import { useGlide } from "../shared/glide";
import { mergeRefs } from "../shared/mergeRefs";
import { nisthaAttr } from "../shared/inspect";

export type {
  NavigationMenuDropdownItem,
  NavigationMenuItem,
  NavigationMenuLinkItem,
  NavigationMenuProps,
} from "./NavigationMenu.types";

function isDropdown(item: NavigationMenuItem): item is NavigationMenuDropdownItem {
  return "groups" in item && Array.isArray((item as NavigationMenuDropdownItem).groups);
}

export function NavigationMenu({
  items,
  onSelect,
  "aria-label": ariaLabel = "Site",
  className,
  ref,
  ...rest
}: NavigationMenuProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const rootRef = useRef<HTMLElement | null>(null);
  const glideRef = useRef<HTMLSpanElement>(null);
  const rootRefs = useMemo(() => mergeRefs<HTMLElement>(rootRef, ref), [ref]);
  // The hover fill glides between links and dropdown triggers on hover and keyboard focus.
  useGlide({ containerRef: rootRef, layerRef: glideRef, follow: `.${styles.link}, button[aria-haspopup="menu"]` });

  return (
    <nav {...rest} {...nisthaAttr("navigationmenu", rest)} ref={rootRefs} className={cx(styles.root, className)} aria-label={ariaLabel}>
      <span ref={glideRef} className={cx(glideStyles.layer, styles.glide)} aria-hidden="true" />
      {items.map((item) => {
        if (isDropdown(item)) {
          return (
            <DropdownMenu
              key={item.id}
              trigger={item.label}
              triggerStyle="nav"
              groups={item.groups}
              columns={item.columns}
              open={openId === item.id}
              onOpenChange={(next) => setOpenId(next ? item.id : null)}
              onSelect={onSelect}
            />
          );
        }
        return (
          <a
            key={item.id}
            href={item.href}
            className={`${styles.link}${item.active ? ` ${styles.linkActive}` : ""}`}
            aria-current={item.active ? "page" : undefined}
            onClick={() => onSelect?.(item.id)}
          >
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
