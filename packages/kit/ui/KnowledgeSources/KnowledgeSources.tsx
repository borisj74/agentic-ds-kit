"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BookOpen, CircleDotDashed, FileText, Folder, Globe, RotateCcw, Trash2, X, type LucideIcon } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Avatar } from "../Avatar";
import { BlurCrossfade } from "../BlurCrossfade";
import { Card } from "../Card";
import { CardFooter } from "../Card/CardFooter";
import { Empty } from "../Empty";
import { IconButton } from "../IconButton";
import { Progress } from "../Progress";
import { ShimmerText } from "../ShimmerText";
import { Tooltip } from "../Tooltip";
import { AgentStatusIcon, type AgentStatus } from "../shared/agentStatus";
import { useArrivals, useStatusChanges } from "../shared/useArrivals";
import { cx } from "../shared/cx";
import { useKitLabels, type KitLabels } from "../shared/labels";
import { nisthaAttr } from "../shared/inspect";
import motion from "../shared/motion.module.css";
import styles from "./KnowledgeSources.module.css";
import { AddSourceMenu } from "./AddSourceMenu";
import { focusAfterRemove, formatSize, reconcileRows, type SourceRow } from "./knowledgeSources.logic";
import type { KnowledgeSource, KnowledgeSourceStatus, KnowledgeSourceType, KnowledgeSourcesProps } from "./KnowledgeSources.types";

export type { KnowledgeSource, KnowledgeSourceFolder, KnowledgeSourceRejectedFile, KnowledgeSourceStatus, KnowledgeSourceType, KnowledgeSourcesProps } from "./KnowledgeSources.types";

const TYPE_ICON: Record<KnowledgeSourceType, LucideIcon> = { file: FileText, site: Globe, folder: Folder };

/** Indexing has its own still mark: the bar and the shimmering word already carry the motion. */
const MARK: Record<Exclude<KnowledgeSourceStatus, "indexing">, AgentStatus> = { queued: "queued", ready: "done", failed: "failed" };

const TRASH_ICON = <Trash2 aria-hidden="true" size={14} strokeWidth={ICON_STROKE} />;
const X_ICON = <X aria-hidden="true" size={14} strokeWidth={ICON_STROKE} />;
const RETRY_ICON = <RotateCcw aria-hidden="true" size={14} strokeWidth={ICON_STROKE} />;

function statusWord(labels: KitLabels, status: KnowledgeSourceStatus): string {
  if (status === "queued") return labels.queued;
  if (status === "indexing") return labels.indexing;
  if (status === "failed") return labels.runFailed;
  return labels.ready;
}

function typeWord(labels: KitLabels, type: KnowledgeSourceType): string {
  if (type === "site") return labels.sourceWebsite;
  if (type === "folder") return labels.sourceFolder;
  return labels.sourceFile;
}

/** "Website · 142 pages", "File · 2.4 MB", "Folder · 38 files". */
function detailText(labels: KitLabels, source: KnowledgeSource): string {
  const parts = [typeWord(labels, source.type)];
  if (source.type === "file" && source.size !== undefined) parts.push(formatSize(source.size));
  if (source.type === "site" && source.count !== undefined) parts.push(labels.pageCount(source.count));
  if (source.type === "folder" && source.count !== undefined) parts.push(labels.fileCount(source.count));
  return parts.filter(Boolean).join(" · ");
}

function exitMs(): number {
  if (typeof document === "undefined" || typeof getComputedStyle !== "function") return 0;
  const text = getComputedStyle(document.documentElement).getPropertyValue("--motion-exit-duration").trim();
  const number = parseFloat(text);
  if (!Number.isFinite(number)) return 0;
  return text.endsWith("ms") ? number : number * 1000;
}

interface SourceRowViewProps {
  row: SourceRow<KnowledgeSource>;
  arrived: boolean;
  draw: boolean;
  labels: KitLabels;
  onRetry: ((id: string) => void) | undefined;
  onRemove: ((id: string) => void) | undefined;
  removeRef: (el: HTMLButtonElement | null) => void;
}

