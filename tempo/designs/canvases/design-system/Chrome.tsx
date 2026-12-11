import type { ReactNode } from "react";

/**
 * Shared presentational chrome for the Design system overview canvas.
 * Styled only with agentic-ds-kit semantic tokens, so every gallery reads
 * as one document and follows the kit theme. Scaffolding, not feature code.
 */

export function Gallery({
  family,
  title,
  description,
  children,
}: {
  family: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        width: 1000,
        background: "var(--bg-surface)",
        color: "var(--text-fg)",
        fontFamily: "var(--font-body)",
        borderRadius: "var(--radius-lg)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--space-3)",
          padding: "var(--space-4) var(--space-8)",
          borderBottom: "1px solid var(--border-divider)",
          color: "var(--text-fg-muted)",
          fontSize: 12,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
        }}
      >
        <span>design system</span>
        <span>·</span>
        <span>{family}</span>
      </div>
      <div style={{ padding: "var(--space-8)", display: "flex", flexDirection: "column", gap: "var(--space-6)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)", maxWidth: 620 }}>
          <h1 style={{ margin: 0, fontFamily: "var(--font-heading)", fontSize: 24, lineHeight: "32px", fontWeight: 600 }}>
            {title}
          </h1>
          <p style={{ margin: 0, color: "var(--text-fg-muted)", fontSize: 14, lineHeight: "20px" }}>{description}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

/** One labelled row: component name + import note on the left, live examples on the right. */
export function Row({ name, note, children }: { name: string; note?: string; children: ReactNode }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "200px 1fr",
        gap: "var(--space-6)",
        paddingTop: "var(--space-5)",
        borderTop: "1px solid var(--border-divider)",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
        <code style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 600 }}>{name}</code>
        {note ? <span style={{ color: "var(--text-fg-muted)", fontSize: 12, lineHeight: "16px" }}>{note}</span> : null}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)", minWidth: 0 }}>{children}</div>
    </div>
  );
}

/** A labelled line of examples inside a Row. */
export function Demo({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--space-4)" }}>
      <span style={{ width: 72, flexShrink: 0, color: "var(--text-fg-subtle)", fontSize: 12 }}>{label}</span>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--space-3)", minWidth: 0 }}>
        {children}
      </div>
    </div>
  );
}
