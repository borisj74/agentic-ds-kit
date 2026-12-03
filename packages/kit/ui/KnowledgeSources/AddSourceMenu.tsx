"use client";

/*
 * The Add source menu inside KnowledgeSources: a kit Popover holding menu rows, with two steps the
 * same panel switches to (Add a website, Connect a folder). Internal to KnowledgeSources and not
 * exported. DropdownMenu has no steps; if a second component needs a menu with steps, this moves
 * into DropdownMenu instead of being copied.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type Ref } from "react";
import { ChevronLeft, ChevronRight, Folder, Globe, Upload, type LucideIcon } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { Input } from "../Input";
import { Popover } from "../Popover";
import { Tooltip } from "../Tooltip";
import { useGlide } from "../shared/glide";
import glideStyles from "../shared/glide.module.css";
import { cx } from "../shared/cx";
import type { KitLabels } from "../shared/labels";
import motion from "../shared/motion.module.css";
import styles from "./KnowledgeSources.module.css";
import { cleanAddress, formatSize, normalizeUrl, siteKey, sortUploads } from "./knowledgeSources.logic";
import type { KnowledgeSource, KnowledgeSourceFolder, KnowledgeSourceRejectedFile } from "./KnowledgeSources.types";

type Step = "menu" | "website" | "folder";

const BACK_ICON = <ChevronLeft aria-hidden="true" size={14} strokeWidth={ICON_STROKE} />;

export interface AddSourceMenuProps {
  labels: KitLabels;
  /** quiet: a ghost row at the foot of the list. outline: under the Empty when there are no sources. */
  look: "quiet" | "outline";
  triggerRef: Ref<HTMLButtonElement>;
  /** Focuses the trigger again after the menu closes on a pick. */
  focusTrigger: () => void;
  sources: readonly KnowledgeSource[];
  onAddWebsite?: (address: string) => void;
  onUpload?: (accepted: File[], rejected: KnowledgeSourceRejectedFile[]) => void;
  accept?: string;
  maxFileSize?: number;
  maxSizeLabel?: string;
  onConnectFolder?: (key: string) => void;
  folders?: readonly KnowledgeSourceFolder[];
  /** Plain words for the polite live region (turned-down files). */
  announce: (text: string) => void;
}

interface Row {
  id: string;
  label: string;
  detail?: string;
  icon?: LucideIcon;
  /** Opens a step (shows a chevron). */
  step?: boolean;
  /** A folder to connect, in the folder step. */
  folder?: boolean;
}

/** Arrow keys, Home and End move focus between the menu rows; the rows are buttons, so Enter picks. */
function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
  const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
  if (!keys.includes(event.key)) return;
  const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'));
  if (items.length === 0) return;
  event.preventDefault();
  const at = items.indexOf(document.activeElement as HTMLElement);
  let next = 0;
  if (event.key === "End") next = items.length - 1;
  else if (event.key === "ArrowDown") next = at < 0 ? 0 : (at + 1) % items.length;
  else if (event.key === "ArrowUp") next = at < 0 ? items.length - 1 : (at - 1 + items.length) % items.length;
  items[next]?.focus();
}