function SourceRowView({ row, arrived, draw, labels, onRetry, onRemove, removeRef }: SourceRowViewProps) {
  const uid = useId().replace(/:/g, "");
  const nameId = `${uid}-name`;
  const { source, leaving } = row;
  const { status } = source;
  const TypeIcon = TYPE_ICON[source.type];
  const indexing = status === "indexing";
  const failed = status === "failed";
  const busy = status === "queued" || indexing;
  const progress = source.progress === undefined ? undefined : Math.max(0, Math.min(100, source.progress));
  const detail = failed && source.error ? source.error : detailText(labels, source);

  return (
    <li
      className={cx(styles.row, leaving && styles.rowLeaving)}
      data-status={status}
      data-leaving={leaving ? "" : undefined}
      aria-hidden={leaving || undefined}
      inert={leaving || undefined}
    >
      <div className={cx(styles.rowInner, arrived && !leaving && motion.riseIn, leaving && motion.exit)}>
        <span className={styles.media}>
          {source.iconSrc ? (
            <Avatar name={source.name} src={source.iconSrc} shape="square" size="sm" />
          ) : (
            <span className={styles.typeTile}>
              <TypeIcon aria-hidden="true" size={14} strokeWidth={ICON_STROKE} />
            </span>
          )}
        </span>
        <span className={styles.text}>
          <span className={styles.name} id={nameId} title={source.name}>
            {source.name}
          </span>
          <span className={styles.detail} title={detail}>
            {detail}
          </span>
          {/* The bar and its percent sit under the name and detail while indexing. The line grows in
              when indexing starts and folds away when it ends, so the row height changes smoothly. */}
          <span className={cx(styles.meter, motion.glide, indexing && motion.glideOpen)}>
            <span className={cx(motion.glideInner, styles.meterInner)}>
              {indexing ? (
                <span className={styles.meterLine}>
                  <Progress className={styles.bar} size="sm" value={progress ?? 0} indeterminate={progress === undefined} ariaLabel={source.name} />
                  <span className={styles.percent}>{progress !== undefined ? `${Math.round(progress)}%` : ""}</span>
                </span>
              ) : null}
            </span>
          </span>
        </span>
        {/* Retry sits before the status on failed rows only, so the status always ends right beside
            Remove and no row keeps an empty button slot. */}
        {failed && onRetry ? (
          <Tooltip content={labels.retry}>
            <IconButton
              size="sm"
              appearance="ghost"
              mode="neutral"
              icon={RETRY_ICON}
              ariaLabel={labels.retryFile(source.name)}
              onClick={() => onRetry(source.id)}
            />
          </Tooltip>
        ) : null}
        <span className={cx(styles.state, styles[status])}>
          {/* Ready shows its check alone; the word is visually hidden and comes back as a tooltip. The
              Tooltip stays in the tree for every status (off unless ready) so the mark still crossfades. */}
          <Tooltip content={labels.ready} disabled={status !== "ready"}>
            <BlurCrossfade contentKey={status} className={styles.mark}>
              {indexing ? (
                <CircleDotDashed aria-hidden="true" size={16} strokeWidth={ICON_STROKE} className={styles.indexingIcon} />
              ) : (
                <AgentStatusIcon
                  status={MARK[status]}
                  size={16}
                  className={cx(status === "ready" && styles.readyMark, draw && motion.strokeDraw, draw && status === "ready" && styles.readySettle)}
                />
              )}
            </BlurCrossfade>
          </Tooltip>
          {indexing ? (
            <ShimmerText size="sm" className={styles.word}>
              {labels.indexing}
            </ShimmerText>
          ) : (
            <span className={status === "ready" ? styles.srOnly : styles.word}>{statusWord(labels, status)}</span>
          )}
        </span>
        <span className={styles.actions}>
          {onRemove ? (
            <Tooltip content={labels.removeFile(source.name)}>
              <IconButton
                ref={removeRef}
                size="sm"
                appearance="ghost"
                mode="neutral"
                icon={busy ? X_ICON : TRASH_ICON}
                ariaLabel={labels.removeFile(source.name)}
                onClick={() => onRemove(source.id)}
              />
            </Tooltip>
          ) : null}
        </span>
      </div>
    </li>
  );
}

