"use client";

import { Fragment, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import { BlurCrossfade } from "../BlurCrossfade";
import { Button } from "../Button";
import { LucideByName } from "../Button/lucideName";
import { Checkbox } from "../Checkbox";
import { DropdownMenu } from "../DropdownMenu";
import { Empty } from "../Empty";
import { ShimmerText } from "../ShimmerText";
import { Switch } from "../Switch";
import { Tooltip } from "../Tooltip";
import type { ListViewAction, ListViewGroup, ListViewItem, ListViewProps } from "./ListView.types";
import { cx } from "../shared/cx";
import styles from "./ListView.module.css";
import motion from "../shared/motion.module.css";
import glideStyles from "../shared/glide.module.css";
import { useGlide } from "../shared/glide";
import { mergeRefs } from "../shared/mergeRefs";
import { nisthaAttr } from "../shared/inspect";

export type {
  ListViewAction,
  ListViewToggle,
  ListViewEmpty,
  ListViewGroup,
  ListViewInteraction,
  ListViewTruncate,
  ListViewItem,
  ListViewPriority,
  ListViewProps,
  ListViewSelection,
  ListViewSize,
  ListViewSort,
  ListViewTone,
} from "./ListView.types";

const GROUP_PREFIX = "group:";

/** metaTone, noteTone and iconTone: neutral adds nothing. */
function toneClass(tone: ListViewItem["metaTone"]): string | undefined {
  return tone === "danger" ? styles.danger : tone === "warning" ? styles.warning : undefined;
}

function hasAvatar(item: ListViewItem): boolean {
  return Boolean(item.name || item.src || item.initials);
}

/** Which leading mark a row shows, so an open detail panel can start at the copy column. */
function leadOf(item: ListViewItem): "logo" | "media" | "icon" | "priority" | "dot" | "none" {
  if (item.logo != null && item.logo !== false) return "logo";
  if (hasAvatar(item)) return "media";
  if (item.icon) return "icon";
  if (item.priority) return "priority";
  if (item.dot) return "dot";
  return "none";
}


function bindInertControls(el: HTMLElement | null) {
  el?.querySelectorAll("button, input").forEach((node) => {
    (node as HTMLElement).tabIndex = -1;
  });
}

/**
 * A row with a toggle: its trailing controls are in the tab order only while that row is the list's
 * focused row, so Tab goes row, then its Switch and actions, then out of the list; arrows still move rows.
 */
function bindRowControls(reachable: boolean) {
  return (el: HTMLElement | null) => {
    el?.querySelectorAll("button, input").forEach((node) => {
      (node as HTMLElement).tabIndex = reachable ? 0 : -1;
    });
  };
}

function sectionsOf(items: ListViewItem[], groups?: ListViewGroup[]): { group: ListViewGroup | null; items: ListViewItem[] }[] {
  if (!groups?.length) return [{ group: null, items }];
  const known = new Set(groups.map((group) => group.id));
  const byGroup = new Map<string, ListViewItem[]>();
  const loose: ListViewItem[] = [];
  for (const item of items) {
    if (item.group && known.has(item.group)) {
      const list = byGroup.get(item.group) ?? [];
      list.push(item);
      byGroup.set(item.group, list);
    } else {
      loose.push(item);
    }
  }
  const sections: { group: ListViewGroup | null; items: ListViewItem[] }[] = [];
  if (loose.length) sections.push({ group: null, items: loose });
  for (const group of groups) {
    const list = byGroup.get(group.id);
    if (list?.length) sections.push({ group, items: list });
  }
  return sections;
}

const PRIORITY_RANK: Record<NonNullable<ListViewItem["priority"]>, number> = { high: 0, medium: 1, low: 2 };
const PRIORITY_WORD: Record<NonNullable<ListViewItem["priority"]>, string> = { high: "High", medium: "Medium", low: "Low" };
const PRIORITY_BARS: Record<NonNullable<ListViewItem["priority"]>, number> = { high: 3, medium: 2, low: 1 };

/** Stable sort by priority: high, medium, low, then rows without one. */
function byPriority(items: ListViewItem[]): ListViewItem[] {
  const rank = (item: ListViewItem) => (item.priority ? PRIORITY_RANK[item.priority] : 3);
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => rank(a.item) - rank(b.item) || a.index - b.index)
    .map((entry) => entry.item);
}

