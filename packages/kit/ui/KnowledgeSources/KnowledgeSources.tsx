"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { CircleDotDashed, FileText, Folder, Globe, Trash2, X, type LucideIcon } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Avatar } from "../Avatar";
import { BlurCrossfade } from "../BlurCrossfade";
import { Button } from "../Button";
import { Card } from "../Card";
import { Empty } from "../Empty";
import { Field } from "../Field";
import { DropdownMenu } from "../DropdownMenu";
import { IconButton } from "../IconButton";
import { Input } from "../Input";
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
import { focusAfterRemove, formatSize, normalizeUrl, reconcileRows, siteKey, type SourceRow } from "./knowledgeSources.logic";
import type { KnowledgeSource, KnowledgeSourceStatus, KnowledgeSourceType, KnowledgeSourcesProps } from "./KnowledgeSources.types";

export type { KnowledgeSource, KnowledgeSourceStatus, KnowledgeSourceType, KnowledgeSourcesProps } from "./KnowledgeSources.types";

const TYPE_ICON: Record<KnowledgeSourceType, LucideIcon> = { file: FileText, site: Globe, folder: Folder };

/** Indexing has its own still mark: the bar and the shimmering word already carry the motion. */
const MARK: Record<Exclude<KnowledgeSourceStatus, "indexing">, AgentStatus> = { queued: "queued", ready: "done", failed: "failed" };

