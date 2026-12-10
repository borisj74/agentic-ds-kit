import type { CSSProperties, ReactNode } from "react";

/**
 * Shared storyboard chrome for the Buttons & actions design-system canvas. Every storyboard renders
 * inside <PageFrame> with a <PageTitle>, so the series reads as one document. Styled only with
 * agentic-ds-kit semantic tokens (no hex, no primitive ramps). Scaffolding, not feature code.
 */

const overline: CSSProperties = {
  fontSize: "var(--type-size-overline-xs)",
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
          ...overline,
          display: "flex",
          alignItems: "center",
          gap: "var(--space-3)",
          padding: "var(--space-4) var(--space-12)",
          borderBottom: "1px solid var(--border-divider)",
          color: "var(--text-fg-muted)",
        }}
      >
        <span>design system</span>
        <span>·</span>
        <span>buttons &amp; actions</span>
      </div>
      <div style={{ padding: "var(--space-12)" }}>{children}</div>
    </div>
  );
}

export function PageTitle({ title, description }: { title: string; description: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)", paddingBottom: "var(--space-10)", maxWidth: 560 }}>
      <h1 style={{ margin: 0, fontFamily: "var(--font-heading)", fontSize: "var(--type-size-heading-3)", fontWeight: 600, lineHeight: 1.25 }}>
        {title}
      </h1>
      <p style={{ margin: 0, color: "var(--text-fg-muted)", fontSize: "var(--type-size-body-sm)", lineHeight: 1.6 }}>{description}</p>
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
        gap: "var(--space-10)",
        borderTop: "1px solid var(--border-divider)",
        padding: "var(--space-8) 0",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)", paddingTop: "var(--space-2)" }}>
        <div style={{ fontSize: "var(--type-size-body-sm)", fontWeight: 600 }}>{name}</div>
        <div style={{ fontSize: "var(--type-size-body-sm)", color: "var(--text-fg-muted)", lineHeight: 1.5 }}>{description}</div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: "var(--space-4)",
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
export function Demo({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--space-6)" }}>
      <div style={{ width: 88, flexShrink: 0, fontSize: "var(--type-size-caption)", color: "var(--text-fg-subtle)", fontFamily: "var(--font-mono)" }}>
        {label}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--space-3)", minWidth: 0 }}>{children}</div>
    </div>
  );
}

/** Inline code token. */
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

/** Stat card for the intro board. */
export function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div style={{ border: "1px solid var(--border-divider)", borderRadius: "var(--radius-lg)", padding: "var(--space-4)" }}>
      <div style={{ ...overline, color: "var(--text-fg-subtle)", paddingBottom: "var(--space-2)" }}>{label}</div>
      <div style={{ fontFamily: "var(--font-heading)", fontSize: "var(--type-size-heading-4)", fontWeight: 600 }}>{value}</div>
      <div style={{ paddingTop: "var(--space-1)", fontSize: "var(--type-size-caption)", color: "var(--text-fg-muted)" }}>{note}</div>
    </div>
  );
}
