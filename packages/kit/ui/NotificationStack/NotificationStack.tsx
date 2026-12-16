"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Bell } from "lucide-react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { LucideByName, type KitIcon } from "../Button/lucideName";
import { Drawer } from "../Drawer";
import { OverlayDescriptionText } from "../ModalCard/ModalCardParts";
import { Empty } from "../Empty";
import { Popover } from "../Popover";
import { Skeleton } from "../Skeleton";
import { LoadError } from "../LoadError";
import { cx } from "../shared/cx";
import { NARROW_QUERY, useMediaQuery } from "../shared/useMediaQuery";
import type { NotificationItem, NotificationStackProps, NotificationTone } from "./NotificationStack.types";
import styles from "./NotificationStack.module.css";
import { nisthaAttr } from "../shared/inspect";
import { arrivalProps, useArrivalGlide, useArrivals } from "../shared/useArrivals";

export type { NotificationStackProps, NotificationItem, NotificationTone, NotificationAction } from "./NotificationStack.types";

const TONE_ICON: Record<NotificationTone, KitIcon> = {
  neutral: "Mail",
  success: "CircleCheck",
  info: "Info",
  warning: "TriangleAlert",
  danger: "CircleAlert",
};

const TONE_CLASS: Record<NotificationTone, string | undefined> = {
  neutral: styles.toneNeutral,
  success: styles.toneSuccess,
  info: styles.toneInfo,
  warning: styles.toneWarning,
  danger: styles.toneDanger,
};

/**
 * The durable in-app inbox of product notifications: a bell with the unread count opens a kit Popover with
 * the list, Mark all read and View all. Below --grid-breakpoint-sm the Popover becomes a full-height Drawer
 * with the same rows. Toasts stay for instant feedback; agent approvals live in AgentInbox.
 */
