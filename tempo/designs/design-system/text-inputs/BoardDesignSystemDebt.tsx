import type { CSSProperties, ReactNode } from "react";
import { Search } from "lucide-react";
import { Input } from "../../../../packages/kit/ui/Input";
import { FileUpload } from "../../../../packages/kit/ui/FileUpload";
import { TagInput } from "../../../../packages/kit/ui/TagInput";
import { Tag } from "../../../../packages/kit/ui/Tag";
import { Textarea } from "../../../../packages/kit/ui/Textarea";
import { Field } from "../../../../packages/kit/ui/Field";
import { FieldSet } from "../../../../packages/kit/ui/FieldSet";
import { Code, PageFrame, PageTitle, overlineStyle } from "./Chrome";

/* ------------------------------------------------------------------ */
/*  Building blocks                                                    */
/* ------------------------------------------------------------------ */

const body: CSSProperties = {
  fontSize: "var(--type-size-body-sm)",
  lineHeight: "var(--type-line-body-sm)",
  color: "var(--text-fg-muted)",
};

function Note({ children }: { children: ReactNode }) {
  return <span style={{ color: "var(--text-fg-subtle)" }}>{children}</span>;
}

function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
      {items.map((it, i) => (
        <li key={i} style={{ ...body, display: "flex", gap: "var(--space-2)" }}>
          <span style={{ color: "var(--text-fg-subtle)" }}>•</span>
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}

function Fix({ children }: { children: ReactNode }) {
  return (
    <div style={{ ...body, color: "var(--text-fg)" }}>
      <span style={{ fontWeight: 600, color: "var(--text-success)" }}>Fix</span>
      <span style={{ color: "var(--text-fg-subtle)" }}> · </span>
      {children}
    </div>
  );
}

type TileTone = "neutral" | "target" | "remove" | "warn";

const TILE: Record<TileTone, { border: string; label: string }> = {
  neutral: { border: "var(--border-divider)", label: "var(--text-fg-subtle)" },
  target: { border: "var(--status-success-border)", label: "var(--text-success)" },
  remove: { border: "var(--status-danger-border)", label: "var(--text-danger)" },
  warn: { border: "var(--status-warning-border)", label: "var(--text-warning)" },
};

function Tile({
  tone = "neutral",
  label,
  reimplemented,
  children,
}: {
  tone?: TileTone;
  label: string;
  /** Marks a tile whose contents are RECREATED for display because the
   * original is inline markup inside a larger kit component and cannot be rendered in isolation. */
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
          minWidth: 64,
          minHeight: 64,
          padding: reimplemented ? "var(--space-8) var(--space-4) var(--space-3)" : "var(--space-3) var(--space-4)",
          borderRadius: "var(--radius-lg)",
          border: `1px solid ${c.border}`,
          background: "var(--bg-surface)",
        }}
      >
        {children}
        {reimplemented ? (
          <span
            style={{
              position: "absolute",
              left: "var(--space-2)",
              top: "var(--space-2)",
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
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

/* ------------------------------------------------------------------ */
/*  Reimplemented-for-display look-alike                               */
/*                                                                     */
/*  The original is inline markup inside DataTable's toolbar           */
/*  (DataTable.tsx:345-355) and cannot be rendered on its own. This    */
/*  copy exists ONLY to depict the debt on this storyboard and is      */
/*  labeled as such on its tile. Nothing here is a component anyone    */
/*  should use.                                                        */
/* ------------------------------------------------------------------ */

function DataTableSearchLookalike() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--space-2)",
        width: 240,
        padding: "var(--space-2) var(--space-3)",
        border: "1px solid var(--border-faint)",
        borderRadius: "var(--radius-control-md)",
        background: "var(--bg-surface)",
        color: "var(--text-muted)",
        fontSize: "var(--type-size-body-sm)",
      }}
    >
      <Search size={16} aria-hidden />
      <span>Search rows</span>
    </div>
  );
}

const noop = () => {};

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
    title: "DataTable's toolbar search is a hand-built input, not the kit Input",
    body: (
      <>
        DataTable renders its own search field: a raw <Code>{'<input type="search">'}</Code> beside a separately placed Search
        icon, with a CSS-module frame (<Code>.search</Code>) that re-creates the control border, radius and padding. The Input
        contract says exactly this is not allowed — “Do not render a separate Lucide icon beside it” — and sibling kit pieces
        already do it right with <Code>{'<Input iconStart="Search">'}</Code>. The copy has no size axis, no hover/error states,
        and drifts the moment the control frame changes.
      </>
    ),
    bullets: [
      <>
        <Code>packages/kit/ui/DataTable/DataTable.tsx:346</Code> <Note>— separate LucideByName Search icon</Note>
      </>,
      <>
        <Code>packages/kit/ui/DataTable/DataTable.tsx:347</Code> <Note>— raw {'<input type="search">'} (16 DataTable call sites)</Note>
      </>,
      <>
        <Code>packages/kit/ui/DataTable/DataTable.module.css:32, :56</Code>{" "}
        <Note>— .search / .searchInput re-implement the control frame</Note>
      </>,
      <>
        <Code>packages/kit/ui/MemoryPanel/MemoryPanel.tsx:244</Code>, <Code>IntegrationPicker.tsx:119</Code>{" "}
        <Note>— the blessed pattern: Input with iconStart=&quot;Search&quot;</Note>
      </>,
    ],
    fix: (
      <>
        Replace the toolbar markup with <Code>{'<Input id=… type="search" iconStart="Search" ariaLabel={searchPlaceholder} />'}</Code>{" "}
        and delete <Code>.search</Code> / <Code>.searchInput</Code> from DataTable.module.css.
      </>
    ),
    visual: (
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-4)", paddingTop: "var(--space-2)" }}>
        <Tile tone="remove" label="DataTable.tsx:347" reimplemented>
          <DataTableSearchLookalike />
        </Tile>
        <Arrow />
        <Tile tone="target" label='Input iconStart="Search"'>
          <div style={{ width: 240 }}>
            <Input id="debt-search" type="search" iconStart="Search" placeholder="Search rows" ariaLabel="Search rows" />
          </div>
        </Tile>
      </div>
    ),
  },
  {
    title: "A disabled TagInput still lets people remove tags",
    body: (
      <>
        TagInput forwards <Code>disabled</Code> to its text input and frame, but renders every tag as{" "}
        <Code>{"<Tag removable onRemove={…}>"}</Code> without passing it on. Tag supports <Code>disabled</Code> (it disables
        its remove button), so the fix is one prop — today the X buttons stay focusable and clicking one still calls{" "}
        <Code>emit</Code> and changes the value of a field the person was told is locked.
      </>
    ),
    bullets: [
      <>
        <Code>packages/kit/ui/TagInput/TagInput.tsx:175-186</Code> <Note>— Tag rendered removable with no disabled</Note>
      </>,
      <>
        <Code>packages/kit/ui/TagInput/TagInput.tsx:183</Code> <Note>— onRemove emits the shorter list regardless of disabled</Note>
      </>,
      <>
        <Code>packages/kit/ui/Tag/Tag.tsx:38, :64</Code> <Note>— Tag&apos;s disabled prop, which reaches its remove button</Note>
      </>,
    ],
    fix: (
      <>
        Pass <Code>disabled={"{disabled}"}</Code> to each <Code>Tag</Code> in TagInput, and add a test that a disabled
        TagInput&apos;s remove buttons are disabled.
      </>
    ),
    visual: (
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-4)", paddingTop: "var(--space-2)" }}>
        <Tile tone="remove" label="TagInput disabled · X still live">
          <div style={{ width: 280 }}>
            <TagInput id="debt-tags-disabled" disabled defaultValue={["billing", "priority"]} ariaLabel="Keywords" />
          </div>
        </Tile>
        <Arrow />
        <Tile tone="target" label="Tag disabled · what each chip should be">
          <div style={{ display: "flex", gap: "var(--space-2)" }}>
            <Tag removable disabled>
              billing
            </Tag>
            <Tag removable disabled>
              priority
            </Tag>
          </div>
        </Tile>
      </div>
    ),
  },
  {
    title: "Inside a disabled FieldSet, Input is disabled but does not look it",
    body: (
      <>
        <Code>FieldSet</Code> passes <Code>disabled</Code> to the native <Code>{"<fieldset>"}</Code>, which disables every
        control inside. Textarea is its own <Code>{"<textarea>"}</Code> and greys out through <Code>:disabled</Code>. Input,
        NumberInput and TagInput draw their frame on a wrapper whose disabled look keys only on their own{" "}
        <Code>disabled</Code> prop (<Code>data-disabled</Code>), so in a disabled group they keep the enabled frame and dark
        text while refusing input.
      </>
    ),
    bullets: [
      <>
        <Code>packages/kit/ui/Input/Input.tsx:127</Code>, <Code>Input.module.css:26</Code>{" "}
        <Note>— data-disabled from the prop only; .native:disabled (:51) sets just the cursor</Note>
      </>,
      <>
        <Code>packages/kit/ui/TagInput/TagInput.tsx:171</Code>, <Code>NumberInput/FormattedNumberField.tsx:76</Code>{" "}
        <Note>— same prop-only data-disabled</Note>
      </>,
      <>
        <Code>packages/kit/patterns/IntegrationSettingsPattern/IntegrationSettingsPattern.tsx:189</Code>{" "}
        <Note>— a real {"<FieldSet disabled={locked}>"} caller</Note>
      </>,
    ],
    fix: (
      <>
        Drive the shell&apos;s disabled look from the native state too — e.g. <Code>.shell:has(.native:disabled)</Code> alongside{" "}
        <Code>[data-disabled]</Code> — in Input, NumberInput and TagInput, so a disabled FieldSet reads as disabled.
      </>
    ),
    visual: (
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-4)", paddingTop: "var(--space-2)" }}>
        <Tile tone="remove" label="FieldSet disabled · real components">
          <div style={{ width: 320 }}>
            <FieldSet legend="Profile" disabled>
              <Field label="Display name" htmlFor="debt-fs-name">
                <Input id="debt-fs-name" defaultValue="Ada Lovelace" />
              </Field>
              <Field label="Bio" htmlFor="debt-fs-bio">
                <Textarea id="debt-fs-bio" rows={2} defaultValue="Analyst." />
              </Field>
            </FieldSet>
          </div>
        </Tile>
        <Arrow />
        <Tile tone="target" label="Input disabled prop · the intended look">
          <div style={{ width: 280 }}>
            <Input id="debt-fs-target" disabled defaultValue="Ada Lovelace" ariaLabel="Display name" />
          </div>
        </Tile>
      </div>
    ),
  },
  {
    title: "File-picking logic is written three times, and only two copies agree",
    body: (
      <>
        <Code>FileUpload</Code> keeps private <Code>formatSize</Code> and <Code>matchesAccept</Code> helpers. KnowledgeSources
        copied both into its own logic file (the docstring even says “matching FileUpload”) and runs its own hidden file input
        from the Add source menu. Chat&apos;s composer has a third hidden file input whose <Code>attach</Code> passes dropped
        files through with no accept filtering at all — so the same <Code>accept</Code> prop means different things in
        three kit components.
      </>
    ),
    bullets: [
      <>
        <Code>packages/kit/ui/FileUpload/FileUpload.tsx:16, :24</Code> <Note>— formatSize, matchesAccept (private)</Note>
      </>,
      <>
        <Code>packages/kit/ui/KnowledgeSources/knowledgeSources.logic.ts:75, :91</Code>{" "}
        <Note>— the same two functions, copied (“matching FileUpload”, :74)</Note>
      </>,
      <>
        <Code>packages/kit/ui/KnowledgeSources/AddSourceMenu.tsx:352</Code> <Note>— second hidden {'<input type="file">'}</Note>
      </>,
      <>
        <Code>packages/kit/ui/Chat/Chat.tsx:1030</Code>, <Code>:670</Code>{" "}
        <Note>— third hidden file input; attach() does not filter by accept</Note>
      </>,
    ],
    fix: (
      <>
        Move <Code>formatSize</Code> and <Code>matchesAccept</Code> into <Code>ui/shared</Code> and import them from FileUpload,
        KnowledgeSources and Chat. Menu- and composer-triggered pickers can stay (neither is a drop zone), but they should share
        the one accept rule FileUpload documents.
      </>
    ),
    visual: (
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-4)", paddingTop: "var(--space-2)" }}>
        <Tile tone="warn" label="3 pickers · 2 copies of the helpers">
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)", fontFamily: "var(--font-mono)", fontSize: "var(--type-size-caption)", color: "var(--text-fg-muted)" }}>
            <span>FileUpload.tsx:16 formatSize()</span>
            <span>knowledgeSources.logic.ts:75 formatSize()</span>
            <span>Chat.tsx:670 attach() — no accept check</span>
          </div>
        </Tile>
        <Arrow />
        <Tile tone="target" label="one shared rule, as FileUpload renders it">
          <div style={{ width: 360 }}>
            <FileUpload
              id="debt-fileupload"
              variant="compact"
              maxSizeLabel="PDF, max 10 MB"
              onFilesSelected={noop}
              files={[{ id: "d", name: "invoice-q3.pdf", size: 1_240_000, status: "done" as const }]}
            />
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
        borderBottom: "1px solid var(--border-divider)",
      }}
    >
      <div style={{ fontSize: "var(--type-size-body-sm)", lineHeight: "var(--type-line-body-sm)", fontWeight: 600 }}>{row.title}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
        <div style={body}>{row.body}</div>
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
        description="The other storyboards on this canvas depict the target end-state. This one lists the code changes that get there, with evidence and a proposed fix per row. Prod is deliberately NOT touched in this pass — every row is a proposal, not a done deed. Tiles marked 'reimplemented for display' recreate code that lives inline in kit files and cannot be rendered in isolation; those recreations exist only on this storyboard."
      />

      <div style={{ ...overlineStyle, color: "var(--text-fg-subtle)", paddingBottom: "var(--space-2)" }}>
        Scanned: app/ has zero raw {"<input>"} / {"<textarea>"} — every text field there goes through the kit.
      </div>

      <div style={{ display: "flex", flexDirection: "column", borderTop: "1px solid var(--border-divider)" }}>
        {ROWS.map((row) => (
          <DebtRowView key={row.title} row={row} />
        ))}
      </div>

      <div
        style={{
          ...body,
          marginTop: "var(--space-8)",
          maxWidth: 720,
          padding: "var(--space-4) var(--space-5)",
          borderRadius: "var(--radius-lg)",
          border: "1px solid var(--border-divider)",
          background: "var(--bg-canvas)",
        }}
      >
        <span style={{ fontWeight: 600, color: "var(--text-fg)" }}>Declare as you fix.</span> A component no canvas declares is
        invisible to the Assets tab and to agents. Every consolidation above should end with a{" "}
        <Code>defineAsset(Component, {"{…}"})</Code> declaration on its family canvas — the component imported there, with a{" "}
        <Code>usageInstructions</Code> — plus the canvas-pointer docstring in the component&apos;s own file, so the fix becomes
        discoverable instead of the next thing to get rebuilt.
      </div>
    </PageFrame>
  );
}
