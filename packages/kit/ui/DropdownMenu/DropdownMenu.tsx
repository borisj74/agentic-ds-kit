"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useThemeScopeMarker } from "../shared/themeScope";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Checkbox } from "../Checkbox";
import { Input } from "../Input";
import { Switch } from "../Switch";
import { Tag } from "../Tag";
import { LucideByName } from "../Button/lucideName";
import { Keycaps, ariaKeyShortcuts } from "../shared/shortcut";
import { cx } from "../shared/cx";
import { mergeRefs } from "../shared/mergeRefs";
import { StatusDot } from "../shared/statusDot";
import type {
  DropdownMenuAvatar,
  DropdownMenuDotTone,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuProps,
} from "./DropdownMenu.types";
import styles from "./DropdownMenu.module.css";
import glideStyles from "../shared/glide.module.css";
import { useGlide } from "../shared/glide";

export type {
  DropdownMenuProps,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuGroupSelection,
  DropdownMenuAlign,
  DropdownMenuTriggerStyle,
  DropdownMenuTriggerTag,
  DropdownMenuAvatar,
  DropdownMenuTriggerAccount,
  DropdownMenuHeader,
  DropdownMenuFooter,
  DropdownMenuDotTone,
  DropdownMenuTriggerLeading,
} from "./DropdownMenu.types";
import { useIsClient } from "../shared/useIsClient";
import { useKitLabels } from "../shared/labels";
import { nisthaAttr, withoutInspectAttr } from "../shared/inspect";

// Tag remove buttons come first in a tags field, so prefer the marked trigger.
function findTrigger(root: HTMLElement | null): HTMLButtonElement | null {
  return root?.querySelector<HTMLButtonElement>("[data-menu-trigger]") ?? root?.querySelector("button") ?? null;
}

function flattenItems(groups: DropdownMenuGroup[]): DropdownMenuItem[] {
  return groups.flatMap((group) => group.items);
}

const ENABLED_ITEM_SELECTOR = [
  "[role='menuitem'][data-enabled='true']",
  "[role='menuitemcheckbox'][data-enabled='true']",
  "[role='menuitemradio'][data-enabled='true']",
].join(", ");

// Dev-only: a destructive item needs more than colour, so ask for an icon. Once per label.
const warnedDanger = new Set<string>();
function warnDangerWithoutIcon(groups: DropdownMenuGroup[]) {
  if (process.env.NODE_ENV === "production") return;
  for (const item of flattenItems(groups)) {
    if (item.submenu) warnDangerWithoutIcon(item.submenu);
    if (item.danger && !item.icon && !warnedDanger.has(item.label)) {
      warnedDanger.add(item.label);
      console.warn(
        `[agentic-ds-kit] DropdownMenu: danger item "${item.label}" has no icon. Add one (e.g. Trash2) so the tone is not shown by colour alone.`,
      );
    }
    if (item.checkbox && item.switch && !warnedDanger.has(`toggle:${item.id}`)) {
      warnedDanger.add(`toggle:${item.id}`);
      console.warn(`[agentic-ds-kit] DropdownMenu: item "${item.label}" sets both checkbox and switch; switch wins.`);
    }
    const leadCount = [item.avatar, item.dot, item.icon].filter(Boolean).length;
    if (leadCount > 1 && !warnedDanger.has(`lead:${item.id}`)) {
      warnedDanger.add(`lead:${item.id}`);
      console.warn(
        `[agentic-ds-kit] DropdownMenu: item "${item.label}" sets more than one of avatar, dot and icon; avatar wins, then dot, then icon.`,
      );
    }
  }
}

/** One leading mark: avatar wins, then dot, then icon. Decorative; the label names the row. */
function leadingMark(
  lead: { avatar?: DropdownMenuAvatar; dot?: DropdownMenuDotTone; icon?: DropdownMenuItem["icon"] },
  name: string,
  avatarSize: "sm" | "md",
  iconPx: number,
  iconClass: string,
): ReactNode {
  if (lead.avatar) {
    return (
      <span className={styles.leadAvatar} aria-hidden>
        <Avatar
          name={name}
          size={avatarSize}
          src={lead.avatar.src}
          initials={lead.avatar.initials}
          presence={lead.avatar.presence}
          shape={lead.avatar.shape}
        />
      </span>
    );
  }
  if (lead.dot) {
    return (
      <span className={styles.leadDot} aria-hidden>
        <StatusDot tone={lead.dot} />
      </span>
    );
  }
  if (lead.icon) return <LucideByName name={lead.icon} size={iconPx} className={iconClass} />;
  return null;
}