export function NotificationStack({
  items,
  label = "Notifications",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  inline = false,
  onItemClick,
  onMarkRead,
  onMarkAll,
  onViewAll,
  emptyTitle = "You’re all caught up",
  emptyDescription = "Payments, sign-ins and billing updates show up here.",
  loading = false,
  error,
  onRetry,
  className,
  ref,
  ...rest
}: NotificationStackProps) {
  const unread = items.filter((item) => !item.read).length;
  const isControlled = openProp !== undefined;
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const open = isControlled ? openProp : uncontrolled;
  const setOpen = (next: boolean) => {
    if (!isControlled) setUncontrolled(next);
    onOpenChange?.(next);
  };
  const narrow = useMediaQuery(NARROW_QUERY);
  const ready = !loading && !error;
  const [announce, setAnnounce] = useState("");
  const markAll = () => {
    onMarkAll?.();
    setAnnounce("All notifications marked read");
  };
  const markAllButton = onMarkAll ? (
    <Button size="sm" appearance="ghost" mode="neutral" iconStart="CheckCheck" onClick={markAll} disabled={!(unread > 0 && ready)}>
      Mark all read
    </Button>
  ) : null;
  const unreadLabel = unread > 0 && ready ? `${unread} unread` : null;

  const panelProps = {
    items,
    label,
    unread,
    onItemClick,
    onMarkRead,
    onViewAll,
    emptyTitle,
    emptyDescription,
    loading,
    error,
    onRetry,
    markAllButton,
    announce,
  };

  if (inline) {
    return (
      <div {...rest} {...nisthaAttr("notificationstack", rest)} ref={ref} className={cx(styles.panel, styles.inline, className)} role="region" aria-label={label} aria-busy={loading || undefined}>
        <Panel {...panelProps} />
      </div>
    );
  }

  const triggerName = unread > 0 ? `${label}, ${unread} unread` : label;
  const bell = <IconButton size="sm" appearance="outline" mode="neutral" icon={Bell} ariaLabel={triggerName} aria-expanded={narrow ? open : undefined} onClick={narrow ? () => setOpen(!open) : undefined} />;
  return (
    <div {...rest} {...nisthaAttr("notificationstack", rest)} ref={ref} className={cx(styles.root, className)}>
      {narrow ? (
        <>
          {bell}
          <Drawer
            open={open}
            title={label}
            description={
              unreadLabel || markAllButton ? (
                // Only the count is the Drawer's description; Mark all read sits beside it, not inside it.
                <span className={styles.sheetMeta}>
                  {unreadLabel ? <OverlayDescriptionText>{unreadLabel}</OverlayDescriptionText> : null}
                  {markAllButton}
                </span>
              ) : undefined
            }
            side="right"
            size="sm"
            onClose={() => setOpen(false)}
            footer={onViewAll ? <ViewAll onViewAll={onViewAll} /> : undefined}
          >
            <div className={cx(styles.panel, styles.sheet)} aria-busy={loading || undefined}>
              <Panel {...panelProps} sheet />
            </div>
          </Drawer>
        </>
      ) : (
        <Popover label={label} open={open} onOpenChange={setOpen} className={styles.popoverPanel} trigger={bell}>
          <div className={styles.panel} aria-busy={loading || undefined}>
            <Panel {...panelProps} />
          </div>
        </Popover>
      )}
      {unread > 0 ? (
        <span key={unread} className={cx(styles.count, unread > 9 && styles.countWide)} aria-hidden="true">
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </div>
  );
}

function ViewAll({ onViewAll }: { onViewAll: () => void }) {
  return (
    <Button size="sm" appearance="outline" mode="neutral" className={styles.viewAll} onClick={onViewAll}>
      View all notifications
    </Button>
  );
}

function Panel({
  items,
  label,
  unread,
  onItemClick,
  onMarkRead,
  onViewAll,
  emptyTitle,
  emptyDescription,
  loading,
  error,
  onRetry,
  markAllButton,
  announce,
  sheet = false,
}: {
  items: NotificationItem[];
  label: string;
  unread: number;
  onItemClick?: (id: string) => void;
  onMarkRead?: (id: string) => void;
  onViewAll?: () => void;
  emptyTitle: string;
  emptyDescription: string;
  loading: boolean;
  error?: string;
  onRetry?: () => void;
  /** Mark all read (ghost sm), built once by NotificationStack: in the header here, in the Drawer description when narrow. */
  markAllButton: ReactNode;
  /** The polite status text after Mark all read. */
  announce: string;
  /** Inside the narrow Drawer: the Drawer shows the title, count, Mark all read and View all. */
  sheet?: boolean;
}) {
  const titleId = useId();
  // Items that arrive while the panel is open open their height, so the rows below glide down
  // instead of jumping; then their content rises in. The first render stays still.
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const arrived = useArrivals(items.map((item) => item.id));
  useArrivalGlide(bodyRef, arrived);
  // The list scrolls under a fixed header and footer; a hairline tops the footer only while it scrolls.
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const body = bodyRef.current;
    if (!body || typeof ResizeObserver === "undefined") return undefined;
    const update = () => setScrolls(body.scrollHeight > body.clientHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(body);
    for (const child of Array.from(body.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [items, loading, error]);
  const ready = !loading && !error;

  return (
    <>
      {sheet ? null : (
        <header className={styles.header}>
          <h3 id={titleId} className={styles.title}>
            {label}
          </h3>
          {unread > 0 && ready ? <span className={styles.unreadCount}>{`${unread} unread`}</span> : null}
          <span className={styles.spacer} />
          {markAllButton}
        </header>
      )}
      <span className={styles.srOnly} role="status" aria-live="polite">
        {announce}
      </span>

      <div ref={bodyRef} className={styles.body}>
        {loading ? (
          <div className={styles.loading}>
            {[0, 1, 2].map((row) => (
              <div key={row} className={styles.loadingRow}>
                <Skeleton shape="circle" width="var(--space-3)" height="var(--space-3)" />
                <div className={styles.loadingText}>
                  <Skeleton width="55%" size="sm" />
                  <Skeleton width="85%" size="sm" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : items.length === 0 ? (
          <Empty className={styles.empty} title={emptyTitle} description={emptyDescription} icon="Bell" />
        ) : (
          groupItems(items).map((section, index) =>
            section.heading ? (
              <section key={section.heading} className={cx(styles.group, index > 0 && styles.groupDivided)} aria-labelledby={`${titleId}-g${index}`}>
                <h4 id={`${titleId}-g${index}`} className={styles.groupHeading}>
                  {section.heading}
                </h4>
                <ul className={styles.list}>
                  {section.items.map((item) => (
                    <Row key={item.id} item={item} arrived={arrived} onItemClick={onItemClick} onMarkRead={onMarkRead} />
                  ))}
                </ul>
              </section>
            ) : (
              <ul key={`u${index}`} className={styles.list} aria-labelledby={sheet ? undefined : titleId} aria-label={sheet ? label : undefined}>
                {section.items.map((item) => (
                  <Row key={item.id} item={item} arrived={arrived} onItemClick={onItemClick} onMarkRead={onMarkRead} />
                ))}
              </ul>
            ),
          )
        )}
      </div>

      {onViewAll && !sheet ? (
        <footer className={cx(styles.footer, scrolls && styles.footerDivided)}>
          <ViewAll onViewAll={onViewAll} />
        </footer>
      ) : null}
    </>
  );
}

/** Items with a group gather under their heading (first appearance order); items without one stay in one plain list. */
export function groupItems(items: NotificationItem[]): Array<{ heading?: string; items: NotificationItem[] }> {
  const sections: Array<{ heading?: string; items: NotificationItem[] }> = [];
  for (const item of items) {
    const found = sections.find((section) => section.heading === item.group);
    if (found) found.items.push(item);
    else sections.push({ heading: item.group, items: [item] });
  }
  return sections;
}

function Row({
  item,
  arrived,
  onItemClick,
  onMarkRead,
}: {
  item: NotificationItem;
  arrived: ReadonlyMap<string, number>;
  onItemClick?: (id: string) => void;
  onMarkRead?: (id: string) => void;
}) {
  const tone = item.tone ?? "neutral";
  // One reading order for every row: "New. Payment failed. INV-1842 … 09:42." The marker is decorative; the badge is the word.
  const content = (
    <>
      <span className={cx(styles.marker, !item.read && styles.markerUnread)} aria-hidden="true" />
      <span className={styles.text}>
        <span className={styles.titleLine}>
          <span className={cx(styles.icon, TONE_CLASS[tone])} aria-hidden="true">
            <LucideByName name={item.icon ?? TONE_ICON[tone]} size={16} />
          </span>
          <span className={cx(styles.itemTitle, item.read && styles.itemTitleRead)}>
            {!item.read ? <span className={styles.srOnly}>New. </span> : null}
            {item.title}
            <span className={styles.srOnly}>. </span>
          </span>
          {!item.read ? (
            <Badge tone="brand" size="sm" className={styles.newBadge} aria-hidden="true">
              New
            </Badge>
          ) : null}
          <time className={styles.time}>{item.createdAt}</time>
        </span>
        {item.body ? <span className={styles.itemBody}>{item.body}</span> : null}
      </span>
    </>
  );
  const handle = () => {
    if (!item.read) onMarkRead?.(item.id);
    onItemClick?.(item.id);
  };
  return (
    <li className={styles.item} {...arrivalProps(arrived, item.id)}>
      {onItemClick || onMarkRead ? (
        <button type="button" className={cx(styles.row, styles.rowButton)} onClick={handle}>
          {content}
        </button>
      ) : (
        <div className={styles.row}>{content}</div>
      )}
      {item.action ? (
        <div className={styles.action}>
          <Button size="sm" appearance="outline" mode="neutral" onClick={item.action.onClick}>
            {item.action.label}
          </Button>
        </div>
      ) : null}
    </li>
  );
}
