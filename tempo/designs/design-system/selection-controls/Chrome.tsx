import type { CSSProperties, ReactNode } from "react";

/**
 * Shared storyboard chrome for the Selection Controls canvas. Every storyboard
 * renders inside <PageFrame> so the series reads as one document. Styled only
 * with semantic tokens from agentic-ds-kit/tokens.css. Narration, not product UI.
 */

const overline: CSSProperties = {
  fontFamily: "var(--font-body)",
  fontSize: "var(--type-size-caption)",
  letterSpacing: "var(--type-tracking-wide)",
  textTransform: "uppercase",
  color: "var(--text-fg-subtle)",
};

export function PageFrame({ children, width = 900 }: { children: ReactNode; width?: number }) {
  return (
    <div
      style={{
        width,
        minHeight: "100%",
        background: "var(--bg-surface)",
        color: "var(--text-fg)",
        fontFamily: "var(--font-body)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--space-3)",
          height: 52,
          padding: "0 var(--space-12)",
          borderBottom: "var(--border-width-thin) solid var(--border-divider)",
        }}
      >
        <span style={overline}>design system</span>
        <span style={overline}>·</span>
        <span style={overline}>selection controls</span>
      </div>
      <div style={{ padding: "var(--space-12)" }}>{children}</div>
    </div>
  );
}

export function PageTitle({ title, description }: { title: string; description: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)", paddingBottom: "var(--space-10)", maxWidth: 520 }}>
      <h1
        style={{
          margin: 0,
          fontFamily: "var(--font-heading)",
          fontSize: "var(--type-size-heading-3)",
          lineHeight: "var(--type-line-heading-3)",
          fontWeight: "var(--type-weight-heading)",
          letterSpacing: "var(--type-tracking-heading-3)",
        }}
      >
        {title}
      </h1>
      <p style={{ margin: 0, fontSize: "var(--type-size-body-sm)", lineHeight: "var(--type-line-body-sm)", color: "var(--text-fg-muted)" }}>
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
        gridTemplateColumns: "220px 1fr",
        gap: "var(--space-10)",
        padding: "var(--space-8) 0",
        borderTop: "var(--border-width-thin) solid var(--border-divider)",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)", paddingTop: "var(--space-2)" }}>
        <div style={{ fontSize: "var(--type-size-body-sm)", fontWeight: "var(--type-weight-strong)" }}>{name}</div>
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
          padding: "var(--space-6)",
          background: "var(--bg-canvas)",
          border: "var(--border-width-thin) solid var(--border-divider)",
          borderRadius: "var(--radius-lg)",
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
      <div style={{ width: 96, flexShrink: 0, fontFamily: "var(--font-mono)", fontSize: "var(--type-size-caption)", color: "var(--text-fg-subtle)" }}>
        {label}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: align === "center" ? "center" : "flex-start", gap: "var(--space-6)", minWidth: 0, flex: 1 }}>
        {children}
      </div>
    </div>
  );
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
        color: "var(--text-fg)",
      }}
    >
      {children}
    </code>
  );
}

export function StatCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div
      style={{
        padding: "var(--space-4)",
        border: "var(--border-width-thin) solid var(--border-divider)",
        borderRadius: "var(--radius-lg)",
        background: "var(--bg-surface)",
      }}
    >
      <div style={{ ...overline, paddingBottom: "var(--space-2)" }}>{label}</div>
      <div style={{ fontFamily: "var(--font-heading)", fontSize: "var(--type-size-heading-4)", fontWeight: "var(--type-weight-heading)" }}>
        {value}
      </div>
      <div style={{ paddingTop: "var(--space-1)", fontSize: "var(--type-size-caption)", color: "var(--text-fg-muted)" }}>{detail}</div>
    </div>
  );
}
