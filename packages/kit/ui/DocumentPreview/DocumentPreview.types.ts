import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";

/** A box on the page in percent of the page's width and height (0 to 100), top-left origin. */
export interface DocumentPreviewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * default: a value the agent read (neutral). low: one it was unsure of (soft warning tint, dashed).
 * issue: the value with a problem to fix (full warning tone, solid). Say low or issue in the label too.
 */
export type DocumentPreviewRegionTone = "default" | "low" | "issue";

/** One highlighted value on the page, like an extracted invoice total. */
export interface DocumentPreviewRegion {
  id: string;
  /** Names the region's button, like "Invoice total, 61% confidence". */
  label: string;
  box: DocumentPreviewBox;
  /** 1-based page the box is on. Defaults to 1. */
  page?: number;
  tone?: DocumentPreviewRegionTone;
}

type DocumentPreviewOwnedKeys = "children" | "aria-label" | "aria-labelledby" | "aria-busy";

/** `ref`, `className` and other attributes land on the root `<section>`. */
export interface DocumentPreviewProps extends Omit<ComponentPropsWithoutRef<"section">, DocumentPreviewOwnedKeys> {
  /** The file name in the toolbar, like "INV-20418.pdf". Also names the page region. */
  fileName: string;
  /** 1-based page shown. Defaults to 1. */
  page?: number;
  /** Pages in the file. Defaults to 1. Prev and Next show when there is more than one. */
  pageCount?: number;
  /** (page) => void. Prev and Next. */
  onPageChange?: (page: number) => void;
  /** Controlled zoom in percent (50 to 200, steps of 25). */
  zoom?: number;
  /** Uncontrolled starting zoom. Defaults to 100. */
  defaultZoom?: number;
  /** (zoom) => void. Zoom out and Zoom in. */
  onZoomChange?: (zoom: number) => void;
  /** () => void. Shows Download in the toolbar when set. */
  onDownload?: () => void;
  /** An image of the page. Leave it out and pass the page as children instead. */
  src?: string;
  /** Required with src. */
  alt?: string;
  /** The page itself when there is no src, laid out in percent so regions line up. */
  children?: ReactNode;
  /** Highlighted values on the page. Each is a button; selecting one calls onRegionSelect. */
  regions?: DocumentPreviewRegion[];
  /** The region linked to the active field. Shown with a focus ring and aria-pressed. */
  activeId?: string | null;
  /** (id) => void. A region was selected. */
  onRegionSelect?: (id: string) => void;
  /** Toolbar stays; the page is a Skeleton and the section is aria-busy. */
  loading?: boolean;
  /** Names the section. Defaults to "Document preview". */
  title?: string;
  ref?: Ref<HTMLElement>;
}
