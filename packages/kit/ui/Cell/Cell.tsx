"use client";

import { useId, type MouseEvent, type ReactNode } from "react";
import { Avatar } from "../Avatar";
import { AvatarGroup } from "../AvatarGroup";
import { Badge } from "../Badge";
import { Delta } from "../Delta";
import { ArrowDown, ArrowUp } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";
import { Progress } from "../Progress";
import { ButtonGroup } from "../ButtonGroup";
import { Checkbox } from "../Checkbox";
import { Select } from "../Select";
import { LucideByName } from "../Button/lucideName";
import type { CellProps, CellType, KitLinkComponent } from "./Cell.types";
import { cx } from "../shared/cx";
import styles from "./Cell.module.css";
import { nisthaAttr } from "../shared/inspect";

export type {
  CellProps,
  CellValue,
  CellType,
  CellSize,
  CellPerson,
  CellBadgeItem,
  CellOption,
  CellAction,
  KitLinkComponent,
} from "./Cell.types";

const ICON_PX = { sm: 14, md: 16 } as const;
const STAR_COUNT = 5;
const NO_SIDE_LABEL = new Set<CellType>([
  "badge",
  "badges",
  "select",
  "rating",
  "actions",
  "actionIcons",
  "actionMenu",
]);

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function toPercent(value?: string | number): number {
  if (value === undefined || value === "") return 0;
  const n = typeof value === "number" ? value : parseFloat(String(value).replace("%", ""));
  if (Number.isNaN(n)) return 0;
  return clamp(n, 0, 100);
}

/** type change: the signed share as a number, −100 to 100 (0 for anything else). */
function toChange(value?: string | number): number {
  if (value === undefined || value === "") return 0;
  const n = typeof value === "number" ? value : parseFloat(String(value).replace("\u2212", "-"));
  if (Number.isNaN(n)) return 0;
  return clamp(n, -100, 100);
}

/** The change text without its sign: the word Up or Down says the direction. */
function unsigned(text: string): string {
  return text.replace(/^[+\-\u2212]\s*/, "");
}

function toRating(value?: string | number): number {
  if (value === undefined || value === "") return 0;
  const n = typeof value === "number" ? value : parseFloat(String(value));
  if (Number.isNaN(n)) return 0;
  return clamp(Math.round(n), 0, STAR_COUNT);
}

function sideLabelText(
  type: CellType,
  label?: string,
  name?: string,
  value?: string | number,
): string {
  if (NO_SIDE_LABEL.has(type)) return "";
  if (type === "progress") {
    if (label) return label;
    return `${Math.round(toPercent(value))}%`;
  }
  if (type === "trendPositive" || type === "trendNegative") {
    if (label) return label;
    if (value !== undefined) return String(value);
    return "";
  }
  if (label) return label;
  if (type === "avatar" || type === "avatarGroup") return name ?? "";
  return "";
}

/** A row click handler around the cell must not also fire when the link is followed. */
function keepLinkClick(event: MouseEvent<HTMLAnchorElement>) {
  event.stopPropagation();
}

function trendAria(direction: "Up" | "Down", value?: string | number): string {
  if (value === undefined || value === "") return direction;
  return `${direction} ${value}`;
}

