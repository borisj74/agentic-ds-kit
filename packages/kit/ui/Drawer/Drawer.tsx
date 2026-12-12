"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { OverlayDescriptionContext, OverlayFooter, OverlayHeader } from "../ModalCard/ModalCardParts";
import { cx } from "../shared/cx";
import { mergeRefs } from "../shared/mergeRefs";
import type { DrawerProps } from "./Drawer.types";
import styles from "./Drawer.module.css";
import { useIsClient } from "../shared/useIsClient";
import { useThemeScopeMarker } from "../shared/themeScope";
import { DrawerBodyContext } from "../shared/drawerContext";
import { nisthaAttr } from "../shared/inspect";
import { FOCUSABLE, firstBodyFocusable, lockPage, restoreFocus } from "../shared/overlayLock";

export type { DrawerProps, DrawerSide, DrawerSize } from "./Drawer.types";

const SIZE_CLASS = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
} as const;

const FULL_CLASS = {
  sm: styles.fullBelowSm,
  md: styles.fullBelowMd,
} as const;

const FLUSH_CLASS = {
  sm: styles.flushBelowSm,
  md: styles.flushBelowMd,
} as const;

export function Drawer({
  open,
  title,
  description,
  eyebrow,
  tone,
  side = "right",
  size = "md",
  fullScreenBelow,
  flushBelow,
  header,
  showClose = true,
  onClose,
  children,
  footer,
  footerStart,
  className,
  ref,
  ...rest
}: DrawerProps) {
  const titleId = useId();
  const descriptionId = useId();
  // A string description is the aria-describedby text. Rich content is described only by the kit's
  // OverlayDescriptionText inside it (a count, not the Button beside it), and only while that text is there.
  const [richText, setRichText] = useState(false);
  const descriptionContext = useMemo(() => ({ id: descriptionId, onText: setRichText }), [descriptionId]);
  const describedBy = typeof description === "string" ? (description ? descriptionId : undefined) : richText && description ? descriptionId : undefined;
  const panelRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const setPanelRef = useMemo(() => mergeRefs(panelRef, ref), [ref]);
  const onCloseRef = useRef(onClose);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const mounted = useIsClient();
  const scope = useThemeScopeMarker();

  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const root = panelRef.current;
    if (!root) return;

    const getFocusable = () => Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
    // The first field in the body, not Close; with no field the panel itself takes focus.
    (firstBodyFocusable(root) ?? root).focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // A nested overlay (Select, DatePicker) already handled this Escape.
        if (event.defaultPrevented) return;
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;

      const items = getFocusable();
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = active instanceof Node && root.contains(active);

      if (event.shiftKey) {
        if (!inside || active === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (!inside || active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const unlock = lockPage(overlayRef.current);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      unlock();
      // The opener may have unmounted while open; then the page heading or main takes focus.
      restoreFocus(previousFocusRef.current);
    };
  }, [open, mounted]);

  if (!open) return null;
  if (!mounted) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className={cx(styles.overlay, flushBelow && FLUSH_CLASS[flushBelow], fullScreenBelow && FULL_CLASS[fullScreenBelow], scope.fontClassName)}
      data-theme-scope={scope.id}
      data-theme={scope.mode === "dark" ? "dark" : undefined}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target !== event.currentTarget) return;
        // Keep the browser from moving focus to <body> after the cleanup restores it.
        event.preventDefault();
        onClose();
      }}
    >
      <div
        {...rest}
        {...nisthaAttr("drawer", rest)}
        ref={setPanelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        className={cx(styles.panel, styles[side], SIZE_CLASS[size], className)}
        tabIndex={-1}
      >
        <OverlayDescriptionContext.Provider value={descriptionContext}>
          <OverlayHeader
            className={cx(styles.header, header ? styles.headerNode : undefined)}
            title={title}
            heading={header}
            titleId={titleId}
            description={description}
            descriptionId={descriptionId}
            eyebrow={eyebrow}
            tone={tone}
            onClose={showClose ? onClose : undefined}
          />
        </OverlayDescriptionContext.Provider>
        <div className={styles.body} data-part="body">
          <DrawerBodyContext.Provider value>{children}</DrawerBodyContext.Provider>
        </div>
        {footer || footerStart ? (
          <div className={styles.footer}>
            <OverlayFooter footer={footer} footerStart={footerStart} />
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
