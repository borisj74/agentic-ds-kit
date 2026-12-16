"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import type { DocsNavFooterLink, DocsNavGroup, DocsNavItem, DocsNavLeaf, DocsNavProps } from "./DocsNav.types";
import { LucideByName, type KitIcon } from "../Button/lucideName";
import { Link as KitLink } from "../Link";
import { cx } from "../shared/cx";
import { mergeRefs } from "../shared/mergeRefs";
import styles from "./DocsNav.module.css";
import glideStyles from "../shared/glide.module.css";
import { useGlide } from "../shared/glide";
import { nisthaAttr } from "../shared/inspect";

export type {
  DocsNavProps,
  DocsNavItem,
  DocsNavLeaf,
  DocsNavGroup,
  DocsNavFooterLink,
  AppNavProps,
  AppNavItem,
  AppNavLeaf,
  AppNavGroup,
} from "./DocsNav.types";

function navKey(item: DocsNavLeaf, index: number): string {
  return `${item.href}::${item.label}::${index}`;
}

/** Next open set after a group header is pressed: removes the label if open, else adds it in nav order. */
export function toggleOpenGroup(open: readonly string[], label: string, order: readonly string[]): string[] {
  const next = open.includes(label) ? open.filter((item) => item !== label) : [...open, label];
  return order.filter((item) => next.includes(item));
}

function groupHasActive(group: DocsNavGroup): boolean {
  return group.items.some((item) => item.active || item.items?.some((child) => child.active));
}

/**
 * Same-page hash navigation through the History API. Assigning `location.hash` adds an
 * entry with no router state, which Next's App Router ignores on Back; its patched
 * pushState records one. Listeners still get `hashchange`, and the target scrolls in.
 */
function pushHash(fragment: string) {
  if (window.location.hash !== `#${fragment}`) window.history.pushState(null, "", `#${fragment}`);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  let target: HTMLElement | null = null;
  try {
    target = document.getElementById(decodeURIComponent(fragment));
  } catch {
    target = document.getElementById(fragment);
  }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target?.scrollIntoView({ behavior: reduce ? "instant" : "auto" });
}