/**
 * The files, websites and folders an agent knows, in a kit Card: one row per source with its type,
 * size or count, index progress and status. Failed rows show the reason and Retry; every row can be
 * removed and folds away in place. One Add source menu uploads files, adds a website by address
 * (validated inline) or connects a folder. Presentational: the app indexes and passes each status
 * in. Only status changes (and turned-down uploads) are announced.
 */
export function KnowledgeSources({
  sources,
  onAddWebsite,
  onUpload,
  accept,
  maxFileSize,
  maxSizeLabel,
  onConnectFolder,
  folders,
  onRetry,
  onRemove,
  title,
  className,
  ref,
  ...rest
}: KnowledgeSourcesProps) {
  const labels = useKitLabels();
  const heading = title ?? labels.knowledgeSources;

  // Rows on screen: live sources plus any that left and are still folding away in their old place.
  const [frame, setFrame] = useState(() => ({
    sources,
    rows: sources.map((source) => ({ id: source.id, source, leaving: false }) as SourceRow<KnowledgeSource>),
  }));
  let rows = frame.rows;
  if (frame.sources !== sources) {
    rows = reconcileRows(frame.rows, sources);
    setFrame({ sources, rows });
  }

  const live = useMemo(() => rows.filter((row) => !row.leaving), [rows]);
  const ids = useMemo(() => live.map((row) => row.id), [live]);
  const arrived = useArrivals(ids);
  const marks = useMemo(() => live.map((row) => [row.id, row.source.status] as const), [live]);
  const changed = useStatusChanges(marks);

  // Each leaving row drops after the exit timing (0 under reduced motion, so on the next tick).
  const timers = useRef(new Map<string, number>());
  const leavingKey = rows
    .filter((row) => row.leaving)
    .map((row) => row.id)
    .join("\u0000");
  useEffect(() => {
    const leaving = new Set(leavingKey ? leavingKey.split("\u0000") : []);
    for (const [id, timer] of timers.current) {
      if (!leaving.has(id)) {
        window.clearTimeout(timer);
        timers.current.delete(id);
      }
    }
    const ms = exitMs();
    for (const id of leaving) {
      if (timers.current.has(id)) continue;
      const timer = window.setTimeout(() => {
        timers.current.delete(id);
        setFrame((current) => ({ ...current, rows: current.rows.filter((row) => !(row.leaving && row.id === id)) }));
      }, ms);
      timers.current.set(id, timer);
    }
  }, [leavingKey]);
  useEffect(() => {
    const map = timers.current;
    return () => {
      for (const timer of map.values()) window.clearTimeout(timer);
      map.clear();
    };
  }, []);

  // Focus after Remove: once the source has left, the next live row's Remove, else the Add controls.
  const listRef = useRef<HTMLUListElement>(null);
  const removeButtons = useRef(new Map<string, HTMLButtonElement>());
  const addSourceRef = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    const removed = pendingFocus.current;
    if (removed === null) return;
    if (rows.some((row) => row.id === removed && !row.leaving)) return;
    pendingFocus.current = null;
    const active = typeof document !== "undefined" ? document.activeElement : null;
    const root = listRef.current?.closest("article");
    if (active && active !== document.body && root && !root.contains(active)) return;
    const next = focusAfterRemove(rows, removed);
    const target = (next && removeButtons.current.get(next)) || addSourceRef.current || listRef.current;
    target?.focus();
  }, [rows]);

  function remove(id: string) {
    pendingFocus.current = id;
    onRemove?.(id);
  }

  // The header's status line: how many sources, and how many are indexing or failed right now.
  const indexingCount = live.filter((row) => row.source.status === "indexing").length;
  const failedCount = live.filter((row) => row.source.status === "failed").length;
  const summary =
    live.length > 0
      ? [
          labels.sourceCount(live.length),
          indexingCount > 0 ? labels.indexingCount(indexingCount) : "",
          failedCount > 0 ? labels.failedCount(failedCount) : "",
        ]
          .filter(Boolean)
          .join(" · ")
      : "";
  // A changed status line joins the announcement; nothing is announced on first load.
  const [summaryFrame, setSummaryFrame] = useState({ summary, changed: false });
  let summaryChanged = summaryFrame.changed;
  if (summaryFrame.summary !== summary) {
    summaryChanged = true;
    setSummaryFrame({ summary, changed: true });
  }

  // Files the upload step turned down are announced once, until the next status change.
  const [uploadNote, setUploadNote] = useState("");
  if (uploadNote && changed.size > 0) setUploadNote("");

  const announcement = [
    ...live
      .filter((row) => changed.has(row.id))
      .map((row) => {
        const parts = [row.source.name, statusWord(labels, row.source.status)];
        if (row.source.status === "failed" && row.source.error) parts.push(row.source.error);
        return parts.join(", ");
      }),
    summaryChanged ? summary : "",
    uploadNote,
  ]
    .filter(Boolean)
    .join(". ");

  const canAdd = Boolean(onAddWebsite || onUpload || (onConnectFolder && folders));
  const addMenu = (look: "quiet" | "outline") => (
    <AddSourceMenu
      labels={labels}
      look={look}
      triggerRef={addSourceRef}
      focusTrigger={() => addSourceRef.current?.focus()}
      sources={sources}
      onAddWebsite={onAddWebsite}
      onUpload={onUpload}
      accept={accept}
      maxFileSize={maxFileSize}
      maxSizeLabel={maxSizeLabel}
      onConnectFolder={onConnectFolder}
      folders={folders}
      announce={setUploadNote}
    />
  );

  return (
    <Card
      {...rest}
      {...nisthaAttr("knowledgesources", rest)}
      ref={ref}
      className={className}
      aria-label={heading}
      size="sm"
    >
      {/* One child in the Card body, so the body's grid gap does not open space under the header. */}
      <div className={styles.inner}>
        {/* Compact header: the first row inside the card's one padding, no band and no divider. The bare
            icon sits in the rows' icon column, so the title lines up with the source names. */}
        <header className={styles.head}>
          <span className={styles.headSlot} aria-hidden="true">
            <BookOpen size={16} strokeWidth={ICON_STROKE} />
          </span>
          <span className={styles.headText}>
            <h3 className={styles.title}>{heading}</h3>
            {summary ? <span className={styles.summary}>{summary}</span> : null}
          </span>
        </header>
        {rows.length > 0 ? (
          <ul ref={listRef} className={styles.list} aria-label={heading} tabIndex={-1}>
            {rows.map((row) => (
              <SourceRowView
                key={row.id}
                row={row}
                arrived={arrived.has(row.id)}
                draw={changed.has(row.id) && (row.source.status === "ready" || row.source.status === "failed")}
                labels={labels}
                onRetry={onRetry}
                onRemove={onRemove ? remove : undefined}
                removeRef={(el) => {
                  if (el) removeButtons.current.set(row.id, el);
                  else removeButtons.current.delete(row.id);
                }}
              />
            ))}
          </ul>
        ) : (
          <div className={styles.empty}>
            <Empty kind="first-use" size="sm" icon="FilePlus" title={labels.noSources} actions={canAdd ? addMenu("outline") : undefined} />
          </div>
        )}
        {canAdd && rows.length > 0 ? <CardFooter className={styles.add} start={addMenu("quiet")} /> : null}
        <p className={styles.srOnly} aria-live="polite">
          {announcement}
        </p>
      </div>
    </Card>
  );
}
