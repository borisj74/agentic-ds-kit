import type { CSSProperties, ReactNode } from "react";

/**
 * Shared storyboard chrome for the Text Inputs & Fields canvas. Every
 * storyboard renders inside <PageFrame> with a <PageTitle>, so the series
 * reads as one document. Styled only with agentic-ds-kit semantic tokens
 * (no hex, no primitive ramps) so it follows the kit theme. Scaffolding,
 * not feature code.
 */

const overline: CSSProperties = {
  fontSize: "var(--type-size-caption)",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
};

export function PageFrame({ children, width = 1000 }: { children: ReactNode; width?: number }) {
  return (
    <div
      style={{
        width,
        background: "var(--bg-surface)",
        color: "var(--text-fg)",
        fontFamily: "var(--font-body)",
        borderRadius: "var(--radius-lg)",
        border: "1px solid var(--border-divider)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--space-3)",
          padding: "var(--space-4) var(--space-12)",
          borderBottom: "1px solid var(--border-divider)",
          color: "var(--text-fg-muted)",
          ...overline,
        }}
      >
        <span>design system</span>
        <span style={{ color: "var(--text-fg-subtle)" }}>·</span>
        <span style={{ color: "var(--text-fg-subtle)" }}>text inputs &amp; fields</span>
      </div>
      <div style={{ padding: "var(--space-12)" }}>{children}</div>
    </div>
  );
}

export function PageTitle({ title, description }: { title: string; description: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)", paddingBottom: "var(--space-8)", maxWidth: 560 }}>
      <h1
        style={{
          margin: 0,
          fontFamily: "var(--font-heading)",
          fontSize: "var(--type-size-heading-3)",
          lineHeight: "var(--type-line-heading-3)",
          fontWeight: "var(--type-weight-heading)" as CSSProperties["fontWeight"],
        }}
      >
        {title}
      </h1>
      <p style={{ margin: 0, color: "var(--text-fg-muted)", fontSize: "var(--type-size-body-sm)", lineHeight: "var(--type-line-body-sm)" }}>
        {description}
      </p>
    </div>
  );
}

/** A labeled guideline row: name + description on the left, live demo panel on the right. */
export function Row({ name, description, children }: { name: string; description: ReactNode; children: ReactNode }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "240px 1fr",
        gap: "var(--space-12)",
        padding: "var(--space-8) 0",
        borderTop: "1px solid var(--border-divider)",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)", paddingTop: "var(--space-2)" }}>
        <div style={{ fontSize: "var(--type-size-body-sm)", fontWeight: 600 }}>{name}</div>
        <div style={{ fontSize: "var(--type-size-body-sm)", lineHeight: "var(--type-line-body-sm)", color: "var(--text-fg-muted)" }}>
          {description}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: "var(--space-5)",
          minWidth: 0,
          minHeight: 96,
          padding: "var(--space-6)",
          borderRadius: "var(--radius-lg)",
          border: "1px solid var(--border-divider)",
          background: "var(--bg-canvas)",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** One demo line inside a Row panel: a small label + the rendered examples. */
export function Demo({ label, children, align = "center" }: { label: string; children: ReactNode; align?: "center" | "start" }) {
  return (
    <div style={{ display: "flex", alignItems: align === "center" ? "center" : "flex-start", gap: "var(--space-6)" }}>
      <div
        style={{
          width: 96,
          flexShrink: 0,
          color: "var(--text-fg-subtle)",
          fontSize: "var(--type-size-caption)",
          fontFamily: "var(--font-mono)",
          paddingTop: align === "start" ? "var(--space-2)" : 0,
        }}
      >
        {label}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "var(--space-4)", flex: 1, minWidth: 0 }}>
        {children}
      </div>
    </div>
  );
}

/** Fixed-width slot so a control renders at a realistic form width. */
export function Slot({ children, width = 260 }: { children: ReactNode; width?: number }) {
  return <div style={{ width, minWidth: 0 }}>{children}</div>;
}

export function Code({ children }: { children: ReactNode }) {
  return (
    <code
      style={{
        fontFamily: "var(--font-mono)",
        fontSize: "var(--type-size-code)",
        padding: "0 var(--space-1)",
        borderRadius: "var(--radius-sm)",
        background: "var(--bg-subtle)",
      }}
    >
      {children}
    </code>
  );
}

export const overlineStyle = overline;
