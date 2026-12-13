"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Drawer } from "../Drawer";
import { Empty } from "../Empty";
import { Input } from "../Input";
import { SegmentedControl } from "../SegmentedControl";
import { Select } from "../Select";
import { Skeleton } from "../Skeleton";
import { LoadError } from "../LoadError";
import { cx } from "../shared/cx";
import { mergeRefs } from "../shared/mergeRefs";
import { useNarrow } from "../shared/useNarrow";
import { CONNECTED_CATEGORY, connectedCount, drawerState, filterItems, isConnected, tileState } from "./integrationPicker.logic";
import { IntegrationTile, TileLogo } from "./IntegrationTile";
import type { IntegrationPickerProps } from "./IntegrationPicker.types";
import styles from "./IntegrationPicker.module.css";
import { nisthaAttr } from "../shared/inspect";

export type {
  IntegrationPickerProps,
  IntegrationItem,
  IntegrationStatus,
  IntegrationConnectFlow,
  IntegrationTileSize,
  IntegrationColumns,
  IntegrationHeaderLayout,
  IntegrationNarrowLayout,
} from "./IntegrationPicker.types";

/**
 * A filterable catalogue of integrations: search, a category filter (with an optional Connected segment)
 * and one tile per provider. Every tile ends in a status word and at most one action: Connect, Manage or
 * the sync Switch, with an optional overflow menu in the tile head.
 * connectFlow "detail" opens a Drawer with the item's detail, what it can access, and Connect or Disconnect.
 * Opt-in: flush (no card of its own), headerLayout "inline" (title, search and categories on one row),
 * narrowLayout "list" (under 40rem of picker width, one divided list, a category Select and narrowLimit rows
 * before "Show n more") and item.logo (the app's own mark on the tile).
 * Built on kit Input, SegmentedControl, Select, Button, Badge, Drawer and Empty.
 */