export function DropdownMenu({
  trigger,
  triggerStyle = "button",
  iconStart,
  iconEnd,
  id,
  disabled = false,
  error = false,
  describedBy,
  ariaLabel,
  appearance = "outline",
  mode = "neutral",
  size = "md",
  align: alignProp,
  columns = 1,
  groups,
  header,
  footer,
  triggerAccount,
  open: openProp,
  onOpenChange,
  onSelect,
  closeOnSelect = true,
  triggerMuted = false,
  triggerBadge,
  triggerTags,
  onTriggerTagRemove,
  triggerLeading,
  searchable = false,
  searchPlaceholder = "Search",
  triggerDraggable,
  onTriggerDragStart,
  onTriggerDragEnd,
  className,
  ref,
  triggerRef,
  triggerProps,
  ...rest
}: DropdownMenuProps) {
  const labels = useKitLabels();
  const accountTrigger = triggerStyle === "avatar" || triggerStyle === "account";
  // Account menus line up with the trigger's end edge unless the caller says otherwise.
  const align = alignProp ?? (accountTrigger ? "end" : "start");
  const isControlled = typeof openProp === "boolean";
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = isControlled ? openProp : uncontrolledOpen;
  const uid = useId();
  const menuId = `${uid}-menu`;
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const subPanelRef = useRef<HTMLDivElement>(null);
  const tagsLayerRef = useRef<HTMLDivElement>(null);
  const glideRef = useRef<HTMLSpanElement>(null);
  const subGlideRef = useRef<HTMLSpanElement>(null);
  const pendingTagFocus = useRef<number | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [openSubId, setOpenSubId] = useState<string | null>(null);
  const [coords, setCoords] = useState<CSSProperties | null>(null);
  const [subCoords, setSubCoords] = useState<CSSProperties | null>(null);
  const mounted = useIsClient();
  const scope = useThemeScopeMarker();
  const [query, setQuery] = useState("");
  const searchId = `${uid}-search`;
  // Typeahead: letters typed within 500ms build one prefix to match against item labels.
  const typeahead = useRef({ text: "", at: 0 });

  // Drop stale positions while closed, so a reopen measures fresh before showing.
  const subKey = open ? openSubId : null;
  const [placedFor, setPlacedFor] = useState({ open, subKey });
  if (placedFor.open !== open || placedFor.subKey !== subKey) {
    setPlacedFor({ open, subKey });
    if (!open) setCoords(null);
    if (subKey === null) setSubCoords(null);
  }
  const setTriggerRef = useMemo(() => mergeRefs(triggerRef, ref), [triggerRef, ref]);
  const passthrough = withoutInspectAttr({ ...(triggerProps as typeof rest | undefined), ...rest });

  const visibleGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => item.label.toLowerCase().includes(q)),
      }))
      .filter((group) => group.items.length > 0);
  }, [groups, query]);

  // The footer action is the last item in arrow order, so it joins the main list for navigation.
  const footerAction = footer?.action;
  const mainItems = useMemo(() => {
    const items = flattenItems(visibleGroups);
    return footerAction
      ? [...items, { id: footerAction.id, label: footerAction.label, icon: footerAction.icon }]
      : items;
  }, [visibleGroups, footerAction]);
  const enabledIds = useMemo(
    () => mainItems.filter((item) => !item.disabled).map((item) => item.id),
    [mainItems],
  );

  useEffect(() => {
    warnDangerWithoutIcon(groups);
  }, [groups]);
  const activeId =
    highlightId && enabledIds.includes(highlightId) ? highlightId : (enabledIds[0] ?? null);
  const activeItem = mainItems.find((item) => item.id === activeId) ?? null;
  const subGroups = mainItems.find((item) => item.id === openSubId)?.submenu;
  const subItems = subGroups ? flattenItems(subGroups) : [];
  const subEnabledIds = subItems.filter((item) => !item.disabled).map((item) => item.id);

  function setOpen(next: boolean) {
    if (!isControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
    if (!next) {
      setHighlightId(null);
      setOpenSubId(null);
      setQuery("");
    }
  }

  function triggerButton(): HTMLButtonElement | null {
    return findTrigger(rootRef.current);
  }

  function queryItem(root: HTMLElement | null, id: string): HTMLElement | null {
    const escaped = typeof CSS !== "undefined" && CSS.escape ? CSS.escape(id) : id;
    return root?.querySelector<HTMLElement>(`[data-id="${escaped}"]`) ?? null;
  }

  function panelStyle(rect: DOMRect): CSSProperties {
    const next: CSSProperties = {
      top: rect.bottom + 4,
    };
    // A two-column panel takes its width from .panelColumns; the effect below keeps it on screen.
    if (columns !== 2) {
      next.minWidth = triggerStyle === "field" ? rect.width : Math.max(216, rect.width);
    }
    if (align === "end") {
      next.right = window.innerWidth - rect.right;
      next.left = "auto";
    } else {
      next.left = rect.left;
      next.right = "auto";
    }
    return next;
  }

  function subPanelStyle(rect: DOMRect): CSSProperties {
    const next: CSSProperties = { top: rect.top, minWidth: 160 };
    if (window.innerWidth - rect.right < 168) {
      next.right = window.innerWidth - rect.left + 4;
      next.left = "auto";
    } else {
      next.left = rect.right + 4;
      next.right = "auto";
    }
    return next;
  }

  function placePanel() {
    const button = triggerButton();
    if (!button) return;
    setCoords(panelStyle(button.getBoundingClientRect()));
  }

  function placeSubPanel(id: string) {
    const el = queryItem(panelRef.current, id);
    if (!el) return;
    setSubCoords(subPanelStyle(el.getBoundingClientRect()));
  }

  const hasTriggerTags = triggerTags !== undefined;
  useLayoutEffect(() => {
    const button = triggerButton();
    if (!button) return;
    button.setAttribute("aria-haspopup", "menu");
    button.setAttribute("aria-expanded", open ? "true" : "false");
    button.setAttribute("aria-controls", menuId);
  }, [open, menuId, triggerStyle, hasTriggerTags]);

  // A removed Tag unmounts; move focus to the next remove button, or the trigger.
  useLayoutEffect(() => {
    const index = pendingTagFocus.current;
    if (index === null) return;
    pendingTagFocus.current = null;
    const removes = tagsLayerRef.current?.querySelectorAll<HTMLButtonElement>("button");
    const next = removes && removes.length > 0 ? removes[Math.min(index, removes.length - 1)] : null;
    (next ?? triggerButton())?.focus();
  }, [triggerTags]);

  // Measure straight from the refs so the layout reads stay visible to the hooks linter.
  useLayoutEffect(() => {
    if (!open) return;
    const button = findTrigger(rootRef.current);
    if (!button) return;
    setCoords(panelStyle(button.getBoundingClientRect()));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- panelStyle is a render-scope helper over align/size/columns, which are listed.
  }, [open, align, size, triggerStyle, columns]);

  // Not enough room below (e.g. an account menu at the foot of a side nav): open above the
  // trigger when there is more room there. Anchored by `bottom`, so filtering keeps it in place.
  useLayoutEffect(() => {
    if (!open || !coords || typeof coords.top !== "number") return;
    const panel = panelRef.current;
    const button = findTrigger(rootRef.current);
    if (!panel || !button) return;
    const rect = button.getBoundingClientRect();
    const height = panel.getBoundingClientRect().height;
    const below = window.innerHeight - rect.bottom;
    if (height + 4 > below && rect.top > below) {
      setCoords({ ...coords, top: "auto", bottom: window.innerHeight - rect.top + 4 });
    }
  }, [open, coords]);

  // Keep the panel on screen, with the same 8px margin as the height cap: one that would run past
  // the right edge (a two-column panel, or a start-aligned trigger near it) shifts left, and one
  // that would run past the left edge (an end-aligned trigger near it, on a phone) shifts right.
  // Never past the left edge.
  useLayoutEffect(() => {
    if (!open || !coords) return;
    const panel = panelRef.current;
    if (!panel) return;
    const margin = 8;
    const rect = panel.getBoundingClientRect();
    if (!rect.width) return; // not laid out yet
    const maxLeft = Math.max(margin, window.innerWidth - margin - rect.width);
    const left = Math.min(Math.max(rect.left, margin), maxLeft);
    // Set once: a panel already placed by left (or one that fits) is left alone.
    if (Math.abs(left - rect.left) > 0.5 && coords.left !== left) {
      setCoords({ ...coords, left, right: "auto" });
    }
  }, [open, coords]);

  // Same for a submenu that would run past the viewport bottom: align its bottom to the item's.
  useLayoutEffect(() => {
    if (!open || !openSubId || !subCoords || typeof subCoords.top !== "number") return;
    const sub = subPanelRef.current;
    const el = queryItem(panelRef.current, openSubId);
    if (!sub || !el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top + sub.getBoundingClientRect().height > window.innerHeight) {
      setSubCoords({ ...subCoords, top: "auto", bottom: window.innerHeight - rect.bottom });
    }
  }, [open, openSubId, subCoords]);

  useLayoutEffect(() => {
    if (!open || !openSubId) return;
    const el = queryItem(panelRef.current, openSubId);
    if (!el) return;
    setSubCoords(subPanelStyle(el.getBoundingClientRect()));
  }, [open, openSubId, coords]);

  useEffect(() => {
    if (!open) return undefined;

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (
        rootRef.current?.contains(target) ||
        panelRef.current?.contains(target) ||
        subPanelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }

    function onDocumentKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (openSubId) {
          setOpenSubId(null);
          if (activeId) queryItem(panelRef.current, activeId)?.focus();
          return;
        }
        setOpen(false);
        triggerButton()?.focus();
      }
    }

    function onReposition() {
      placePanel();
      if (openSubId) placeSubPanel(openSubId);
    }

    document.addEventListener("pointerdown", onPointerDown);
    // Capture phase: runs before a parent Modal/Drawer listener, which then skips the prevented Escape.
    document.addEventListener("keydown", onDocumentKey, true);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onDocumentKey, true);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- placePanel/placeSubPanel/setOpen are render-scope helpers; their inputs are listed.
  }, [open, align, size, columns, openSubId, activeId]);

  useEffect(() => {
    if (!open || !mounted) return;
    if (searchable) {
      panelRef.current?.querySelector<HTMLInputElement>("input")?.focus();
      return;
    }
    const item = panelRef.current?.querySelector<HTMLElement>(ENABLED_ITEM_SELECTOR);
    item?.focus();
  }, [open, mounted, coords, searchable]);

  function findItem(id: string): DropdownMenuItem | undefined {
    return mainItems.find((item) => item.id === id) ?? subItems.find((item) => item.id === id);
  }

  function select(id: string) {
    const item = findItem(id);
    if (!item || item.disabled || item.submenu) return;
    onSelect?.(id);
    // Checkbox and switch items toggle in place: the menu stays open so several can change.
    if (!closeOnSelect || item.checkbox || item.switch) return;
    setOpen(false);
    triggerButton()?.focus();
  }

  // One handler for every item, keyed by data-id, so render never builds closures over refs.
  function onItemClick(event: ReactMouseEvent<HTMLElement>) {
    const id = event.currentTarget.dataset.id;
    if (!id) return;
    const submenu = findItem(id)?.submenu;
    if (submenu && submenu.length > 0) {
      setOpenSubId(id);
      return;
    }
    select(id);
  }

  function onToggleRowKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    const id = event.currentTarget.dataset.id;
    if (id) select(id);
  }

  function highlight(id: string) {
    const item = mainItems.find((entry) => entry.id === id);
    if (!item || item.disabled) return;
    setHighlightId(id);
    setOpenSubId(item.submenu ? id : null);
  }

  function move(delta: number) {
    if (enabledIds.length === 0) return;
    const current = activeId ? enabledIds.indexOf(activeId) : -1;
    const next = (current + delta + enabledIds.length) % enabledIds.length;
    highlight(enabledIds[next]);
    queryItem(panelRef.current, enabledIds[next])?.focus();
  }

  function onTypeahead(
    key: string,
    now: number,
    ids: string[],
    items: DropdownMenuItem[],
    current: string | null,
  ): string | null {
    const state = typeahead.current;
    state.text = now - state.at > 500 ? key : state.text + key;
    state.at = now;
    const prefix = state.text.toLowerCase();
    const labelOf = (id: string) => items.find((item) => item.id === id)?.label.toLowerCase() ?? "";
    // A repeated single letter cycles through matches; a longer prefix starts from the current item.
    const repeat = prefix.length > 1 && prefix.split("").every((ch) => ch === prefix[0]);
    const needle = repeat ? prefix[0] : prefix;
    const start = current ? ids.indexOf(current) : -1;
    const offset = needle.length === 1 ? 1 : 0;
    for (let step = 0; step < ids.length; step += 1) {
      const id = ids[(start + offset + step + ids.length) % ids.length];
      if (labelOf(id).startsWith(needle)) return id;
    }
    return null;
  }

  function isTypeaheadKey(event: ReactKeyboardEvent<HTMLDivElement>): boolean {
    return event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey;
  }

  function onMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const inSearch = event.target instanceof HTMLInputElement;
    if (inSearch) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (enabledIds[0]) {
          highlight(enabledIds[0]);
          queryItem(panelRef.current, enabledIds[0])?.focus();
        }
      }
      if (event.key === "Tab") setOpen(false);
      if (event.key === "Enter") event.preventDefault();
      return;
    }
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        move(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        move(-1);
        break;
      case "ArrowRight":
        if (activeItem?.submenu) {
          event.preventDefault();
          setOpenSubId(activeItem.id);
          const first = flattenItems(activeItem.submenu).find((item) => !item.disabled);
          if (first) {
            requestAnimationFrame(() => queryItem(subPanelRef.current, first.id)?.focus());
          }
        }
        break;
      case "Home":
        event.preventDefault();
        if (enabledIds[0]) {
          highlight(enabledIds[0]);
          queryItem(panelRef.current, enabledIds[0])?.focus();
        }
        break;
      case "End":
        event.preventDefault();
        if (enabledIds[enabledIds.length - 1]) {
          const last = enabledIds[enabledIds.length - 1];
          highlight(last);
          queryItem(panelRef.current, last)?.focus();
        }
        break;
      case "Tab":
        event.preventDefault();
        setOpen(false);
        triggerButton()?.focus();
        break;
      default:
        if (isTypeaheadKey(event)) {
          const hit = onTypeahead(event.key, event.timeStamp, enabledIds, mainItems, activeId);
          if (hit) {
            event.preventDefault();
            highlight(hit);
            queryItem(panelRef.current, hit)?.focus();
          }
        }
        break;
    }
  }

  function onSubKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const current = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.id : null;
    const index = current ? subEnabledIds.indexOf(current) : -1;
    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        if (subEnabledIds.length === 0) return;
        const next = (index + 1 + subEnabledIds.length) % subEnabledIds.length;
        queryItem(subPanelRef.current, subEnabledIds[next])?.focus();
        break;
      }
      case "ArrowUp": {
        event.preventDefault();
        if (subEnabledIds.length === 0) return;
        const next = (index - 1 + subEnabledIds.length) % subEnabledIds.length;
        queryItem(subPanelRef.current, subEnabledIds[next])?.focus();
        break;
      }
      case "ArrowLeft":
        event.preventDefault();
        event.stopPropagation();
        setOpenSubId(null);
        if (openSubId) queryItem(panelRef.current, openSubId)?.focus();
        break;
      case "Escape":
        event.preventDefault();
        // Close only this submenu; the document Escape listener would close the whole menu.
        event.stopPropagation();
        setOpenSubId(null);
        if (openSubId) queryItem(panelRef.current, openSubId)?.focus();
        break;
      case "Tab":
        event.preventDefault();
        setOpen(false);
        triggerButton()?.focus();
        break;
      default:
        if (isTypeaheadKey(event)) {
          const hit = onTypeahead(event.key, event.timeStamp, subEnabledIds, subItems, current ?? null);
          if (hit) {
            event.preventDefault();
            event.stopPropagation();
            queryItem(subPanelRef.current, hit)?.focus();
          }
        }
        break;
    }
  }

  function renderItems(list: DropdownMenuGroup[], inSubmenu: boolean): ReactNode {
    return list.map((group, groupIndex) => (
      <div
        key={group.heading ?? `group-${groupIndex}`}
        className={styles.group}
        role="group"
        aria-label={group.heading}
      >
        {group.heading ? <div className={styles.heading}>{group.heading}</div> : null}
        {group.items.map((item) => {
          const highlighted = !inSubmenu && item.id === activeId;
          const hasSub = Boolean(item.submenu && item.submenu.length > 0);
          const asLink = Boolean(item.href) && !item.disabled && !hasSub;
          const className = [
            styles.item,
            size === "sm" ? styles.itemsm : size === "lg" ? styles.itemlg : "",
            // A 24px avatar needs a 32px row; other sm rows stay 28.
            size === "sm" && item.avatar ? styles.itemsmAvatar : "",
            highlighted || openSubId === item.id ? styles.itemHighlighted : "",
            item.disabled ? styles.itemDisabled : "",
            item.danger ? styles.itemDanger : "",
          ]
            .filter(Boolean)
            .join(" ");
          const asSwitch = Boolean(item.switch) && !hasSub;
          const asCheckbox = Boolean(item.checkbox) && !asSwitch;
          const asToggle = asCheckbox || asSwitch;
          const asRadio = group.selection === "radio" && !asToggle;
          const showCheck = (asRadio || typeof item.selected === "boolean") && !asToggle;
          const body = (
            <>
              {asCheckbox ? (
                <span className={styles.itemCheckbox} inert aria-hidden>
                  <Checkbox
                    id={`${uid}-cb-${item.id}`}
                    size="sm"
                    checked={Boolean(item.selected)}
                    ariaLabel={item.label}
                    onChange={() => {}}
                  />
                </span>
              ) : null}
              {/* A checkbox takes the icon's place; an avatar or dot still shows after it. */}
              {leadingMark(
                asCheckbox ? { avatar: item.avatar, dot: item.dot } : item,
                item.label,
                size === "lg" ? "md" : "sm",
                16,
                styles.itemIcon,
              )}
              <span className={styles.itemText}>
                <span className={styles.itemLabel}>
                  {item.label}
                  {item.avatar?.presence ? (
                    <span className={styles.srOnly}>, {labels[item.avatar.presence]}</span>
                  ) : null}
                </span>
                {item.description ? (
                  <span className={styles.itemDescription}>{item.description}</span>
                ) : null}
              </span>
              {item.shortcut ? <Keycaps shortcut={item.shortcut} className={styles.itemKeys} /> : null}
              {/* End slot: the selected / radio check, or a 16px spacer so labels and chips line up. */}
              {showCheck && !hasSub ? (
                item.selected ? (
                  <LucideByName name="Check" size={16} className={styles.itemCheck} />
                ) : (
                  <span className={styles.itemCheck} aria-hidden />
                )
              ) : null}
              {asSwitch ? (
                <span className={styles.itemSwitch} inert aria-hidden>
                  <Switch
                    id={`${uid}-sw-${item.id}`}
                    size="sm"
                    checked={Boolean(item.selected)}
                    ariaLabel={item.label}
                    disabled={item.disabled}
                    onChange={() => {}}
                  />
                </span>
              ) : null}
              {hasSub ? <LucideByName name="ChevronRight" size={16} className={styles.itemChevron} /> : null}
            </>
          );
          const shared = {
            className,
            role: (asToggle ? "menuitemcheckbox" : asRadio ? "menuitemradio" : "menuitem") as
              | "menuitem"
              | "menuitemcheckbox"
              | "menuitemradio",
            "data-id": item.id,
            "data-enabled": item.disabled ? "false" : "true",
            "aria-checked": asToggle || asRadio ? Boolean(item.selected) : undefined,
            "aria-disabled": item.disabled || undefined,
            "aria-haspopup": hasSub ? ("menu" as const) : undefined,
            "aria-expanded": hasSub ? openSubId === item.id : undefined,
            "aria-keyshortcuts": ariaKeyShortcuts(item.shortcut),
            tabIndex: highlighted ? 0 : -1,
          };
          const onMouseEnter = () => {
            if (item.disabled) return;
            if (inSubmenu) return;
            highlight(item.id);
          };
          if (asLink) {
            return (
              <a key={item.id} href={item.href} {...shared} onMouseEnter={onMouseEnter} onClick={onItemClick}>
                {body}
              </a>
            );
          }
          if (asSwitch) {
            // Kit Switch is a button, so the row cannot be one: a focusable div that acts on Enter and Space.
            return (
              <div
                key={item.id}
                {...shared}
                onMouseEnter={onMouseEnter}
                onClick={onItemClick}
                onKeyDown={onToggleRowKeyDown}
              >
                {body}
              </div>
            );
          }
          return (
            <button key={item.id} type="button" {...shared} onMouseEnter={onMouseEnter} onClick={onItemClick}>
              {body}
            </button>
          );
        })}
      </div>
    ));
  }

  const hasLabel = Boolean(trigger && trigger.trim());

  // Header and the footer meta line are context, not items: when either is set, the panel
  // holds them around an inner role=menu list, which they describe.
  const chrome = Boolean(header || footer?.meta);
  const headerId = `${uid}-header`;
  const metaId = `${uid}-meta`;
  const menuDescribedBy =
    [header ? headerId : "", footer?.meta ? metaId : ""].filter(Boolean).join(" ") || undefined;
  const menuLabel =
    ariaLabel || trigger || (accountTrigger && triggerAccount ? triggerAccount.name : "") || "Menu";

  const panelClass = [
    styles.panel,
    columns === 2 ? styles.panelColumns : "",
    searchable ? styles.panelSearchable : "",
    chrome ? styles.panelChrome : "",
  ]
    .filter(Boolean)
    .join(" ");

  const footerActionNode = footerAction
    ? (() => {
        const highlighted = footerAction.id === activeId;
        return (
          <div className={styles.footerAction} role="none">
            <Button
              appearance="outline"
              mode="neutral"
              size="sm"
              block
              iconStart={footerAction.icon}
              role="menuitem"
              data-id={footerAction.id}
              data-enabled="true"
              tabIndex={highlighted ? 0 : -1}
              onMouseEnter={() => highlight(footerAction.id)}
              onClick={onItemClick}
            >
              {footerAction.label}
            </Button>
          </div>
        );
      })()
    : null;

  const menuBody = (
    <>
      {searchable ? (
              <div className={styles.search}>
                <Input
                  id={searchId}
                  size="sm"
                  type="search"
                  iconStart="Search"
                  placeholder={searchPlaceholder}
                  value={query}
                  onChange={setQuery}
                  ariaLabel={labels.searchOptions}
                />
              </div>
      ) : null}
      {visibleGroups.length === 0 ? (
        <div className={styles.empty}>No results.</div>
      ) : (
        renderItems(visibleGroups, false)
      )}
      {footerActionNode}
    </>
  );

  const panelShared = {
    ref: panelRef,
    "data-theme-scope": scope.id,
    "data-theme": scope.mode === "dark" ? "dark" : undefined,
    className: [panelClass, scope.fontClassName].filter(Boolean).join(" "),
    style: coords ?? undefined,
    onKeyDown: onMenuKeyDown,
  };

  // The highlighted row's fill glides between rows (hover and arrow keys both move the highlight).
  useGlide({
    containerRef: panelRef,
    layerRef: glideRef,
    target: () => panelRef.current?.querySelector<HTMLElement>(`.${styles.itemHighlighted}`) ?? null,
  });
  useGlide({ containerRef: subPanelRef, layerRef: subGlideRef, follow: "[data-id]" });
  const glideLayer = <span ref={glideRef} className={cx(glideStyles.layer, styles.glide)} aria-hidden="true" />;

  const panel =
    open && mounted && coords
      ? createPortal(
          chrome ? (
            <div {...panelShared}>
              {glideLayer}
              {header ? (
                <div id={headerId} className={styles.header}>
                  {header.avatar ? (
                    <span className={styles.headerAvatar} aria-hidden>
                      <Avatar
                        name={header.name}
                        size="md"
                        src={header.avatar.src}
                        initials={header.avatar.initials}
                        presence={header.avatar.presence}
                        shape={header.avatar.shape}
                      />
                    </span>
                  ) : null}
                  <span className={styles.headerText}>
                    <span className={styles.headerTitle}>
                      <span className={styles.headerName} title={header.name}>
                        {header.name}
                      </span>
                      {header.badge ? (
                        <Badge size="sm" tone="neutral">
                          {header.badge}
                        </Badge>
                      ) : null}
                    </span>
                    {header.secondary ? (
                      <span className={styles.headerSecondary} title={header.secondary}>
                        {header.secondary}
                      </span>
                    ) : null}
                  </span>
                  {header.avatar?.presence ? (
                    <span className={styles.srOnly}>{labels[header.avatar.presence]}</span>
                  ) : null}
                </div>
              ) : null}
              <div
                id={menuId}
                role="menu"
                aria-label={menuLabel}
                aria-describedby={menuDescribedBy}
                className={[styles.menuList, columns === 2 ? styles.menuColumns : ""].filter(Boolean).join(" ")}
              >
                {menuBody}
              </div>
              {footer?.meta ? (
                <div id={metaId} className={cx(styles.footerMeta, !footerAction && styles.footerDivided)}>
                  {footer.meta}
                </div>
              ) : null}
            </div>
          ) : (
            <div {...panelShared} id={menuId} role="menu" aria-label={menuLabel}>
              {glideLayer}
              {menuBody}
            </div>
          ),
          document.body,
        )
      : null;

  const subPanel =
    open && mounted && openSubId && subGroups && subCoords
      ? createPortal(
          <div
            ref={subPanelRef}
            role="menu"
            aria-label={mainItems.find((item) => item.id === openSubId)?.label || "Submenu"}
            data-theme-scope={scope.id}
            data-theme={scope.mode === "dark" ? "dark" : undefined}
            className={[styles.panel, scope.fontClassName].filter(Boolean).join(" ")}
            style={subCoords}
            onKeyDown={onSubKeyDown}
            onMouseEnter={() => setOpenSubId(openSubId)}
          >
            <span ref={subGlideRef} className={cx(glideStyles.layer, styles.glide)} aria-hidden="true" />
            {renderItems(subGroups, true)}
          </div>,
          document.body,
        )
      : null;

  const fieldTrigger = triggerStyle === "field";
  const presenceWord = triggerAccount?.presence ? labels[triggerAccount.presence] : "";
  const triggerAvatarNode = triggerAccount ? (
    <span className={styles.accountAvatar} aria-hidden>
      <Avatar
        name={triggerAccount.name}
        size={triggerStyle === "avatar" && size === "lg" ? "md" : "sm"}
        src={triggerAccount.src}
        initials={triggerAccount.initials}
        presence={triggerAccount.presence}
        shape={triggerAccount.shape}
      />
    </span>
  ) : null;
  const tagsField = fieldTrigger && triggerTags !== undefined;
  const navTrigger = triggerStyle === "nav";
  const iconPx = size === "sm" ? 14 : size === "lg" ? 18 : 16;

  return (
    <div
      {...nisthaAttr("dropdownmenu", rest)}
      ref={rootRef}
      className={cx(styles.root, (fieldTrigger || triggerStyle === "account") && styles.rootField, className)}
    >
      {tagsField && triggerTags ? (
        <div className={`${styles.tagsField} ${styles[`tagsField${size}`]}`}>
          <div
            ref={tagsLayerRef}
            className={`${styles.tagsLayer}${triggerTags.length > 0 ? ` ${styles.tagsLayerFilled}` : ""}`}
          >
            {triggerTags.length > 0 ? (
              triggerTags.map((tag, index) => (
                <Tag
                  key={tag.id}
                  size={size === "sm" ? "sm" : "md"}
                  removable
                  avatar={tag.avatar}
                  dot={tag.avatar ? undefined : tag.dot}
                  disabled={disabled}
                  onRemove={(event) => {
                    event.stopPropagation();
                    pendingTagFocus.current = index;
                    onTriggerTagRemove?.(tag.id);
                  }}
                >
                  {tag.label}
                </Tag>
              ))
            ) : (
              <span className={`${styles.fieldLabel} ${styles.tagsPlaceholder}`}>{trigger || "Select"}</span>
            )}
            {triggerBadge ? (
              <Badge size="sm" tone="neutral">
                {triggerBadge}
              </Badge>
            ) : null}
          </div>
          <button
            {...passthrough}
            ref={setTriggerRef}
            type="button"
            id={id}
            data-menu-trigger=""
            disabled={disabled}
            aria-label={ariaLabel}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={menuId}
            aria-describedby={describedBy}
            className={`${styles.fieldTrigger} ${styles.tagsTrigger} ${styles[`field${size}`]}${error ? ` ${styles.fieldError}` : ""}`}
            onClick={() => {
              if (!disabled) setOpen(!open);
            }}
          >
            <span className={styles.srOnly}>
              {triggerTags.length > 0
                ? `${triggerTags.map((tag) => tag.label).join(", ")}${triggerBadge ? ` ${triggerBadge}` : ""}`
                : trigger || "Select"}
            </span>
            <LucideByName name={iconEnd || "ChevronsUpDown"} size={iconPx} className={styles.fieldIcon} />
          </button>
        </div>
      ) : fieldTrigger ? (
        <button
          {...passthrough}
          ref={setTriggerRef}
          type="button"
          id={id}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          aria-describedby={describedBy}
          className={`${styles.fieldTrigger} ${styles[`field${size}`]}${error ? ` ${styles.fieldError}` : ""}${triggerMuted ? ` ${styles.fieldMuted}` : ""}`}
          onClick={() => {
            if (!disabled) setOpen(!open);
          }}
        >
          <span className={styles.fieldMain}>
            {triggerLeading
              ? leadingMark(triggerLeading, trigger || "", size === "lg" ? "md" : "sm", iconPx, styles.fieldLeadIcon)
              : null}
            <span className={styles.fieldLabel}>
              {trigger || "Select"}
              {triggerLeading?.avatar?.presence ? (
                <span className={styles.srOnly}>, {labels[triggerLeading.avatar.presence]}</span>
              ) : null}
            </span>
            {triggerBadge ? (
              <Badge size="sm" tone="neutral">
                {triggerBadge}
              </Badge>
            ) : null}
          </span>
          <LucideByName name={iconEnd || "ChevronsUpDown"} size={iconPx} className={styles.fieldIcon} />
        </button>
      ) : triggerStyle === "avatar" ? (
        <button
          {...passthrough}
          ref={setTriggerRef}
          type="button"
          id={id}
          disabled={disabled}
          aria-label={ariaLabel ?? (triggerAccount ? [triggerAccount.name, presenceWord].filter(Boolean).join(", ") : "Account")}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          className={styles.avatarTrigger}
          onClick={() => {
            if (!disabled) setOpen(!open);
          }}
        >
          {triggerAvatarNode}
        </button>
      ) : triggerStyle === "account" ? (
        <button
          {...passthrough}
          ref={setTriggerRef}
          type="button"
          id={id}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          className={cx(styles.accountTrigger, styles[`account${size}`])}
          onClick={() => {
            if (!disabled) setOpen(!open);
          }}
        >
          {triggerAvatarNode}
          <span className={styles.accountText}>
            <span className={styles.accountName} title={triggerAccount?.name}>
              {triggerAccount?.name ?? trigger ?? "Account"}
              {presenceWord ? <span className={styles.srOnly}>, {presenceWord}</span> : null}
            </span>
            {triggerAccount?.secondary ? (
              <span className={styles.accountSecondary} title={triggerAccount.secondary}>
                {triggerAccount.secondary}
              </span>
            ) : null}
          </span>
          <LucideByName name={iconEnd || "ChevronsUpDown"} size={iconPx} className={styles.fieldIcon} />
        </button>
      ) : navTrigger ? (
        <button
          {...passthrough}
          ref={setTriggerRef}
          type="button"
          id={id}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          className={`${styles.navTrigger}${open ? ` ${styles.navOpen}` : ""}`}
          onClick={() => {
            if (!disabled) setOpen(!open);
          }}
        >
          {hasLabel ? trigger : null}
          <LucideByName name="ChevronDown" size={16} className={styles.navChevron} />
        </button>
      ) : hasLabel ? (
        <Button
          {...passthrough}
          ref={setTriggerRef}
          id={id}
          appearance={appearance}
          mode={mode}
          size={size}
          iconStart={iconStart}
          iconEnd={iconEnd}
          disabled={disabled}
          draggable={triggerDraggable}
          onDragStart={onTriggerDragStart}
          onDragEnd={onTriggerDragEnd}
          onClick={() => {
            if (!disabled) setOpen(!open);
          }}
        >
          {trigger as string}
        </Button>
      ) : (
        <Button
          {...passthrough}
          ref={setTriggerRef}
          id={id}
          appearance={appearance}
          mode={mode}
          size={size}
          iconStart={iconStart}
          iconEnd={iconEnd}
          disabled={disabled}
          ariaLabel={ariaLabel ?? "Open menu"}
          draggable={triggerDraggable}
          onDragStart={onTriggerDragStart}
          onDragEnd={onTriggerDragEnd}
          onClick={() => {
            if (!disabled) setOpen(!open);
          }}
        />
      )}
      {panel}
      {subPanel}
    </div>
  );
}
