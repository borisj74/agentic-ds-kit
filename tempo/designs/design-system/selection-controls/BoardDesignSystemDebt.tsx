import type { ReactNode } from "react";
import { Button } from "../../../../packages/kit/ui/Button";
import { SegmentedControl } from "../../../../packages/kit/ui/SegmentedControl";
import { Slider } from "../../../../packages/kit/ui/Slider";
import { Code, PageFrame, PageTitle } from "./Chrome";

/* ------------------------------------------------------------------ */
/*  Building blocks                                                    */
/* ------------------------------------------------------------------ */

const muted = { color: "var(--text-fg-muted)" } as const;

function Note({ children }: { children: ReactNode }) {
  return <span style={{ color: "var(--text-fg-subtle)" }}>{children}</span>;
}

function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)", margin: 0, padding: 0, listStyle: "none" }}>
      {items.map((it, i) => (
        <li key={i} style={{ display: "flex", gap: "var(--space-2)", fontSize: "var(--type-size-body-sm)", lineHeight: "var(--type-line-body-sm)" }}>
          <span aria-hidden style={{ color: "var(--text-fg-subtle)" }}>•</span>
          <span style={muted}>{it}</span>
        </li>
      ))}
    </ul>
  );
}

function Fix({ children }: { children: ReactNode }) {
  return (
    <div style={{ fontSize: "var(--type-size-body-sm)", lineHeight: "var(--type-line-body-sm)" }}>
      <span style={{ fontWeight: "var(--type-weight-strong)", color: "var(--text-success)" }}>Fix</span>
      <span style={{ color: "var(--text-fg-subtle)" }}> · </span>
      {children}
    </div>
  );
}

type TileTone = "target" | "remove" | "warn";

const TILE: Record<TileTone, { border: string; label: string }> = {
  target: { border: "var(--status-success-border)", label: "var(--text-success)" },
  remove: { border: "var(--status-danger-border)", label: "var(--text-danger)" },
  warn: { border: "var(--status-warning-border)", label: "var(--text-warning)" },
};

function Tile({
  tone,
  label,
  reimplemented,
  children,
}: {
  tone: TileTone;
  label: string;
  /** Marks a tile whose contents are RECREATED for display because the
   * original lives inline in app code and cannot be imported in isolation. */
  reimplemented?: boolean;
  children: ReactNode;
}) {
  const c = TILE[tone];
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "var(--space-2)" }}>
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: reimplemented ? 200 : 64,
          minHeight: 64,
          padding: reimplemented ? "var(--space-8) var(--space-4) var(--space-3)" : "var(--space-3) var(--space-4)",
          border: `var(--border-width-thin) solid ${c.border}`,
          borderRadius: "var(--radius-lg)",
        }}
      >
        {children}
        {reimplemented ? (
          <span
            style={{
              position: "absolute",
              left: "var(--space-2)",
              top: "var(--space-2)",
              fontSize: "var(--type-size-overline-xs)",
              fontWeight: "var(--type-weight-strong)",
              letterSpacing: "var(--type-tracking-wide)",
              textTransform: "uppercase",
              whiteSpace: "nowrap",
              color: "var(--text-warning)",
            }}
          >
            reimplemented for display
          </span>
        ) : null}
      </div>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: "var(--type-size-caption)", color: c.label }}>{label}</span>
    </div>
  );
}

function Arrow() {
  return <div style={{ marginTop: "var(--space-8)", color: "var(--text-fg-subtle)" }}>→</div>;
}

/* ------------------------------------------------------------------ */
/*  Reimplemented-for-display look-alikes                              */
/*                                                                     */
/*  The originals are inline JSX inside app files (PlaygroundShell,    */
/*  ThemeControls) wired to app state — they cannot be imported and    */
/*  rendered in isolation. Each copy below re-creates the same kit     */
/*  Button props ONLY to depict the debt, and is labeled on its tile.  */
/* ------------------------------------------------------------------ */

/** Recreation of the Light/Dark pair in app/_components/PlaygroundShell.tsx:215-233. */
function ModePairLookalike() {
  return (
    <div
      role="group"
      aria-label="Site colour mode"
      style={{
        display: "flex",
        gap: "var(--space-px)",
        padding: "var(--space-px)",
        border: "var(--border-width-thin) solid var(--line-default)",
        borderRadius: "var(--radius-control-lg)",
      }}
    >
      <Button size="sm" appearance="soft" mode="neutral" iconStart="Sun" ariaLabel="Light" aria-pressed />
      <Button size="sm" appearance="ghost" mode="neutral" iconStart="Moon" ariaLabel="Dark" aria-pressed={false} />
    </div>
  );
}

