import { Children, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import type { KitLinkComponent } from "../shared/link";
import { cx } from "../shared/cx";
import type { LinkProps } from "./Link.types";
import styles from "./Link.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { LinkProps, LinkVariant } from "./Link.types";

/** Chip: wrap each run of text children in one message span, so only the message underlines and truncates. */
function chipChildren(children: ReactNode): ReactNode[] {
  const out: ReactNode[] = [];
  let text: string[] = [];
  const flush = () => {
    if (text.length > 0) {
      out.push(
        <span key={`m${out.length}`} className={styles.message}>
          {text.join("")}
        </span>,
      );
      text = [];
    }
  };
  // toArray keys the elements, so the returned list needs no keys from the caller.
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") {
      text.push(String(child));
    } else {
      flush();
      out.push(child);
    }
  }
  flush();
  return out;
}

/**
 * Text that navigates. Inline inside a sentence, or standalone on its own line. Not an action: use Button.
 *
 * The canvas for this component is at tempo/designs/design-system/buttons/index.canvas.tsx.
 * If you adjust this component in any way, ensure the canvas and its asset declaration stay consistent.
 */
export function Link({
  href,
  children,
  variant = "inline",
  external = false,
  linkAs,
  className,
  rel,
  ref,
  ...rest
}: LinkProps) {
  // An external link is a plain anchor so target and rel always apply.
  const Tag: KitLinkComponent = external ? "a" : (linkAs ?? "a");
  const externalProps = external
    ? { target: "_blank", rel: [rel, "noopener", "noreferrer"].filter(Boolean).join(" ") }
    : { rel };

  return (
    <Tag
      {...rest} {...nisthaAttr("link", rest)}
      {...externalProps}
      ref={ref}
      href={href}
      className={cx(styles.link, styles[variant], className)}
    >
      {variant === "chip" ? chipChildren(children) : children}
      {external ? (
        <>
          <ExternalLink className={styles.icon} size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
          <span className={styles.srOnly}> (opens in a new tab)</span>
        </>
      ) : null}
    </Tag>
  );
}
