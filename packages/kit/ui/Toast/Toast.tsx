"use client";

import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent } from "react";
import { createPortal } from "react-dom";
import { Avatar } from "../Avatar";
import { Button } from "../Button";
import { LucideByName } from "../Button/lucideName";
import type { ToastProps, ToastStatus } from "./Toast.types";
import { cx } from "../shared/cx";
import styles from "./Toast.module.css";
import { useExit } from "../shared/useExit";
import { useIsClient } from "../shared/useIsClient";
import { useThemeScopeMarker } from "../shared/themeScope";
import { useKitLabels } from "../shared/labels";
import { mergeRefs } from "../shared/mergeRefs";
import { nisthaAttr } from "../shared/inspect";

export type { ToastAvatar, ToastProps, ToastSecondaryAction, ToastSize, ToastStatus } from "./Toast.types";

const ICONS: Record<ToastStatus, typeof Info> = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
};

const STACK_ID = "agentic-ds-kit-toasts";
/** The stack shows the newest three; older ones wait hidden, paused and silent. */
const MAX_VISIBLE = 3;

/** True while this card sits behind the newest MAX_VISIBLE in the shared stack. */
function useOverflowed() {
  const [overflowed, setOverflowed] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const wrapper = cardRef.current?.parentElement;
    const stack = wrapper?.parentElement;
    if (!wrapper || !stack) return undefined;
    const update = () => {
      const index = Array.prototype.indexOf.call(stack.children, wrapper);
      setOverflowed(index >= 0 && stack.children.length - index > MAX_VISIBLE);
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(stack, { childList: true });
    return () => observer.disconnect();
  }, []);

  return [overflowed, cardRef] as const;
}

function getStack(): HTMLElement {
  let el = document.getElementById(STACK_ID);
  if (!el) {
    el = document.createElement("div");
    el.id = STACK_ID;
    document.body.appendChild(el);
  }
  el.className = styles.stack;
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  return el;
}

export function Toast({ open, ...cardProps }: ToastProps) {
  const mounted = useIsClient();
  const scope = useThemeScopeMarker();

  // A closed toast stays for its exit (fade, light blur, small drop), then leaves the stack.
  const exit = useExit(Boolean(open));
  if (!exit.rendered || !mounted) return null;
  return createPortal(
    <div
      data-theme-scope={scope.id}
      data-theme={scope.mode === "dark" ? "dark" : undefined}
      className={scope.fontClassName}
      style={{ display: "contents" }}
    >
      <ToastCard {...cardProps} exiting={exit.exiting} />
    </div>,
    getStack(),
  );
}

function ToastCard({
  onClose,
  title,
  description,
  status = "info",
  actionLabel,
  onAction,
  secondaryAction,
  avatar,
  icon,
  duration: durationProp,
  size = "md",
  progress,
  timestamp,
  exiting = false,
  className,
  ref,
  ...rest
}: Omit<ToastProps, "open"> & { exiting?: boolean }) {
  const labels = useKitLabels();
  const hasProgress = progress !== undefined;
  const duration = hasProgress ? null : durationProp === undefined ? (status === "danger" ? null : 5000) : durationProp;
  const progressValue = hasProgress ? Math.min(Math.max(progress, 0), 100) : 0;
  const titleId = useId();
  const descriptionId = useId();
  const [hoverPaused, setPaused] = useState(false);
  const [overflowed, cardRef] = useOverflowed();
  const paused = hoverPaused || overflowed;
  const remaining = useRef(duration ?? 0);
  const timedFor = useRef(duration);
  const onCloseRef = useRef(onClose);
  const Icon = ICONS[status];
  const isDanger = status === "danger";

  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (timedFor.current !== duration) {
      // Duration changed (e.g. progress cleared): start a fresh countdown.
      timedFor.current = duration;
      remaining.current = duration ?? 0;
    }
    if (duration == null || duration <= 0 || paused || exiting) return undefined;

    const started = Date.now();
    const timer = window.setTimeout(() => onCloseRef.current(), remaining.current);

    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(remaining.current - (Date.now() - started), 0);
    };
  }, [paused, duration, exiting]);

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setPaused(false);
    }
  }

  function handleAction() {
    onAction?.();
    onClose();
  }

  function handleSecondaryAction() {
    secondaryAction?.onClick();
    onClose();
  }

  if (process.env.NODE_ENV !== "production" && secondaryAction && !actionLabel) {
    console.warn("[agentic-ds-kit] Toast secondaryAction needs actionLabel; it is not rendered on its own.");
  }

  return (
    <div
      {...rest}
      {...nisthaAttr("toast", rest)}
      ref={mergeRefs(cardRef, ref)}
      className={cx(styles.toast, styles[status], styles[size], exiting && styles.exiting, className)}
      inert={exiting || undefined}
      hidden={overflowed || undefined}
      role={overflowed ? undefined : isDanger ? "alert" : "status"}
      aria-live={overflowed || isDanger ? undefined : "polite"}
      aria-atomic="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={handleBlur}
    >
      {hasProgress ? (
        <span
          className={styles.bar}
          role="progressbar"
          aria-labelledby={titleId}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progressValue)}
        >
          <span className={styles.progressFill} style={{ width: `${progressValue}%` }} />
        </span>
      ) : duration != null && duration > 0 ? (
        <span className={styles.bar} aria-hidden="true">
          <span
            className={`${styles.fill} ${paused ? styles.paused : ""}`}
            style={{ animationDuration: `${duration}ms` }}
          />
        </span>
      ) : null}
      <div className={styles.body}>
        {avatar ? (
          <span className={styles.avatar} aria-hidden="true">
            <Avatar
              name={avatar.name}
              src={avatar.src}
              initials={avatar.initials}
              shape={avatar.shape}
              size={size === "lg" ? "lg" : "md"}
            />
          </span>
        ) : (
          <span className={styles.icon}>
            {icon ? <LucideByName name={icon} size={20} /> : <Icon aria-hidden="true" size={20} strokeWidth={ICON_STROKE} />}
          </span>
        )}
        <div className={styles.content}>
          <p id={titleId} className={styles.title}>
            {title}
          </p>
          {description ? (
            <p id={descriptionId} className={styles.description}>
              {description}
            </p>
          ) : null}
          {actionLabel ? (
            <div className={styles.action}>
              <Button appearance="ghost" mode="neutral" size="sm" onClick={handleAction}>
                {actionLabel}
              </Button>
              {secondaryAction ? (
                <Button appearance="ghost" mode="neutral" size="sm" onClick={handleSecondaryAction}>
                  {secondaryAction.label}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className={styles.end}>
          {timestamp ? <span className={styles.timestamp}>{timestamp}</span> : null}
          <Button appearance="ghost" mode="neutral" size="sm" iconStart="X" ariaLabel={labels.dismiss} onClick={onClose} />
        </div>
      </div>
    </div>
  );
}
