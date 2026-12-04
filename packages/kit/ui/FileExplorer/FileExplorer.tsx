"use client";

import { useEffect, useId, useMemo, useRef, useState, type RefObject } from "react";
import { BlurCrossfade } from "../BlurCrossfade";
import { Button } from "../Button";
import { Card } from "../Card";
import { CardFooter } from "../Card/CardFooter";
import { Empty } from "../Empty";
import { FilterButton } from "../FilterButton";
import { Input } from "../Input";
import { TreeViewBase } from "../TreeView/TreeView";
import type { TreeViewItem } from "../TreeView/TreeView.types";
import { nisthaAttr } from "../shared/inspect";
import { useKitLabels, type KitLabels } from "../shared/labels";
import motion from "../shared/motion.module.css";
import { StatusDot } from "../shared/statusDot";
import { useFlip } from "../shared/useFlip";
import styles from "./FileExplorer.module.css";
import { STATUS_LETTER, fileIconFor, indexTree, shownTree } from "./fileExplorer.logic";
import type { FileExplorerProps, FileExplorerStatus } from "./FileExplorer.types";

export type { FileExplorerNode, FileExplorerProps, FileExplorerStatus } from "./FileExplorer.types";

function statusWord(labels: KitLabels, status: FileExplorerStatus) {
  if (status === "added") return labels.fileAdded;
  if (status === "deleted") return labels.fileDeleted;
  return labels.fileModified;
}

/** Controlled when `value` is set, otherwise local state; `onChange` hears every change either way. */
function useControllable<T>(value: T | undefined, initial: T, onChange?: (next: T) => void) {
  const [inner, setInner] = useState(initial);
  const current = value !== undefined ? value : inner;
  const set = (next: T) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  return [current, set] as const;
}

/** Sets data-more on the scroller while rows sit below the fold, so the last row fades. */
function useMoreBelow(ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const more = el.scrollHeight - el.scrollTop - el.clientHeight > 1;
      if (more) el.setAttribute("data-more", "");
      else el.removeAttribute("data-more");
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    observer?.observe(el);
    if (el.firstElementChild) observer?.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", update);
      observer?.disconnect();
    };
  }, [ref]);
}

/**
 * A project file tree in a kit Card where every file the agent touched carries M, A or D in a fixed
 * right column, folders holding a change show a dot, a filter keeps matching names (and opens the
 * folders that lead to them), and Only changed hides untouched files. Built on the kit TreeView, with
 * Input, FilterButton, Empty and the Card footer. Only live changes move.
 */
