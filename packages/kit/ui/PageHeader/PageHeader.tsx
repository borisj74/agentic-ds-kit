"use client";

import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { Avatar } from "../Avatar";
import { Breadcrumb } from "../Breadcrumb";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";
import { IconButton } from "../IconButton";
import { Link } from "../Link";
import { LucideByName } from "../Button/lucideName";
import type { PageHeaderProps } from "./PageHeader.types";
import { cx } from "../shared/cx";
import { useKitLabels } from "../shared/labels";
import styles from "./PageHeader.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { PageHeaderProps, PageHeaderOverflowAction, PageHeaderAvatar } from "./PageHeader.types";

/**
 * Lays the actions slot out flat (fragments opened, in order) and wraps each kit IconButton in a
 * box of PageHeader's own, so the narrow layout can keep icon-only buttons in the title row while
 * labelled Buttons and fields move under it. Keys follow each child's place in the slot, so the
 * same child keeps its key when a sibling comes and goes (a Menu button shown only when narrow).
 */
function layOutActions(actions: ReactNode, keyPrefix = ""): { nodes: ReactNode[]; icons: number; others: number } {
  const nodes: ReactNode[] = [];
  let icons = 0;
  let others = 0;
  for (const child of Children.toArray(actions)) {
    const key = `${keyPrefix}${isValidElement(child) ? String(child.key) : String(nodes.length)}`;
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      const inner = layOutActions(child.props.children, `${key}/`);
      nodes.push(...inner.nodes);
      icons += inner.icons;
      others += inner.others;
    } else if (isValidElement(child) && child.type === IconButton) {
      icons += 1;
      nodes.push(
        <span key={key} className={styles.iconAction}>
          {child}
        </span>,
      );
    } else {
      others += 1;
      nodes.push(isValidElement(child) ? <Fragment key={key}>{child}</Fragment> : child);
    }
  }
  return { nodes, icons, others };
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
  overflowActions,
  tabs,
  avatar,
  cover,
  breadcrumbs,
  breadcrumbSeparator,
  breadcrumbMaxItems,
  className,
  ref,
  ...rest
}: PageHeaderProps) {
  const labels = useKitLabels();
  const trail = breadcrumbs && breadcrumbs.length >= 2 ? breadcrumbs : undefined;
  // On narrow screens the trail shrinks to one back step: the crumb before the current page.
  const parent = trail ? trail[trail.length - 2] : undefined;
  // The h1 already names the page, so an avatar of the same name would only repeat it.
  const avatarRepeatsTitle = avatar ? avatar.name.trim().toLowerCase() === title.trim().toLowerCase() : false;
  const overflow = overflowActions && overflowActions.length > 0 ? overflowActions : undefined;
  const laidOut = layOutActions(actions);
  // Narrow, icon-only buttons and the ⋯ menu stay in the title row; anything else moves under it.
  const iconsUp = laidOut.icons > 0 || Boolean(overflow);

  return (
    <header
      {...rest}
      {...nisthaAttr("pageheader", rest)}
      ref={ref}
      className={cx(styles.header, cover ? styles.withCover : undefined, className)}
    >
      {trail ? (
        <div className={styles.trail}>
          <div className={styles.trailFull}>
            <Breadcrumb
              items={trail}
              separator={breadcrumbSeparator}
              maxItems={breadcrumbMaxItems}
            />
          </div>
          {parent && (parent.href || parent.onClick) ? (
            <nav aria-label="Breadcrumb" className={styles.trailBack}>
              {parent.href ? (
                <Link href={parent.href} variant="standalone" onClick={parent.onClick}>
                  <span className={styles.backLabel}>
                    <LucideByName name="ChevronLeft" size={16} className={styles.backIcon} />
                    {parent.label}
                  </span>
                </Link>
              ) : (
                <Button appearance="ghost" mode="neutral" size="sm" iconStart="ChevronLeft" onClick={parent.onClick}>
                  {parent.label}
                </Button>
              )}
            </nav>
          ) : null}
        </div>
      ) : null}
      {cover ? (
        <div className={styles.cover} aria-hidden="true">
          {cover}
        </div>
      ) : null}
      <div className={cx(styles.row, iconsUp ? styles.iconsUp : undefined)}>
        {avatar ? (
          <span
            className={cx(styles.avatar, avatar.shape === "square" ? styles.avatarSquare : undefined)}
            aria-hidden={avatarRepeatsTitle ? true : undefined}
          >
            <Avatar name={avatar.name} src={avatar.src} initials={avatar.initials} shape={avatar.shape} size="xl" />
          </span>
        ) : null}
        <div className={styles.content}>
          {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
          <h1 className={styles.title}>{title}</h1>
          {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
        </div>
        {laidOut.nodes.length > 0 || overflow ? (
          <div className={styles.actions}>
            {overflow
              ? overflow.map((action) => (
                  <Button
                    key={action.id}
                    className={styles.overflowInline}
                    appearance="outline"
                    mode="neutral"
                    iconStart={action.icon}
                    disabled={action.disabled}
                    onClick={action.onSelect}
                  >
                    {action.label}
                  </Button>
                ))
              : null}
            {laidOut.nodes}
            {overflow ? (
              <div className={styles.overflowMenu}>
                <DropdownMenu
                  iconStart="Ellipsis"
                  ariaLabel={labels.moreActions}
                  appearance="outline"
                  mode="neutral"
                  align="end"
                  groups={[
                    {
                      items: overflow.map((action) => ({
                        id: action.id,
                        label: action.label,
                        icon: action.icon,
                        disabled: action.disabled,
                      })),
                    },
                  ]}
                  onSelect={(id) => overflow.find((action) => action.id === id)?.onSelect()}
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      {tabs ? <div className={styles.tabs}>{tabs}</div> : null}
    </header>
  );
}
