"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Avatar } from "../Avatar";
import { BlurCrossfade } from "../BlurCrossfade";
import { Button } from "../Button";
import { Card } from "../Card";
import { CardFooter } from "../Card/CardFooter";
import { DropdownMenu } from "../DropdownMenu";
import { SegmentedControl } from "../SegmentedControl";
import { ShimmerText } from "../ShimmerText";
import { Spinner } from "../Spinner";
import { AgentStatusIcon } from "../shared/agentStatus";
import { cx } from "../shared/cx";
import { useKitLabels, type KitLabels } from "../shared/labels";
import { nisthaAttr } from "../shared/inspect";
import motion from "../shared/motion.module.css";
import {
  arrivalProps,
  useArrivalGlide,
  useArrivals,
} from "../shared/useArrivals";
import styles from "./ToolConnections.module.css";
import {
  PERMISSIONS,
  diffConnections,
  footerCounts,
  isBroken,
  isReconnecting,
  permissionHint,
  permissionWord,
  settleStatuses,
  statusWord,
  toolKey,
  toolLabel,
  type ConnectionsDiff,
  type SettledStatuses,
} from "./toolConnections.logic";
import type {
  ConnectionTool,
  ToolConnection,
  ToolConnectionsProps,
  ToolPermission,
} from "./ToolConnections.types";

export type {
  AvailableTool,
  ConnectionTool,
  ToolConnection,
  ToolConnectionStatus,
  ToolConnectionsProps,
  ToolPermission,
} from "./ToolConnections.types";

const EMPTY_DIFF: ConnectionsDiff = {
  notice: "",
  changedTools: new Set(),
  passed: new Set(),
  reconnected: new Set(),
};

function toMs(value: string) {
  const number = parseFloat(value);
  if (!Number.isFinite(number)) return 0;
  return value.trim().endsWith("ms") ? number : number * 1000;
}

/**
 * When `words` change, the wrapper's width eases from the old width to the new one on the enter
 * tokens, so the header action doesn't jump. Nothing on first render; off under reduced motion
 * (the tokens drop to 0).
 */
function useWidthEase(words: string) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef<{ words: string; width: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const width = el.getBoundingClientRect().width;
    const before = last.current;
    last.current = { words, width };
    if (
      !before ||
      before.words === words ||
      before.width === width ||
      typeof el.animate !== "function"
    )
      return;
    const tokens = getComputedStyle(el);
    const duration = toMs(tokens.getPropertyValue("--motion-enter-duration"));
    if (!duration) return;
    const easing =
      tokens.getPropertyValue("--motion-enter-easing").trim() || "ease-out";
    const animation = el.animate(
      [{ width: `${before.width}px` }, { width: `${width}px` }],
      { duration, easing },
    );
    return () => animation.cancel();
  }, [words]);
  return ref;
}

/** The 28px slot: the app's logo on a neutral tile, else its image URL on the tile, else initials in a square Avatar. */
function Mark({ connection }: { connection: ToolConnection }) {
  if (connection.logo) {
    return (
      <span className={styles.tile} aria-hidden="true">
        {connection.logo}
      </span>
    );
  }
  if (connection.icon) {
    return (
      <span className={styles.tile} aria-hidden="true">
        <img className={styles.tileImage} src={connection.icon} alt="" />
      </span>
    );
  }
  return (
    <span className={styles.avatarSlot} aria-hidden="true">
      <Avatar name={connection.name} shape="square" size="sm" />
    </span>
  );
}

/** A small dot right after the name: success, danger, or a turning ring while testing. The word is hidden text. */
function StatusDot({
  connection,
  labels,
}: {
  connection: ToolConnection;
  labels: KitLabels;
}) {
  const { status } = connection;
  return (
    <span className={styles.dotSlot}>
      <BlurCrossfade contentKey={status} className={styles.dotCell}>
        {status === "testing" ? (
          <Spinner size="sm" className={styles.ring} aria-hidden="true" />
        ) : (
          <span
            className={cx(
              styles.dot,
              isBroken(status) ? styles.dotDanger : styles.dotSuccess,
            )}
            aria-hidden="true"
          />
        )}
      </BlurCrossfade>
      <span className={styles.srOnly}>{statusWord(labels, status)}</span>
    </span>
  );
}

