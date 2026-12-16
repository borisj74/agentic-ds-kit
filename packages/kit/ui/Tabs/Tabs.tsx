"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import type { TabItem, TabsProps } from "./Tabs.types";
import { Count } from "../Count";
import { DropdownMenu } from "../DropdownMenu";
import { LucideByName } from "../Button/lucideName";
import { cx } from "../shared/cx";
import { mergeRefs } from "../shared/mergeRefs";
import { useKitLabels } from "../shared/labels";
import styles from "./Tabs.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { TabsProps, TabItem, TabsSize, TabsVariant, TabsOverflow, TabsActivation, TabsOrientation } from "./Tabs.types";

function firstEnabledId(items: TabsProps["items"], preferred?: string) {
  if (preferred && items.some((item) => item.id === preferred && !item.disabled)) {
    return preferred;
  }
  return items.find((item) => !item.disabled)?.id;
}

/** Vertical tabs fold back into the horizontal row below this container width (rem), as the CSS @container does. */
const VERTICAL_MIN_REM = 40;

function px(value: string) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** The tabs shown in the list: the first `count`, with the selected tab swapped in when it would be hidden. */
function visibleTabs(items: TabItem[], count: number, selected: string | undefined) {
  if (count >= items.length) return items;
  const shown = items.slice(0, Math.max(1, count));
  if (selected && !shown.some((item) => item.id === selected)) {
    const picked = items.find((item) => item.id === selected);
    if (picked) shown[shown.length - 1] = picked;
  }
  return shown;
}

