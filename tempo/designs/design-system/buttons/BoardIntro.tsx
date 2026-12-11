import { Button } from "../../../../packages/kit/ui/Button";
import { IconButton } from "../../../../packages/kit/ui/IconButton";
import { ButtonGroup } from "../../../../packages/kit/ui/ButtonGroup";
import { SplitButton } from "../../../../packages/kit/ui/SplitButton";
import { Link } from "../../../../packages/kit/ui/Link";
import { Code, PageFrame, Stat } from "./Chrome";

const SAVE_ACTIONS = [{ items: [{ id: "send", label: "Save and send" }, { id: "draft", label: "Save as draft" }] }];

const muted = { margin: 0, color: "var(--text-fg-muted)", fontSize: "var(--type-size-body-sm)", lineHeight: 1.6 } as const;

export function BoardIntro() {
  return (
    <PageFrame>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-6)", maxWidth: 760 }}>
        <div style={{ fontSize: "var(--type-size-overline-xs)", letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-fg-subtle)" }}>
          Components
        </div>
        <h1 style={{ margin: 0, fontFamily: "var(--font-heading)", fontSize: "var(--type-size-heading-1)", fontWeight: 600, lineHeight: 1.15 }}>
          Buttons &amp; actions
        </h1>
        <p style={muted}>
          Five kit exports cover everything a user clicks. <strong>Button</strong> runs an action; <strong>IconButton</strong> is the same
          Button with an icon and a required accessible name; <strong>ButtonGroup</strong> joins same-size Buttons into one cluster;{" "}
          <strong>SplitButton</strong> joins a main action to a DropdownMenu chevron; <strong>Link</strong> navigates and is never an action.
          All live in <Code>packages/kit/ui</Code> and are imported from <Code>agentic-ds-kit</Code>.
        </p>
        <p style={muted}>
          The axis model comes straight from the contracts: <strong>appearance</strong> (solid, outline, soft, ghost) sets visual weight,{" "}
          <strong>mode</strong> (primary, neutral, danger) sets intent, and <strong>size</strong> (sm 32, md 36, lg 40) matches Input and
          Select heights. One <Code>appearance=&quot;solid&quot; mode=&quot;primary&quot;</Code> Button per view. Danger is never colour
          alone: a labelled solid, outline or soft danger Button gets a <Code>TriangleAlert</Code> icon when <Code>iconStart</Code> is empty.
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--space-3)", paddingTop: "var(--space-4)" }}>
          <Button iconStart="Save">Save changes</Button>
          <Button appearance="outline" mode="neutral" iconStart="Plus">
            Add
          </Button>
          <IconButton icon="Download" ariaLabel="Download" appearance="outline" mode="neutral" />
          <ButtonGroup ariaLabel="Plan period">
            <Button appearance="outline" mode="neutral">
              Day
            </Button>
            <Button appearance="outline" mode="neutral">
              Week
            </Button>
            <Button appearance="outline" mode="neutral">
              Month
            </Button>
          </ButtonGroup>
          <SplitButton appearance="outline" mode="neutral" groups={SAVE_ACTIONS}>
            Save invoice
          </SplitButton>
          <Link href="#" variant="standalone">
            Manage team
          </Link>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--space-3)", paddingTop: "var(--space-6)" }}>
          <Stat label="Appearances" value="4" note="solid · outline · soft · ghost" />
          <Stat label="Modes" value="3" note="primary · neutral · danger" />
          <Stat label="Sizes" value="3" note="sm 32 · md 36 · lg 40" />
          <Stat label="Link variants" value="3" note="inline · standalone · chip" />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--space-3)" }}>
          <Stat label="Button" value="638" note="JSX uses · 55 app + 98 kit files" />
          <Stat label="IconButton" value="54" note="JSX uses · 4 app + 22 kit files" />
          <Stat label="ButtonGroup" value="18" note="JSX uses · docs pages + Cell, AlertDialog" />
          <Stat label="SplitButton" value="0" note="product callers · docs pages only" />
        </div>
        <p style={{ ...muted, fontSize: "var(--type-size-caption)" }}>
          Counts are <Code>{"<Name"}</Code> JSX occurrences under <Code>app/</Code> and <Code>packages/kit/ui</Code>, excluding the
          component&apos;s own folder. See the Design System Debt storyboard for what they reveal.
        </p>
      </div>
    </PageFrame>
  );
}