interface RowProps {
  connection: ToolConnection;
  tool: ConnectionTool;
  /** The connection has one tool: the row carries the connection's name, error and Reconnect. */
  single: boolean;
  labels: KitLabels;
  changed: boolean;
  /** Bumps on each reconnect, so the switch rises back in every time. */
  riseKey: number;
  /** The connection was just added: the detail reads "Just connected" and the row rises in. */
  arrived: boolean;
  /** Arrival attributes for the row's li (data-arrived and its place), so its height opens. */
  arrival: ReturnType<typeof arrivalProps>;
  reconnecting: boolean;
  /** In a group, the id of the group's error note, which the locked switch points to. */
  lockedBy: string | undefined;
  onPermissionChange: ToolConnectionsProps["onPermissionChange"];
  onReconnect: (id: string) => void;
  menu: ReactNode;
}

function ToolRow({
  connection,
  tool,
  single,
  labels,
  changed,
  riseKey,
  arrived,
  arrival,
  reconnecting,
  lockedBy,
  onPermissionChange,
  onReconnect,
  menu,
}: RowProps) {
  const uid = useId().replace(/:/g, "");
  const nameId = `${uid}-name`;
  const noteId = `${uid}-note`;
  const broken = isBroken(connection.status);
  const off = tool.permission === "off";
  const name = single ? connection.name : tool.name;
  const detail =
    arrived && single
      ? labels.justConnected
      : single
        ? (tool.description ?? connection.account)
        : tool.description;
  // A single-tool row swaps its switch for Reconnect while broken, and while it reconnects.
  const showReconnect = single && (broken || reconnecting);
  const note =
    single && broken
      ? (connection.error ?? statusWord(labels, connection.status))
      : undefined;
  const items = PERMISSIONS.map((permission) => ({
    value: permission,
    label: permissionWord(labels, permission),
    tooltip: permissionHint(labels, permission),
  }));

  // Reconnect leaves when the row is fixed; if it had focus, focus moves to the switch that replaces it.
  const rowRef = useRef<HTMLLIElement>(null);
  const reconnectFocused = useRef(false);
  useLayoutEffect(() => {
    if (showReconnect || !reconnectFocused.current) return;
    reconnectFocused.current = false;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    rowRef.current
      ?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')
      ?.focus();
  }, [showReconnect]);

  return (
    <li
      {...arrival}
      ref={rowRef}
      className={cx(
        styles.row,
        off && styles.rowOff,
        !single && broken && styles.rowLocked,
        arrived && styles.rowArrived,
      )}
      data-status={connection.status}
      data-permission={tool.permission}
      data-changed={changed || undefined}
      data-risen={riseKey > 0 || undefined}
    >
      {/* Remounts on each live change, so the glow plays once per change. */}
      {changed ? (
        <span
          key={tool.permission}
          className={styles.glow}
          aria-hidden="true"
        />
      ) : null}
      <span className={styles.mark}>
        <Mark connection={connection} />
      </span>
      <span className={styles.text}>
        <span className={styles.nameLine}>
          <span className={styles.name} id={nameId}>
            {name}
          </span>
          {off ? null : <StatusDot connection={connection} labels={labels} />}
        </span>
        {note ? (
          <span className={cx(styles.note, motion.fadeIn)} id={noteId}>
            {note}
          </span>
        ) : detail ? (
          <span className={styles.detail}>{detail}</span>
        ) : null}
      </span>
      <span className={styles.end}>
        {showReconnect ? (
          <Button
            size="sm"
            appearance="outline"
            mode="neutral"
            loading={reconnecting}
            aria-describedby={note ? `${nameId} ${noteId}` : nameId}
            onFocus={() => (reconnectFocused.current = true)}
            onClick={() => onReconnect(connection.id)}
          >
            {labels.reconnect}
          </Button>
        ) : (
          <span
            key={riseKey}
            className={cx(styles.switch, riseKey > 0 && motion.riseIn)}
          >
            <SegmentedControl
              size="sm"
              ariaLabel={labels.permissionGroup(
                single ? connection.name : toolLabel(connection, tool.name),
              )}
              items={items}
              value={tool.permission}
              disabled={broken}
              describedBy={broken ? lockedBy : undefined}
              onChange={(value) =>
                onPermissionChange(
                  connection.id,
                  tool.id,
                  value as ToolPermission,
                )
              }
            />
          </span>
        )}
        {menu}
      </span>
    </li>
  );
}

