"use client";

import { useId, useState } from "react";
import { CircleCheck, CircleDotDashed, CircleX, Plug, Unplug, type LucideIcon } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Avatar } from "../Avatar";
import { BlurCrossfade } from "../BlurCrossfade";
import { Button } from "../Button";
import { Card } from "../Card";
import { SegmentedControl } from "../SegmentedControl";
import { ShimmerText } from "../ShimmerText";
import { cx } from "../shared/cx";
import { useKitLabels, type KitLabels } from "../shared/labels";
import { nisthaAttr } from "../shared/inspect";
import motion from "../shared/motion.module.css";
import styles from "./ToolConnections.module.css";
import {
  PERMISSIONS,
  diffConnections,
  isBroken,
  permissionWord,
  statusWord,
  toolKey,
  toolLabel,
  type ConnectionAction,
  type ConnectionsDiff,
} from "./toolConnections.logic";
import type { ToolConnection, ToolConnectionStatus, ToolConnectionsProps, ToolPermission } from "./ToolConnections.types";

export type { ConnectionTool, ToolConnection, ToolConnectionStatus, ToolConnectionsProps, ToolPermission } from "./ToolConnections.types";

const STATUS_ICON: Record<Exclude<ToolConnectionStatus, "testing">, LucideIcon> = {
  connected: CircleCheck,
  error: CircleX,
  disconnected: Unplug,
};

const EMPTY_DIFF: ConnectionsDiff = { notice: "", changedTools: new Set(), passed: new Set(), reconnected: new Set() };

interface ConnectionRowProps {
  connection: ToolConnection;
  labels: KitLabels;
  open: boolean;
  onToggle: () => void;
  changedTools: ReadonlySet<string>;
  passed: boolean;
  /** Bumps on each reconnect, so the tools rise back in every time. */
  riseKey: number;
  onPermissionChange: ToolConnectionsProps["onPermissionChange"];
  onTest: (id: string) => void;
  onReconnect: (id: string) => void;
  onDisconnect: ((id: string) => void) | undefined;
}