export function IntegrationPicker({
  items,
  title = "Integrations",
  note,
  query: queryProp,
  onQueryChange,
  category: categoryProp,
  onCategoryChange,
  categories,
  showConnected = false,
  connectFlow = "direct",
  tileSize = "default",
  columns = "auto",
  hideHeader = false,
  flush = false,
  headerLayout = "stacked",
  narrowLayout = "grid",
  narrowLimit,
  onPausedChange,
  tileMenu,
  onTileAction,
  onConnect,
  onManage,
  onDisconnect,
  selectedId: selectedProp,
  defaultSelectedId = null,
  onSelectedChange,
  connectingId,
  onRequest,
  loading = false,
  error,
  onRetry,
  className,
  ref,
  ...rest
}: IntegrationPickerProps) {
  const titleId = useId();
  const searchId = useId();
  const categoryId = useId();
  const [ownQuery, setOwnQuery] = useState("");
  const [ownCategory, setOwnCategory] = useState("all");
  const [ownSelected, setOwnSelected] = useState<string | null>(defaultSelectedId);
  const [showAll, setShowAll] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  // 40 = --grid-breakpoint-sm in rem (a ResizeObserver cannot read var()); only list mode switches.
  const { ref: narrowRef, narrow: underSm } = useNarrow<HTMLElement>(40);
  const rootRef = useMemo(() => mergeRefs<HTMLElement>(narrowRef, ref), [narrowRef, ref]);
  const listMode = narrowLayout === "list" && underSm;
  const query = queryProp ?? ownQuery;
  const category = categoryProp ?? ownCategory;
  const selectedId = selectedProp === undefined ? ownSelected : selectedProp;
  const setQuery = (next: string) => {
    if (queryProp === undefined) setOwnQuery(next);
    setShowAll(false);
    onQueryChange?.(next);
  };
  const setCategory = (next: string) => {
    if (categoryProp === undefined) setOwnCategory(next);
    setShowAll(false);
    onCategoryChange?.(next);
  };
  const select = (id: string | null) => {
    if (selectedProp === undefined) setOwnSelected(id);
    onSelectedChange?.(id);
  };

  const detail = connectFlow === "detail";
  const allCategories =
    categories ?? items.reduce<string[]>((list, item) => (item.category && !list.includes(item.category) ? [...list, item.category] : list), []);
  const connected = connectedCount(items);
  const segments = [
    { value: "all", label: "All" },
    ...(showConnected ? [{ value: CONNECTED_CATEGORY, label: `Connected ${connected}` }] : []),
    ...allCategories.map((name) => ({ value: name, label: name })),
  ];
  const shown = filterItems(items, category, query);
  const needle = query.trim();
  const selected = detail && selectedId ? items.find((item) => item.id === selectedId) : undefined;
  const drawer = selected ? drawerState(selected, connectingId) : undefined;
  const lead = [connected ? `${connected} connected` : null, note].filter(Boolean).join(" · ");
  const limited = listMode && narrowLimit !== undefined && !showAll && shown.length > narrowLimit;
  const visible = limited ? shown.slice(0, narrowLimit) : shown;
  const hidden = shown.length - visible.length;

  /** Show n more: the hidden rows appear and focus moves to the first of them (its action, else the list). */
  function revealAll() {
    const first = visible.length;
    setShowAll(true);
    requestAnimationFrame(() => {
      const list = listRef.current;
      const row = list?.children[first] as HTMLElement | undefined;
      const target = row?.querySelector<HTMLElement>("button, [href], input") ?? list;
      target?.focus();
    });
  }

  return (
    <section {...rest} {...nisthaAttr("integrationpicker", rest)} ref={rootRef} className={cx(styles.card, flush && styles.flush, className)} aria-labelledby={titleId} aria-busy={loading || undefined}>
      <div className={cx(styles.toolbar, headerLayout === "inline" && styles.toolbarInline)}>
        <header className={cx(styles.header, hideHeader && styles.srOnly)}>
          <h3 id={titleId} className={styles.title}>
            {title}
          </h3>
          {lead ? <span className={styles.note}>{lead}</span> : null}
        </header>

        <div className={styles.controls}>
          <Input
            id={searchId}
            className={styles.search}
            type="search"
            size="sm"
            iconStart="Search"
            placeholder={`Search ${title.toLowerCase()}`}
            ariaLabel={`Search ${title.toLowerCase()}`}
            value={query}
            onChange={setQuery}
          />
          {segments.length > 1 ? (
            listMode ? (
              <Select
                id={categoryId}
                className={styles.categorySelect}
                size="sm"
                ariaLabel="Category"
                options={segments.map((segment) => (segment.value === "all" ? { ...segment, label: "All categories" } : segment))}
                value={category}
                onChange={(value) => setCategory(value as string)}
              />
            ) : (
              // One row of categories; on a narrow card the row scrolls instead of wrapping.
              <div className={styles.categories}>
                <SegmentedControl className={styles.segments} size="sm" ariaLabel="Category" value={category} onChange={setCategory} items={segments} />
              </div>
            )
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className={cx(styles.grid, columns === 3 && styles.gridThree, listMode && styles.gridList)}>
          {(columns === 3 && !listMode ? [0, 1, 2, 3, 4, 5] : [0, 1, 2]).map((tile) => (
            <Skeleton key={tile} shape="rect" width="100%" height="calc(var(--space-16) * 2)" />
          ))}
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={onRetry} />
      ) : shown.length === 0 ? (
        <Empty
          className={styles.empty}
          title={
            needle
              ? `No integrations match “${needle}”`
              : category === CONNECTED_CATEGORY
                ? "Nothing connected yet"
                : "No integrations in this category"
          }
          description={category === CONNECTED_CATEGORY && !needle ? "Connect one and it shows here." : "Try a category, or request one and we’ll let you know when it’s ready."}
          icon={category === CONNECTED_CATEGORY && !needle ? "Unplug" : "Search"}
          actions={
            onRequest ? (
              <Button size="sm" appearance="outline" mode="neutral" onClick={onRequest}>
                Request an integration
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <ul
            ref={listRef}
            key={`${category}|${needle}`}
            tabIndex={-1}
            className={cx(
              styles.grid,
              tileSize === "compact" && styles.gridCompact,
              columns === 3 && styles.gridThree,
              listMode && styles.gridList,
            )}
            aria-label={`${title}: ${shown.length} shown`}
          >
            {visible.map((item) => (
              <IntegrationTile
                key={item.id}
                item={item}
                // The open drawer owns Connecting…, so the tile behind it keeps its plain state.
                state={tileState(item, selected?.id === item.id ? undefined : connectingId)}
                size={tileSize}
                row={listMode}
                onConnect={detail ? select : onConnect}
                onManage={detail ? select : onManage}
                onPausedChange={onPausedChange}
                menu={tileMenu?.(item)}
                onMenuSelect={onTileAction}
              />
            ))}
          </ul>
          {limited ? (
            <Button className={styles.showMore} size="sm" appearance="ghost" mode="neutral" iconEnd="ChevronDown" onClick={revealAll}>
              {`Show ${hidden} more`}
            </Button>
          ) : null}
        </>
      )}

      {detail ? (
        <Drawer
          open={Boolean(selected)}
          title={selected?.name ?? title}
          description={selected ? [selected.category, selected.publisher].filter(Boolean).join(" · ") || undefined : undefined}
          onClose={() => select(null)}
          footer={
            selected && drawer ? (
              <>
                {drawer.action === "disconnect" && onDisconnect ? (
                  <Button appearance="outline" mode="danger" onClick={() => onDisconnect(selected.id)}>
                    Disconnect
                  </Button>
                ) : drawer.action === "connect" || drawer.action === "connecting" ? (
                  <Button
                    appearance="solid"
                    mode="primary"
                    disabled={drawer.action === "connecting"}
                    iconStart={drawer.action === "connecting" ? "LoaderCircle" : undefined}
                    onClick={() => onConnect(selected.id)}
                  >
                    {drawer.action === "connecting" ? "Connecting…" : `Connect ${selected.name}`}
                  </Button>
                ) : null}
                <Button appearance="outline" mode="neutral" onClick={() => select(null)}>
                  Close
                </Button>
              </>
            ) : undefined
          }
        >
          {selected && drawer ? (
            <div className={styles.detail}>
              <div className={styles.identity}>
                <TileLogo item={selected} large />
                <Badge tone={drawer.tone} size="sm" appearance="soft">
                  {drawer.label}
                </Badge>
              </div>
              <p className={styles.about}>{selected.about ?? selected.description}</p>
              {selected.connectedNote && isConnected(selected) ? <p className={styles.meta}>{selected.connectedNote}</p> : null}
              {selected.permissions?.length ? (
                <div className={styles.permissions}>
                  <h4 className={styles.subtitle}>{isConnected(selected) ? "It can" : "Once connected, it can"}</h4>
                  <ul className={styles.permissionList}>
                    {selected.permissions.map((permission) => (
                      <li key={permission}>{permission}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p role="status" className={styles.srOnly}>
                {drawer.action === "connecting" ? `Connecting ${selected.name}` : ""}
              </p>
            </div>
          ) : (
            <span />
          )}
        </Drawer>
      ) : null}
    </section>
  );
}