/**
 * The agent's tools in one flat kit Card list, one row per tool: a 28px logo slot, the name with a
 * small status dot, a muted detail line, and an Off / Ask / Allow switch. A connection with several
 * tools gets a quiet label above its rows. A broken connection shows its error in danger text and
 * Reconnect (in place of the switch on a single-tool row). Presentational: the app tests, reconnects
 * and stores permissions. Only reconnect results, test results and permission changes are announced,
 * and only live changes move.
 */
export function ToolConnections({
  connections,
  onPermissionChange,
  onTest,
  testing = false,
  onReconnect,
  onDisconnect,
  available,
  onConnect,
  title,
  className,
  ref,
  ...rest
}: ToolConnectionsProps) {
  const labels = useKitLabels();
  const heading = title ?? labels.toolConnections;
  const groupUid = useId().replace(/:/g, "");

  // Each connection's last status other than testing, so testing reads as a test or a reconnect.
  const [frame, setFrame] = useState(() => ({
    connections,
    diff: EMPTY_DIFF,
    rises: new Map<string, number>(),
    settled: settleStatuses(new Map(), connections) as SettledStatuses,
  }));
  let { diff, rises, settled } = frame;
  if (frame.connections !== connections) {
    diff = diffConnections(frame.connections, connections, settled, labels);
    if (diff.reconnected.size > 0) {
      rises = new Map(rises);
      for (const id of diff.reconnected)
        rises.set(id, (rises.get(id) ?? 0) + 1);
    }
    settled = settleStatuses(settled, connections);
    setFrame({ connections, diff, rises, settled });
  }

  // The footer line shows once a Test all run has started, and stays (its counts follow the statuses).
  const [tested, setTested] = useState(testing);
  if (testing && !tested) setTested(true);
  const counts = footerCounts(connections);
  const allHealthy = counts.total > 0 && counts.ok === counts.total;
  const statusLine = testing
    ? labels.testingCount(counts.testing || counts.total)
    : tested
      ? labels.healthyCount(counts.ok, counts.total)
      : null;

  const testAllRef = useWidthEase(testing ? labels.testing : labels.testAll);
  const listRef = useRef<HTMLUListElement>(null);
  const arrived = useArrivals(connections.map((connection) => connection.id));
  useArrivalGlide(listRef, arrived);

  const connectMenu =
    onConnect && available && available.length > 0 ? (
      <DropdownMenu
        trigger={labels.connectTool}
        iconStart="Plus"
        appearance="ghost"
        mode="neutral"
        size="sm"
        align="start"
        groups={[
          {
            items: available.map((tool) => ({
              id: tool.id,
              label: tool.name,
              description: tool.description,
              avatar: { shape: "square" as const },
            })),
          },
        ]}
        onSelect={(id) => onConnect(id)}
      />
    ) : null;

  const hasFooter = Boolean(statusLine);
  const reconnect = onReconnect;
  const reconnecting = new Set(
    connections.filter((c) => isReconnecting(c, settled)).map((c) => c.id),
  );

  const menuFor = (connection: ToolConnection) =>
    onDisconnect && connection.status !== "disconnected" ? (
      <DropdownMenu
        ariaLabel={`${connection.name} ${labels.moreActions}`}
        iconStart="Ellipsis"
        appearance="ghost"
        size="sm"
        align="end"
        groups={[
          {
            items: [
              { id: "disconnect", label: labels.disconnect, danger: true },
            ],
          },
        ]}
        onSelect={() => onDisconnect(connection.id)}
      />
    ) : null;

  return (
    <Card
      {...rest}
      {...nisthaAttr("toolconnections", rest)}
      ref={ref}
      className={className}
      aria-label={heading}
      size="sm"
    >
      {/* One child in the Card body, so the body's grid gap does not open space under the header. */}
      <div className={styles.inner}>
        <header className={styles.header}>
          <h3 className={styles.title}>{heading}</h3>
          <span ref={testAllRef} className={styles.testAll}>
            <Button
              size="sm"
              appearance="ghost"
              mode="neutral"
              loading={testing}
              onClick={() => onTest()}
            >
              {testing ? labels.testing : labels.testAll}
            </Button>
          </span>
        </header>
        <ul ref={listRef} className={styles.list} aria-label={heading}>
          {connections.map((connection) => {
            const single = connection.tools.length === 1;
            const isNew = arrived.has(connection.id);
            const broken = isBroken(connection.status);
            const isReconnecting = reconnecting.has(connection.id);
            const labelId = `${groupUid}-${connection.id}-label`;
            const noteId = `${groupUid}-${connection.id}-note`;
            const rows = connection.tools.map((tool) => (
              <ToolRow
                key={tool.id}
                connection={connection}
                tool={tool}
                single={single}
                labels={labels}
                changed={diff.changedTools.has(toolKey(connection.id, tool.id))}
                riseKey={rises.get(connection.id) ?? 0}
                arrived={isNew}
                arrival={single ? arrivalProps(arrived, connection.id) : {}}
                reconnecting={isReconnecting}
                lockedBy={single ? undefined : noteId}
                onPermissionChange={onPermissionChange}
                onReconnect={reconnect}
                menu={single ? menuFor(connection) : null}
              />
            ));
            if (single) return rows;
            // Several tools: a quiet label above the group (not a panel), with the error and Reconnect when broken.
            return (
              <li
                key={connection.id}
                {...arrivalProps(arrived, connection.id)}
                className={cx(styles.group, isNew && styles.rowArrived)}
                data-status={connection.status}
              >
                <div className={styles.groupHead}>
                  <span className={styles.groupText}>
                    <span className={styles.groupLabel} id={labelId}>
                      {[
                        connection.name,
                        isNew ? labels.justConnected : connection.account,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    {broken ? (
                      <span
                        className={cx(styles.note, motion.fadeIn)}
                        id={noteId}
                      >
                        {connection.error ??
                          statusWord(labels, connection.status)}
                      </span>
                    ) : null}
                  </span>
                  {broken || isReconnecting ? (
                    <Button
                      size="sm"
                      appearance="outline"
                      mode="neutral"
                      loading={isReconnecting}
                      aria-describedby={
                        broken ? `${labelId} ${noteId}` : labelId
                      }
                      onClick={() => reconnect(connection.id)}
                    >
                      {labels.reconnect}
                    </Button>
                  ) : null}
                  {menuFor(connection)}
                </div>
                <ul className={styles.list} aria-labelledby={labelId}>
                  {rows}
                </ul>
              </li>
            );
          })}
        </ul>
        {/* Connect a tool gets its own line under the list, so the footer line never has to share its width. */}
        {connectMenu ? (
          <div className={styles.connect}>{connectMenu}</div>
        ) : null}
        {/* The status line glides open the first time a Test all run starts. */}
        <div className={cx(motion.glide, hasFooter && motion.glideOpen)}>
          <div className={motion.glideInner}>
            {hasFooter ? (
              <CardFooter
                className={styles.footer}
                start={
                  statusLine ? (
                    <span
                      className={styles.statusLine}
                      data-testing={testing || undefined}
                    >
                      {testing ? (
                        <ShimmerText size="sm" className={styles.shimmer}>
                          {statusLine}
                        </ShimmerText>
                      ) : (
                        <>
                          {allHealthy ? (
                            <AgentStatusIcon
                              key="healthy"
                              status="done"
                              size={14}
                              className={motion.strokeDraw}
                            />
                          ) : null}
                          <span>{statusLine}</span>
                        </>
                      )}
                    </span>
                  ) : null
                }
              />
            ) : null}
          </div>
        </div>
        <p className={styles.srOnly} aria-live="polite">
          {diff.notice}
        </p>
      </div>
    </Card>
  );
}
