"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import type { HoverCardProps } from "./HoverCard.types";
import { cx } from "../shared/cx";
import { mergeRefs } from "../shared/mergeRefs";
import styles from "./HoverCard.module.css";
import { useIsClient } from "../shared/useIsClient";
import { useThemeScopeMarker } from "../shared/themeScope";
import { nisthaAttr } from "../shared/inspect";
import { measureFloating } from "../shared/placeFloating";
import { useOverlayDismiss } from "../shared/useOverlayDismiss";

export type { HoverCardProps, HoverCardPlacement } from "./HoverCard.types";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const HIDE_GRACE_MS = 100;

/**
 * A read-only preview card on hover or focus of one trigger. Enter and Space toggle it, Escape and a
 * pointer down outside close it, and on touch the first tap pins it open.
 */
export function HoverCard({
  content,
  children,
  placement = "top",
  delay = 150,
  open: controlledOpen,
  onOpenChange,
  disabled = false,
  className,
  ref,
  ...rest
}: HoverCardProps) {
  const descriptionId = useId();
  const scope = useThemeScopeMarker();
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const setCardRef = useMemo(() => mergeRefs(cardRef, ref), [ref]);
  const showTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const pinnedRef = useRef(false);
  const touchRef = useRef(false);
  const isControlled = controlledOpen !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const mounted = useIsClient();
  const [coords, setCoords] = useState<CSSProperties | null>(null);
  const [resolvedPlacement, setResolvedPlacement] = useState(placement);
  const open = !disabled && (isControlled ? controlledOpen : uncontrolledOpen);
  const openRef = useRef(open);

  // Closed: forget the last position and go back to the preferred side.
  const [resetFor, setResetFor] = useState({ open, placement });
  if (resetFor.open !== open || resetFor.placement !== placement) {
    setResetFor({ open, placement });
    if (!open) {
      setCoords(null);
      setResolvedPlacement(placement);
    }
  }

  useLayoutEffect(() => {
    openRef.current = open;
  });

  function clearTimers() {
    if (showTimerRef.current != null) {
      window.clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
    if (hideTimerRef.current != null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }

  function setOpen(next: boolean) {
    if (disabled) return;
    if (!next) pinnedRef.current = false;
    if (next === openRef.current) return;
    openRef.current = next;
    if (!isControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  }

  function show(immediate = false) {
    if (disabled) return;
    clearTimers();
    if (immediate || delay <= 0) {
      setOpen(true);
      return;
    }
    showTimerRef.current = window.setTimeout(() => setOpen(true), delay);
  }

  function pin() {
    if (disabled) return;
    clearTimers();
    pinnedRef.current = true;
    setOpen(true);
  }

  function hide() {
    clearTimers();
    setOpen(false);
  }

  function scheduleHide() {
    if (disabled || pinnedRef.current) return;
    clearTimers();
    hideTimerRef.current = window.setTimeout(() => {
      if (pinnedRef.current) return;
      setOpen(false);
    }, HIDE_GRACE_MS);
  }

  function updatePosition() {
    const trigger = wrapperRef.current;
    const card = cardRef.current;
    if (!trigger || !card) return;
    const next = measureFloating(placement, trigger, card);
    setResolvedPlacement(next.placement);
    setCoords(next.style);
  }

  useEffect(() => () => clearTimers(), []);

  useLayoutEffect(() => {
    if (disabled) return undefined;
    const trigger = wrapperRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    const target = trigger ?? (wrapperRef.current?.firstElementChild as HTMLElement | null);
    if (!target) return undefined;
    target.setAttribute("aria-describedby", descriptionId);
    return () => {
      if (target.getAttribute("aria-describedby") === descriptionId) target.removeAttribute("aria-describedby");
    };
  }, [disabled, descriptionId, children]);

  // Same as updatePosition, but reads the refs inline so the hooks linter sees a layout measurement.
  useLayoutEffect(() => {
    if (!open) return;
    const trigger = wrapperRef.current;
    const card = cardRef.current;
    if (!trigger || !card) return;
    const next = measureFloating(placement, trigger, card);
    setResolvedPlacement(next.placement);
    setCoords(next.style);
  }, [open, placement, content]);

  // Escape and a pointer down outside close it, on the shared overlay stack: Escape closes only the
  // newest overlay and never a parent Modal or Drawer.
  useOverlayDismiss(open, wrapperRef, () => hide(), cardRef);

  useEffect(() => {
    if (!open || disabled) return undefined;
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- updatePosition is a render-scope helper; its inputs are listed.
  }, [open, disabled, placement, content]);

  function onPointerDown(event: ReactPointerEvent<HTMLSpanElement>) {
    touchRef.current = event.pointerType === "touch";
  }

  function onPointerEnter(event: ReactPointerEvent<HTMLSpanElement>) {
    if (event.pointerType === "touch") return;
    show();
  }

  function onPointerLeave(event: ReactPointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") return;
    scheduleHide();
  }

  // On touch the first tap on a closed card only pins it open; the trigger's own click runs on the
  // next tap. A mouse click passes straight through to the trigger.
  function onClickCapture(event: ReactMouseEvent<HTMLSpanElement>) {
    if (!touchRef.current) return;
    touchRef.current = false;
    if (openRef.current && pinnedRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    pin();
  }

  // Enter and Space toggle the card instead of activating the trigger.
  function onKeyDown(event: ReactKeyboardEvent<HTMLSpanElement>) {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (cardRef.current?.contains(event.target as Node)) return;
    event.preventDefault();
    if (openRef.current && pinnedRef.current) hide();
    else pin();
  }

  function onBlur(event: ReactFocusEvent<HTMLSpanElement>) {
    const next = event.relatedTarget;
    if (next instanceof Node && wrapperRef.current?.contains(next)) return;
    if (next instanceof Node && cardRef.current?.contains(next)) return;
    window.setTimeout(() => {
      if (cardRef.current?.matches(":hover") || wrapperRef.current?.matches(":hover")) return;
      const active = document.activeElement;
      if (active instanceof Node && wrapperRef.current?.contains(active)) return;
      hide();
    }, 0);
  }

  const card = open && mounted
    ? createPortal(
        <div
          {...rest}
          ref={setCardRef}
          data-theme-scope={scope.id}
          data-theme={scope.mode === "dark" ? "dark" : undefined}
          className={cx(styles.card, styles[resolvedPlacement], coords && styles.open, className, scope.fontClassName)}
          style={coords ?? undefined}
          aria-hidden="true"
          onPointerEnter={() => clearTimers()}
          onPointerLeave={onPointerLeave}
        >
          {content}
        </div>,
        document.body,
      )
    : null;

  return (
    <span
      {...nisthaAttr("hovercard")}
      ref={wrapperRef}
      className={styles.wrapper}
      onPointerDown={onPointerDown}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={() => show(true)}
      onBlur={onBlur}
      onClickCapture={onClickCapture}
      onKeyDown={onKeyDown}
    >
      {children}
      {disabled ? null : (
        <span id={descriptionId} className={styles.srOnly}>
          {content}
        </span>
      )}
      {disabled ? null : card}
    </span>
  );
}