/** Recreation of the radius preset chips in app/theme/ThemeControls.tsx:225-241 (labels from lib/theme-playground.ts:97). */
function RadiusChipsLookalike() {
  const presets = ["Subtle", "Default", "Soft", "Round", "Pill"];
  return (
    <div role="group" aria-label="Radius presets" style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)", maxWidth: 360 }}>
      {presets.map((label) => (
        <Button key={label} size="sm" appearance={label === "Default" ? "solid" : "outline"} mode="neutral" aria-pressed={label === "Default"}>
          {label}
        </Button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Rows                                                               */
/* ------------------------------------------------------------------ */

interface DebtRow {
  title: string;
  body: ReactNode;
  bullets: ReactNode[];
  fix: ReactNode;
  visual: ReactNode;
}

const ROWS: DebtRow[] = [
  {
    title: "Radius presets are a hand-rolled single choice beside four real SegmentedControls",
    body: (
      <>
        The theme panel picks one of five radius presets with five kit Buttons toggled by <Code>aria-pressed</Code> inside a{" "}
        <Code>role=&quot;group&quot;</Code>. Only one can be active, so it is a radio group announced as five independent
        toggles. The same file already uses <Code>SegmentedControl</Code> four times for the same kind of choice, and its
        contract covers exactly this: two to five mutually exclusive options.
      </>
    ),
    bullets: [
      <>
        <Code>app/theme/ThemeControls.tsx:225</Code> <Note>role=&quot;group&quot; of preset Buttons · aria-pressed at :234</Note>
      </>,
      <>
        <Code>lib/theme-playground.ts:97</Code> <Note>RADIUS_PRESETS — 5 entries, one active at a time</Note>
      </>,
      <>
        <Code>app/theme/ThemeControls.tsx:103, :144, :250, :291</Code> <Note>SegmentedControl already used in the same panel</Note>
      </>,
    ],
    fix: (
      <>
        Replace the chips with <Code>SegmentedControl ariaLabel=&quot;Radius presets&quot; size=&quot;sm&quot;</Code>, mapping
        RADIUS_PRESETS to items. When the Corner step slider lands between presets, pass a <Code>value</Code> that matches no item
        so no segment shows as checked.
      </>
    ),
    visual: (
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-4)", paddingTop: "var(--space-2)" }}>
        <Tile tone="remove" label="ThemeControls.tsx:225" reimplemented>
          <RadiusChipsLookalike />
        </Tile>
        <Arrow />
        <Tile tone="target" label="SegmentedControl">
          <SegmentedControl
            ariaLabel="Radius presets"
            size="sm"
            defaultValue="default"
            items={[
              { value: "subtle", label: "Subtle" },
              { value: "default", label: "Default" },
              { value: "soft", label: "Soft" },
              { value: "round", label: "Round" },
              { value: "pill", label: "Pill" },
            ]}
          />
        </Tile>
      </div>
    ),
  },
  {
    title: "Light / Dark site mode is a two-Button toggle pair with its own track CSS",
    body: (
      <>
        The docs header switches colour mode with two icon-only Buttons (<Code>aria-pressed</Code>) in a{" "}
        <Code>role=&quot;group&quot;</Code>, plus a local <Code>.modeGroup</Code> rule that redraws a segmented track. It is
        a one-of-two choice — SegmentedControl&apos;s job. The likely reason it was hand-rolled: SegmentedControl renders
        every <Code>label</Code> visibly, so it has no icon-only segment.
      </>
    ),
    bullets: [
      <>
        <Code>app/_components/PlaygroundShell.tsx:215</Code> <Note>group + Light/Dark Buttons · aria-pressed at :222, :231</Note>
      </>,
      <>
        <Code>app/_components/PlaygroundShell.module.css:218</Code> <Note>.modeGroup — local track: border, padding, radius</Note>
      </>,
      <>
        <Code>packages/kit/ui/SegmentedControl/SegmentedControl.tsx:118</Code> <Note>label always rendered as visible text</Note>
      </>,
    ],
    fix: (
      <>
        Short term: use <Code>SegmentedControl ariaLabel=&quot;Site colour mode&quot; size=&quot;sm&quot;</Code> with Sun/Moon icons
        and visible Light/Dark labels, and drop <Code>.modeGroup</Code>. If the header must stay icon-only, that is a contract
        question for Boris (an icon-only segment) — not a local cousin.
      </>
    ),
    visual: (
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-4)", paddingTop: "var(--space-2)" }}>
        <Tile tone="warn" label="PlaygroundShell.tsx:215" reimplemented>
          <ModePairLookalike />
        </Tile>
        <Arrow />
        <Tile tone="target" label="SegmentedControl">
          <SegmentedControl
            ariaLabel="Site colour mode"
            size="sm"
            defaultValue="light"
            items={[
              { value: "light", label: "Light", icon: "Sun" },
              { value: "dark", label: "Dark", icon: "Moon" },
            ]}
          />
        </Tile>
      </div>
    ),
  },
  {
    title: "Single-value Slider draws no fill",
    body: (
      <>
        The fill runs from the smallest to the largest value in <Code>value</Code>. With one thumb both ends are the same
        number, so the brand fill is zero-width and a single slider shows only the grey rail — see every single-value row on
        the Slider storyboard. A range slider fills correctly. This may be intended, but the contract lists{" "}
        <Code>fill.brand</Code> without saying single sliders skip it.
      </>
    ),
    bullets: [
      <>
        <Code>packages/kit/ui/Slider/Slider.tsx:149-151</Code> <Note>fillStart = sorted[0], fillEnd = sorted[last] — equal for one value</Note>
      </>,
      <>
        <Code>packages/kit/ui/Slider/Slider.tsx:169</Code> <Note>the fill element, width fillEnd − fillStart</Note>
      </>,
    ],
    fix: (
      <>
        Confirm intent with Boris. If single sliders should fill from <Code>min</Code> to the value, start the fill at{" "}
        <Code>min</Code> when <Code>value</Code> is a number; no prop or contract change needed.
      </>
    ),
    visual: (
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-4)", paddingTop: "var(--space-2)" }}>
        <Tile tone="warn" label="single · no fill">
          <div style={{ width: 200 }}>
            <Slider aria-label="Volume" value={60} />
          </div>
        </Tile>
        <Tile tone="target" label="range · fills">
          <div style={{ width: 200 }}>
            <Slider aria-label="Price range" value={[0, 60]} />
          </div>
        </Tile>
      </div>
    ),
  },
];

/* ------------------------------------------------------------------ */
/*  Storyboard                                                         */
/* ------------------------------------------------------------------ */

function DebtRowView({ row }: { row: DebtRow }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "260px 1fr",
        gap: "var(--space-12)",
        padding: "var(--space-8) 0",
        borderBottom: "var(--border-width-thin) solid var(--border-divider)",
      }}
    >
      <div style={{ fontSize: "var(--type-size-body-sm)", lineHeight: "var(--type-line-body-sm)", fontWeight: "var(--type-weight-strong)" }}>
        {row.title}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
        <div style={{ ...muted, fontSize: "var(--type-size-body-sm)", lineHeight: "var(--type-line-body-sm)" }}>{row.body}</div>
        <Bullets items={row.bullets} />
        <Fix>{row.fix}</Fix>
        {row.visual}
      </div>
    </div>
  );
}