function ConnectionRow({
  connection,
  labels,
  open,
  onToggle,
  changedTools,
  passed,
  riseKey,
  onPermissionChange,
  onTest,
  onReconnect,
  onDisconnect,
}: ConnectionRowProps) {
  const uid = useId().replace(/:/g, "");
  const reasonId = `${uid}-reason`;
  const statusId = `${uid}-status`;
  const nameId = `${uid}-name`;
  const panelId = `${uid}-tools`;
  const { status } = connection;
  const broken = isBroken(status);
  const testing = status === "testing";
  const StatusIcon = testing ? CircleDotDashed : STATUS_ICON[status];
  const reason = broken ? connection.error : undefined;
  const detail = [connection.account, connection.lastChecked].filter(Boolean).join(" · ");
  const permissionItems = PERMISSIONS.map((permission) => ({ value: permission, label: permissionWord(labels, permission) }));

  return (
    <li className={styles.connection} data-status={status} data-passed={passed || undefined} data-risen={riseKey > 0 || undefined}>
      <div className={styles.head}>
        <span className={styles.media}>
          <Avatar name={connection.name} src={connection.icon} shape="square" size="sm" />
        </span>
        <span className={styles.text}>
          <span className={styles.name} id={nameId}>
            {connection.name}
          </span>
          {detail ? <span className={styles.detail}>{detail}</span> : null}
          {reason ? (
            <span className={styles.reason} id={reasonId}>
              {reason}
            </span>
          ) : null}
        </span>
        <span className={styles.end}>
          <span className={cx(styles.state, styles[status])} id={statusId}>
            <BlurCrossfade contentKey={status} className={styles.mark}>
              <StatusIcon
                aria-hidden="true"
                size={16}
                strokeWidth={ICON_STROKE}
                className={cx(styles.icon, passed && motion.strokeDraw, passed && styles.passSettle)}
              />
            </BlurCrossfade>
            {testing ? (
              <ShimmerText size="sm" className={styles.word}>
                {labels.testing}
              </ShimmerText>
            ) : (
              <span className={styles.word}>{statusWord(labels, status)}</span>
            )}
          </span>
          {/* One action, in one place: Test, or Reconnect when broken. The same Button stays mounted
              across the swap, so focus stays on it after a reconnect. */}
          <Button
            size="sm"
            appearance="outline"
            mode="neutral"
            loading={testing}
            aria-describedby={`${nameId} ${statusId}`}
            onClick={() => (broken ? onReconnect(connection.id) : onTest(connection.id))}
          >
            {broken ? labels.reconnect : labels.test}
          </Button>
        </span>
      </div>
      {connection.tools.length > 0 || onDisconnect ? (
        <div className={styles.toolsBar}>
          <Button
            size="sm"
            appearance="ghost"
            mode="neutral"
            iconEnd={open ? "ChevronUp" : "ChevronDown"}
            aria-expanded={open}
            aria-controls={panelId}
            aria-describedby={nameId}
            onClick={onToggle}
          >
            {labels.toolCount(connection.tools.length)}
          </Button>
        </div>
      ) : null}
      <div id={panelId} role="region" aria-label={`${connection.name} ${labels.toolCount(connection.tools.length)}`} className={cx(motion.glide, open && motion.glideOpen)} inert={!open}>
        <div className={motion.glideInner}>
          <div key={riseKey} className={cx(styles.tools, motion.glideFade, riseKey > 0 && motion.riseIn)}>
            {connection.tools.length > 0 ? (
              <ul className={styles.toolList}>
                {connection.tools.map((tool) => {
                  const key = toolKey(connection.id, tool.id);
                  const label = toolLabel(connection, tool.name);
                  return (
                    <li key={tool.id} className={cx(styles.tool, broken && styles.toolDimmed)} data-permission={tool.permission} data-changed={changedTools.has(key) || undefined}>
                      {/* Remounts on each live change, so the glow plays once per change. */}
                      {changedTools.has(key) ? <span key={tool.permission} className={styles.glow} aria-hidden="true" /> : null}
                      <span className={styles.toolText}>
                        <span className={styles.toolName}>{tool.name}</span>
                        {tool.description ? <span className={styles.toolDescription}>{tool.description}</span> : null}
                      </span>
                      <SegmentedControl
                        className={styles.permission}
                        size="sm"
                        ariaLabel={label}
                        items={permissionItems}
                        value={tool.permission}
                        disabled={broken}
                        describedBy={broken ? (reason ? reasonId : statusId) : undefined}
                        onChange={(value) => onPermissionChange(connection.id, tool.id, value as ToolPermission)}
                      />
                    </li>
                  );
                })}
              </ul>
            ) : null}
            {onDisconnect && status !== "disconnected" ? (
              <div className={styles.disconnect}>
                <Button size="sm" appearance="outline" mode="danger" aria-describedby={nameId} onClick={() => onDisconnect(connection.id)}>
                  {labels.disconnect}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  );
}

/**
 * The agent's connections in a kit Card, each with its account, health and tools. Each tool is set
 * to Off, Ask or Allow with a kit SegmentedControl. Test checks a connection; Reconnect fixes a
 * broken one, whose tools dim and lock with the reason shown. Presentational: the app tests,
 * reconnects and stores permissions, and passes each status back in. Only test results, reconnect
 * results and permission changes are announced, and only live changes move.
 */
export function ToolConnections({
  connections,
  onPermissionChange,
  onTest,
  onReconnect,
  onDisconnect,
  title,
  className,
  ref,
  ...rest
}: ToolConnectionsProps) {
  const labels = useKitLabels();
  const heading = title ?? labels.toolConnections;

  // What the person last asked each connection to do, so its next status reads as that result.
  const [actions, setActions] = useState<ReadonlyMap<string, ConnectionAction>>(() => new Map());
  const [frame, setFrame] = useState(() => ({ connections, diff: EMPTY_DIFF, rises: new Map<string, number>() }));
  let { diff, rises } = frame;
  if (frame.connections !== connections) {
    diff = diffConnections(frame.connections, connections, actions, labels);
    if (diff.reconnected.size > 0) {
      rises = new Map(rises);
      for (const id of diff.reconnected) rises.set(id, (rises.get(id) ?? 0) + 1);
    }
    setFrame({ connections, diff, rises });
  }

  // Open by default; the person can fold a connection's tools away.
  const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set());
  function toggle(id: string) {
    setClosed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function test(id: string) {
    setActions((current) => new Map(current).set(id, "test"));
    onTest(id);
  }
  function reconnect(id: string) {
    setActions((current) => new Map(current).set(id, "reconnect"));
    onReconnect(id);
  }

  return (
    <Card {...rest} {...nisthaAttr("toolconnections", rest)} ref={ref} className={className} aria-label={heading} size="sm">
      {/* One child in the Card body, so the body's grid gap does not open space under the header. */}
      <div className={styles.inner}>
        <header className={styles.header}>
          <Plug className={styles.headerIcon} aria-hidden="true" size={16} strokeWidth={ICON_STROKE} />
          <h3 className={styles.title}>{heading}</h3>
        </header>
        <ul className={styles.list} aria-label={heading}>
          {connections.map((connection) => (
            <ConnectionRow
              key={connection.id}
              connection={connection}
              labels={labels}
              open={!closed.has(connection.id)}
              onToggle={() => toggle(connection.id)}
              changedTools={diff.changedTools}
              passed={diff.passed.has(connection.id)}
              riseKey={rises.get(connection.id) ?? 0}
              onPermissionChange={onPermissionChange}
              onTest={test}
              onReconnect={reconnect}
              onDisconnect={onDisconnect}
            />
          ))}
        </ul>
        <p className={styles.srOnly} aria-live="polite">
          {diff.notice}
        </p>
      </div>
    </Card>
  );
}