/** The visible secondary line: the priority word first, so the bar marker is never the only signal. */
function secondaryOf(item: ListViewItem): string | undefined {
  if (!item.priority) return item.secondary;
  const word = PRIORITY_WORD[item.priority];
  return item.secondary ? `${word} · ${item.secondary}` : word;
}

/** What a dot tone is read as, since the dot itself is aria-hidden. */
const DOT_NAME: Record<NonNullable<ListViewItem["dot"]>, string> = {
  neutral: "Note",
  success: "Good",
  warning: "Warning",
  danger: "Problem",
  info: "Info",
};

/**
 * A row's accessible name: primary, then secondary, then value, then meta, then the badge, so a status
 * shown only as a Badge is read too. A dot adds its tone after the badge (the dot is aria-hidden).
 * metaHint follows meta, so the exact text behind a short meta is read without a tab stop of its own.
 * An unread row starts with "Unread" (its dot is aria-hidden).
 */
function rowName(item: ListViewItem): string {
  return [item.unread ? "Unread" : undefined, item.primary, secondaryOf(item), item.note, item.value, item.meta, item.metaHint, item.badge, item.dot ? DOT_NAME[item.dot] : undefined]
    .filter(Boolean)
    .join(", ");
}

export function ListView({
  items,
  label,
  size = "md",
  selection = "none",
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  interaction = "none",
  onOpen,
  onAction,
  onToggle,
  expanded: expandedProp,
  defaultExpanded,
  onExpandedChange,
  detailInset = "copy",
  groups,
  collapsibleGroups = false,
  groupSelectAll = false,
  empty,
  truncate = "none",
  sort = "none",
  flush = false,
  className,
  ref,
  ...rest
}: ListViewProps) {
  const uid = useId();
  const truncatePrimary = truncate === "both";
  const truncateSecondary = truncate === "secondary" || truncate === "both";
  const itemRefs = useRef(new Map<string, HTMLElement>());
  const rootRef = useRef<HTMLDivElement | null>(null);
  const glideRef = useRef<HTMLSpanElement>(null);
  const rootRefs = useMemo(() => mergeRefs<HTMLDivElement>(rootRef, ref), [ref]);
  // The hover wash is one layer that glides between rows on hover and keyboard focus. It follows only
  // rows a click acts on (data-acts): a row that opens, selects and expands nothing stays still.
  // An open detail panel is not part of its row's wash: hovering or focusing inside it leaves the layer alone.
  useGlide({ containerRef: rootRef, layerRef: glideRef, follow: `.${styles.item}[data-acts]`, paint: `.${styles.row}`, ignore: `.${styles.detail}` });
  const selectedControlled = selectedProp !== undefined;
  const [selectedUncontrolled, setSelectedUncontrolled] = useState<string[]>(defaultSelected ?? []);
  const selectedIds = selectedControlled ? selectedProp : selectedUncontrolled;
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);
  const ordered = useMemo(() => (sort === "priority" ? byPriority(items) : items), [items, sort]);
  const sections = useMemo(() => sectionsOf(ordered, groups), [ordered, groups]);
  const expandedControlled = expandedProp !== undefined;
  const [expandedUncontrolled, setExpandedUncontrolled] = useState<string[]>(defaultExpanded ?? []);
  const expandedIds = expandedControlled ? expandedProp : expandedUncontrolled;
  const expandedSet = useMemo(() => new Set(expandedIds), [expandedIds]);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const collapsedSet = useMemo(() => new Set(collapsed), [collapsed]);
  const shown = useMemo(() => {
    const keys: string[] = [];
    for (const section of sections) {
      if (section.group && collapsibleGroups) keys.push(`${GROUP_PREFIX}${section.group.id}`);
      if (section.group && collapsedSet.has(section.group.id)) continue;
      for (const item of section.items) keys.push(item.id);
    }
    return keys;
  }, [sections, collapsibleGroups, collapsedSet]);
  const [focusedKey, setFocusedKey] = useState<string | null>(shown[0] ?? null);
  // The row whose metaHint Tooltip shows: the row under the pointer, else the row with focus.
  const [hoverHint, setHoverHint] = useState<string | null>(null);
  const [focusHint, setFocusHint] = useState<string | null>(null);
  const hasHint = (id: string | null) => id !== null && items.some((item) => item.id === id && Boolean(item.metaHint));
  const hintId = hasHint(hoverHint) ? hoverHint : hasHint(focusHint) ? focusHint : null;
  const selectable = selection !== "none";
  const drill = interaction === "drill";
  const listRole = selectable ? "listbox" : "list";
  const itemRole = selectable ? "option" : "listitem";
  const compact = size === "sm" || size === "xs";
  const iconPx = compact ? 16 : 18;
  // Once any row says read or unread, every row keeps the dot lane so titles line up.
  const unreadLane = items.some((item) => item.unread !== undefined);
  const avatarSize = compact ? "sm" : "md";
  const checkSize = compact ? "sm" : "md";
  // item.detail opens in place under a row with its own chevron. A drill row opens elsewhere, so it has no
  // chevron of its own: its detail shows only while the caller lists it in expanded (or defaultExpanded).
  const hasDetail = (item: ListViewItem) => !drill && item.detail != null && item.detail !== false;
  const drillDetailOpen = (item: ListViewItem) =>
    drill && item.detail != null && item.detail !== false && expandedSet.has(item.id);

  function toggleExpanded(id: string, open?: boolean) {
    const isOpen = expandedSet.has(id);
    const next = open ?? !isOpen;
    if (next === isOpen) return;
    const ids = next ? [...expandedIds, id] : expandedIds.filter((entry) => entry !== id);
    if (!expandedControlled) setExpandedUncontrolled(ids);
    onExpandedChange?.(ids);
  }

  function setSelected(next: string[]) {
    if (!selectable) return;
    if (!selectedControlled) setSelectedUncontrolled(next);
    onSelectedChange?.(next);
  }

  function applySelection(id: string) {
    const item = items.find((entry) => entry.id === id);
    if (!item || item.disabled || !selectable) return;
    if (selection === "single") {
      setSelected([id]);
      return;
    }
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected([...next]);
  }

  // Group select-all: every enabled row of the group on, or (when all are on already) off.
  function toggleGroupSelection(ids: string[], allOn: boolean) {
    const next = new Set(selected);
    for (const id of ids) {
      if (allOn) next.delete(id);
      else next.add(id);
    }
    setSelected([...next]);
  }

  function focusKey(key: string) {
    setFocusedKey(key);
    requestAnimationFrame(() => itemRefs.current.get(key)?.focus());
  }

  function toggleGroup(id: string) {
    if (!collapsibleGroups) return;
    const next = new Set(collapsed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCollapsed([...next]);
  }

  function openItem(item: ListViewItem) {
    if (!drill || item.disabled) return;
    onOpen?.(item.id);
  }

  function onListKeyDown(event: KeyboardEvent<HTMLElement>, key: string) {
    if (event.currentTarget !== event.target) return;
    const index = shown.indexOf(key);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = shown[index + 1];
      if (next) focusKey(next);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      const prev = shown[index - 1];
      if (prev) focusKey(prev);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      if (shown[0]) focusKey(shown[0]);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      const last = shown[shown.length - 1];
      if (last) focusKey(last);
      return;
    }
    if (key.startsWith(GROUP_PREFIX)) {
      const groupId = key.slice(GROUP_PREFIX.length);
      if (event.key === "Enter" || event.key === " " || event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const open = !collapsedSet.has(groupId);
        if (event.key === "ArrowRight" && open) return;
        if (event.key === "ArrowLeft" && !open) return;
        toggleGroup(groupId);
      }
      return;
    }
    const item = items.find((entry) => entry.id === key);
    if (!item || item.disabled) return;
    if (hasDetail(item)) {
      // A row with detail: Enter toggles it, Space too unless Space selects; arrows open and close it.
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        toggleExpanded(item.id, event.key === "ArrowRight");
        return;
      }
      if (event.key === "Enter" || (event.key === " " && !selectable)) {
        event.preventDefault();
        toggleExpanded(item.id);
        return;
      }
    }
    if (event.key === " ") {
      event.preventDefault();
      applySelection(item.id);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (drill) openItem(item);
      else applySelection(item.id);
    }
  }

  function onRowClick(event: MouseEvent<HTMLElement>, item: ListViewItem) {
    const target = event.target as HTMLElement;
    // A click inside an open detail panel belongs to its content, never to the row.
    if (target.closest(`.${styles.detail}`)) return;
    if (target.closest("button, input, a")) return;
    if (item.disabled) return;
    if (hasDetail(item) && !selectable) {
      toggleExpanded(item.id);
      return;
    }
    applySelection(item.id);
    if (drill) openItem(item);
  }

  function renderLeading(item: ListViewItem): ReactNode {
    if (leadOf(item) === "logo") {
      return (
        <span className={cx(styles.leading, styles.logoSlot)} aria-hidden>
          <span className={styles.logoTile}>{item.logo}</span>
        </span>
      );
    }
    if (hasAvatar(item)) {
      return (
        <span className={styles.leading}>
          <Avatar
            name={item.name ?? item.primary}
            src={item.src}
            initials={item.initials}
            tone={item.avatarTone}
            size={avatarSize}
          />
        </span>
      );
    }
    if (item.icon) {
      return (
        <span className={cx(styles.leading, toneClass(item.iconTone))} aria-hidden>
          <LucideByName name={item.icon} size={iconPx} />
        </span>
      );
    }
    if (item.priority) {
      const filled = PRIORITY_BARS[item.priority];
      return (
        <span className={cx(styles.leading, styles.prioritySlot)} aria-hidden>
          <span className={cx(styles.bars, styles[`priority-${item.priority}`])}>
            {[1, 2, 3].map((bar) => (
              <span key={bar} className={styles.bar} data-on={bar <= filled || undefined} />
            ))}
          </span>
        </span>
      );
    }
    if (item.dot) {
      return (
        <span className={cx(styles.leading, styles.dotSlot)} aria-hidden>
          <span className={cx(styles.dot, styles[`dot-${item.dot}`])} />
        </span>
      );
    }
    return null;
  }

  function renderMenu(item: ListViewItem, actions: NonNullable<ListViewItem["actions"]>): ReactNode {
    return (
          <DropdownMenu
            iconStart="Ellipsis"
            ariaLabel={`Actions for ${item.primary}`}
            appearance="ghost" mode="neutral"
            size="sm"
            align="end"
            disabled={item.disabled}
            groups={[
              {
                items: actions.map((action) => ({
                  id: action.id,
                  label: action.label,
                  icon: action.icon,
                  danger: action.danger,
                  disabled: action.disabled,
                })),
              },
            ]}
            onSelect={(actionId) => onAction?.(item.id, actionId)}
          />
    );
  }

  // actionLabel names the button through a hidden span (Button keeps its visible text as the name
  // otherwise). The id is unique per list, row and action.
  function actionName(item: ListViewItem, action: ListViewAction) {
    if (!action.actionLabel) return { props: {}, node: null };
    const id = `${uid}-${item.id}-${action.id}-name`;
    return {
      props: { "aria-labelledby": id },
      node: (
        <span key={`${action.id}-name`} id={id} className={styles.srOnly}>
          {action.actionLabel}
        </span>
      ),
    };
  }

  // A text action: actionName() once, its props on the Button and its span after it.
  function renderTextAction(item: ListViewItem, action: ListViewAction): ReactNode {
    const name = actionName(item, action);
    return (
      <Fragment key={action.id}>
        <Button
          size="sm"
          appearance="ghost" mode={action.danger ? "danger" : "neutral"}
          disabled={item.disabled || action.disabled}
          onClick={() => onAction?.(item.id, action.id)}
          {...name.props}
        >
          {action.label}
        </Button>
        {name.node}
      </Fragment>
    );
  }

  function renderActions(item: ListViewItem): ReactNode {
    const node = renderRowActions(item);
    // Once any row has a primaryAction, a row without one keeps the empty slot, so badges and
    // values end in one lane down the list.
    if (item.primaryAction || !hasPrimaryLane) return node;
    return (
      <span className={styles.actions}>
        <span className={styles.primaryActionSlot} aria-hidden />
        {node}
      </span>
    );
  }

  function renderRowActions(item: ListViewItem): ReactNode {
    const actions = item.actions ?? [];
    const stop = (event: MouseEvent) => event.stopPropagation();
    const primary = item.primaryAction;
    if (primary) {
      const primaryName = actionName(item, primary);
      return (
        <span className={styles.actions} onClick={stop}>
          <span className={styles.primaryActionSlot}>
            <Button
              size="sm"
              appearance="outline"
              mode={primary.danger ? "danger" : "neutral"}
              iconStart={primary.icon}
              disabled={item.disabled || primary.disabled}
              onClick={() => onAction?.(item.id, primary.id)}
              {...primaryName.props}
            >
              {primary.label}
            </Button>
            {primaryName.node}
          </span>
          {actions.length > 0 ? renderMenu(item, actions) : null}
        </span>
      );
    }
    if (actions.length === 0) return null;
    if (actions.length > 2) {
      return (
        <span className={styles.actions} onClick={stop}>
          {renderMenu(item, actions)}
        </span>
      );
    }
    return (
      <span className={styles.actions} onClick={stop}>
        {actions.map((action) =>
          action.icon ? (
            <Button
              key={action.id}
              size="sm"
              appearance="ghost" mode={action.danger ? "danger" : "neutral"}
              iconStart={action.icon}
              ariaLabel={action.actionLabel ?? action.label}
              disabled={item.disabled || action.disabled}
              onClick={() => onAction?.(item.id, action.id)}
            />
          ) : (
            renderTextAction(item, action)
          ),
        )}
      </span>
    );
  }

  function renderBadge(item: ListViewItem): ReactNode {
    if (!item.badge) return null;
    return (
      <Badge tone={item.badgeTone ?? "neutral"} size="sm">
        {item.badge}
      </Badge>
    );
  }

  function renderCopy(item: ListViewItem): ReactNode {
    const secondary = secondaryOf(item);
    const note = item.note ? (
      <span className={cx(styles.note, toneClass(item.noteTone))}>
        {item.live && item.metaKey === undefined ? (
          <ShimmerText size="sm" className={styles.live}>
            {item.note}
          </ShimmerText>
        ) : (
          item.note
        )}
      </span>
    ) : null;
    return (
      <span className={styles.copy}>
        <span
          className={cx(styles.primary, truncatePrimary && styles.truncate)}
          title={truncatePrimary ? item.primary : undefined}
        >
          {item.primary}
        </span>
        {secondary || note ? (
          <span
            className={cx(styles.secondary, truncateSecondary && styles.truncate)}
            title={truncateSecondary ? [secondary, item.note].filter(Boolean).join(" · ") : undefined}
          >
            {secondary}
            {secondary && note ? " · " : null}
            {note}
          </span>
        ) : null}
      </span>
    );
  }

  function renderBody(item: ListViewItem): ReactNode {
    const leading = (
      <>
        {unreadLane ? (
          <span className={styles.unreadLane} aria-hidden>
            {item.unread ? <span className={styles.unreadDot} /> : null}
          </span>
        ) : null}
        {renderLeading(item)}
      </>
    );
    if (drill) {
      return (
        <button
          type="button"
          className={styles.body}
          tabIndex={-1}
          disabled={item.disabled}
          onClick={(event) => {
            event.stopPropagation();
            if (item.disabled) return;
            if (selection === "single") applySelection(item.id);
            openItem(item);
          }}
        >
          {leading}
          {renderCopy(item)}
        </button>
      );
    }
    return (
      <div className={styles.body}>
        {leading}
        {renderCopy(item)}
      </div>
    );
  }

  function renderMeta(item: ListViewItem): ReactNode {
    let meta: ReactNode;
    if (item.metaKey !== undefined) {
      // A keyed meta keeps its one-line slot while empty and crossfades in place when its kind changes.
      meta = (
        <span className={cx(styles.meta, styles.metaSlot, toneClass(item.metaTone))}>
          <BlurCrossfade contentKey={item.metaKey} className={styles.metaFade}>
            <span className={styles.metaText}>
              {item.live && item.meta ? (
                <ShimmerText size="sm" className={styles.live}>
                  {item.meta}
                </ShimmerText>
              ) : (
                item.meta
              )}
            </span>
          </BlurCrossfade>
        </span>
      );
    } else if (!item.meta) {
      return null;
    } else {
      meta = <span className={cx(styles.meta, toneClass(item.metaTone))}>{item.meta}</span>;
    }
    if (!item.metaHint) return meta;
    // The row is the trigger: the Tooltip only follows its hover and focus, so meta adds no tab stop.
    return (
      <Tooltip content={item.metaHint} open={hintId === item.id} className={styles.metaHint}>
        {meta}
      </Tooltip>
    );
  }

  const hasPrimaryLane = items.some((item) => Boolean(item.primaryAction));
  const groupCheck = groupSelectAll && selection === "multiple" && !collapsibleGroups;
  // The group's label, then its description (opt-in), which wraps under the label when the header is narrow.
  const groupText = (group: ListViewGroup) =>
    group.description ? (
      <span className={cx(styles.groupLabel, styles.groupLabelDescribed)}>
        <span>{group.label}</span>
        <span className={styles.groupDescription}>{group.description}</span>
      </span>
    ) : (
      <span className={styles.groupLabel}>{group.label}</span>
    );
  const rootClass = cx(
    styles.root,
    styles[size],
    flush && styles.flush,
    drill && !flush && styles.drill,
    className,
  );

  if (items.length === 0) {
    return (
      <div {...rest} {...nisthaAttr("listview", rest)} ref={ref} className={rootClass} role={listRole} aria-label={label} tabIndex={0}>
        <Empty
          title={empty?.title ?? "No records"}
          description={empty?.description}
          icon={empty?.icon}
          outlined={empty?.outlined}
        />
      </div>
    );
  }

  return (
    <div
      {...rest} {...nisthaAttr("listview", rest)}
      ref={rootRefs}
      className={rootClass}
      role={listRole}
      aria-label={label}
      aria-multiselectable={selection === "multiple" || undefined}
      // A flush list is a framed child: a flush Card gives it the inner radius where it meets the card's edge.
      data-kit-frame={flush ? "" : undefined}
    >
      <span ref={glideRef} className={cx(glideStyles.layer, styles.glide)} aria-hidden="true" />
      {sections.map((section) => {
        const group = section.group;
        const groupKey = group ? `${GROUP_PREFIX}${group.id}` : null;
        const open = group ? !collapsedSet.has(group.id) : true;
        const groupTab = groupKey && (focusedKey === groupKey || (focusedKey === null && shown[0] === groupKey)) ? 0 : -1;
        return (
          <div
            key={group?.id ?? "ungrouped"}
            className={styles.group}
            role={group ? "group" : undefined}
            aria-labelledby={group ? `${uid}-${group.id}-label` : undefined}
          >
            {group && collapsibleGroups ? (
              <button
                type="button"
                id={`${uid}-${group.id}-label`}
                ref={(el) => {
                  if (!groupKey) return;
                  if (el) itemRefs.current.set(groupKey, el);
                  else itemRefs.current.delete(groupKey);
                }}
                className={`${styles.groupHeader}${open ? ` ${styles.groupHeaderOpen}` : ""}`}
                tabIndex={groupTab}
                aria-expanded={open}
                onFocus={() => groupKey && setFocusedKey(groupKey)}
                onKeyDown={(event) => groupKey && onListKeyDown(event, groupKey)}
                onClick={() => toggleGroup(group.id)}
              >
                <span className={styles.groupTwist} aria-hidden>
                  <LucideByName name="ChevronRight" size={16} className={styles.groupTwistIcon} />
                </span>
                {groupText(group)}
                {group.total ? <span className={styles.groupTotal}>{group.total}</span> : null}
              </button>
            ) : group && groupCheck ? (
              (() => {
                const ids = section.items.filter((item) => !item.disabled).map((item) => item.id);
                const on = ids.filter((id) => selected.has(id)).length;
                const allOn = ids.length > 0 && on === ids.length;
                return (
                  <div className={styles.groupHeader}>
                    {/* The checkbox stays out of the group's name: the label (and total) name it. */}
                    <span className={styles.check}>
                      {ids.length ? (
                        <Checkbox
                          id={`${uid}-${group.id}-check`}
                          size={checkSize}
                          ariaLabel={`Select all in ${group.label}`}
                          checked={allOn}
                          indeterminate={on > 0 && !allOn}
                          onChange={() => toggleGroupSelection(ids, allOn)}
                        />
                      ) : (
                        <span className={cx(styles.checkSpacer, compact && styles.checkSpacerSm)} aria-hidden />
                      )}
                    </span>
                    <span id={`${uid}-${group.id}-label`} className={styles.groupText}>
                      {groupText(group)}
                      {group.total ? <span className={styles.groupTotal}>{group.total}</span> : null}
                    </span>
                  </div>
                );
              })()
            ) : group ? (
              <div id={`${uid}-${group.id}-label`} className={styles.groupHeader}>
                {groupText(group)}
                {group.total ? <span className={styles.groupTotal}>{group.total}</span> : null}
              </div>
            ) : null}
            {open
              ? section.items.map((item) => {
                  const itemId = `${uid}-${item.id}`;
                  const isSelected = selectable && selected.has(item.id);
                  const isFocusRow = focusedKey === item.id || (focusedKey === null && shown[0] === item.id);
                  const tabIndex = isFocusRow ? 0 : -1;
                  const detail = hasDetail(item);
                  const drillOpen = drillDetailOpen(item);
                  // A click on the row itself opens, selects or expands it. Rows that do none of these get
                  // no hover wash and no press: their buttons, switch and focus ring still work as before.
                  const acts = !item.disabled && (drill || selectable || detail);
                  const isExpanded = (detail && expandedSet.has(item.id)) || drillOpen;
                  const detailId = `${itemId}-detail`;
                  return (
                    <div
                      key={item.id}
                      id={itemId}
                      ref={(el) => {
                        if (el) itemRefs.current.set(item.id, el);
                        else itemRefs.current.delete(item.id);
                      }}
                      role={itemRole}
                      className={styles.item}
                      tabIndex={tabIndex}
                      aria-label={rowName(item)}
                      aria-selected={selectable ? isSelected : undefined}
                      aria-disabled={item.disabled || undefined}
                      data-acts={acts || undefined}
                      onFocus={(event) => {
                        setFocusedKey(item.id);
                        if (item.metaHint && event.target === event.currentTarget) setFocusHint(item.id);
                      }}
                      onBlur={item.metaHint ? () => setFocusHint((current) => (current === item.id ? null : current)) : undefined}
                      onPointerEnter={item.metaHint ? () => setHoverHint(item.id) : undefined}
                      onPointerLeave={item.metaHint ? () => setHoverHint((current) => (current === item.id ? null : current)) : undefined}
                      onKeyDown={(event) => {
                        if (event.key === "Escape" && hintId === item.id) {
                          setHoverHint(null);
                          setFocusHint(null);
                        }
                        onListKeyDown(event, item.id);
                      }}
                      onClick={(event) => onRowClick(event, item)}
                    >
                      {/* Press shrinks a row a click acts on a touch; a flush row spans its pane or card, where 1%
                          moves the edges several px, so it keeps still and its fill and edge show the press. */}
                      <div
                        className={cx(styles.row, acts && motion.hoverTint, acts && !flush && motion.press, item.muted !== undefined && styles.mutable, item.muted && styles.muted)}
                        data-selected={isSelected || undefined}
                        data-disabled={item.disabled || undefined}
                        data-expanded={isExpanded || undefined}
                        data-unread={item.unread || undefined}
                      >
                        {selection === "multiple" ? (
                          <span
                            className={styles.check}
                            ref={bindInertControls}
                            aria-hidden
                            onClick={(event) => event.stopPropagation()}
                          >
                            <Checkbox
                              id={`${itemId}-check`}
                              size={checkSize}
                              ariaLabel={`Select ${item.primary}`}
                              checked={isSelected}
                              disabled={item.disabled}
                              onChange={() => {
                                applySelection(item.id);
                                focusKey(item.id);
                              }}
                            />
                          </span>
                        ) : null}
                        {renderBody(item)}
                        <span
                          className={styles.trail}
                          ref={item.toggle || detail ? bindRowControls(isFocusRow) : bindInertControls}
                        >
                          {item.value ? (
                            <span className={styles.valueStack}>
                              <span className={cx(styles.value, item.valueIcon && styles.valueWithIcon)}>
                                {item.valueIcon ? (
                                  <span className={styles.valueIcon} aria-hidden>
                                    <LucideByName name={item.valueIcon} size={16} />
                                  </span>
                                ) : null}
                                {item.value}
                              </span>
                              {renderMeta(item)}
                              {renderBadge(item)}
                            </span>
                          ) : (
                            <>
                              {renderMeta(item)}
                              {renderBadge(item)}
                            </>
                          )}
                          {renderActions(item)}
                          {item.toggle ? (
                            <span className={styles.toggle} onClick={(event) => event.stopPropagation()}>
                              <Switch
                                size="sm"
                                ariaLabel={item.toggle.label}
                                checked={item.toggle.checked}
                                disabled={item.disabled || item.toggle.disabled}
                                onChange={(checked) => onToggle?.(item.id, checked)}
                              />
                            </span>
                          ) : null}
                          {detail ? (
                            <span className={styles.expandToggle} onClick={(event) => event.stopPropagation()}>
                              <Button
                                size="sm"
                                appearance="ghost"
                                mode="neutral"
                                iconStart="ChevronDown"
                                ariaLabel={`${item.primary} details`}
                                aria-expanded={isExpanded}
                                aria-controls={detailId}
                                disabled={item.disabled}
                                className={cx(styles.expandButton, isExpanded && styles.expandButtonOpen)}
                                onClick={() => toggleExpanded(item.id)}
                              />
                            </span>
                          ) : null}
                          {drill ? (
                            <span className={styles.chevron} aria-hidden>
                              <LucideByName name="ChevronRight" size={iconPx} />
                            </span>
                          ) : null}
                        </span>
                      </div>
                      {detail || drillOpen ? (
                        <div
                          id={detailId}
                          role="region"
                          aria-label={`${item.primary} details`}
                          className={cx(styles.detail, motion.glide, isExpanded && motion.glideOpen)}
                          data-lead={leadOf(item)}
                          data-check={selection === "multiple" || undefined}
                          data-unread-lane={unreadLane || undefined}
                          data-inset={detailInset === "row" ? "row" : undefined}
                          inert={!isExpanded}
                        >
                          <div className={motion.glideInner}>
                            <div className={cx(styles.detailBody, motion.glideFade)}>{item.detail}</div>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })
              : null}
          </div>
        );
      })}
    </div>
  );
}
