import type { ReactNode } from "react";
import { Button } from "../../../../packages/kit/ui/Button";
import { IconButton } from "../../../../packages/kit/ui/IconButton";
import { ButtonGroup } from "../../../../packages/kit/ui/ButtonGroup";
import { SplitButton } from "../../../../packages/kit/ui/SplitButton";
import { DropdownMenu } from "../../../../packages/kit/ui/DropdownMenu";
import { Link } from "../../../../packages/kit/ui/Link";
import { Card } from "../../../../packages/kit/ui/Card";
import { CopyToken } from "../../../../app/foundations/CopyToken";
import { Code, PageFrame, PageTitle } from "./Chrome";

/* ------------------------------------------------------------------ */
/*  Building blocks                                                    */
/* ------------------------------------------------------------------ */

function Note({ children }: { children: ReactNode }) {
  return <span style={{ color: "var(--text-fg-muted)" }}>{children}</span>;
}

function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
      {items.map((it, i) => (
        <li key={i} style={{ display: "flex", gap: "var(--space-2)", fontSize: "var(--type-size-body-sm)", lineHeight: 1.6 }}>
          <span style={{ color: "var(--text-fg-subtle)" }}>•</span>
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}

function Fix({ children }: { children: ReactNode }) {
  return (
    <div style={{ fontSize: "var(--type-size-body-sm)", lineHeight: 1.6 }}>
      <span style={{ fontWeight: 600, color: "var(--text-success)" }}>Fix</span>
      <span style={{ color: "var(--text-fg-subtle)" }}> · </span>
      {children}
    </div>
  );
}

type TileTone = "target" | "remove" | "warn";

const TILE: Record<TileTone, { border: string; label: string }> = {
  target: { border: "var(--success-line)", label: "var(--text-success)" },
  remove: { border: "var(--danger-line)", label: "var(--text-danger)" },
  warn: { border: "var(--border-strong)", label: "var(--text-warning)" },
};

function Tile({
  tone,
  label,
  reimplemented,
  children,
}: {
  tone: TileTone;
  label: string;
  /** Marks a tile whose contents are RECREATED for display because the original lives inline in app code. */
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
          borderRadius: "var(--radius-xl)",
          border: `1px solid ${c.border}`,
          background: "var(--bg-canvas)",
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
              fontWeight: 600,
              letterSpacing: "0.06em",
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
  return <div style={{ marginTop: "var(--space-6)", color: "var(--text-fg-subtle)" }}>→</div>;
}

const SAVE_ACTIONS = [{ items: [{ id: "send", label: "Save and send" }, { id: "draft", label: "Save as draft" }] }];
const TOOL_ACTIONS = [{ heading: "Copy prompt and open in", items: [{ id: "claude", label: "Claude" }, { id: "cursor", label: "Cursor" }] }];

/* ------------------------------------------------------------------ */
/*  Rows (every one is real evidence from this repo)                   */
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
    title: "SplitButton has 0 product callers; the one split control in the app is hand-rolled",
    body: (
      <>
        The docs app&apos;s prompt bar joins a kit <Code>Button</Code> to a kit <Code>DropdownMenu</Code> chevron and re-creates the shared
        edge, square inner corners and inside focus ring in its own CSS module. That is exactly what <Code>SplitButton</Code> ships, and the
        splitbutton contract forbids building it locally. Meanwhile SplitButton itself is only rendered on its own docs pages.
      </>
    ),
    bullets: [
      <>
        <Code>app/_components/CopyPromptBar.tsx:170-215</Code> <Note>— Button (:172) + DropdownMenu chevron (:183) in a .copySplit wrapper</Note>
      </>,
      <>
        <Code>app/_components/CopyPromptBar.module.css:24-100</Code> <Note>— join, radius and focus-ring rules duplicating SplitButton.module.css</Note>
      </>,
      <>
        <Code>packages/kit/contracts/splitbutton.json:120</Code> <Note>— &quot;Do not build a local split button from two Buttons and a popover&quot;</Note>
      </>,
      <>
        <Note>SplitButton call sites: only </Note>
        <Code>app/components/SplitButtonDoc.tsx</Code>
        <Note> and </Note>
        <Code>app/components/GalleryPreview.tsx:835</Code>
        <Note>; zero in kit screens, blocks or patterns</Note>
      </>,
    ],
    fix: (
      <>
        Move CopyPromptBar onto <Code>SplitButton</Code>. Its menu only shows below md and the main half sits in a Tooltip; if SplitButton
        can&apos;t express that, raise it as a SplitButton contract question instead of keeping a second split implementation.
      </>
    ),
    visual: (
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-4)" }}>
        <Tile tone="remove" label="CopyPromptBar.tsx:170" reimplemented>
          <span style={{ display: "inline-flex", gap: "var(--space-1)" }}>
            <Button appearance="outline" mode="neutral" iconStart="Copy">
              Copy
            </Button>
            <DropdownMenu ariaLabel="Copy prompt and open in" iconStart="ChevronDown" appearance="outline" mode="neutral" size="md" groups={TOOL_ACTIONS} />
          </span>
        </Tile>
        <Arrow />
        <Tile tone="target" label="SplitButton">
          <SplitButton appearance="outline" mode="neutral" iconStart="Copy" groups={TOOL_ACTIONS} menuLabel="Copy prompt and open in">
            Copy
          </SplitButton>
        </Tile>
      </div>
    ),
  },
  {
    title: "Icon-only actions are written two ways: IconButton and Button + ariaLabel",
    body: (
      <>
        The button contract says icon-only actions should use <Code>IconButton</Code>, the typed export that requires an icon and a name. But
        Button&apos;s own type still allows <Code>children</Code> to be omitted when <Code>ariaLabel</Code> is set, and at least 62
        self-closing <Code>{"<Button iconStart … ariaLabel … />"}</Code> sites use that path (43 in <Code>app/</Code>, 19 in{" "}
        <Code>packages/kit/ui</Code>). Pixels are identical; the inventory is not.
      </>
    ),
    bullets: [
      <>
        <Code>packages/kit/contracts/button.json:11</Code> <Note>— &quot;Icon-only actions … use IconButton&quot;</Note>
      </>,
      <>
        <Code>packages/kit/ui/Button/Button.types.ts:47-50</Code> <Note>— the children-less, ariaLabel-required union arm</Note>
      </>,
      <>
        <Code>packages/kit/ui/ChangeReview/ChangeReview.tsx:197</Code> <Note>— Previous / Next file chevrons</Note>
      </>,
      <>
        <Code>app/_components/PlaygroundShell.tsx:136</Code>, <Code>app/_components/ScreenCard.tsx:68</Code>{" "}
        <Note>— Search, Theme, Copy</Note>
      </>,
    ],
    fix: (
      <>
        Migrate the self-closing icon-only Buttons to <Code>IconButton</Code> (a mechanical rename: <Code>iconStart</Code> →{" "}
        <Code>icon</Code>), then decide whether Button&apos;s icon-only union arm stays public or becomes internal to IconButton.
      </>
    ),
    visual: (
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-4)" }}>
        <Tile tone="warn" label="Button + ariaLabel · ≥62 sites">
          <Button size="sm" appearance="ghost" mode="neutral" iconStart="Search" ariaLabel="Search" />
        </Tile>
        <Arrow />
        <Tile tone="target" label="IconButton">
          <IconButton size="sm" appearance="ghost" mode="neutral" icon="Search" ariaLabel="Search" />
        </Tile>
      </div>
    ),
  },
  {
    title: "Four private copies of the copy-token button, each a raw <button>",
    body: (
      <>
        The foundations pages each define a private <Code>CopyCode</Code> with the same clipboard, 1.2s &quot;Copied ✓&quot; timer and
        markup as the shared <Code>CopyToken</Code>, all as raw <Code>{"<button>"}</Code> elements outside the kit. Five sources of truth
        for one control.
      </>
    ),
    bullets: [
      <>
        <Code>app/foundations/CopyToken.tsx:7</Code> <Note>— the shared export (button at :27)</Note>
      </>,
      <>
        <Code>app/foundations/SpacingFoundations.tsx:34</Code>, <Code>TypographyFoundations.tsx:87</Code>,{" "}
        <Code>GridFoundations.tsx:95</Code>, <Code>IconsFoundations.tsx:181</Code> <Note>— private CopyCode copies</Note>
      </>,
    ],
    fix: (
      <>
        Delete the four <Code>CopyCode</Code> functions and import <Code>CopyToken</Code>. Docs-app only; no kit change needed.
      </>
    ),
    visual: (
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-4)" }}>
        <Tile tone="target" label="CopyToken · the one to keep">
          <CopyToken value="--space-4" />
        </Tile>
      </div>
    ),
  },
  {
    title: "Card's deprecated header href styles an <a> as a Button",
    body: (
      <>
        A <Code>headerAction</Code> with <Code>href</Code> renders an anchor with Button&apos;s classes through the internal{" "}
        <Code>buttonClassName</Code> helper. The link contract forbids styling an <Code>a</Code> to look like a Button, and the Card type marks
        the path deprecated — yet the docs still demo it live.
      </>
    ),
    bullets: [
      <>
        <Code>packages/kit/ui/Card/Card.tsx:17-33</Code> <Note>— HeaderAction href branch using buttonClassName</Note>
      </>,
      <>
        <Code>packages/kit/ui/Card/Card.types.ts:22-25</Code> <Note>— &quot;headerAction only, deprecated&quot;</Note>
      </>,
      <>
        <Code>packages/kit/contracts/link.json:91</Code> <Note>— &quot;Do not style … an a to look like a Button&quot;</Note>
      </>,
      <>
        <Code>app/components/TableCardExample.tsx:73, :101, :110, :113</Code> <Note>— live callers</Note>
      </>,
    ],
    fix: (
      <>
        Move the docs examples to a footer <Code>Link variant=&quot;standalone&quot;</Code> or a header Button with onClick, then remove the
        href branch and <Code>buttonClass.ts</Code> at the next breaking release.
      </>
    ),
    visual: (
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-4)" }}>
        <Tile tone="remove" label="headerAction href · deprecated">
          <div style={{ width: 300 }}>
            <Card title="Recent invoices" headerAction={{ label: "View all", href: "#" }}>
              <span style={{ fontSize: "var(--type-size-body-sm)", color: "var(--text-fg-muted)" }}>3 invoices due this week</span>
            </Card>
          </div>
        </Tile>
        <Arrow />
        <Tile tone="target" label="Link standalone">
          <Link href="#" variant="standalone">
            View all invoices
          </Link>
        </Tile>
      </div>
    ),
  },
  {
    title: "ButtonGroup accepts SplitButton by contract, but its CSS only joins <button> children",
    body: (
      <>
        The buttongroup contract lists SplitButton as an allowed child. ButtonGroup&apos;s join rules all target <Code>{"> button"}</Code>,
        while SplitButton&apos;s root is a <Code>{"<span>"}</Code>. Inside a group the join rules never reach the SplitButton: its main
        button keeps its rounded start corners and skips the -1px overlap, so the cluster only looks joined by accident of the neighbour&apos;s
        squared edge.
      </>
    ),
    bullets: [
      <>
        <Code>packages/kit/contracts/buttongroup.json:51</Code> <Note>— &quot;anything except kit Button, IconButton or SplitButton&quot;</Note>
      </>,
      <>
        <Code>packages/kit/ui/ButtonGroup/ButtonGroup.module.css:6-26</Code> <Note>— every join selector is .group &gt; button</Note>
      </>,
      <>
        <Code>packages/kit/ui/SplitButton/SplitButton.tsx:34</Code> <Note>— root is a span</Note>
      </>,
    ],
    fix: (
      <>
        Either drop SplitButton from the ButtonGroup contract, or teach ButtonGroup to join a SplitButton root. Contract change — needs
        Boris&apos;s call; no caller does this today.
      </>
    ),
    visual: (
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-4)" }}>
        <Tile tone="warn" label="SplitButton not reached by join rules">
          <ButtonGroup ariaLabel="Save changes">
            <Button appearance="outline" mode="neutral">
              Discard
            </Button>
            <SplitButton appearance="outline" mode="neutral" groups={SAVE_ACTIONS}>
              Save invoice
            </SplitButton>
          </ButtonGroup>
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
        borderBottom: "1px solid var(--border-divider)",
        padding: "var(--space-8) 0",
      }}
    >
      <div style={{ fontSize: "var(--type-size-body-sm)", fontWeight: 600, lineHeight: 1.4 }}>{row.title}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)", minWidth: 0 }}>
        <div style={{ fontSize: "var(--type-size-body-sm)", lineHeight: 1.6, color: "var(--text-fg-muted)" }}>{row.body}</div>
        <Bullets items={row.bullets} />
        <Fix>{row.fix}</Fix>
        {row.visual}
      </div>
    </div>
  );
}

export function BoardDesignSystemDebt() {
  return (
    <PageFrame width={1200}>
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
          maxWidth: 760,
          borderRadius: "var(--radius-lg)",
          border: "1px solid var(--border-divider)",
          background: "var(--bg-subtle)",
          padding: "var(--space-4) var(--space-5)",
          fontSize: "var(--type-size-body-sm)",
          lineHeight: 1.6,
          color: "var(--text-fg-muted)",
        }}
      >
        <span style={{ fontWeight: 600, color: "var(--text-fg)" }}>Declare as you fix.</span> A component no canvas declares is invisible to
        the Assets tab and to agents. Every promotion or consolidation above should end with a <Code>defineAsset(Component, {"{…}"})</Code>{" "}
        declaration on its family canvas — the component imported there, with a <Code>usageInstructions</Code> — plus the canvas-pointer
        docstring in the component&apos;s own file, so the fix becomes discoverable instead of the next thing to get rebuilt.
      </div>
    </PageFrame>
  );
}