export function Tabs({
  items,
  value,
  defaultValue,
  onChange,
  size = "md",
  variant = "line",
  overflow = "scroll",
  activation = "automatic",
  orientation = "horizontal",
  fill = false,
  ariaLabel = "Tabs",
  className,
  ref,
  ...rest
}: TabsProps) {
  const labels = useKitLabels();
  const baseId = useId();
  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(() => firstEnabledId(items, defaultValue) ?? items[0]?.id);
  const selected = (isControlled ? value : internal) ?? items[0]?.id;
  const selectedItem = items.find((item) => item.id === selected) ?? items.find((item) => !item.disabled) ?? items[0];
  const [focusId, setFocusId] = useState<string | undefined>(undefined);
  // Panels mount the first time their tab is shown and then stay mounted, hidden, so their state
  // (form inputs, scroll position) survives a switch. Only the shown one is rendered.
  const [visited, setVisited] = useState<ReadonlySet<string>>(() => new Set(selectedItem ? [selectedItem.id] : []));
  if (selectedItem && !visited.has(selectedItem.id)) setVisited(new Set([...visited, selectedItem.id]));

  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());
  const tabWidths = useRef(new Map<string, number>());
  const [indicator, setIndicator] = useState({ left: 0, top: 0, width: 0, height: 0, ready: false, glide: false });
  const [visibleCount, setVisibleCount] = useState(items.length);
  const placedAxis = useRef<string | null>(null);

  const isVertical = orientation === "vertical";
  // Vertical tabs are the line look only and never fold into a More menu.
  const look = isVertical ? "line" : variant;
  const isMore = overflow === "more" && !isVertical;
  // A vertical list in a narrow container shows as the horizontal row (CSS @container); this keeps
  // aria-orientation, the arrow keys and the indicator on the axis the user sees.
  const [stacked, setStacked] = useState(false);
  const axis = isVertical && !stacked ? "vertical" : "horizontal";
  const shown = isMore ? visibleTabs(items, visibleCount, selectedItem?.id) : items;
  const hidden = isMore ? items.filter((item) => !shown.includes(item)) : [];
  // Re-measure tab widths when anything that changes them changes.
  const signature = `${size}|${look}|${items
    .map((item) => `${item.id}:${item.label}:${item.count ?? ""}:${item.icon ? 1 : 0}`)
    .join(",")}`;

  function select(id: string) {
    const item = items.find((entry) => entry.id === id);
    if (!item || item.disabled) return;
    setFocusId(id);
    if (!isControlled) setInternal(id);
    onChange?.(id);
  }

  useLayoutEffect(() => {
    tabWidths.current.clear();
  }, [signature]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!isVertical || !root) {
      setStacked(false);
      return;
    }
    const node = root;
    function measure() {
      const rem = px(getComputedStyle(document.documentElement).fontSize) || 16;
      const next = node.clientWidth < VERTICAL_MIN_REM * rem;
      setStacked((current) => (current === next ? current : next));
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [isVertical]);

  // overflow="more": fit as many tabs as the row holds and move the rest into the More menu.
  useLayoutEffect(() => {
    if (!isMore) return;
    function measure() {
      const root = rootRef.current;
      const list = listRef.current;
      if (!root || !list) return;
      tabRefs.current.forEach((node, id) => tabWidths.current.set(id, node.offsetWidth));
      if (items.some((item) => !tabWidths.current.has(item.id))) {
        setVisibleCount(items.length);
        return;
      }
      const listStyle = getComputedStyle(list);
      const gap = px(listStyle.columnGap);
      const padding = px(listStyle.paddingLeft) + px(listStyle.paddingRight);
      const available = root.clientWidth;
      const widths = items.map((item) => tabWidths.current.get(item.id) ?? 0);
      const total = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, items.length - 1) + padding;
      let next = items.length;
      if (total > available) {
        const more = moreRef.current;
        const moreWidth = more ? more.offsetWidth + px(getComputedStyle(more).marginLeft) : 0;
        const budget = available - moreWidth - padding;
        let used = 0;
        next = 0;
        for (const width of widths) {
          const add = (next === 0 ? 0 : gap) + width;
          if (used + add > budget) break;
          used += add;
          next += 1;
        }
        next = Math.max(1, next);
      }
      setVisibleCount((current) => (current === next ? current : next));
    }
    measure();
    const observer = new ResizeObserver(measure);
    if (rootRef.current) observer.observe(rootRef.current);
    return () => observer.disconnect();
  }, [isMore, signature, visibleCount, items]);

  useLayoutEffect(() => {
    function update() {
      const list = listRef.current;
      const active = selected ? tabRefs.current.get(selected) : undefined;
      if (!list || !active) {
        setIndicator((current) => ({ ...current, ready: false, glide: false }));
        return;
      }
      // The first placement lands in place; after that the underline glides between tabs. A switch
      // between the column and the row lands in place too, so the bar never sweeps across axes.
      const sameAxis = placedAxis.current === axis;
      placedAxis.current = axis;
      setIndicator((current) => ({
        left: active.offsetLeft,
        top: active.offsetTop,
        width: active.offsetWidth,
        height: active.offsetHeight,
        ready: true,
        glide: current.ready && sameAxis,
      }));
    }

    update();
    const observer = new ResizeObserver(update);
    if (listRef.current) observer.observe(listRef.current);
    tabRefs.current.forEach((node) => observer.observe(node));
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [selected, size, look, axis, items, visibleCount]);

  function onListKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const enabled = shown.filter((item) => !item.disabled);
    if (enabled.length === 0) return;
    const from = activation === "manual" ? (focusId ?? selected) : selected;
    const index = enabled.findIndex((item) => item.id === from);
    const current = index < 0 ? 0 : index;
    let next = current;
    // Vertical: Up and Down only. Horizontal keeps Left/Right and also takes Up/Down, as before.
    const nextKeys = axis === "vertical" ? ["ArrowDown"] : ["ArrowRight", "ArrowDown"];
    const prevKeys = axis === "vertical" ? ["ArrowUp"] : ["ArrowLeft", "ArrowUp"];
    if (nextKeys.includes(event.key)) next = (current + 1) % enabled.length;
    else if (prevKeys.includes(event.key)) next = (current - 1 + enabled.length) % enabled.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = enabled.length - 1;
    else return;
    event.preventDefault();
    const target = enabled[next].id;
    if (activation === "manual") setFocusId(target);
    else select(target);
    tabRefs.current.get(target)?.focus();
  }

  if (!selectedItem) return null;
  const showPanel = selectedItem.content != null && selectedItem.content !== false;
  const stopId = activation === "manual" && focusId && shown.some((item) => item.id === focusId) ? focusId : selected;

  return (
    <div
      {...rest} {...nisthaAttr("tabs", rest)}
      ref={mergeRefs(ref, rootRef)}
      className={cx(
        styles.tabs,
        styles[size],
        styles[look],
        isVertical ? styles.vertical : styles[overflow],
        !showPanel && styles.listOnly,
        fill && showPanel && styles.fill,
        className,
      )}
    >
      <div
        ref={listRef}
        role="tablist"
        aria-label={ariaLabel}
        aria-orientation={axis === "vertical" ? "vertical" : undefined}
        data-axis={isVertical ? axis : undefined}
        className={styles.list}
        onKeyDown={onListKeyDown}
      >
        <span
          className={styles.indicator}
          data-ready={indicator.ready ? "" : undefined}
          data-glide={indicator.glide ? "" : undefined}
          aria-hidden
          style={
            look === "line" && axis === "vertical"
              ? {
                  // Vertical: a one-pixel bar on the start edge scaled to the tab's height.
                  transform: `translateY(${indicator.top}px) scaleY(${indicator.height})`,
                  height: 1,
                }
              : look === "line"
              ? {
                  // A one-pixel bar scaled to the tab's width, so moving between tabs is transform only.
                  transform: `translate(${indicator.left}px, ${indicator.top}px) scaleX(${indicator.width})`,
                  width: 1,
                  height: indicator.height,
                }
              : {
                  transform: `translate(${indicator.left}px, ${indicator.top}px)`,
                  width: indicator.width,
                  height: indicator.height,
                }
          }
        />
        {shown.map((item) => {
          const isSelected = item.id === selected;
          const triggerId = `${baseId}-trigger-${item.id}`;
          const panelId = `${baseId}-panel-${item.id}`;
          return (
            <button
              key={item.id}
              id={triggerId}
              ref={(node) => {
                if (node) tabRefs.current.set(item.id, node);
                else tabRefs.current.delete(item.id);
              }}
              type="button"
              role="tab"
              className={styles.trigger}
              aria-selected={isSelected}
              aria-controls={showPanel ? panelId : undefined}
              tabIndex={item.id === stopId ? 0 : -1}
              disabled={item.disabled}
              data-state={isSelected ? "active" : "inactive"}
              onClick={() => select(item.id)}
            >
              {item.icon ? <LucideByName name={item.icon} size={16} className={styles.icon} /> : null}
              {isVertical ? <span className={styles.label}>{item.label}</span> : item.label}
              {typeof item.count === "number" ? (
                <Count count={item.count} max={Number.POSITIVE_INFINITY} intent="neutral" subtle size={size === "lg" ? "md" : "sm"} disabled={item.disabled} />
              ) : null}
            </button>
          );
        })}
      </div>
      {isMore ? (
        <div ref={moreRef} className={cx(styles.moreSlot, hidden.length === 0 && styles.moreSlotIdle)} aria-hidden={hidden.length === 0 || undefined}>
          <DropdownMenu
            trigger={labels.moreTabs}
            iconEnd="ChevronDown"
            appearance="ghost"
            mode="neutral"
            size={size === "lg" ? "md" : "sm"}
            align="end"
            disabled={hidden.length === 0}
            groups={[
              {
                items: hidden.map((item) => ({
                  id: item.id,
                  label: typeof item.count === "number" ? `${item.label} (${item.count})` : item.label,
                  icon: item.icon,
                  disabled: item.disabled,
                })),
              },
            ]}
            onSelect={select}
          />
        </div>
      ) : null}
      {items
        .filter((item) => visited.has(item.id) && item.content != null && item.content !== false)
        .map((item) => {
          const active = item.id === selectedItem.id;
          return (
            <div
              key={item.id}
              id={`${baseId}-panel-${item.id}`}
              role="tabpanel"
              className={cx(styles.content, active ? styles.panelActive : styles.panelHidden)}
              aria-labelledby={`${baseId}-trigger-${item.id}`}
              tabIndex={active ? 0 : -1}
              inert={!active || undefined}
            >
              {item.content}
            </div>
          );
        })}
    </div>
  );
}
