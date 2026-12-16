"use client";

import { useId } from "react";
import { CircleCheck, CirclePause, Clock, LoaderCircle, TriangleAlert } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { LucideByName } from "../Button/lucideName";
import { DropdownMenu, type DropdownMenuGroup } from "../DropdownMenu";
import { Switch } from "../Switch";
import { cx } from "../shared/cx";
import { statusWord, type IntegrationTileState } from "./integrationPicker.logic";
import type { IntegrationItem, IntegrationTileSize } from "./IntegrationPicker.types";
import styles from "./IntegrationPicker.module.css";

/**
 * Internal: one integration tile, shared by IntegrationPicker and SetupGuide (not exported from the kit).
 * Every tile ends in a status word and at most one action: Connect (available), or Manage or the sync
 * Switch (connected). An optional overflow menu sits in the head. Connecting and Coming soon are words with no button.
 */
export function IntegrationTile({
  item,
  state,
  size = "default",
  primary = false,
  onConnect,
  onManage,
  onPausedChange,
  menu,
  onMenuSelect,
  row = false,
}: {
  item: IntegrationItem;
  state: IntegrationTileState;
  size?: IntegrationTileSize;
  /** The view's one solid primary (SetupGuide's suggested provider). Default outline. */
  primary?: boolean;
  onConnect?: (id: string) => void;
  onManage?: (id: string) => void;
  /** Connected tiles: a Switch in place of Manage. */
  onPausedChange?: (id: string, paused: boolean) => void;
  /** Overflow menu groups for this tile. */
  menu?: DropdownMenuGroup[];
  onMenuSelect?: (id: string, actionId: string) => void;
  /** IntegrationPicker's narrow list: a divided row with the category under the name, laid out like compact. */
  row?: boolean;
}) {
  const nameId = useId();
  const compact = size === "compact" || row;
  const live = state === "connected" || state === "attention" || state === "paused";
  const action =
    live && onPausedChange ? (
      <Switch size="sm" ariaLabel={`Sync ${item.name}`} checked={!item.paused} onChange={(on) => onPausedChange(item.id, !on)} />
    ) : state === "available" && onConnect ? (
      <Button
        size="sm"
        appearance={primary ? "solid" : "outline"}
        mode={primary ? "primary" : "neutral"}
        aria-describedby={nameId}
        onClick={() => onConnect(item.id)}
      >
        Connect
      </Button>
    ) : live && onManage ? (
      <Button size="sm" appearance="outline" mode="neutral" aria-describedby={nameId} onClick={() => onManage(item.id)}>
        Manage
      </Button>
    ) : null;
  // Compact tiles skip "Not connected": the Connect button says it.
  const word = compact && state === "available" && action ? null : <StatusWord state={state} meta={compact ? undefined : item.meta} />;
  return (
    <li className={cx(styles.tile, compact && styles.tileCompact, row && styles.tileRow, state === "comingSoon" && styles.tileSoon)}>
      <div className={styles.tileHead}>
        <TileLogo item={item} />
        <span className={styles.tileTitle}>
          <span id={nameId} className={styles.name}>
            {item.name}
          </span>
          {row ? (
            item.category ? <span className={styles.category}>{item.category}</span> : null
          ) : compact ? (
            <span className={styles.category}>{item.description}</span>
          ) : item.category ? (
            <span className={styles.category}>{item.category}</span>
          ) : null}
        </span>
        {item.tag ? (
          <Badge size="sm" tone="neutral" className={styles.tag}>
            {item.tag}
          </Badge>
        ) : null}
        {menu?.length ? (
          <DropdownMenu
            className={styles.menu}
            ariaLabel={`${item.name} actions`}
            iconStart="Ellipsis"
            appearance="ghost"
            size="sm"
            align="end"
            groups={menu}
            onSelect={(actionId) => onMenuSelect?.(item.id, actionId)}
          />
        ) : null}
      </div>
      {compact ? null : <p className={styles.description}>{item.description}</p>}
      <div className={styles.tileFoot}>
        {word}
        {action}
      </div>
      {state === "connecting" ? (
        <span className={styles.srOnly} role="status">
          Connecting {item.name}
        </span>
      ) : null}
    </li>
  );
}

/** The tile's 32px mark: the app's own logo on a neutral tile, or its Lucide icon (default Plug). Decorative. */
export function TileLogo({ item, large = false }: { item: IntegrationItem; large?: boolean }) {
  const hasLogo = item.logo != null && item.logo !== false;
  return (
    <span className={cx(large ? styles.detailLogo : styles.logo, hasLogo && styles.logoMark)} aria-hidden="true">
      {hasLogo ? item.logo : <LucideByName name={item.icon ?? "Plug"} size={16} />}
    </span>
  );
}

const STATUS_ICON = {
  connected: CircleCheck,
  attention: TriangleAlert,
  paused: CirclePause,
  connecting: LoaderCircle,
  comingSoon: Clock,
  available: null,
} as const;

function StatusWord({ state, meta }: { state: IntegrationTileState; meta?: string }) {
  const Icon = STATUS_ICON[state];
  return (
    <span className={styles.statusLine}>
      <span
        className={cx(
          styles.status,
          state === "connected" && styles.statusConnected,
          state === "attention" && styles.statusAttention,
          state === "connecting" && styles.statusConnecting,
        )}
      >
        {Icon ? <Icon size={16} strokeWidth={ICON_STROKE} aria-hidden="true" /> : null}
        {statusWord(state)}
      </span>
      {meta ? <span className={styles.tileMeta}>{meta}</span> : null}
    </span>
  );
}