export function Cell({
  type = "text",
  size = "md",
  text = true,
  checkbox = false,
  label,
  meta,
  name,
  src,
  initials,
  avatarTone,
  people,
  icon,
  tone = "neutral",
  badges,
  value,
  options,
  actions,
  checked,
  defaultChecked,
  onCheckedChange,
  id,
  href,
  linkAs,
  className,
  ref,
  ...rest
}: CellProps) {
  const generatedId = useId();
  const checkboxId = id ?? generatedId;
  const selectId = `${generatedId}-select`;
  const iconPx = ICON_PX[size];
  const personName = name || label || "";
  const shown = sideLabelText(type, label, name, value);
  const selectName = label || name || "row";
  const buttonSize = size === "sm" ? "sm" : "sm";

  let rootAria: string | undefined;
  if (!text) {
    if (type === "file" || type === "payment") {
      rootAria = label || name;
    } else if (type === "trendPositive") {
      rootAria = trendAria("Up", value);
    } else if (type === "trendNegative") {
      rootAria = trendAria("Down", value);
    } else if (type === "rating") {
      rootAria = `${toRating(value)} of ${STAR_COUNT}`;
    }
  }
  const change = type === "change" ? toChange(value) : 0;
  const changeDown = change < 0;

  let link: ReactNode = null;
  if (type === "link" && label && href) {
    const LinkTag: KitLinkComponent = linkAs ?? "a";
    link = (
      <LinkTag href={href} className={cx(styles.label, styles.link)} onClick={keepLinkClick}>
        {label}
      </LinkTag>
    );
  }

  let visual: ReactNode = null;
  if (type === "avatar") {
    visual = <Avatar name={personName} src={src} initials={initials} tone={avatarTone} size={size} />;
  } else if (type === "avatarGroup" && people && people.length > 0) {
    visual = <AvatarGroup items={people} size={size} max={3} ariaLabel={label} />;
  } else if (type === "file") {
    visual = <LucideByName name={icon || "File"} size={iconPx} className={styles.icon} />;
  } else if (type === "payment") {
    visual = <LucideByName name={icon || "CreditCard"} size={iconPx} className={styles.icon} />;
  } else if (type === "badge") {
    visual = (
      <Badge tone={tone} size={size}>
        {label || ""}
      </Badge>
    );
  } else if (type === "badges") {
    visual = (
      <span className={styles.badges}>
        {(badges ?? []).slice(0, 3).map((item, index) => (
          <Badge key={`${item.label}-${index}`} tone={item.tone ?? "neutral"} size={size}>
            {item.label}
          </Badge>
        ))}
      </span>
    );
  } else if (type === "trendPositive" || type === "trendNegative") {
    // A money or metric change is a kit Delta. Icon-only (text false) keeps the same arrow and the
    // root aria-label says the direction and value.
    const positive = type === "trendPositive";
    if (text && shown) {
      visual = <Delta value={shown} direction={positive ? "up" : "down"} size={size} />;
    } else {
      const Arrow = positive ? ArrowUp : ArrowDown;
      visual = (
        <span className={`${styles.trend} ${positive ? styles.trendPositive : styles.trendNegative}`}>
          <Arrow size={iconPx} strokeWidth={ICON_STROKE} aria-hidden />
        </span>
      );
    }
  } else if (type === "select" && options && options.length > 0) {
    const selected = value !== undefined && value !== "" ? String(value) : options[0].value;
    visual = (
      <span className={styles.selectWrap}>
        <Select
          id={selectId}
          size="sm"
          options={options}
          defaultValue={selected}
          ariaLabel={label || "Select"}
        />
      </span>
    );
  } else if (type === "progress") {
    const percent = toPercent(value);
    visual = (
      <span className={styles.progressWrap}>
        <Progress
          value={percent}
          size={size}
          ariaLabel={label || `${Math.round(percent)}%`}
        />
      </span>
    );
  } else if (type === "change") {
    // Signed text in the change's tone, then a bar sized by its share of the column's largest change.
    // Read as "Up $1,501" or "Down $247": the sign and the bar are decoration for the word.
    visual = (
      <span className={cx(styles.change, changeDown ? styles.changeDown : styles.changeUp)}>
        {label ? <span className={styles.srOnly}>{`${changeDown ? "Down" : "Up"} ${unsigned(label)}`}</span> : null}
        {text && label ? (
          <span className={styles.changeText} aria-hidden>
            {label}
          </span>
        ) : null}
        <span className={styles.changeBar} aria-hidden>
          <Progress value={Math.abs(change)} size="sm" tone={changeDown ? "danger" : "brand"} />
        </span>
      </span>
    );
  } else if (type === "rating") {
    const score = toRating(value);
    visual = (
      <span className={styles.rating} role="img" aria-label={label || `${score} of ${STAR_COUNT}`}>
        {Array.from({ length: STAR_COUNT }, (_, index) => (
          <LucideByName
            key={index}
            name="Star"
            size={iconPx}
            className={index < score ? styles.starOn : styles.starOff}
          />
        ))}
      </span>
    );
  } else if (type === "actions") {
    const items = (actions ?? []).slice(0, 3);
    if (items.length > 0) {
      visual = (
        <ButtonGroup ariaLabel={label || "Row actions"}>
          {items.map((item, index) =>
            item.label ? (
              <Button
                key={`${item.label || "action"}-${index}`}
                size={buttonSize}
                appearance={item.appearance ?? (index === 0 ? "outline" : "ghost")} mode={item.mode ?? "neutral"}
                iconStart={item.icon}
                ariaLabel={item.ariaLabel}
                onClick={item.onClick}
              >
                {item.label}
              </Button>
            ) : (
              <Button
                key={`${item.label || "action"}-${index}`}
                size={buttonSize}
                appearance={item.appearance ?? (index === 0 ? "outline" : "ghost")} mode={item.mode ?? "neutral"}
                iconStart={item.icon}
                ariaLabel={item.ariaLabel || "Action"}
                onClick={item.onClick}
              />
            ),
          )}
        </ButtonGroup>
      );
    }
  } else if (type === "actionIcons") {
    const items = (actions ?? []).slice(0, 3);
    if (items.length > 0) {
      visual = (
        <span className={styles.actionIcons} role="group" aria-label={label || "Row actions"}>
          {items.map((item, index) => (
            <Button
              key={`${item.label || "icon"}-${index}`}
              size={buttonSize}
              appearance={item.appearance ?? "ghost"} mode={item.mode ?? "neutral"}
              iconStart={item.icon}
              ariaLabel={item.ariaLabel || item.label || "Action"}
              onClick={item.onClick}
            />
          ))}
        </span>
      );
    }
  } else if (type === "actionMenu") {
    const menuItems = (actions ?? []).map((item, index) => ({
      id: item.label || item.ariaLabel || (typeof item.icon === "string" ? item.icon : "") || `action-${index}`,
      label: item.label || item.ariaLabel || "Action",
      icon: item.icon,
      danger: item.mode === "danger",
    }));
    visual = (
      <DropdownMenu
        iconStart={icon || "Ellipsis"}
        ariaLabel={label || "Row actions"}
        appearance="ghost" mode="neutral"
        size={buttonSize}
        align="end"
        groups={[{ items: menuItems }]}
        onSelect={(id) => {
          const hit = (actions ?? []).find(
            (item, index) => (item.label || item.ariaLabel || (typeof item.icon === "string" ? item.icon : "") || `action-${index}`) === id,
          );
          hit?.onClick?.();
        }}
      />
    );
  }

  const avatarSupport = type === "avatar" && name && label && label !== name ? label : "";
  const showAvatarCopy = type === "avatar" && text && Boolean(personName);
  // type text with meta: label over a muted second line.
  const showTextCopy = type === "text" && text && Boolean(shown) && Boolean(meta);
  const showSideLabel =
    !link &&
    text &&
    shown &&
    type !== "trendPositive" &&
    type !== "trendNegative" &&
    type !== "change" &&
    type !== "avatar";
  const empty = !checkbox && !visual && !link && !showSideLabel && !showAvatarCopy;

  const actionMenu = type === "actionMenu";

  return (
    <span
      {...rest} {...nisthaAttr("cell", rest)}
      ref={ref}
      className={cx(styles.cell, styles[size], actionMenu && styles.actionMenu, className)}
      aria-label={rootAria}
    >
      {checkbox ? (
        <Checkbox
          id={checkboxId}
          size="sm"
          ariaLabel={`Select ${selectName}`}
          checked={checked}
          defaultChecked={defaultChecked}
          onChange={onCheckedChange}
        />
      ) : null}
      {visual ? <span className={styles.visual}>{visual}</span> : null}
      {showAvatarCopy ? (
        <span className={styles.copy}>
          <span className={styles.label}>{personName}</span>
          {avatarSupport ? <span className={styles.support}>{avatarSupport}</span> : null}
        </span>
      ) : link ? (
        link
      ) : showTextCopy ? (
        <span className={styles.copy}>
          <span className={styles.label}>{shown}</span>
          <span className={styles.support}>{meta}</span>
        </span>
      ) : showSideLabel ? (
        <span className={styles.label}>{shown}</span>
      ) : null}
      {empty ? "\u00a0" : null}
    </span>
  );
}