const TRASH_ICON = <Trash2 aria-hidden="true" size={14} strokeWidth={ICON_STROKE} />;
const X_ICON = <X aria-hidden="true" size={14} strokeWidth={ICON_STROKE} />;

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
  const retryId = `${uid}-retry`;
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
        </span>
        {/* One fixed slot on every row: the bar and percent while indexing, Retry when failed. Bars line
            up in a column, and the status words line up on every row. */}
        <span className={cx(styles.meter, failed && styles.meterEnd)}>
          {indexing ? (
            <>
              <Progress className={styles.bar} size="sm" value={progress ?? 0} indeterminate={progress === undefined} ariaLabel={source.name} />
              <span className={styles.percent}>{progress !== undefined ? `${Math.round(progress)}%` : ""}</span>
            </>
          ) : null}
          {failed && onRetry ? (
            <Button
              id={retryId}
              size="sm"
              appearance="outline"
              mode="neutral"
              iconStart="RotateCcw"
              aria-labelledby={`${retryId} ${nameId}`}
              onClick={() => onRetry(source.id)}
            >
              {labels.retry}
            </Button>
          ) : null}
        </span>
        <span className={cx(styles.state, styles[status])}>
          <BlurCrossfade contentKey={status} className={styles.mark}>
            {indexing ? (
              <CircleDotDashed aria-hidden="true" size={16} strokeWidth={ICON_STROKE} className={styles.indexingIcon} />
            ) : (
              <AgentStatusIcon status={MARK[status]} size={16} className={draw ? motion.strokeDraw : undefined} />
            )}
          </BlurCrossfade>
          {indexing ? (
            <ShimmerText size="sm" className={styles.word}>
              {labels.indexing}
            </ShimmerText>
          ) : (
            <span className={styles.word}>{statusWord(labels, status)}</span>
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
 * removed and folds away in place. Add a website by address (validated inline) or files with the
 * file picker, both from one Add source menu. Presentational: the app indexes and passes each status in. Only status
 * changes are announced.
 */
export function KnowledgeSources({
  sources,
  onAddWebsite,
  onAddFiles,
  accept,
  maxSizeLabel,
  onRetry,
  onRemove,
  title,
  className,
  ref,
  ...rest
}: KnowledgeSourcesProps) {
  const labels = useKitLabels();
  const heading = title ?? labels.knowledgeSources;
  const uid = useId().replace(/:/g, "");
  const fieldId = `${uid}-url`;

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
  const fileInputRef = useRef<HTMLInputElement>(null);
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

  // Add website: an inline field. A bad address keeps the value and says what to type.
  const [adding, setAdding] = useState(false);
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreFocus = useRef(false);

  useLayoutEffect(() => {
    if (adding) inputRef.current?.focus();
    else if (restoreFocus.current) addSourceRef.current?.focus();
    restoreFocus.current = false;
  }, [adding]);

  function closeField() {
    restoreFocus.current = true;
    setAdding(false);
    setAddress("");
    setError(undefined);
  }

  function submit() {
    const url = normalizeUrl(address);
    if (!url) {
      setError(labels.invalidUrl);
      inputRef.current?.focus();
      return;
    }
    const key = siteKey(url);
    if (sources.some((source) => source.type === "site" && siteKey(source.name) === key)) {
      setError(labels.sourceExists(key));
      inputRef.current?.focus();
      return;
    }
    onAddWebsite?.(url);
    closeField();
  }

  function onFieldKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      submit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeField();
    }
  }

  const announcement = live
    .filter((row) => changed.has(row.id))
    .map((row) => {
      const parts = [row.source.name, statusWord(labels, row.source.status)];
      if (row.source.status === "failed" && row.source.error) parts.push(row.source.error);
      return parts.join(", ");
    })
    .join(". ");

  const canAdd = Boolean(onAddWebsite || onAddFiles);
  // The Add source menu: a website by address, or files from the picker (with the limits line under it).
  const addItems = [
    ...(onAddWebsite ? [{ id: "website", label: labels.addWebsite, icon: "Globe" as const }] : []),
    ...(onAddFiles ? [{ id: "files", label: labels.uploadFiles, icon: "Upload" as const, description: maxSizeLabel }] : []),
  ];

  return (
    <Card
      {...rest}
      {...nisthaAttr("knowledgesources", rest)}
      ref={ref}
      className={className}
      title={heading}
      flush
    >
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
          <Empty kind="first-use" size="sm" title={labels.noSources} />
        </div>
      )}
      {canAdd ? (
        <div className={styles.add}>
          {onAddWebsite && adding ? (
            <div className={cx(styles.urlRow, motion.glideMount)}>
              <div className={cx(motion.glideInner, styles.urlInner)}>
                <Field label={labels.websiteUrl} htmlFor={fieldId} error={error}>
                  <Input
                    ref={inputRef}
                    id={fieldId}
                    size="sm"
                    iconStart="Globe"
                    placeholder="example.com/docs"
                    value={address}
                    error={Boolean(error)}
                    onChange={(value) => {
                      setAddress(value);
                      if (error) setError(undefined);
                    }}
                    onKeyDown={onFieldKeyDown}
                    action={{ label: labels.add, onClick: submit }}
                  />
                </Field>
                <span className={styles.urlClose}>
                  <Tooltip content={labels.close}>
                    <IconButton size="sm" appearance="ghost" mode="neutral" icon={X_ICON} ariaLabel={labels.close} onClick={closeField} />
                  </Tooltip>
                </span>
              </div>
            </div>
          ) : null}
          {!adding ? (
            <div className={styles.addActions}>
              <DropdownMenu
                ref={addSourceRef}
                trigger={labels.addSource}
                iconStart="Plus"
                appearance="outline"
                mode="neutral"
                size="sm"
                groups={[{ items: addItems }]}
                onSelect={(id) => {
                  if (id === "website") setAdding(true);
                  if (id === "files") fileInputRef.current?.click();
                }}
              />
            </div>
          ) : null}
          {onAddFiles ? (
            <input
              ref={fileInputRef}
              type="file"
              className={styles.fileInput}
              accept={accept}
              multiple
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => {
                const files = Array.from(event.currentTarget.files ?? []);
                event.currentTarget.value = "";
                if (files.length > 0) onAddFiles(files);
              }}
            />
          ) : null}
        </div>
      ) : null}
      <p className={styles.srOnly} aria-live="polite">
        {announcement}
      </p>
    </Card>
  );
}