function NavLink({ href, label, active, nested }: DocsNavLeaf & { nested?: boolean }) {
  return (
    <Link
      href={href}
      className={`${styles.link} ${nested ? styles.linkNested : ""} ${active ? styles.active : ""}`}
      aria-current={active ? "page" : undefined}
      onClick={(event) => {
        if (event.defaultPrevented || event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const [path, fragment] = href.split("#");
        if (!fragment) return;
        const here = window.location.pathname;
        if (path && path !== here) return;
        event.preventDefault();
        pushHash(fragment);
      }}
    >
      {label}
    </Link>
  );
}

/** Header icon at --icon-size-sm (16px). Decorative: the label stays the accessible name. */
const HEADER_ICON_SIZE = 16;

function HeaderIcon({ icon, current }: { icon: KitIcon; current: boolean }) {
  return (
    <span className={cx(styles.headerIcon, current && styles.headerIconCurrent)} aria-hidden>
      <LucideByName name={icon} size={HEADER_ICON_SIZE} />
    </span>
  );
}

function Subgroup({ item }: { item: DocsNavItem }) {
  const children = item.items ?? [];
  const childActive = children.some((child) => child.active);
  const [open, setOpen] = useState(childActive);
  const [prevChildActive, setPrevChildActive] = useState(childActive);
  const panelId = `${useId()}-sub`;

  if (prevChildActive !== childActive) {
    setPrevChildActive(childActive);
    if (childActive) setOpen(true);
  }

  return (
    <li className={`${styles.item} ${open ? styles.isOpen : ""}`}>
      <button
        type="button"
        className={`${styles.groupToggle} ${styles.subgroupToggle} ${open ? styles.groupToggleOpen : ""}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        {item.icon || item.count !== undefined ? (
          <span className={styles.headerMain}>
            {item.icon ? <HeaderIcon icon={item.icon} current={childActive} /> : null}
            <span className={styles.subgroupLabel}>{item.label}</span>
            {item.count !== undefined ? <span className={styles.count}>{item.count}</span> : null}
          </span>
        ) : (
          <span className={styles.subgroupLabel}>{item.label}</span>
        )}
        <ChevronRight
          className={`${styles.chevron} ${open ? styles.chevronOpen : ""}`}
          size={16}
          strokeWidth={ICON_STROKE}
          aria-hidden
        />
      </button>
      <div className={styles.accordion} id={panelId} aria-hidden={!open} inert={open ? undefined : true}>
        <div className={styles.accordionInner}>
          <ul className={styles.subList}>
            {children.map((child, index) => (
              <li key={navKey(child, index)}>
                <NavLink {...child} nested />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </li>
  );
}

function NavItem({ item }: { item: DocsNavItem }) {
  if (item.items && item.items.length > 0) {
    return <Subgroup item={item} />;
  }

  return (
    <li className={styles.item}>
      <NavLink {...item} />
    </li>
  );
}

function NavGroup({
  group,
  open,
  onToggle,
}: {
  group: DocsNavGroup;
  open: boolean;
  onToggle: () => void;
}) {
  const groupId = `nav-group-${group.label.replace(/\s+/g, "-").toLowerCase()}`;
  const hasActive = groupHasActive(group);

  return (
    <li className={`${styles.group} ${open ? styles.isOpen : ""}`}>
      <button
        type="button"
        className={`${styles.groupToggle} ${open ? styles.groupToggleOpen : ""} ${hasActive ? styles.groupToggleActive : ""}`}
        aria-expanded={open}
        aria-controls={groupId}
        onClick={onToggle}
      >
        {group.icon ? (
          <span className={styles.headerMain}>
            <HeaderIcon icon={group.icon} current={hasActive} />
            <span className={styles.groupLabel}>{group.label}</span>
          </span>
        ) : (
          <span className={styles.groupLabel}>{group.label}</span>
        )}
        <ChevronRight className={`${styles.chevron} ${open ? styles.chevronOpen : ""}`} size={16} strokeWidth={ICON_STROKE} aria-hidden />
      </button>
      <div className={styles.accordion} id={groupId} aria-hidden={!open} inert={open ? undefined : true}>
        <div className={styles.accordionInner}>
          <ul className={styles.list}>
            {group.items.map((item, index) => (
              <NavItem key={navKey(item, index)} item={item} />
            ))}
          </ul>
        </div>
      </div>
    </li>
  );
}

function NavFooter({ links }: { links: DocsNavFooterLink[] }) {
  return (
    <ul className={styles.footer}>
      {links.map((link, index) => (
        <li key={navKey(link, index)}>
          <KitLink
            href={link.href}
            variant="standalone"
            external={link.external}
            linkAs={link.external ? undefined : Link}
            className={styles.footerLink}
          >
            {link.label}
          </KitLink>
        </li>
      ))}
    </ul>
  );
}

export function DocsNav({
  title,
  items = [],
  groups,
  openGroups,
  onOpenGroupsChange,
  footerLinks,
  "aria-label": ariaLabel = "Application",
  className,
  ref,
  ...rest
}: DocsNavProps) {
  const useGroups = Boolean(groups && groups.length > 0);
  const activeLabel = useGroups ? groups!.find(groupHasActive)?.label ?? null : null;
  const fallbackLabel = useGroups
    ? groups!.find((group) => group.defaultOpen !== false)?.label ?? groups![0].label
    : null;
  const [openLabel, setOpenLabel] = useState<string | null>(activeLabel ?? fallbackLabel);
  const [prevActiveLabel, setPrevActiveLabel] = useState(activeLabel);

  if (prevActiveLabel !== activeLabel) {
    setPrevActiveLabel(activeLabel);
    if (activeLabel) setOpenLabel(activeLabel);
  }

  const navRef = useRef<HTMLElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const hoverRef = useRef<HTMLSpanElement | null>(null);
  const navRefs = useMemo(() => mergeRefs<HTMLElement>(navRef, ref), [ref]);

  // The current-page pill: on the active link after mount, gliding when the active page changes.
  // First paint, a reveal and layout shifts (a group opening above it) land in place.
  useGlide({
    containerRef: navRef,
    layerRef: pillRef,
    target: () => navRef.current?.querySelector<HTMLElement>('[aria-current="page"]') ?? null,
  });
  // The hover fill: one layer that glides between rows on hover and keyboard focus.
  useGlide({ containerRef: navRef, layerRef: hoverRef, follow: `.${styles.link}, .${styles.groupToggle}` });

  // Groups animate only after the first paints, so an open state applied on mount (stored groups
  // after hydration) lands without a slide.
  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => pillRef.current?.setAttribute("data-settled", ""));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);

  return (
    <nav {...rest} {...nisthaAttr("docsnav", rest)} ref={navRefs} className={cx(styles.nav, className)} aria-label={ariaLabel}>
      {/* Hover fill and current-page pill. Placed after mount; until then rows paint their own fill. */}
      <span ref={hoverRef} className={cx(glideStyles.layer, styles.hoverLayer)} aria-hidden="true" />
      <span ref={pillRef} className={cx(glideStyles.layer, styles.indicator)} aria-hidden="true" />
      {title ? <p className={styles.title}>{title}</p> : null}
      {useGroups ? (
        <ul className={styles.groupList}>
          {groups!.map((group) => (
            <NavGroup
              key={group.label}
              group={group}
              open={openGroups ? openGroups.includes(group.label) : openLabel === group.label}
              onToggle={() => {
                if (openGroups) {
                  const order = groups!.map((item) => item.label);
                  onOpenGroupsChange?.(toggleOpenGroup(openGroups, group.label, order));
                  return;
                }
                setOpenLabel((current) => (current === group.label ? null : group.label));
              }}
            />
          ))}
        </ul>
      ) : (
        <ul className={styles.list}>
          {items.map((item, index) => (
            <NavItem key={navKey(item, index)} item={item} />
          ))}
        </ul>
      )}
      {footerLinks && footerLinks.length > 0 ? <NavFooter links={footerLinks} /> : null}
    </nav>
  );
}

/** @deprecated Renamed to DocsNav. Same props and output; kept so existing imports keep working. */
export const AppNav = DocsNav;
