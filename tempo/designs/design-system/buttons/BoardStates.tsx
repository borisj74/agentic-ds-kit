import { Button } from "../../../../packages/kit/ui/Button";
import { Code, Demo, PageFrame, PageTitle, Row } from "./Chrome";

export function BoardStates() {
  return (
    <PageFrame>
      <PageTitle
        title="States, shape, icons & shortcut"
        description="Disabled, loading, pill shape, the two icon slots and the key hint are all built into Button. Never dim a button by hand, swap the label for a custom spinner, or draw a local pill."
      />

      <Row
        name="Disabled"
        description={
          <>
            Uses <Code>text-fg-disabled</Code>, <Code>border-disabled</Code> and <Code>surface-muted</Code>. Ghost keeps no fill.
          </>
        }
      >
        <Demo label="disabled">
          <Button disabled>Save changes</Button>
          <Button disabled appearance="outline" mode="neutral">
            Export
          </Button>
          <Button disabled appearance="soft" mode="neutral">
            Filter
          </Button>
          <Button disabled appearance="ghost" mode="neutral">
            Cancel
          </Button>
        </Demo>
      </Row>

      <Row
        name="Loading"
        description={
          <>
            Sets <Code>aria-busy</Code>, puts a spinner in the leading slot, keeps the label and ignores clicks. Stays focusable.{" "}
            <Code>disabled</Code> wins when both are set.
          </>
        }
      >
        <Demo label="loading">
          <Button loading>Save invoice</Button>
          <Button loading appearance="outline" mode="neutral" iconStart="Download">
            Export
          </Button>
          <Button loading appearance="ghost" mode="neutral" iconStart="RefreshCw" ariaLabel="Refresh" />
        </Demo>
      </Row>

      <Row
        name="Shape"
        description={
          <>
            <Code>shape=&quot;pill&quot;</Code> uses <Code>radius-pill</Code>. Drawer footers use pill.
          </>
        }
      >
        <Demo label="default">
          <Button>Continue</Button>
          <Button appearance="outline" mode="neutral">
            Back
          </Button>
        </Demo>
        <Demo label="pill">
          <Button shape="pill">Continue</Button>
          <Button shape="pill" appearance="outline" mode="neutral">
            Back
          </Button>
        </Demo>
      </Row>

      <Row
        name="Icon slots"
        description={
          <>
            Lucide names as strings on <Code>iconStart</Code> / <Code>iconEnd</Code>, at the default stroke. With no label and an{" "}
            <Code>ariaLabel</Code>, Button renders icon-only (prefer IconButton for that).
          </>
        }
      >
        <Demo label="iconStart">
          <Button appearance="outline" mode="neutral" iconStart="Download">
            Download
          </Button>
        </Demo>
        <Demo label="iconEnd">
          <Button appearance="ghost" mode="primary" iconEnd="ArrowRight">
            View all
          </Button>
        </Demo>
        <Demo label="both">
          <Button appearance="outline" mode="neutral" iconStart="CalendarDays" iconEnd="ChevronDown">
            This month
          </Button>
        </Demo>
      </Row>

      <Row
        name="Shortcut"
        description={
          <>
            A decorative key hint after the label (<Code>aria-hidden</Code>). Wire the key yourself and set{" "}
            <Code>aria-keyshortcuts</Code>. Ignored on icon-only; hidden on touch and below <Code>--grid-breakpoint-sm</Code>.
          </>
        }
      >
        <Demo label="shortcut">
          <Button shortcut="⌘⏎" aria-keyshortcuts="Meta+Enter">
            Send
          </Button>
          <Button appearance="ghost" mode="neutral" shortcut="Esc" aria-keyshortcuts="Escape">
            Cancel
          </Button>
        </Demo>
      </Row>
    </PageFrame>
  );
}
