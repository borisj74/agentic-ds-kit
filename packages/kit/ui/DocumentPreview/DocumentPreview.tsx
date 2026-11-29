"use client";

import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { IconButton } from "../IconButton";
import { Skeleton } from "../Skeleton";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import type { DocumentPreviewProps } from "./DocumentPreview.types";
import styles from "./DocumentPreview.module.css";

export type {
  DocumentPreviewBox,
  DocumentPreviewProps,
  DocumentPreviewRegion,
  DocumentPreviewRegionTone,
} from "./DocumentPreview.types";

const ZOOM_MIN = 50;
const ZOOM_MAX = 200;
const ZOOM_STEP = 25;

const clampZoom = (value: number) =>
  Math.min(
    ZOOM_MAX,
    Math.max(ZOOM_MIN, Math.round(value / ZOOM_STEP) * ZOOM_STEP),
  );

/**
 * One page of a document with the values an agent read from it highlighted: a toolbar (file name,
 * page, zoom, download) over a scrollable page. Each highlight is a button; the active one, linked
 * to the field being edited elsewhere, gets a focus ring and aria-pressed.
 */
export function DocumentPreview({
  fileName,
  page = 1,
  pageCount = 1,
  onPageChange,
  zoom,
  defaultZoom = 100,
  onZoomChange,
  onDownload,
  src,
  alt,
  children,
  regions = [],
  activeId = null,
  onRegionSelect,
  loading = false,
  title = "Document preview",
  className,
  ref,
  ...rest
}: DocumentPreviewProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const [uncontrolledZoom, setUncontrolledZoom] = useState(
    clampZoom(defaultZoom),
  );
  const current = clampZoom(zoom ?? uncontrolledZoom);
  const viewportRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  // 100% fits the page to the viewport's width (never larger than its own size): the sheet keeps
  // one layout width, and CSS zoom scales it, so text and regions scale together.
  const [fit, setFit] = useState(1);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const sheet = sheetRef.current;
    if (!viewport || !sheet || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const style = getComputedStyle(viewport);
      const room =
        viewport.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
      // The sheet's layout width (--grid-width-sm), read from the token, not the zoomed box.
      const token = getComputedStyle(sheet)
        .getPropertyValue("--grid-width-sm")
        .trim();
      const rootSize =
        parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const base = token.endsWith("rem")
        ? parseFloat(token) * rootSize
        : parseFloat(token) || sheet.offsetWidth;
      if (base > 0 && room > 0) setFit(Math.min(1, room / base));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [loading]);

  function setZoom(next: number) {
    const value = clampZoom(next);
    if (zoom === undefined) setUncontrolledZoom(value);
    onZoomChange?.(value);
  }

  const onPage = regions.filter((region) => (region.page ?? 1) === page);
  const pageStyle = {
    "--document-zoom": (fit * current) / 100,
  } as CSSProperties;

  return (
    <section
      ref={ref}
      {...nisthaAttr("documentpreview")}
      {...rest}
      className={cx(styles.root, className)}
      aria-labelledby={titleId}
      aria-busy={loading || undefined}
    >
      <h2 id={titleId} className={styles.srOnly}>
        {title}
      </h2>
      <div className={styles.toolbar}>
        <span className={styles.file}>
          <FileText className={styles.fileIcon} size={16} aria-hidden="true" />
          <span className={styles.fileName} title={fileName}>
            {fileName}
          </span>
        </span>
        <span className={styles.controls}>
          {pageCount > 1 ? (
            <IconButton
              icon={ChevronLeft}
              ariaLabel="Previous page"
              size="sm"
              appearance="ghost"
              mode="neutral"
              disabled={page <= 1}
              onClick={() => onPageChange?.(page - 1)}
            />
          ) : null}
          <span className={styles.page}>
            Page {page} of {pageCount}
          </span>
          {pageCount > 1 ? (
            <IconButton
              icon={ChevronRight}
              ariaLabel="Next page"
              size="sm"
              appearance="ghost"
              mode="neutral"
              disabled={page >= pageCount}
              onClick={() => onPageChange?.(page + 1)}
            />
          ) : null}
          <span className={styles.divider} aria-hidden="true" />
          <IconButton
            icon={ZoomOut}
            ariaLabel="Zoom out"
            size="sm"
            appearance="ghost"
            mode="neutral"
            disabled={current <= ZOOM_MIN}
            onClick={() => setZoom(current - ZOOM_STEP)}
          />
          <output
            className={styles.zoom}
            aria-live="polite"
            aria-label={`Zoom ${current}%`}
          >
            {current}%
          </output>
          <IconButton
            icon={ZoomIn}
            ariaLabel="Zoom in"
            size="sm"
            appearance="ghost"
            mode="neutral"
            disabled={current >= ZOOM_MAX}
            onClick={() => setZoom(current + ZOOM_STEP)}
          />
          {onDownload ? (
            <IconButton
              icon={Download}
              ariaLabel={`Download ${fileName}`}
              size="sm"
              appearance="ghost"
              mode="neutral"
              onClick={onDownload}
            />
          ) : null}
        </span>
      </div>
      <div
        ref={viewportRef}
        className={styles.viewport}
        role="region"
        aria-label={`${fileName}, page ${page} of ${pageCount}`}
        tabIndex={0}
      >
        {loading ? (
          <div className={styles.stage} style={pageStyle}>
            <div ref={sheetRef} className={styles.sheet}>
              <Skeleton
                shape="rect"
                width="100%"
                height="100%"
                label="Loading document"
              />
            </div>
          </div>
        ) : (
          <div className={styles.stage} style={pageStyle}>
            <div ref={sheetRef} className={styles.sheet}>
              {src ? (
                <img className={styles.image} src={src} alt={alt ?? fileName} />
              ) : (
                <div className={styles.content}>{children}</div>
              )}
              {onPage.map((region) => {
                const active = region.id === activeId;
                const boxStyle = {
                  left: `${region.box.x}%`,
                  top: `${region.box.y}%`,
                  width: `${region.box.w}%`,
                  height: `${region.box.h}%`,
                } as CSSProperties;
                return (
                  <button
                    key={region.id}
                    type="button"
                    className={cx(
                      styles.region,
                      region.tone === "low" && styles.low,
                      region.tone === "issue" && styles.issue,
                      active && styles.active,
                    )}
                    style={boxStyle}
                    aria-label={region.label}
                    aria-pressed={active}
                    data-region={region.id}
                    onClick={() => onRegionSelect?.(region.id)}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