export function FileExplorer({
  tree,
  title,
  open: openProp,
  defaultOpen,
  onOpenChange,
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  onlyChanged: onlyChangedProp,
  defaultOnlyChanged = false,
  onOnlyChangedChange,
  filter: filterProp,
  defaultFilter = "",
  onFilterChange,
  fileIcon,
  className,
  ref,
  ...rest
}: FileExplorerProps) {
  const labels = useKitLabels();
  const heading = title ?? labels.files;
  const filterId = `${useId().replace(/:/g, "")}-filter`;

  const [filter, setFilter] = useControllable(filterProp, defaultFilter, onFilterChange);
  const [onlyChanged, setOnlyChanged] = useControllable(onlyChangedProp, defaultOnlyChanged, onOnlyChangedChange);
  const [userOpen, setUserOpen] = useControllable(openProp, defaultOpen ?? [], onOpenChange);
  const [selected, setSelected] = useControllable<string | undefined>(selectedProp, defaultSelected, (path) => {
    if (path !== undefined) onSelectedChange?.(path);
  });

  const index = useMemo(() => indexTree(tree), [tree]);
  const shown = useMemo(
    () => shownTree(tree, filter, onlyChanged, (name) => fileIcon?.(name) ?? fileIconFor(name)),
    [tree, filter, onlyChanged, fileIcon],
  );
  const filtering = filter.trim() !== "";
  const viewKey = `${filtering ? filter.trim().toLowerCase() : ""}\u0000${onlyChanged ? 1 : 0}`;

  // Folders the person closed that the filter or Only changed had opened; cleared when those change.
  // The announcement for the live region is worked out here too: only the filter result and the
  // Only changed state, and never on first render.
  const [view, setView] = useState({ key: viewKey, filter, onlyChanged, closed: new Set<string>(), notice: "" });
  let { closed, notice } = view;
  if (view.key !== viewKey) {
    closed = new Set();
    notice =
      view.onlyChanged !== onlyChanged
        ? labels.onlyChangedState(onlyChanged)
        : filtering
          ? labels.filesMatch(shown.files)
          : "";
    setView({ key: viewKey, filter, onlyChanged, closed, notice });
  }

  const expanded = useMemo(() => {
    const out = new Set(userOpen);
    for (const path of shown.opened) if (!closed.has(path)) out.add(path);
    return [...out];
  }, [userOpen, shown.opened, closed]);

  const onExpandedChange = (next: string[]) => {
    const nextSet = new Set(next);
    const was = new Set(expanded);
    const user = new Set(userOpen);
    const forcedClosed = new Set(closed);
    for (const path of was) {
      if (nextSet.has(path)) continue;
      user.delete(path);
      if (shown.opened.has(path)) forcedClosed.add(path);
    }
    for (const path of nextSet) {
      if (was.has(path)) continue;
      user.add(path);
      forcedClosed.delete(path);
    }
    if (forcedClosed.size !== closed.size || [...forcedClosed].some((path) => !closed.has(path))) {
      setView((current) => ({ ...current, closed: forcedClosed }));
    }
    setUserOpen([...user]);
  };

  const scrollerRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  useMoreBelow(scrollerRef);
  useFlip(flipRef, viewKey, {
    keyAttr: "data-path",
    ghostLayerRef: ghostRef,
    classes: { rise: motion.riseIn, exit: motion.exit, ghost: styles.ghost, instant: styles.instant },
  });

  const renderEnd = (item: TreeViewItem) => {
    const status = index.status.get(item.id);
    if (status) {
      return (
        <span className={styles.letter} data-status={status} aria-hidden>
          {STATUS_LETTER[status]}
        </span>
      );
    }
    if (item.children && index.dirty.has(item.id)) return <StatusDot tone="neutral" className={styles.folderDot} />;
    return null;
  };

  const itemLabel = (item: TreeViewItem) => {
    const status = index.status.get(item.id);
    if (status) return `${item.label}, ${statusWord(labels, status)}`;
    if (item.children && index.dirty.has(item.id)) return `${item.label}, ${labels.folderHasChanges}`;
    return item.label;
  };

  const empty = shown.items.length === 0;

  return (
    <Card
      {...rest}
      {...nisthaAttr("fileexplorer", rest)}
      ref={ref}
      className={className}
      aria-label={heading}
      size="sm"
    >
      {/* One child in the Card body, so the body's grid gap does not open space under the header. */}
      <div className={styles.inner}>
        <header className={styles.header}>
          <h3 className={styles.title}>{heading}</h3>
          <div className={styles.controls}>
            <div className={styles.filter}>
              <Input
                id={filterId}
                size="sm"
                iconStart="Search"
                placeholder={labels.filterFiles}
                ariaLabel={labels.filterFiles}
                value={filter}
                onChange={setFilter}
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <FilterButton
              size="sm"
              hasDropdown={false}
              toggle={onlyChanged ? "on" : "off"}
              onClick={() => setOnlyChanged(!onlyChanged)}
            >
              {labels.onlyChanged}
            </FilterButton>
          </div>
        </header>
        <div ref={scrollerRef} className={styles.scroller}>
          <div ref={flipRef} className={styles.flip}>
            {empty ? (
              <Empty
                kind="no-results"
                size="sm"
                title={labels.filesMatch(0)}
                actions={
                  <Button size="sm" appearance="outline" mode="neutral" onClick={() => setFilter("")}>
                    {labels.clearFilter}
                  </Button>
                }
              />
            ) : (
              <TreeViewBase
                className={styles.tree}
                label={heading}
                size="sm"
                selection="single"
                showIcons
                items={shown.items}
                expanded={expanded}
                onExpandedChange={onExpandedChange}
                selected={selected ? [selected] : []}
                onSelectedChange={(next) => {
                  if (next[0]) setSelected(next[0]);
                }}
                canSelect={(item) => !item.children}
                glideGroups
                renderEnd={renderEnd}
                itemLabel={itemLabel}
                labelClassName={(item) =>
                  index.status.get(item.id) === "deleted" ? styles.deleted : undefined
                }
                itemAttrs={(item) => ({ "data-path": item.id })}
              />
            )}
            <div ref={ghostRef} className={styles.ghosts} aria-hidden="true" />
          </div>
        </div>
        {selected || onlyChanged ? (
        <CardFooter
          className={styles.footer}
          start={
            selected ? (
              <BlurCrossfade contentKey={selected} duration="fast" className={styles.path}>
                <span className={styles.pathText} title={selected}>
                  {selected}
                </span>
              </BlurCrossfade>
            ) : null
          }
          end={onlyChanged ? <span className={styles.count}>{labels.filesChanged(index.changed)}</span> : null}
        />
        ) : null}
        <p className={styles.srOnly} aria-live="polite">
          {notice}
        </p>
      </div>
    </Card>
  );
}