export function BoardDesignSystemDebt() {
  return (
    <PageFrame width={1300}>
      <PageTitle
        title="Design System Debt"
        description="The other storyboards on this canvas depict the target end-state. This one lists the code changes that get there, with evidence and a proposed fix per row. Prod is deliberately NOT touched in this pass — every row is a proposal, not a done deed. Tiles marked 'reimplemented for display' recreate code that lives inline in app files and cannot be rendered in isolation; those recreations exist only on this storyboard."
      />

      <div style={{ display: "flex", flexDirection: "column" }}>
        {ROWS.map((row) => (
          <DebtRowView key={row.title} row={row} />
        ))}
      </div>

      <div
        style={{
          marginTop: "var(--space-8)",
          maxWidth: 720,
          padding: "var(--space-4) var(--space-5)",
          border: "var(--border-width-thin) solid var(--border-divider)",
          borderRadius: "var(--radius-lg)",
          background: "var(--bg-canvas)",
          fontSize: "var(--type-size-body-sm)",
          lineHeight: "var(--type-line-body-sm)",
          ...muted,
        }}
      >
        <span style={{ fontWeight: "var(--type-weight-strong)", color: "var(--text-fg)" }}>Declare as you fix.</span> A component no
        canvas declares is invisible to the Assets tab and to agents. Every consolidation above should end on a kit piece that is
        declared with <Code>defineAsset(Component, {"{…}"})</Code> on its family canvas — SegmentedControl already is, on this one —
        plus the canvas-pointer docstring in the component&apos;s own file, so the fix becomes discoverable instead of the next thing
        to get rebuilt.
      </div>
    </PageFrame>
  );
}