export function AddSourceMenu({
  labels,
  look,
  triggerRef,
  focusTrigger,
  sources,
  onAddWebsite,
  onUpload,
  accept,
  maxFileSize,
  maxSizeLabel,
  onConnectFolder,
  folders,
  announce,
}: AddSourceMenuProps) {
  const uid = useId().replace(/:/g, "");
  const fieldId = `${uid}-address`;
  const errorId = `${uid}-address-error`;
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("menu");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLSpanElement>(null);
  /** The menu row a step was opened from, focused again on Back. */
  const returnTo = useRef<Step | null>(null);
  const hasFolders = Boolean(onConnectFolder && folders);

  useGlide({ containerRef: listRef, layerRef, follow: '[role="menuitem"]', enabled: open });

  function reset() {
    setStep("menu");
    setAddress("");
    setError(undefined);
    returnTo.current = null;
  }

  function closeMenu(refocus: boolean) {
    setOpen(false);
    reset();
    if (refocus) focusTrigger();
  }

  function goTo(next: Step) {
    returnTo.current = next === "menu" ? step : null;
    setStep(next);
    setError(undefined);
  }

  // Focus follows the step: the field, the first folder, or (on Back) the row that opened the step.
  // No scroll jump: the panel is fixed, and focus never scrolls the page.
  const stepFocus = useRef<Step | null>(null);
  useLayoutEffect(() => {
    if (!open) {
      stepFocus.current = null;
      return;
    }
    if (stepFocus.current === step) return;
    const first = stepFocus.current === null;
    stepFocus.current = step;
    if (first) return; // Popover focuses the first row when it opens.
    if (step === "website") inputRef.current?.focus({ preventScroll: true });
    else if (step === "folder") {
      const target = listRef.current?.querySelector<HTMLElement>('[role="menuitem"]') ?? bodyRef.current?.querySelector<HTMLElement>("button");
      target?.focus({ preventScroll: true });
    } else {
      const from = returnTo.current;
      const target = from ? listRef.current?.querySelector<HTMLElement>(`[data-step="${from}"]`) : null;
      (target ?? listRef.current?.querySelector<HTMLElement>('[role="menuitem"]'))?.focus({ preventScroll: true });
    }
  }, [open, step]);

  // Escape in a step goes back to the menu; the next Escape closes it. Popover listens on document in
  // the capture phase, so this listens on window (earlier) and marks the event handled.
  useEffect(() => {
    if (!open || step === "menu") return undefined;
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      goTo("menu");
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  // The panel grows out of its button: from the top edge when it opens below, the bottom when above.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const frame = window.requestAnimationFrame(() => {
      const panel = bodyRef.current?.closest<HTMLElement>('[role="dialog"]');
      const trigger = document.querySelector<HTMLElement>(`[aria-controls="${panel?.id}"]`);
      if (!panel || !trigger) return;
      const above = panel.getBoundingClientRect().top < trigger.getBoundingClientRect().top;
      panel.style.transformOrigin = above ? "bottom left" : "top left";
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  function submit() {
    const value = cleanAddress(address);
    if (!value) {
      inputRef.current?.focus({ preventScroll: true });
      return;
    }
    if (!normalizeUrl(value)) {
      setError(labels.invalidUrl);
      inputRef.current?.focus({ preventScroll: true });
      return;
    }
    const key = siteKey(value);
    if (sources.some((source) => source.type === "site" && siteKey(source.name) === key)) {
      setError(labels.sourceExists(key));
      inputRef.current?.focus({ preventScroll: true });
      return;
    }
    onAddWebsite?.(value);
    closeMenu(true);
  }

  const menuRows: Row[] = [
    ...(onUpload ? [{ id: "upload", label: labels.uploadFiles, detail: maxSizeLabel, icon: Upload }] : []),
    ...(onAddWebsite ? [{ id: "website", label: labels.addWebsite, icon: Globe, step: true }] : []),
    ...(hasFolders ? [{ id: "folder", label: labels.connectFolder, icon: Folder, step: true }] : []),
  ];

  const folderRows: Row[] = (folders ?? []).map((folder) => ({
    id: folder.key,
    label: folder.name,
    detail: folder.detail,
    icon: Folder,
    folder: true,
  }));

  // One click handler on the list (not one per row), reading which row was picked.
  function onListClick(event: MouseEvent<HTMLDivElement>) {
    const item = (event.target as Element).closest<HTMLElement>('[role="menuitem"]');
    const rows = step === "folder" ? folderRows : menuRows;
    const row = rows.find((r) => r.id === item?.dataset.row);
    if (row) pick(row);
  }

  function pick(row: Row) {
    if (row.folder) {
      closeMenu(true);
      onConnectFolder?.(row.id);
    } else if (row.id === "upload") {
      closeMenu(true);
      fileInputRef.current?.click();
    } else if (row.id === "website" || row.id === "folder") {
      goTo(row.id);
    }
  }

  // Rows settle one after another; a step's first line (its header) shows at once.
  function menuList(rows: Row[], label: string, offset: number) {
    return (
      <div ref={listRef} role="menu" aria-label={label} className={styles.menuList} onKeyDown={onMenuKeyDown} onClick={onListClick}>
        <span ref={layerRef} className={cx(glideStyles.layer, styles.menuGlide)} aria-hidden="true" />
        {rows.map((row, index) => {
          const Icon = row.icon;
          return (
            <button
              key={row.id}
              type="button"
              role="menuitem"
              data-step={row.step ? row.id : undefined}
              className={cx(styles.menuItem, motion.riseIn)}
              style={{ "--settle": index + offset } as CSSProperties}
              data-row={row.id}
            >
              {Icon ? <Icon aria-hidden="true" size={16} strokeWidth={ICON_STROKE} className={styles.menuIcon} /> : null}
              <span className={styles.menuText}>
                <span className={styles.menuLabel}>{row.label}</span>
                {row.detail ? <span className={styles.menuDetail}>{row.detail}</span> : null}
              </span>
              {row.step ? <ChevronRight aria-hidden="true" size={14} strokeWidth={ICON_STROKE} className={styles.menuChevron} /> : null}
            </button>
          );
        })}
      </div>
    );
  }

  function stepHeader(title: string) {
    return (
      <div className={styles.stepHead}>
        <Tooltip content={labels.previous}>
          <IconButton size="sm" appearance="ghost" mode="neutral" icon={BACK_ICON} ariaLabel={labels.previous} onClick={() => goTo("menu")} />
        </Tooltip>
        <span className={styles.stepTitle}>{title}</span>
      </div>
    );
  }

  const trigger = (
    <Button
      ref={triggerRef}
      size="sm"
      appearance={look === "quiet" ? "ghost" : "outline"}
      mode="neutral"
      iconStart="Plus"
      className={look === "quiet" ? styles.addQuiet : undefined}
    >
      {labels.addSource}
    </Button>
  );

  return (
    <>
      <Popover
        trigger={trigger}
        label={labels.addSource}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) reset();
        }}
        className={styles.menuPanel}
      >
        <div ref={bodyRef} key={step} className={styles.menuBody}>
          {step === "menu" ? menuList(menuRows, labels.addSource, 0) : null}
          {step === "website" ? (
            <>
              {stepHeader(labels.addWebsite)}
              <div className={cx(styles.stepBody, motion.riseIn)} style={{ "--settle": 1 } as CSSProperties}>
                <Input
                  ref={inputRef}
                  id={fieldId}
                  size="sm"
                  iconStart="Globe"
                  placeholder="example.com/docs"
                  ariaLabel={labels.websiteUrl}
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="off"
                  value={address}
                  error={Boolean(error)}
                  describedBy={error ? errorId : undefined}
                  onChange={(value) => {
                    setAddress(value);
                    if (error) setError(undefined);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      submit();
                    }
                  }}
                  action={{ label: labels.add, onClick: submit }}
                />
                {error ? (
                  <p id={errorId} className={styles.stepError}>
                    {error}
                  </p>
                ) : null}
              </div>
            </>
          ) : null}
          {step === "folder" ? (
            <>
              {stepHeader(labels.connectFolder)}
              {folderRows.length > 0 ? (
                menuList(folderRows, labels.connectFolder, 1)
              ) : (
                <p className={cx(styles.stepNote, motion.riseIn)} style={{ "--settle": 1 } as CSSProperties}>
                  {labels.allFoldersConnected}
                </p>
              )}
            </>
          ) : null}
        </div>
      </Popover>
      {onUpload ? (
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
            if (files.length === 0) return;
            // "20 MB", not "20.0 MB".
            const limit = maxFileSize !== undefined ? formatSize(maxFileSize).replace(/\.0 /, " ") : "";
            const { accepted, rejected } = sortUploads(files, accept, maxFileSize, {
              tooLarge: labels.fileTooLarge(limit),
              wrongType: labels.fileTypeNotAccepted,
            });
            if (rejected.length > 0) announce(rejected.map((item) => `${item.file.name}, ${item.reason}`).join(". "));
            onUpload(accepted, rejected);
          }}
        />
      ) : null}
    </>
  );
}
